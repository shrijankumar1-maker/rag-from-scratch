# RAG Visual Guide Implementation Plan

> Executed natively in this session (user said "yes, start building").

**Goal:** Single offline HTML page teaching RAG with step-through animations, interactive demos, theory and a quiz.
**Architecture:** Source split into `src/` parts (CSS/head, body HTML, pure logic `core.js`, data, UI), concatenated by `build.sh`
into `rag-visual-guide.html` (readable, not minified). Pure logic is unit-tested in Node.
**Tech stack:** HTML, CSS, vanilla JS, inline SVG; `node --test` for logic; headless Chrome for a render/error check.
**Spec:** `docs/2026-12-30-rag-visual-guide-design.md`

## Global constraints
- No maths derivations; intuition only. No external runtime dependencies (Google font optional, with fallbacks).
- Works at 400px wide, ~700px beside a chat, and projected; light + dark themes.
- Prev/Next/Play + left/right arrow keys on every step-through animation.

## Review focus
1. Chunk overlap ≥ chunk size must not loop forever (step clamps to ≥ 1).
2. Free-typed search query with no known words: semantic scores all 0, no NaN, lists still render.
3. Cosine of a zero-length vector (dragged to origin): show 0 / "undefined", never NaN.
4. Arrow keys while typing in an input must not change animation steps.
5. localStorage unavailable: quiz still works.

### Task 1: core logic (`src/core.js`, `tests/core.test.js`)
`chunkFixed(doc,size,overlap)`, `chunkSentences(doc,n)`, `chunkParagraphs(doc)`, `chunkRecursive(doc,size)`,
`chunkStructure(doc)`, `chunkSemantic(doc,threshold)` → `[{s,e}]` ranges; `embed(text)` toy concept vector;
`cosine(a,b)`, `dot`, `euclid`; `bm25(query, docs)` → `[{score, hits}]`; `semanticScores`, `hybrid(kw,sem,alpha)`.
Tests: ranges in bounds & cover doc; overlap clamp; "sick days" query ranks medical chunk first semantically;
"Form HR-27" ranks expenses chunk first by keyword; zero vector cosine = 0.

### Task 2: page shell, CSS, chapter HTML (`src/head.html`, `src/body*.html`)
### Task 3: data (`src/data.js`): corpus, quiz bank (~30), glossary
### Task 4: visualisations (`src/ui.js`): stepper, pipeline, chunking playground, embedding map, cosine drag,
IVF vs brute force, keyword/semantic/hybrid search, prompt budget, quiz, glossary filter
### Task 5: build, headless-Chrome check (no JS errors, screenshots), publish artifact
