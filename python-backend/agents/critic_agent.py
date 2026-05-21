import json
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain.prompts import PromptTemplate

class CriticAgent:
    def __init__(self):
        self.llm = ChatGoogleGenerativeAI(model="gemini-2.0-flash", temperature=0)
        
        self.prompt = PromptTemplate.from_template(
            "You are a strict AI Critic evaluating a research proposal.\n"
            "Review the Researcher's analysis below.\n\n"
            "Original Idea: {idea}\n\n"
            "Researcher Analysis: {analysis}\n\n"
            "Evaluate two metrics:\n"
            "1. Novelty Risk: Does the analysis show this idea is too similar to existing work?\n"
            "2. Feasibility Risk: Does the analysis confirm we have the tools/logs to execute this?\n\n"
            "Provide a score from 1-10 for both risks (10 = highest risk). If total risk > 12, the status is 'REJECTED'. Otherwise 'APPROVED'.\n"
            "Return ONLY JSON in this format: {{\"novelty_risk\": 8, \"feasibility_risk\": 5, \"status\": \"REJECTED\", \"feedback\": \"...\"}}"
        )

    def evaluate(self, idea: str, analysis: str) -> dict:
        print("[Critic] Evaluating analysis...")
        try:
            response = self.llm.invoke(self.prompt.format(idea=idea, analysis=analysis))
            content = response.content.strip()
            if content.startswith("```json"):
                content = content[7:-3].strip()
            elif content.startswith("```"):
                content = content[3:-3].strip()
            
            result = json.loads(content)
            print(f"[Critic] Status: {result.get('status')}")
            return result
        except Exception as e:
            print(f"[Critic] Error: {e}")
            return {"status": "ERROR", "feedback": str(e)}
