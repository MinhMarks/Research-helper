# GraphRAG System Architecture

## Overview
The Graph Retrieval-Augmented Generation (GraphRAG) system addresses the limitations of standard semantic search (Vector DBs) by constructing a Knowledge Graph from research logs and papers. This allows the LLM to understand not just similarity, but relationships (e.g., "Method A" -> *solves* -> "Issue B").

## Architecture Components

1. **Entity & Relationship Extraction (`graph_rag.py`)**:
   - Uses `langchain` and `ChatGoogleGenerativeAI` to parse unstructured logs.
   - Extracts Entities (Concepts, Authors, Datasets) and Links (e.g., uses, related_to, solves).
   
2. **Graph Storage (`NetworkX`)**:
   - The graph is stored in-memory using Python's `NetworkX` library.
   - For persistence, it is serialized to `knowledge_graph.json`. This avoids the heavy overhead of a dedicated Neo4j instance during the MVP phase.

3. **Hybrid Search Integration (`vector_store.py`)**:
   - The system utilizes an `EnsembleRetriever`.
   - **Dense Vectors (FAISS)**: Uses `HuggingFaceEmbeddings` (all-MiniLM-L6-v2) for semantic meaning.
   - **Sparse Vectors (BM25)**: Ensures exact keyword matches (e.g., acronyms) are not missed.
   - Hybrid Weighting: 40% BM25, 60% FAISS.

## Data Flow
1. User adds a new log -> Log is embedded and added to FAISS.
2. Background task runs `extract_entities_from_text` -> Updates `knowledge_graph.json`.
3. User queries -> System searches both the Graph (extracting subgraphs) and the Hybrid Vector Store -> Provides comprehensive context to the LLM.

## Interview Talking Points
- **Why GraphRAG over standard RAG?** "Standard RAG struggles with multi-hop reasoning. By extracting a graph, we can trace relationships across multiple papers that don't share identical keywords."
- **Why Hybrid Search?** "Semantic search is great for meaning, but terrible for specific IDs or niche acronyms. Combining BM25 and FAISS gives us the best of both worlds."
