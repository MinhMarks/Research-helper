import os
import asyncio
from mcp.server import Server
from mcp.server.stdio import stdio_server
from mcp.types import Tool, TextContent
from vector_store import HybridVectorStore
from graph_rag import GraphRAG
from workflows.risk_assessment import RiskAssessmentWorkflow

# Initialize MCP Server
app = Server("research-helper-mcp")

# Initialize AI Services
data_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data"))
try:
    vs = HybridVectorStore(data_dir)
    gr = GraphRAG(data_dir)
    workflow = RiskAssessmentWorkflow(vs, gr)
except Exception as e:
    print(f"Error initializing AI services: {e}")
    vs, gr, workflow = None, None, None

@app.list_tools()
async def list_tools() -> list[Tool]:
    return [
        Tool(
            name="evaluate_project_risk",
            description="Uses a Multi-Agent system (LangGraph) to evaluate the Novelty Risk and Feasibility Risk of a research idea based on the Knowledge Graph.",
            inputSchema={
                "type": "object",
                "properties": {
                    "idea": {
                        "type": "string",
                        "description": "The research idea or project proposal to evaluate."
                    }
                },
                "required": ["idea"]
            }
        ),
        Tool(
            name="query_knowledge_graph",
            description="Queries the extracted GraphRAG knowledge graph for entities and relationships.",
            inputSchema={
                "type": "object",
                "properties": {
                    "query": {
                        "type": "string",
                        "description": "Keywords to search in the knowledge graph (e.g., 'Transformer', 'CORS')."
                    }
                },
                "required": ["query"]
            }
        )
    ]

@app.call_tool()
async def call_tool(name: str, arguments: dict) -> list[TextContent]:
    if not vs or not gr or not workflow:
        return [TextContent(type="text", text="Error: AI Services not initialized properly. Check API keys and data directory.")]
        
    if name == "evaluate_project_risk":
        idea = arguments.get("idea")
        if not idea:
            return [TextContent(type="text", text="Error: Missing 'idea' parameter.")]
            
        try:
            # Run the LangGraph workflow
            final_state = workflow.run(idea)
            
            result_str = (
                f"--- Risk Assessment Results ---\n"
                f"Status: {final_state.get('status')}\n"
                f"Iterations Taken: {final_state.get('iterations')}\n\n"
                f"Analysis:\n{final_state.get('analysis')}\n\n"
                f"Critic Feedback:\n{final_state.get('feedback')}"
            )
            return [TextContent(type="text", text=result_str)]
        except Exception as e:
            return [TextContent(type="text", text=f"Error running risk assessment: {e}")]
            
    elif name == "query_knowledge_graph":
        query = arguments.get("query")
        if not query:
            return [TextContent(type="text", text="Error: Missing 'query' parameter.")]
            
        try:
            graph_data = gr.query_graph(query, depth=1)
            nodes = [n['id'] for n in graph_data.get('nodes', [])]
            edges = [f"{e['source']} -> {e['target']} ({e.get('relation')})" for e in graph_data.get('links', [])]
            
            result_str = (
                f"--- Knowledge Graph Search: {query} ---\n"
                f"Nodes found ({len(nodes)}): {', '.join(nodes)}\n\n"
                f"Relationships ({len(edges)}):\n" + "\n".join(edges)
            )
            return [TextContent(type="text", text=result_str)]
        except Exception as e:
            return [TextContent(type="text", text=f"Error querying knowledge graph: {e}")]
            
    else:
        return [TextContent(type="text", text=f"Error: Unknown tool '{name}'")]

async def main():
    print("Starting MCP Server over STDIO...")
    async with stdio_server() as (read_stream, write_stream):
        await app.run(read_stream, write_stream, app.create_initialization_options())

if __name__ == "__main__":
    from dotenv import load_dotenv
    load_dotenv()
    asyncio.run(main())
