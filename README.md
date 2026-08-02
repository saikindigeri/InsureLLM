# InsureLLM: Evaluated RAG Pipeline

A production-ready Retrieval-Augmented Generation (RAG) pipeline built to demonstrate robust evaluation, modular architecture, and modern UX. 

Unlike basic RAG prototypes, this repository focuses on **quantifiable evaluation** (LLM-as-a-judge), model-agnostic routing, and a clean, responsive client interface. It serves as a blueprint for building reliable, enterprise-grade LLM applications.

## Key Features

- **LLM-as-a-Judge Evaluation Suite**: Automated testing pipeline measuring retrieval metrics (MRR, nDCG) and generation quality (Accuracy, Completeness, Relevance) using reference datasets.
- **Model-Agnostic Backend**: Utilizes LiteLLM to seamlessly route requests across OpenAI, Anthropic, or open-source local models without rewriting application logic.
- **Modern Minimalist Frontend**: A Next.js (React) client featuring ChatGPT-style local session management, inline source citations, and a clean, accessible design system built with TailwindCSS.
- **Local Vector Search**: Uses ChromaDB for fast, local embedding storage and semantic retrieval, entirely decoupled from the generation layer.

## Architecture

The project is split into two distinct services:

1. **`backend/` (FastAPI / Python)**
   - **`api.py`**: REST API exposing `/chat` and `/evaluate` endpoints.
   - **`ingest.py`**: Document parsing, chunking, and ChromaDB vectorization pipeline.
   - **`evaluator.py`**: Gradio-based visual dashboard for running and graphing evaluation metrics.
   - **`evaluation/`**: The core testing suite that runs queries against the RAG system and uses an LLM to grade the output against a `tests.jsonl` golden dataset.

2. **`frontend/` (Next.js / TypeScript)**
   - Handles local state for multiple chat sessions.
   - Parses and renders expandable markdown sources directly in the chat flow so users can verify LLM claims.

## Quickstart

### Prerequisites
- Node.js (v18+)
- Python 3.10+
- `uv` (Fast Python package manager)

### 1. Start the Backend
Navigate to the backend directory, install dependencies, and start the FastAPI server:
```bash
cd backend
uv sync
# Ensure you have your LLM API keys configured (e.g., OPENAI_API_KEY) in a .env file
uv run api.py
```
*The API will be available at `http://localhost:8000`.*

### 2. Start the Frontend
In a new terminal, navigate to the frontend directory and start the Next.js dev server:
```bash
cd frontend
npm install
npm run dev
```
*The client will be available at `http://localhost:3000`.*

### 3. Run the Evaluation Dashboard
To visualize how the RAG system performs against the benchmark dataset, you can spin up the standalone Gradio dashboard:
```bash
cd backend
uv run evaluator.py
```

## Why this matters (for Engineering Managers)

When building LLM applications, the prototype is easy, but production is hard. This project demonstrates the transition from a simple LangChain script to a robust system by implementing:
- **Separation of Concerns**: Decoupled ingestion, retrieval, evaluation, and serving layers.
- **Evidenced Generation**: Exposing exact retrieved chunks to the end-user for trust and verification.
- **Continuous Evaluation**: Building an automated grading pipeline (MRR/nDCG) to ensure that future changes to chunking strategies or embedding models don't silently degrade response quality.
