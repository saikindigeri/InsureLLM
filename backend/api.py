import sys
from pathlib import Path
sys.path.append(str(Path(__file__).parent))

import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import traceback
from pydantic import BaseModel

from pro_implementation.answer import answer_question
from evaluation.test import load_tests
from evaluation.eval import evaluate_retrieval, evaluate_answer

import os

app = FastAPI(title="RAG Backend API")

# Allow the frontend URL specified in the environment, or default to localhost
frontend_url = os.environ.get("FRONTEND_URL", "http://localhost:3000")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend_url],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ChatRequest(BaseModel):
    question: str
    history: list[dict] = []

class ChatResponse(BaseModel):
    answer: str
    sources: list[dict]

class EvaluationRequest(BaseModel):
    test_id: int

class EvaluationResponse(BaseModel):
    question: str
    reference_answer: str
    generated_answer: str
    sources: list[dict]
    metrics: dict
    feedback: str

@app.post("/chat", response_model=ChatResponse)
def chat_endpoint(req: ChatRequest):
    try:
        answer, chunks = answer_question(req.question, req.history)
        sources = [
            {"source": chunk.metadata.get("source", "unknown"), "content": chunk.page_content}
            for chunk in chunks
        ]
        return ChatResponse(answer=answer, sources=sources)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/evaluate", response_model=EvaluationResponse)
def evaluate_endpoint(req: EvaluationRequest):
    try:
        tests = load_tests()
        if req.test_id < 0 or req.test_id >= len(tests):
            raise HTTPException(status_code=404, detail="Test not found")
        
        test = tests[req.test_id]
        
        retrieval_result = evaluate_retrieval(test)
        answer_result, generated_answer, retrieved_docs, response_time = evaluate_answer(test)
        
        sources = [
            {"source": chunk.metadata.get("source", "unknown"), "content": chunk.page_content}
            for chunk in retrieved_docs
        ]
        
        metrics = {
            "mrr": retrieval_result.mrr,
            "ndcg": retrieval_result.ndcg,
            "keyword_coverage": retrieval_result.keyword_coverage,
            "accuracy": answer_result.accuracy,
            "completeness": answer_result.completeness,
            "relevance": answer_result.relevance,
            "response_time": response_time,
        }
        
        return EvaluationResponse(
            question=test.question,
            reference_answer=test.reference_answer,
            generated_answer=generated_answer,
            sources=sources,
            metrics=metrics,
            feedback=answer_result.feedback
        )
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
