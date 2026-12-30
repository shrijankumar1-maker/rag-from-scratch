# RAG from scratch

An interactive, visual study guide for exam preparation, in three tabs. Every tab has real-life
analogies, step-through animations, theory, a scenario quiz with explanations, a revision sheet and a glossary.

- **RAG from scratch:** the whole pipeline, a chunking playground, draggable cosine-similarity vectors,
  vector databases, keyword vs semantic vs hybrid search, re-ranking, re-indexing and RAG evaluation (53 questions).
- **Agents & tool calling:** workflow vs agent, tool calling, the agent loop (ReAct), LangChain and
  LangGraph, multi-agent patterns, MCP and guardrails (24 questions).
- **Evaluating LLM output:** fixed test sets and regressions, metrics from exact match to LLM-as-judge,
  RAGAS-style metrics, faithfulness claim checking and the evaluation loop (24 questions).

Links to a section open its tab, for example `#ag-mcp` or `#ev-ragas`.

**Live page:** https://shrijankumar1-maker.github.io/rag-from-scratch/

## Editing

The page is a single HTML file assembled from `src/`:

```sh
./build.sh                    # writes index.html and rag-visual-guide.html
node --test tests/*.test.js   # tests for chunking, similarity, search and evaluation logic
```

Edit files in `src/`, never the built HTML. All sample data (the "Brightleaf" handbook) is made up.
