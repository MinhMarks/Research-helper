import os
from typing import TypedDict, Annotated, List
from langgraph.graph import StateGraph, END
from agents.research_agent import ResearchAgent
from agents.critic_agent import CriticAgent

# Define the state schema
class GraphState(TypedDict):
    idea: str
    analysis: str
    feedback: str
    status: str
    iterations: int

class RiskAssessmentWorkflow:
    def __init__(self, vector_store, graph_rag):
        self.researcher = ResearchAgent(vector_store, graph_rag)
        self.critic = CriticAgent()
        
        # Build the graph
        workflow = StateGraph(GraphState)
        
        # Add nodes
        workflow.add_node("research", self.run_researcher)
        workflow.add_node("critique", self.run_critic)
        
        # Set entry point
        workflow.set_entry_point("research")
        
        # Add edges
        workflow.add_edge("research", "critique")
        
        # Add conditional edges from critique
        workflow.add_conditional_edges(
            "critique",
            self.route_next_step,
            {
                "continue": "research",
                "end": END
            }
        )
        
        # Compile
        self.app = workflow.compile()

    def run_researcher(self, state: GraphState):
        idea = state["idea"]
        feedback = state.get("feedback", "")
        
        # If there's feedback from the critic, append it to the idea/prompt
        prompt_idea = idea
        if feedback:
            prompt_idea += f"\n\nPrevious Feedback to address: {feedback}"
            
        analysis = self.researcher.process(prompt_idea)
        
        return {"analysis": analysis, "iterations": state.get("iterations", 0) + 1}

    def run_critic(self, state: GraphState):
        idea = state["idea"]
        analysis = state["analysis"]
        
        evaluation = self.critic.evaluate(idea, analysis)
        
        return {
            "status": evaluation.get("status", "ERROR"),
            "feedback": evaluation.get("feedback", "")
        }

    def route_next_step(self, state: GraphState):
        status = state.get("status")
        iterations = state.get("iterations", 0)
        
        # End if approved or if we've tried too many times (prevent infinite loop)
        if status == "APPROVED" or iterations >= 3:
            return "end"
        else:
            return "continue"

    def run(self, idea: str):
        initial_state = {
            "idea": idea,
            "analysis": "",
            "feedback": "",
            "status": "PENDING",
            "iterations": 0
        }
        
        # Run the workflow
        # In a real app we'd yield/stream the steps back to the client
        print(f"Starting Risk Assessment for: {idea}")
        
        results = []
        for output in self.app.stream(initial_state):
            for key, value in output.items():
                print(f"Finished node: {key}")
                results.append({"node": key, "state": value})
                
        # Return final state
        return results[-1]["state"] if results else {}

# For testing
if __name__ == "__main__":
    from vector_store import HybridVectorStore
    from graph_rag import GraphRAG
    
    data_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "data"))
    vs = HybridVectorStore(data_dir)
    gr = GraphRAG(data_dir)
    
    workflow = RiskAssessmentWorkflow(vs, gr)
    final = workflow.run("Implement a multi-agent system for automated literature review.")
    print("FINAL RESULT:", final)
