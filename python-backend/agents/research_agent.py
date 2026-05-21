import os
from typing import Dict, Any, List
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain.prompts import PromptTemplate

class ResearchAgent:
    def __init__(self, vector_store, graph_rag):
        self.vector_store = vector_store
        self.graph_rag = graph_rag
        self.llm = ChatGoogleGenerativeAI(model="gemini-2.0-flash", temperature=0.2)
        
        self.prompt = PromptTemplate.from_template(
            "You are an expert AI Researcher.\n"
            "Your task is to analyze a new research idea based on the existing Knowledge Graph and Research Logs.\n\n"
            "Research Idea: {idea}\n\n"
            "--- Knowledge Graph Context ---\n{graph_context}\n\n"
            "--- Vector Search Context ---\n{vector_context}\n\n"
            "Write a comprehensive summary of how this idea relates to previous work, what components we already have, and potential starting points. "
            "Be precise and cite the context provided."
        )

    def process(self, idea: str) -> str:
        print(f"[Researcher] Analyzing idea: {idea}")
        
        # 1. Query GraphRAG
        graph_data = self.graph_rag.query_graph(idea, depth=2)
        # Simplify graph data for LLM
        graph_summary = "Nodes: " + ", ".join([n['id'] for n in graph_data.get('nodes', [])]) + "\n"
        graph_summary += "Links: " + ", ".join([f"{l['source']} -> {l['target']} ({l.get('relation')})" for l in graph_data.get('links', [])])
        
        # 2. Query Vector Store
        vector_data = self.vector_store.search(idea, top_k=3)
        vector_summary = "\n\n".join([f"Log {d['metadata']['id']}: {d['content']}" for d in vector_data])
        
        # 3. Generate Analysis
        response = self.llm.invoke(self.prompt.format(
            idea=idea,
            graph_context=graph_summary,
            vector_context=vector_summary
        ))
        
        return response.content
