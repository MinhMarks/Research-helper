from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
import os

from vector_store import HybridVectorStore
from graph_rag import GraphRAG
from workflows.risk_assessment import RiskAssessmentWorkflow

load_dotenv()

app = FastAPI(title="Research Helper AI API")

# Initialize AI Services
data_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data"))
try:
    vs = HybridVectorStore(data_dir)
    gr = GraphRAG(data_dir)
    workflow = RiskAssessmentWorkflow(vs, gr)
except Exception as e:
    print(f"Error initializing AI services: {e}")
    vs, gr, workflow = None, None, None

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class RiskRequest(BaseModel):
    idea: str

class GraphRequest(BaseModel):
    query: str

class SearchRequest(BaseModel):
    query: str
    top_k: int = 5
    weight_bm25: float = 0.4
    weight_dense: float = 0.6

class SummarizeRequest(BaseModel):
    project_id: str
    project_name: str = ""

@app.post("/api/evaluate_risk")
def evaluate_risk(req: RiskRequest):
    if not workflow:
        raise HTTPException(status_code=500, detail="AI services not initialized.")
    try:
        final_state = workflow.run(req.idea)
        return {
            "status": final_state.get('status'),
            "iterations": final_state.get('iterations'),
            "analysis": final_state.get('analysis'),
            "feedback": final_state.get('feedback')
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/query_graph")
def query_graph(req: GraphRequest):
    if not gr:
        raise HTTPException(status_code=500, detail="GraphRAG not initialized.")
    try:
        graph_data = gr.query_graph(req.query, depth=1)
        nodes = [n['id'] for n in graph_data.get('nodes', [])]
        edges = [f"{e['source']} -> {e['target']} ({e.get('relation')})" for e in graph_data.get('links', [])]
        return {
            "nodes": nodes,
            "edges": edges
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/rebuild_graph")
def rebuild_graph():
    if not gr:
        raise HTTPException(status_code=500, detail="GraphRAG not initialized.")
    try:
        gr.build_graph_from_scratch()
        return {"status": "ok", "nodes": gr.graph.number_of_nodes()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/search")
def search_knowledge_base(req: SearchRequest):
    if not vs:
        raise HTTPException(status_code=500, detail="Vector Store not initialized.")
    try:
        results = vs.search(req.query, top_k=req.top_k, weights=[req.weight_bm25, req.weight_dense])
        return {"results": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/summarize_project")
def summarize_project(req: SummarizeRequest):
    """Auto-generate a structured summary for a project using Gemini."""
    try:
        from mongo_utils import get_logs_collection, get_db
        import google.generativeai as genai
        import os

        genai.configure(api_key=os.getenv("GEMINI_API_KEY"))
        model = genai.GenerativeModel('gemini-2.0-flash')

        # Load logs for this project
        logs_col = get_logs_collection()
        if logs_col is not None:
            logs = list(logs_col.find({"projectId": req.project_id, "deletedAt": {"$exists": False}}, {"_id": 0}))
        else:
            # Fallback to JSON
            import json
            data_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data"))
            with open(os.path.join(data_dir, "logs.json")) as f:
                all_logs = json.load(f).get("research_logs", [])
            logs = [l for l in all_logs if l.get("projectId") == req.project_id and not l.get("deletedAt")]

        if not logs:
            return {"summary": "No logs found for this project.", "log_count": 0}

        # Sort by timestamp, take last 50 to avoid token overflow
        logs.sort(key=lambda l: l.get("timestamp", 0))
        logs = logs[-50:]

        compiled = "\n\n---\n\n".join(
            f"[{__import__('datetime').datetime.utcfromtimestamp(l.get('timestamp', 0)/1000).strftime('%Y-%m-%d')}]\n{l.get('content', '')}"
            for l in logs
        )

        prompt = f"""You are a research assistant. Generate a structured summary of the following research logs for project '{req.project_name}'.

Include:
1. 🎯 **Objectives** - What is the project trying to achieve?
2. 🚀 **Key Breakthroughs** - What has been accomplished?
3. 🚧 **Current Blockers** - What problems are unsolved?
4. 📊 **Methods Used** - Which tools/algorithms/frameworks?
5. 🗓️ **Timeline** - Key milestones with dates.

Logs:
{compiled}

Generate the summary in Vietnamese."""

        response = model.generate_content(prompt)
        summary_text = response.text

        # Store summary back to DB
        db = get_db()
        if db is not None:
            db["project_summaries"].update_one(
                {"project_id": req.project_id},
                {"$set": {
                    "project_id": req.project_id,
                    "project_name": req.project_name,
                    "summary": summary_text,
                    "log_count": len(logs),
                    "generated_at": __import__('datetime').datetime.utcnow().isoformat()
                }},
                upsert=True
            )

        return {"summary": summary_text, "log_count": len(logs)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/summarize_project/{project_id}")
def get_project_summary(project_id: str):
    """Retrieve a previously generated project summary."""
    try:
        from mongo_utils import get_db
        db = get_db()
        if db is None:
            raise HTTPException(status_code=503, detail="MongoDB not connected")
        doc = db["project_summaries"].find_one({"project_id": project_id}, {"_id": 0})
        if not doc:
            return {"summary": None, "message": "No summary generated yet."}
        return doc
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/")
def read_root():
    return {"status": "ok", "message": "Research Helper AI Backend is running"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
