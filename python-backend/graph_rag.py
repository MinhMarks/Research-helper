import json
import os
import networkx as nx
from typing import List, Dict, Any
import google.generativeai as genai
from dotenv import load_dotenv
from langsmith import traceable

# Đảm bảo luôn lấy biến môi trường từ file .env ở thư mục gốc
load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))

class GraphRAG:
    def __init__(self, data_dir: str):
        self.data_dir = data_dir
        self.graph = nx.Graph()
        self.logs_file = os.path.join(data_dir, "logs.json")
        self.projects_file = os.path.join(data_dir, "projects.json")
        self.graph_file = os.path.join(data_dir, "knowledge_graph.json")
        genai.configure(api_key=os.getenv("GEMINI_API_KEY"))
        self.model = genai.GenerativeModel('gemini-2.5-flash')
        self.load_graph()

    @traceable(name="GraphRAG.load_graph")
    def load_graph(self):
        try:
            from mongo_utils import get_graph_collection
            col = get_graph_collection()
            if col is not None:
                doc = col.find_one({"_id": "knowledge_graph"})
                if doc and "data" in doc:
                    self.graph = nx.node_link_graph(doc["data"])
                    print("[GraphRAG] Loaded graph from MongoDB.")
                    return
        except Exception as e:
            print(f"[GraphRAG] Error loading from MongoDB: {e}")

        if os.path.exists(self.graph_file):
            try:
                with open(self.graph_file, 'r', encoding='utf-8') as f:
                    data = json.load(f)
                    self.graph = nx.node_link_graph(data)
                    print("[GraphRAG] Loaded graph from JSON.")
            except Exception as e:
                print(f"Error loading graph: {e}")
                self.build_graph_from_scratch()
        else:
            self.build_graph_from_scratch()

    @traceable(name="GraphRAG.save_graph")
    def save_graph(self):
        data = nx.node_link_data(self.graph)
        
        try:
            from mongo_utils import get_graph_collection
            col = get_graph_collection()
            if col is not None:
                col.update_one({"_id": "knowledge_graph"}, {"$set": {"data": data}}, upsert=True)
                print("[GraphRAG] Saved graph to MongoDB.")
        except Exception as e:
            print(f"[GraphRAG] Error saving to MongoDB: {e}")

        with open(self.graph_file, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)

    @traceable(name="GraphRAG.extract_entities_from_text")
    def extract_entities_from_text(self, text: str) -> List[Dict]:
        prompt = (
            "Extract entities (Authors, Concepts, Methods, Datasets, Issues) and their relationships from the following text.\n"
            "Return ONLY a JSON array of objects with keys: source (entity name), type_source (entity type), target (entity name), type_target (entity type), relationship (describe the link).\n\n"
            f"Text: {text}"
        )
        try:
            response = self.model.generate_content(prompt)
            content = response.text.strip()
            if content.startswith("```json"):
                content = content[7:-3].strip()
            elif content.startswith("```"):
                content = content[3:-3].strip()
            return json.loads(content)
        except Exception as e:
            print(f"Extraction error: {e}")
            return []

    def _load_logs(self) -> list:
        """Dual-mode: Đọc logs từ MongoDB nếu có, nếu không dùng JSON."""
        import os
        mongo_uri = os.getenv("MONGODB_URI")
        if mongo_uri:
            try:
                from mongo_utils import get_logs_collection
                col = get_logs_collection()
                if col is not None:
                    logs = list(col.find({"deletedAt": {"$exists": False}}, {"_id": 0}))
                    print(f"[GraphRAG] Loaded {len(logs)} logs from MongoDB.")
                    return logs
            except Exception as e:
                print(f"[GraphRAG] MongoDB load error: {e}. Falling back to JSON.")

        # JSON fallback
        if not os.path.exists(self.logs_file):
            return []
        with open(self.logs_file, 'r', encoding='utf-8') as f:
            data = json.load(f)
        logs = [l for l in data.get("research_logs", []) if not l.get("deletedAt")]
        print(f"[GraphRAG] Loaded {len(logs)} logs from JSON.")
        return logs

    @traceable(name="GraphRAG.build_graph_from_scratch")
    def build_graph_from_scratch(self):
        print("Building Knowledge Graph from logs...")
        logs = self._load_logs()
        if not logs:
            print("No logs found.")
            return

        # To avoid massive API bills during testing, we'll only process the first 5 logs
        for log in logs[:5]:
            log_id = log.get("id")
            content = log.get("content", "")
            if not content: continue
            
            # Add log as a node
            self.graph.add_node(log_id, type="Log", content=content[:100] + "...")
            
            # Extract entities
            entities = self.extract_entities_from_text(content)
            for rel in entities:
                src = rel.get("source")
                tgt = rel.get("target")
                rel_type = rel.get("relationship", "related_to")
                
                if src and tgt:
                    self.graph.add_node(src, type=rel.get("type_source", "Concept"))
                    self.graph.add_node(tgt, type=rel.get("type_target", "Concept"))
                    self.graph.add_edge(src, tgt, relation=rel_type)
                    # Link back to the log
                    self.graph.add_edge(log_id, src, relation="mentions")
                    self.graph.add_edge(log_id, tgt, relation="mentions")
                    
        self.save_graph()
        print(f"Graph built with {self.graph.number_of_nodes()} nodes and {self.graph.number_of_edges()} edges.")


    @traceable(name="GraphRAG.query_graph")
    def query_graph(self, query: str, depth: int = 1) -> Dict:
        keywords = query.lower().split()
        relevant_nodes = set()
        for node, data in self.graph.nodes(data=True):
            if any(k in str(node).lower() for k in keywords):
                relevant_nodes.add(node)
        
        subgraph_nodes = set(relevant_nodes)
        for _ in range(depth):
            neighbors = set()
            for n in subgraph_nodes:
                neighbors.update(self.graph.neighbors(n))
            subgraph_nodes.update(neighbors)
            
        subgraph = self.graph.subgraph(subgraph_nodes)
        return nx.node_link_data(subgraph)

if __name__ == "__main__":
    import sys
    from dotenv import load_dotenv
    load_dotenv()
    
    data_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data"))
    grag = GraphRAG(data_dir)
    print("Graph initialized successfully.")
