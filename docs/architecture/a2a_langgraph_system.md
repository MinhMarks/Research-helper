# Agent-to-Agent (A2A) LangGraph Architecture

## Overview
To fulfill complex domain requirements (such as Risk Assessment in FinTech or Feasibility in Research), we utilize a Multi-Agent system powered by `LangGraph`. Instead of a single LLM call, two distinct agents debate and refine ideas.

## The Agents

1. **Researcher Agent (`research_agent.py`)**:
   - **Role**: Data Gatherer & Synthesizer.
   - **Capabilities**: Has direct access to `GraphRAG` and `HybridVectorStore`.
   - **Behavior**: Given an idea, it pulls context from the database and drafts a comprehensive analysis.

2. **Critic Agent (`critic_agent.py`)**:
   - **Role**: Risk Assessor & Reviewer.
   - **Capabilities**: Prompted strictly to look for flaws.
   - **Behavior**: Evaluates the Researcher's analysis on two metrics:
     - `Novelty Risk`: Is this idea already done?
     - `Feasibility Risk`: Do we have the tools/data to do this?
   - Returns a structured JSON score. If the score is too high, it Rejects the idea and provides feedback.

## The State Machine (`risk_assessment.py`)
`LangGraph` manages the workflow via a State Machine (Graph):

1. **State Definition**:
   ```python
   class GraphState(TypedDict):
       idea: str
       analysis: str
       feedback: str
       status: str
       iterations: int
   ```
2. **Cyclic Flow**:
   - `[Start]` -> `[Researcher Node]` -> `[Critic Node]`.
   - At `[Critic Node]`, a conditional edge checks the `status`.
   - If `REJECTED` and iterations < 3 -> Route back to `[Researcher Node]` (passing the feedback).
   - If `APPROVED` or iterations >= 3 -> Route to `[End]`.

## Interview Talking Points
- **Why LangGraph over LangChain Agents?** "Standard ReAct agents are unpredictable. LangGraph allows us to define rigid, cyclic state machines, ensuring the Critic always has the final say before outputting to the user."
- **Handling Infinite Loops**: "We maintain an `iterations` counter in the GraphState to forcibly exit the loop if the agents cannot reach a consensus, preventing infinite API costs."
