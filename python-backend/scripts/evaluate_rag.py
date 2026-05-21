import os
import sys
import json
import asyncio
from dotenv import load_dotenv

# Add parent dir to path so we can import our modules
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
from vector_store import HybridVectorStore
from google.generativeai import GenerativeModel
import google.generativeai as genai

load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))

# --- Synthetic Evaluation Dataset ---
# Trong thực tế, tập dữ liệu này nên được trích xuất từ các log thật của researcher.
EVAL_DATASET = [
    {
        "question": "What is GraphRAG and how does it differ from traditional RAG?",
        "expected_keywords": ["knowledge graph", "entities", "relationships", "traditional", "vector"]
    },
    {
        "question": "How do we handle API rate limits in Gemini?",
        "expected_keywords": ["429", "rate limit", "rolling window", "tokens"]
    }
]

async def evaluate_retrieval():
    data_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "data"))
    store = HybridVectorStore(data_dir)
    
    genai.configure(api_key=os.getenv("GEMINI_API_KEY"))
    model = GenerativeModel('gemini-2.0-flash')

    print("\n--- Starting RAG Evaluation ---")
    
    total_score = 0
    
    for item in EVAL_DATASET:
        question = item["question"]
        print(f"\nEvaluating Question: '{question}'")
        
        # 1. Retrieve Context
        results = store.search(question, top_k=3, weights=[0.5, 0.5])
        contexts = [r['content'] for r in results]
        
        if not contexts:
            print("❌ No context retrieved.")
            continue
            
        combined_context = "\n---\n".join(contexts)
        
        # 2. LLM-as-a-Judge Evaluation (Context Precision)
        prompt = f"""
        You are an impartial RAG evaluator. 
        Evaluate if the following retrieved context contains the necessary information to answer the question.
        
        Question: {question}
        
        Retrieved Context:
        {combined_context}
        
        Score the context from 0 to 10 based on how relevant and sufficient it is to answer the question.
        Return ONLY a JSON object with this exact format:
        {{"score": int, "reason": "short explanation"}}
        """
        
        try:
            response = model.generate_content(prompt)
            # Parse JSON from response
            text = response.text.strip()
            if text.startswith('```json'):
                text = text[7:-3]
            elif text.startswith('```'):
                text = text[3:-3]
                
            eval_result = json.loads(text)
            score = eval_result.get('score', 0)
            reason = eval_result.get('reason', '')
            
            total_score += score
            print(f"✅ Score: {score}/10")
            print(f"   Reason: {reason}")
            
        except Exception as e:
            print(f"⚠️ Error evaluating with LLM: {e}")

    avg_score = total_score / len(EVAL_DATASET)
    print(f"\n====================================")
    print(f"🏆 Average RAG Retrieval Score: {avg_score:.1f}/10")
    print(f"====================================")

if __name__ == "__main__":
    asyncio.run(evaluate_retrieval())
