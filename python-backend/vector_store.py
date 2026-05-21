"""
python-backend/vector_store.py
Hybrid Vector Store với Dual-Mode: MongoDB Atlas Vector Search hoặc FAISS local.

Khi MONGODB_URI được set:
  - Dùng MongoDBAtlasVectorSearch (Atlas Vector Search Index phải được tạo trước).
  - BM25 vẫn chạy local từ logs đọc qua pymongo.
Khi không có MONGODB_URI:
  - Fallback về FAISS + BM25 từ JSON files (chế độ cũ).
"""

import os
import json
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.retrievers import BM25Retriever
from langchain.retrievers.ensemble import EnsembleRetriever
from langchain_core.documents import Document
from langsmith import traceable

# Model nhỏ, nhanh, miễn phí - 384 dimensions
EMBEDDING_MODEL = "all-MiniLM-L6-v2"
EMBEDDING_MODEL_VERSION = "all-MiniLM-L6-v2-v1"  # Tăng khi nâng cấp model
VECTOR_DIMS = 384


def _build_docs_from_list(logs: list) -> list[Document]:
    """Chuyển đổi list log dicts thành list Document của LangChain."""
    docs = []
    for log in logs:
        content = log.get("content", "")
        if not content:
            continue
        metadata = {
            "id": log.get("id", ""),
            "projectId": log.get("projectId", ""),
            "timestamp": log.get("timestamp", ""),
            "model_version": EMBEDDING_MODEL_VERSION,
            "embedded_at": __import__('datetime').datetime.utcnow().isoformat(),
        }
        if log.get("title"):
            metadata["title"] = log["title"]
        docs.append(Document(page_content=content, metadata=metadata))
    return docs


class HybridVectorStore:
    def __init__(self, data_dir: str):
        self.data_dir = data_dir
        self.logs_file = os.path.join(data_dir, "logs.json")
        self.index_path = os.path.join(data_dir, "faiss_index")

        self.embeddings = HuggingFaceEmbeddings(model_name=EMBEDDING_MODEL)
        self.bm25_retriever = None
        self.dense_retriever = None
        self.ensemble_retriever = None

        self._mode = "atlas" if os.getenv("MONGODB_URI") else "faiss"
        print(f"[VectorStore] Mode: {self._mode.upper()}, Model Version: {EMBEDDING_MODEL_VERSION}")
        self._check_model_staleness()
        self.initialize_store()

    def _check_model_staleness(self):
        """Kiểm tra xem FAISS index có được build bởi cùng model version không."""
        version_file = os.path.join(self.data_dir, "embedding_model_version.txt")
        if os.path.exists(version_file):
            with open(version_file, 'r') as f:
                stored_version = f.read().strip()
            if stored_version != EMBEDDING_MODEL_VERSION:
                print(f"[VectorStore] ⚠️  Model version changed: {stored_version} → {EMBEDDING_MODEL_VERSION}")
                print("[VectorStore] Deleting stale FAISS index and rebuilding...")
                import shutil
                if os.path.exists(self.index_path):
                    shutil.rmtree(self.index_path)
        # Write current version
        with open(version_file, 'w') as f:
            f.write(EMBEDDING_MODEL_VERSION)

    def _load_logs_from_json(self) -> list:
        if not os.path.exists(self.logs_file):
            return []
        with open(self.logs_file, 'r', encoding='utf-8') as f:
            data = json.load(f)
        return [l for l in data.get("research_logs", []) if not l.get("deletedAt")]

    def _load_logs_from_mongo(self) -> list:
        from mongo_utils import get_logs_collection
        col = get_logs_collection()
        if col is None:
            return self._load_logs_from_json()
        return list(col.find({"deletedAt": {"$exists": False}}, {"_id": 0}))

    def _load_all_logs(self) -> list:
        return self._load_logs_from_mongo() if self._mode == "atlas" else self._load_logs_from_json()

    def _init_atlas(self, docs: list[Document]):
        """Dùng MongoDB Atlas Vector Search làm Dense Retriever."""
        from langchain_mongodb import MongoDBAtlasVectorSearch
        from mongo_utils import get_db
        
        db = get_db()
        if db is None:
            print("[VectorStore] MongoDB not connected, falling back to FAISS.")
            self._mode = "faiss"
            self._init_faiss(docs)
            return

        try:
            vector_store = MongoDBAtlasVectorSearch(
                collection=db["logs_vectors"],
                embedding=self.embeddings,
                index_name="vector_index",
                text_key="content",
                embedding_key="embedding"
            )
            self.dense_retriever = vector_store.as_retriever(search_kwargs={"k": 5})
            print(f"[VectorStore] Atlas Vector Search retriever initialized.")
        except Exception as e:
            print(f"[VectorStore] Atlas init error: {e}. Falling back to FAISS.")
            self._mode = "faiss"
            self._init_faiss(docs)

    def _init_faiss(self, docs: list[Document]):
        """Dùng FAISS local làm Dense Retriever."""
        from langchain_community.vectorstores import FAISS
        
        if not docs:
            return
            
        if os.path.exists(self.index_path):
            vectorstore = FAISS.load_local(self.index_path, self.embeddings, allow_dangerous_deserialization=True)
        else:
            vectorstore = FAISS.from_documents(docs, self.embeddings)
            vectorstore.save_local(self.index_path)
            
        self.dense_retriever = vectorstore.as_retriever(search_kwargs={"k": 5})
        print(f"[VectorStore] FAISS retriever initialized.")

    def initialize_store(self):
        logs = self._load_all_logs()
        if not logs:
            print("[VectorStore] No documents found.")
            return

        docs = _build_docs_from_list(logs)
        print(f"[VectorStore] Indexing {len(docs)} documents...")

        # BM25 (Sparse) - luôn chạy local
        self.bm25_retriever = BM25Retriever.from_documents(docs)
        self.bm25_retriever.k = 5

        # Dense Retriever - Atlas hoặc FAISS
        if self._mode == "atlas":
            self._init_atlas(docs)
        else:
            self._init_faiss(docs)

        # Ensemble nếu cả 2 đều sẵn sàng
        if self.dense_retriever and self.bm25_retriever:
            self.ensemble_retriever = EnsembleRetriever(
                retrievers=[self.bm25_retriever, self.dense_retriever],
                weights=[0.4, 0.6]
            )
        print("[VectorStore] Ready.")

    @traceable(name="HybridVectorStore.search")
    def search(self, query: str, top_k: int = 5, weights: list[float] = [0.4, 0.6]) -> list[dict]:
        if not self.dense_retriever or not self.bm25_retriever:
            return []

        # Update weights dynamically
        if self.ensemble_retriever:
            self.ensemble_retriever.weights = weights

        self.bm25_retriever.k = top_k
        if hasattr(self.dense_retriever, 'search_kwargs'):
            self.dense_retriever.search_kwargs = {"k": top_k}

        results = self.ensemble_retriever.invoke(query)
        return [{"content": doc.page_content, "metadata": doc.metadata} for doc in results[:top_k]]


if __name__ == "__main__":
    from dotenv import load_dotenv
    load_dotenv()
    data_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data"))
    store = HybridVectorStore(data_dir)
    res = store.search("architecture")
    print(f"Found {len(res)} results.")
