# RAG from scratch

An interactive, visual guide to Retrieval-Augmented Generation (RAG) for exam preparation:
step-through animations of the whole pipeline, a chunking playground, draggable cosine-similarity
vectors, keyword vs semantic vs hybrid search, re-ranking, re-indexing, RAG evaluation (live retrieval
scorecard, faithfulness checker, RAG triad), real-life analogies and a 53-question scenario quiz.

**Live page:** https://shrijankumar1-maker.github.io/rag-from-scratch/

## Editing

The page is a single HTML file assembled from `src/`:

```sh
./build.sh                    # writes index.html and rag-visual-guide.html
node --test tests/*.test.js   # tests for chunking, similarity and search logic
```

Edit files in `src/`, never the built HTML. All sample data (the "Brightleaf" handbook) is made up.
