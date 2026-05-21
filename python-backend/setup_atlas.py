"""
python-backend/setup_atlas.py
Script khởi tạo MongoDB Atlas Vector Search Index.

CÁCH CHẠY (chỉ cần chạy 1 lần khi setup lần đầu):
  cd python-backend
  python setup_atlas.py

YÊU CẦU:
  - MONGODB_URI phải có trong .env
  - Đã chạy migrate_to_mongo.js để có data trong Atlas

ATLAS VECTOR SEARCH INDEX:
  - Collection: logs_vectors
  - Index name: vector_index
  - numDimensions: 384 (all-MiniLM-L6-v2)
  - similarity: cosine
"""

import os
import sys
from dotenv import load_dotenv
load_dotenv()

def check_requirements():
    uri = os.getenv("MONGODB_URI")
    if not uri:
        print("❌ MONGODB_URI không được set trong .env")
        print("   Hãy thêm vào file .env:")
        print("   MONGODB_URI=mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/")
        sys.exit(1)
    return uri

def setup_collections(db):
    """Tạo collections và regular indexes nếu chưa có."""
    collections = db.list_collection_names()
    
    # Tạo logs_vectors collection (dành cho Vector Search)
    if "logs_vectors" not in collections:
        db.create_collection("logs_vectors")
        print("   ✅ Collection 'logs_vectors' created.")
    else:
        print("   ℹ️  Collection 'logs_vectors' already exists.")
    
    # Tạo indexes cho logs collection
    logs_col = db["logs"]
    logs_col.create_index([("projectId", 1)])
    logs_col.create_index([("timestamp", -1)])
    print("   ✅ Indexes on 'logs' collection created.")
    
    # Tạo indexes cho projects collection
    projects_col = db["projects"]
    projects_col.create_index([("id", 1)], unique=True)
    print("   ✅ Indexes on 'projects' collection created.")

def populate_vectors_collection(db):
    """
    Copy logs từ 'logs' sang 'logs_vectors' để Vector Search hoạt động.
    Mỗi document trong logs_vectors sẽ có field 'embedding' được generate bởi SentenceTransformers.
    """
    from sentence_transformers import SentenceTransformer
    
    logs_col = db["logs"]
    vectors_col = db["logs_vectors"]
    
    total_logs = logs_col.count_documents({"deletedAt": {"$exists": False}})
    already_vectorized = vectors_col.count_documents({})
    
    if already_vectorized >= total_logs:
        print(f"   ✅ All {total_logs} logs already vectorized. Skipping.")
        return
    
    print(f"   📦 Vectorizing {total_logs - already_vectorized} logs (this may take a while)...")
    
    model = SentenceTransformer("all-MiniLM-L6-v2")
    
    # Lấy IDs đã vectorize
    existing_ids = set(doc["log_id"] for doc in vectors_col.find({}, {"log_id": 1, "_id": 0}))
    
    logs_to_process = logs_col.find(
        {"deletedAt": {"$exists": False}, "content": {"$exists": True, "$ne": ""}},
        {"_id": 0}
    )
    
    batch = []
    BATCH_SIZE = 50
    count = 0
    
    for log in logs_to_process:
        if log.get("id") in existing_ids:
            continue
            
        content = log.get("content", "")
        embedding = model.encode(content, normalize_embeddings=True).tolist()
        
        batch.append({
            "log_id": log.get("id"),
            "projectId": log.get("projectId"),
            "content": content,
            "title": log.get("title", ""),
            "timestamp": log.get("timestamp"),
            "embedding": embedding
        })
        
        if len(batch) >= BATCH_SIZE:
            vectors_col.insert_many(batch)
            count += len(batch)
            batch = []
            print(f"   Progress: {count}/{total_logs - already_vectorized}", end="\r")
    
    if batch:
        vectors_col.insert_many(batch)
        count += len(batch)
    
    print(f"\n   ✅ {count} log vectors created.")

def print_atlas_index_instructions(db_name):
    """
    In hướng dẫn tạo Vector Search Index trên Atlas UI.
    Atlas API để tạo index tự động cần thêm API Key nên ta hướng dẫn thủ công.
    """
    print("\n" + "="*60)
    print("📋 BƯỚC CUỐI: Tạo Vector Search Index trên MongoDB Atlas UI")
    print("="*60)
    print("""
Bạn cần tạo thủ công Vector Search Index trên Atlas UI (1 lần):

1. Vào https://cloud.mongodb.com và đăng nhập.
2. Chọn Cluster -> Collections.
3. Chọn database: {db_name} -> Collection: logs_vectors.
4. Vào tab "Atlas Search" -> Click "Create Index".
5. Chọn "JSON Editor" và paste nội dung sau:

{{
  "name": "vector_index",
  "type": "vectorSearch",
  "fields": [
    {{
      "type": "vector",
      "path": "embedding",
      "numDimensions": 384,
      "similarity": "cosine"
    }},
    {{
      "type": "filter",
      "path": "projectId"
    }}
  ]
}}

6. Click "Create Search Index". Đợi khoảng 1-2 phút để Index build xong.
7. Done! Khởi động lại Python backend.
""".format(db_name=db_name))

def main():
    print("\n🔧 MongoDB Atlas Setup Script")
    print("━"*60)
    
    check_requirements()
    
    from pymongo import MongoClient
    uri = os.getenv("MONGODB_URI")
    db_name = os.getenv("MONGODB_DB_NAME", "research_helper")
    
    print(f"\n[1/3] Connecting to Atlas ({db_name})...")
    client = MongoClient(uri)
    db = client[db_name]
    
    try:
        client.admin.command('ping')
        print("   ✅ Connection successful.")
    except Exception as e:
        print(f"   ❌ Connection failed: {e}")
        sys.exit(1)
    
    print("\n[2/3] Setting up collections and indexes...")
    setup_collections(db)
    
    print("\n[3/3] Generating embeddings for existing logs...")
    try:
        populate_vectors_collection(db)
    except ImportError:
        print("   ⚠️  sentence-transformers not installed. Run: pip install sentence-transformers")
        print("   Skipping vectorization. You can run this script again after installing.")
    
    print_atlas_index_instructions(db_name)
    client.close()

if __name__ == "__main__":
    main()
