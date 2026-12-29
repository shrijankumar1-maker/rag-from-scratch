# RAG Visual Guide — Design (approved 2026-12-30)

## Intent
A single HTML page to teach RAG "from scratch" (theory, no maths) to two learners preparing for an exam.
Used both by the instructor live (projected, stepped) and by learners for self-study.

## Goals
- Animated, step-through visualisation of the whole RAG pipeline (indexing + query phases).
- Exam-depth theory and nuances for core topics: chunking (multiple strategies), embeddings, vectors,
  cosine similarity (visualised), vector DBs, keyword vs semantic vs hybrid search, prompt assembly.
- Creative scenario questions with explanations (reveal-on-click), plus inline checks per chapter.

## Non-goals
- Maths derivations. Advanced RAG (agentic, graph RAG, HyDE, evals frameworks) — at most a glossary mention.

## Approaches
- **Chosen:** one self-contained HTML file, vanilla JS + SVG, no dependencies, works offline.
- React/Vite app: build step, overkill. Slide deck: can't do interactive demos (drag vectors, chunk sliders).

## Design
- Sidebar chapters; animations with Prev/Next/Play + arrow keys; large projectable type.
- Chapters: 1 Why RAG · 2 Pipeline animation · 3 Chunking playground · 4 Embeddings (2D meaning map)
  · 5 Cosine similarity (drag arrows; vs dot product & Euclidean) · 6 Vector DB (storage, brute force vs ANN,
  metadata filters) · 7 Keyword vs semantic search (side-by-side, hybrid, top-k) · 8 Prompt assembly & generation
  · 9 Failure modes & tuning knobs · 10 Quiz (~30, filterable) · 11 Revision sheet & glossary.
- Output: `RAG_study/rag-visual-guide.html`, also published as a private artifact link.

## Added mid-build (user requests)
- New chapter "Better retrieval": hybrid search with RRF (stepper), re-ranking bi- vs cross-encoder (stepper), re-indexing incremental vs full (stepper).
- A real-life analogy callout in every chapter.

## Left to the builder
Visual style, exact sample corpus, question wording, animation details.
