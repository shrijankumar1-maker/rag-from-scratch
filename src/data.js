// Teaching content rendered by ui.js: quiz, glossary, map points, captions.
const Data = (() => {
  const TOPICS = { why: 'Why RAG', pipeline: 'Pipeline', chunking: 'Chunking', embeddings: 'Embeddings', similarity: 'Similarity',
    vectordb: 'Vector DB', search: 'Search', better: 'Hybrid, re-rank, re-index', prompt: 'Prompt', eval: 'Failures', evaluation: 'Evaluation' };

  // Each item: [topic, question, correct option, [three wrong options], explanation].
  // Wrong options are near-misses: a neighbouring concept, one flipped detail, or a typical slip.
  // POS places the correct option (A–D) so answers are balanced (A13 B13 C14 D13) with no pattern.
  const RAW = [
    ['why', 'A support bot confidently quotes a 60-day refund policy the company has never had. Its retriever returned no relevant chunks. What best describes the failure?', 'Hallucination from missing context', ['A knowledge cutoff in the base model', 'Lost in the middle of a long prompt', 'A stale index serving an old policy'], 'Nothing relevant was retrieved and the model invented a plausible policy: a hallucination. A stale index would quote a policy that once existed; lost in the middle needs the right chunk to be present; a knowledge cutoff explains missing recent facts, not an invented one.'],
    ['why', 'Policies change weekly, and lawyers need answers that point to the exact source paragraph. Which design is the best fit?', 'RAG that cites the chunks it retrieved', ['Weekly fine-tuning on the new policies', 'A long-context model fed every policy', 'Fine-tuning on policies tagged by source'], 'RAG reflects a change as soon as the document is re-indexed and can point to the chunk it used. Fine-tuning lags behind and answers from memory, even with source tags. Feeding every policy into one huge prompt is costly, slow and prone to missing the key paragraph.'],
    ['why', 'After adding RAG, a model correctly answers about a document published after its knowledge cutoff. What made this possible?', 'Its prompt now contained the new document’s text', ['Its weights were updated during indexing', 'The embedding model taught it the new facts', 'Its parametric memory was refreshed by retrieval'], 'RAG never changes weights or parametric memory. Retrieval puts the relevant text into the prompt (non-parametric memory). The embedding model only produces vectors for search; it teaches the LLM nothing.'],
    ['why', 'Which requirement is better solved by fine-tuning than by RAG?', 'Replies must always follow a strict JSON schema', ['Answers must reflect policy changes within an hour', 'Every answer must cite its exact source paragraph', 'Answers must use a private wiki updated daily'], 'Fine-tuning shapes behaviour such as output format and tone. Fast updates, citations and private, changing data are knowledge problems, which RAG handles.'],
    ['pipeline', 'Which of these runs for every user question, not just at indexing time?', 'Embedding the new query', ['Chunking the documents', 'Embedding the chunks', 'Building the vector index'], 'Per question, only the question is embedded, then search, augment and generate. Chunking, embedding chunks and building the index happen ahead of time, and again only for changed documents.'],
    ['pipeline', 'What is the correct order of the indexing phase?', 'Load → chunk → embed → store', ['Chunk → load → embed → store', 'Load → embed → chunk → store', 'Load → chunk → store → embed'], 'You need the text before you can cut it, the pieces before you can embed them, and the vectors before you can store them. Storing before embedding would leave nothing to search by.'],
    ['pipeline', 'Your team swaps the LLM for a newer one but keeps the same embedding model. What must be redone?', 'Nothing; the stored vectors stay valid', ['Re-embed every chunk with the new LLM', 'Re-chunk the documents for the new LLM', 'Rebuild the index, then re-embed queries'], 'The LLM and the embedding model are separate models. Stored vectors depend only on the embedding model, so swapping the LLM leaves the index valid. The LLM never embeds chunks.'],
    ['chunking', 'The only chunk retrieved is: “It must be approved by your manager.” Which change fixes the root cause?', 'Bigger chunks or a section-title prefix', ['Smaller chunks, one exact idea in each', 'A higher similarity threshold on search', 'Switching from cosine to dot product'], 'The chunk lost its context: nothing says what “it” is. Bigger chunks, or prefixing each chunk with its section title, restore it. Smaller chunks make it worse, and a threshold or metric change cannot add missing context.'],
    ['chunking', 'An entire 40-page manual is stored as one chunk. What is the most likely retrieval behaviour?', 'Vague matches for many questions', ['Precise matches, since all facts are present', 'An error, as the text exceeds the limit', 'Good recall but slightly slower search'], 'One vector averages dozens of topics, so it matches many questions weakly and none strongly. The facts are in the text but not distinguishable in the vector. Text beyond the input limit is cut off rather than rejected, so later pages are not represented at all.'],
    ['chunking', 'Fixed-size chunking uses a size of 500 and an overlap of 100 characters. At which character does the third chunk start?', '800', ['1000', '900', '600'], 'Each chunk starts (size − overlap) = 400 characters after the previous one: 0, 400, 800. 1000 ignores the overlap; 900 adds 500 to the second start.'],
    ['chunking', 'Which strategy tries paragraph breaks first, then line breaks, then sentences, then words, until every piece fits the size limit?', 'Recursive splitting', ['Semantic chunking', 'Structure-based chunking', 'Sentence chunking'], 'Recursive splitting falls back to finer separators only when a piece is still too big. Structure-based chunking splits at headings regardless of size; semantic chunking cuts where meaning shifts.'],
    ['chunking', 'A meeting transcript has no headings and drifts between topics. Which strategy best keeps each chunk on a single topic?', 'Semantic chunking', ['Structure-based chunking', 'Recursive splitting', 'Sentence chunking'], 'Semantic chunking cuts where similarity between neighbouring sentences drops, which is exactly a topic change. Structure-based chunking needs headings; recursive and sentence-based splitting cap size but ignore topic changes.'],
    ['chunking', 'What is the main downside of a large chunk overlap, such as 50%?', 'Near-duplicates crowd the top-k', ['More sentences are cut at chunk borders', 'Fewer chunks, so recall drops', 'Cosine scores become much less reliable'], 'Overlap repeats text, so neighbouring chunks are near-copies that can fill the top-k and waste prompt space, while storage and embedding cost grow. Overlap reduces broken ideas, creates more chunks, and does not affect cosine.'],
    ['chunking', 'A Markdown policy has clear headings. Each chunk should be one full section, with the heading kept for citations. Which strategy fits?', 'Structure-based chunking', ['Recursive splitting on blank lines', 'Semantic chunking by topic shift', 'Paragraph-based chunking'], 'Only structure-based chunking splits exactly at headings and keeps the heading as metadata. Recursive and paragraph splitting can break a section apart; semantic chunking ignores the headings.'],
    ['embeddings', 'Which statement about text embeddings is true?', 'Similar meanings end up as nearby vectors', ['Each dimension stands for one named topic', 'Longer texts get vectors with more numbers', 'Synonyms always get identical vectors'], 'Similar meanings land close together. Dimensions have no human names, every text gets the same number of dimensions, and synonyms are close, not identical, since context shapes each vector.'],
    ['embeddings', 'Documents were embedded with model A and questions with model B. Both output 768 numbers. What happens to search?', 'Similarity scores become unreliable', ['Works, since dimensions match', 'Works after normalising both sets', 'Works if the dot product replaces cosine'], 'Equal size does not mean a compatible meaning space; each model arranges meaning differently. Normalising or changing the metric cannot fix that. Use one model for both, or re-embed everything.'],
    ['embeddings', 'A 3-word query and a 300-word chunk are embedded with the same 384-dimension model. What do you get?', 'Two 384-number vectors', ['384 numbers for the query, more for the chunk', 'One vector per word, 303 vectors in all', 'One 384-number vector per sentence'], 'An embedding model outputs a fixed number of dimensions for any input up to its limit. One vector per sentence would only happen if you chunked by sentence.'],
    ['embeddings', 'Which description fits a sparse vector?', 'Vocabulary-sized, almost all zeros', ['A few hundred numbers, nearly all non-zero', 'Normalised to length 1 before search', 'Compressed with product quantisation'], 'Keyword methods (TF-IDF, BM25) produce sparse vectors: one slot per vocabulary word, mostly zero. A few hundred non-zero numbers describes a dense embedding; normalisation and quantisation are operations on vectors, not what makes them sparse.'],
    ['embeddings', 'A good embedding model embeds “I deposited cash at the bank” and “we fished from the river bank”. What happens to the meaning of “bank”?', 'It differs, shaped by nearby words', ['It is identical, as the word is identical', 'It is merged into one shared meaning', 'It is dropped as a very common word'], 'Modern embedding models are contextual: the surrounding words shape meaning, so the two sentences land in different regions.'],
    ['similarity', 'Two vectors point in exactly the same direction; one is three times longer. Which pair of results is right?', 'Cosine 1, Euclidean large', ['Cosine 1, Euclidean zero', 'Cosine 0.33, Euclidean large', 'Cosine 3, Euclidean distance zero'], 'The angle is 0°, so cosine is 1 whatever the lengths, and it can never exceed 1. The tips are far apart, so Euclidean distance is large: it only reaches zero when the vectors are identical.'],
    ['similarity', 'Two text embeddings have a cosine similarity of 0. What does that mean?', 'Unrelated: the arrows are at 90°', ['Opposite: the arrows are at 180°', 'Identical: the arrows overlap', 'Unrelated: the arrows are at 0°'], 'A cosine of 0 means perpendicular arrows, no shared direction. 180° gives −1 (opposite); 0° gives 1 (same direction).'],
    ['similarity', 'A vector database returns cosine distances: chunk A 0.08, chunk B 0.41. Which statement is right?', 'A is closer; its similarity is 0.92', ['B is closer; its similarity is 0.41', 'A is closer; its similarity is 0.08', 'B is closer; its similarity is 0.59'], 'Distance = 1 − similarity, so lower distance is closer. A’s similarity is 1 − 0.08 = 0.92; B’s is 0.59.'],
    ['similarity', 'All stored and query vectors are normalised to length 1. Which statement is true?', 'Dot product equals cosine similarity', ['Euclidean distance gives a different ranking', 'Dot product equals Euclidean distance', 'Cosine similarity becomes 1 for all pairs'], 'For unit-length vectors, dot product equals cosine, and Euclidean distance gives the same ranking. Similarities still vary between pairs.'],
    ['vectordb', 'Why do large systems use ANN indexes instead of exact (flat) search?', 'Big speed gains, small loss in recall', ['Higher recall at the cost of extra memory', 'Exact results with less memory than flat search', 'Faster search with no loss in recall'], 'ANN indexes check a small fraction of vectors, so they are far faster but occasionally miss a true neighbour. Exact search already has perfect recall; HNSW uses extra memory for its links.'],
    ['vectordb', 'In an IVF index you raise nprobe (clusters searched) from 1 to 8. What is the effect?', 'Slower search, higher recall', ['Faster search, lower recall', 'Faster search, higher recall', 'Slower search, lower recall'], 'More clusters searched means more vectors compared, so neighbours just across a cluster border are less likely to be missed, but each search takes longer.'],
    ['vectordb', 'You ask for the top 5 HR chunks and receive only 2, though the database holds hundreds. What is the most likely cause?', 'Post-filtering dropped the non-HR hits', ['Pre-filtering removed non-HR hits', 'Pre-filtering searched too few vectors', 'IVF searched too few clusters (nprobe)'], 'Post-filtering takes the global top 5 first, then removes non-HR results, leaving fewer than 5. Pre-filtering searches only HR chunks and returns a full 5. A low nprobe lowers recall but still returns k results.'],
    ['vectordb', 'What is the main difference between FAISS and a vector database such as Chroma or Pinecone?', 'FAISS is a library; a database adds storage', ['FAISS is a database; Chroma is only a library', 'FAISS needs no embeddings, but Chroma does', 'FAISS stores metadata; Chroma stores vectors'], 'FAISS is a fast similarity-search library that runs inside your code. Vector databases wrap indexes with persistence, metadata filters, add/update/delete and APIs. Both work on embeddings.'],
    ['search', 'Users search “error E-4012” and pure semantic search returns generic troubleshooting pages. What should you add?', 'BM25 keyword search (hybrid)', ['A larger embedding model', 'A cross-encoder re-ranker', 'Semantic chunking of all the docs'], 'An exact, rare code is BM25’s strength and an embedding’s weakness. A re-ranker only re-orders candidates the retriever already found, so it cannot rescue a chunk that was never retrieved; a bigger embedding model or different chunking is still weak at identifiers.'],
    ['search', 'Query: “sick days”. The only relevant chunk reads: “Employees get paid medical leave.” Which search finds it?', 'Semantic search: the meanings are close', ['Keyword search: BM25 boosts rare words', 'Keyword search, once stemming is added', 'Semantic search: their words overlap a lot'], 'The two share no words (vocabulary mismatch), so keyword search scores zero. Stemming only unifies word forms such as submit/submitted, not synonyms. Semantic search works because the meanings are close, not because words overlap.'],
    ['search', 'In BM25 scoring for the query “HR-27 days”, why does “HR-27” contribute far more than “days”?', 'It is in few chunks (high IDF)', ['It appears many times in one chunk', 'It is an exact match, unlike the others', 'It is weighted higher for being longer'], 'Inverse document frequency: a term found in few chunks is strong evidence, while “days” appears everywhere. Both terms are exact matches; term frequency and length are not the reason here.'],
    ['search', 'You raise the number of retrieved chunks, k, from 3 to 30. What is the most likely effect?', 'Higher recall, plus more noise and cost', ['Higher precision, with fewer tokens used', 'Higher recall, with no effect on the LLM', 'Higher precision, but more noise and cost'], 'More chunks make it likelier the right one is included (recall) but lower the share that is relevant (precision), add tokens and cost, and risk lost-in-the-middle.'],
    ['better', 'Why does Reciprocal Rank Fusion (RRF) combine ranks instead of raw scores?', 'Scores use different scales; ranks don’t', ['Ranks are faster to compute than scores', 'Ranks keep each method’s score magnitudes', 'Scores can’t be sorted across two lists'], 'BM25 scores are unbounded while cosine scores sit mostly between 0 and 1. Ranks discard the magnitudes and put both lists on the same footing with no rescaling.'],
    ['better', 'With RRF (constant 60), chunk X is ranked 1st by keyword search but missing from the semantic list. Chunk Y is ranked 2nd in both lists. Which is true?', 'Chunk Y, by roughly double', ['Chunk X, since rank 1 always wins', 'They tie, as both total about 0.03', 'Chunk X, but only by a very small margin'], 'Y gets 1/62 + 1/62 ≈ 0.0323. X gets only 1/61 ≈ 0.0164, because a list it is missing from gives nothing. RRF rewards agreement between methods.'],
    ['better', 'A cross-encoder re-ranker is more accurate than a bi-encoder retriever mainly because it…', 'reads the question and the chunk together', ['compares precomputed vectors more exactly', 'uses more embedding dimensions per chunk', 'searches every chunk instead of using ANN'], 'Seeing both texts at once lets it judge how they relate. A bi-encoder embeds each separately and compares precomputed vectors; the cross-encoder only scores the candidates it is given.'],
    ['better', 'Why not run a cross-encoder directly over all 2 million chunks for each question?', 'Nothing can be precomputed for each chunk', ['Its vectors use too much memory to store', 'It cannot handle more than 100 chunks', 'Its scores can’t be compared across chunks'], 'A cross-encoder needs the question to score a chunk, so every chunk would need a model run for every question. It stores no vectors, and its scores are comparable, which is how it ranks. So a fast retriever narrows to about 20–100 candidates first.'],
    ['better', 'You switch to a newer embedding model. What re-indexing is needed?', 'Full re-index: re-embed all the chunks', ['Incremental: re-embed only the changed files', 'Re-embed the queries but keep the chunks', 'None, if the dimensions stay the same'], 'Vectors from different models live in different meaning spaces, even with equal dimensions. Every stored vector must be regenerated with the new model.'],
    ['better', 'An HR policy is withdrawn and its file deleted, but the bot still quotes it. What was missed?', 'Deleting its chunks from the index', ['Re-embedding the remaining documents', 'Updating the chunk’s metadata date', 'Re-ranking to push old chunks down'], 'The index is a copy of the documents. Deleting the source file does nothing to the index unless that file’s chunks are deleted too, usually found by a document id in the metadata.'],
    ['better', 'How does an incremental re-indexing job decide which files to process?', 'Compare each file’s hash with the stored one', ['Compare each file’s embedding with the stored one', 'Re-embed every file and keep only the changes', 'Compare each file’s size with the stored one'], 'A content hash (or modified date) changes whenever the content changes, so unchanged files are skipped cheaply. Comparing embeddings would require re-embedding everything first, and an edited file can keep the same size.'],
    ['prompt', 'What does the instruction “If the answer is not in the context, say you don’t know” mainly achieve?', 'Turns a probable guess into “I don’t know”', ['Stops retrieval from returning bad chunks', 'Keeps the answer inside the context window', 'Makes the model cite every claim it makes'], 'When retrieval misses, a model tends to answer from memory or guess. This instruction gives it an honest way out. It does not change retrieval, size limits or citations.'],
    ['prompt', '25 chunks are sent; the key one is number 13, and the LLM overlooks it. What is this effect called?', 'Lost in the middle', ['Context window overflow', 'Vocabulary mismatch', 'Low context recall'], 'The right chunk was retrieved, so context recall is fine and nothing overflowed. LLMs attend best to the start and end of long contexts. Send fewer chunks and put the best first.'],
    ['prompt', 'Context window 8,000 tokens. Instructions 300, question 50, answer reserve 1,000, chunks 500 tokens each. How many whole chunks fit?', '13', ['16', '14', '15'], '8,000 − 300 − 50 − 1,000 = 6,650 tokens; 6,650 ÷ 500 = 13.3, so 13. 14 rounds up, 15 forgets the answer reserve, 16 ignores everything but the chunks.'],
    ['prompt', 'Can RAG eliminate hallucination completely?', 'No; it reduces it but cannot prevent it', ['Yes, if the prompt forbids outside facts', 'Yes, if every answer must cite its chunk ids', 'Only if hit rate@k reaches 1.0'], 'RAG grounds the model but cannot force it. Models can ignore instructions or misread context, and citations only make errors easier to check.'],
    ['eval', 'A policy changed last month; the bot gives the old answer with a correct-looking citation. What is the most likely cause?', 'The index still holds the older version', ['The LLM hallucinated the outdated figure', 'The new chunk was lost in the middle', 'The model’s faithfulness score was low'], 'The bot faithfully quoted what is in the index, and the index is out of date: a stale index. Re-index on change. A hallucination would not come with a real matching chunk, and the new chunk does not exist in the index to get lost.'],
    ['evaluation', '“Did at least one correct chunk appear in the top k?” Which metric is this?', 'Hit rate@k', ['Precision@k', 'Mean reciprocal rank', 'Context recall'], 'Hit rate@k asks whether any correct chunk was retrieved. Precision@k is the share of the k that are correct; MRR rewards how high the first correct chunk sits; context recall checks coverage of a reference answer.'],
    ['evaluation', 'The answer is fluent and relevant, but one claim appears in none of the retrieved chunks. Which metric catches this?', 'Faithfulness', ['Answer relevance', 'Context precision', 'Recall@k'], 'Faithfulness checks every claim against the context. Answer relevance would still be high, and context precision and recall@k judge the retrieved chunks, not the answer’s claims.'],
    ['evaluation', 'Over 10 test questions, a correct chunk appears in the top 3 for 8 of them. What is hit rate@3?', '0.8', ['0.27', '0.2', '2.4'], 'Hit rate@k is the share of questions with at least one correct chunk in the top k: 8 ÷ 10 = 0.8. 0.27 divides by 30 retrieved chunks, which is a precision-style mistake.'],
    ['evaluation', 'The first correct chunk is ranked 1st for Q1, 2nd for Q2 and not found for Q3. What is the MRR?', '0.5', ['0.75', '0.67', '1.5'], 'Reciprocal ranks are 1, ½ and 0, averaged over all three questions: 1.5 ÷ 3 = 0.5. 0.75 wrongly skips the miss; 1.5 forgets to average.'],
    ['evaluation', 'An answer is perfectly faithful to its retrieved context, but that context is last year’s policy. Which statement is right?', 'Faithful, yet still not correct', ['Faithful, and therefore correct', 'Not faithful, but still correct', 'Neither faithful nor correct'], 'Faithfulness compares the answer only with the retrieved context, and it matches. Correctness needs a reference answer, and the outdated context makes it wrong. The fix is re-indexing.'],
    ['evaluation', 'Retrieval metrics are excellent, but answers often contain facts that are not in the retrieved chunks. Where should you focus?', 'Generation: stricter grounding prompts', ['Retrieval: raise k so that more facts fit', 'Retrieval: add a cross-encoder re-ranker', 'Indexing: re-embed with a newer model'], 'Retrieval already brings the right chunks; the LLM is adding material. That is a faithfulness problem on the generation side: tighten grounding instructions and citations.'],
    ['evaluation', 'What does “LLM-as-judge” mean in RAG evaluation?', 'An LLM grading the outputs with a rubric', ['An LLM re-ranking chunks before generation', 'An LLM writing synthetic test questions', 'An LLM checking chunk ids against labels'], 'A strong LLM scores answers (for example faithfulness or relevance) with a written rubric, spot-checked by people. Writing synthetic questions is test-set creation, re-ranking is retrieval, and comparing ids is done by plain code.'],
    ['evaluation', 'Why keep the golden test set fixed while you tune chunk size?', 'To compare runs on the same questions', ['To give the embedder more training data', 'To label the chunks for the vector database', 'To let the LLM learn the right answers'], 'A fixed set turns “I think it is better” into a fair before-and-after measurement. Nothing is trained on it; re-running it after each change is regression testing.'],
    ['evaluation', 'Each test question has exactly one correct chunk. What is the highest possible precision@5?', '0.2', ['1.0', '0.5', '0.25'], 'At best 1 of the 5 retrieved chunks is correct: 1 ÷ 5 = 0.2. That is why precision and recall are read together, always with k stated.'],
    ['evaluation', 'Which of these metrics needs a reference (ground-truth) answer?', 'Context recall', ['Faithfulness', 'Answer relevance', 'Context relevance'], 'Context recall asks whether retrieval found everything the reference answer needs, so it needs that reference. The other three only compare question, context and answer with each other.'],
  ];
  const POS = 'AACAADCACBCDDADBBAACBDBCAADBBDBABCACDABDDBCCBCBCCDCDD';
  const QUIZ = RAW.map(([t, q, c, w, x], i) => {
    const a = 'ABCD'.indexOf(POS[i]);
    const o = w.slice();
    o.splice(a, 0, c);
    return { t, q, o, a, x };
  });

  const GLOSS = [
    ['RAG', 'Retrieval-Augmented Generation: retrieve relevant text, add it to the prompt, generate a grounded answer.'],
    ['LLM', 'Large language model: generates text; in RAG it writes the final answer.'],
    ['Hallucination', 'Fluent, confident output that is false or unsupported.'],
    ['Knowledge cutoff', 'The date after which the model saw no training data.'],
    ['Parametric memory', 'Knowledge stored inside the model’s weights.'],
    ['Non-parametric memory', 'Knowledge kept outside the model (your documents/index) and supplied at question time.'],
    ['Fine-tuning', 'Extra training that changes model weights, mainly to change behaviour, style or format.'],
    ['Token', 'A word piece the model reads; roughly 4 characters of English.'],
    ['Context window', 'Maximum tokens a model handles at once, input and output together.'],
    ['Indexing / ingestion', 'Offline phase: load, chunk, embed, store.'],
    ['Document loader', 'Extracts text from PDFs, web pages, Word files and so on.'],
    ['Chunk', 'A piece of a document that is embedded and retrieved as one unit.'],
    ['Chunk overlap', 'Text repeated at the end of one chunk and the start of the next, so ideas are not cut in half.'],
    ['Recursive splitting', 'Split by paragraphs, then lines, sentences, words, until each piece fits a size limit.'],
    ['Structure-based chunking', 'Split at headings, sections, tags or code blocks.'],
    ['Semantic chunking', 'Cut where similarity between neighbouring sentences drops.'],
    ['Metadata', 'Extra fields stored with a chunk (source, section, date, department) for filtering and citations.'],
    ['Embedding', 'A fixed-length list of numbers that captures meaning.'],
    ['Embedding model', 'The neural network that turns text into embeddings (separate from the LLM).'],
    ['Dimension', 'One position in a vector; embeddings have hundreds to thousands.'],
    ['Dense vector', 'Short, mostly non-zero vector from an embedding model; captures meaning.'],
    ['Sparse vector', 'Long, mostly zero vector with one slot per word; used by keyword methods.'],
    ['Cosine similarity', 'How closely two vectors point the same way: 1 same, 0 unrelated, −1 opposite.'],
    ['Cosine distance', '1 − cosine similarity; lower means more similar.'],
    ['Dot product', 'A similarity that combines angle and length; equals cosine for normalised vectors.'],
    ['Euclidean (L2) distance', 'Straight-line distance between vector tips; lower is more similar.'],
    ['Normalisation', 'Scaling a vector to length 1 so only its direction remains.'],
    ['Vector database', 'Stores vectors with text and metadata and finds nearest neighbours fast.'],
    ['kNN', 'k-nearest-neighbour search: find the k closest vectors.'],
    ['ANN', 'Approximate nearest neighbour: much faster search that may miss a few true neighbours.'],
    ['Recall', 'Share of the true nearest neighbours (or relevant chunks) that were actually found.'],
    ['HNSW', 'Layered graph index: long hops on top layers, short hops below.'],
    ['IVF', 'Cluster-based index: search only the nearest few clusters (nprobe).'],
    ['Pre-filter / post-filter', 'Apply metadata filters before searching (k results) or after (maybe fewer than k).'],
    ['FAISS', 'Open-source library for fast vector similarity search.'],
    ['Keyword (lexical) search', 'Matches exact words, for example with BM25.'],
    ['BM25', 'Keyword ranking: rewards term frequency and rare words, normalises for length.'],
    ['TF-IDF', 'Term frequency × inverse document frequency; BM25’s simpler ancestor.'],
    ['Vocabulary mismatch', 'Relevant text uses different words from the question (sick vs medical).'],
    ['Semantic (dense) search', 'Finds chunks by meaning using embeddings.'],
    ['Hybrid search', 'Combines keyword and semantic results.'],
    ['RRF', 'Reciprocal Rank Fusion: merge ranked lists by adding 1/(60 + rank) per list.'],
    ['Top-k', 'How many retrieved chunks are passed on to the LLM.'],
    ['Bi-encoder', 'Embeds question and chunk separately; fast, precomputable; used for first-stage search.'],
    ['Cross-encoder', 'Reads question and chunk together to score relevance; accurate but slow.'],
    ['Re-ranking', 'Re-ordering first-stage candidates with a more accurate model before choosing the final k.'],
    ['Re-indexing', 'Updating the index when documents change (incremental) or when the embedding model or chunking changes (full).'],
    ['Upsert', 'Insert a record, or update it if the id already exists.'],
    ['Content hash', 'A fingerprint of a file’s content, used to detect whether it changed.'],
    ['Blue-green swap', 'Build a new index beside the live one, then switch traffic over with no downtime.'],
    ['Prompt template', 'Fixed text with slots for instructions, context and question.'],
    ['Grounding', 'Making the answer rely on supplied context, not model memory.'],
    ['Lost in the middle', 'LLMs often overlook information placed in the middle of long contexts.'],
    ['Faithfulness', 'Whether every claim in the answer is supported by the retrieved context.'],
    ['Golden dataset', 'A fixed set of test questions with their correct chunks and reference answers.'],
    ['Hit rate@k', 'Share of questions with at least one correct chunk in the top k.'],
    ['Recall@k', 'Share of all correct chunks for a question that appear in the top k.'],
    ['Precision@k', 'Share of the top-k retrieved chunks that are correct.'],
    ['MRR', 'Mean reciprocal rank: average of 1 ÷ (rank of first correct chunk); rewards correct chunks near the top.'],
    ['Answer relevance', 'Whether the answer addresses the question that was asked.'],
    ['Context recall', 'Whether retrieval found everything the reference answer needs.'],
    ['Context precision / relevance', 'Whether the retrieved chunks are actually about the question.'],
    ['RAG triad', 'Context relevance, groundedness and answer relevance: the three checks between question, context and answer.'],
    ['LLM-as-judge', 'Using a strong LLM with a rubric to grade answers at scale.'],
    ['Regression testing', 'Re-running the same test set after every change to see whether quality went up or down.'],
  ];

  // Meaning map: hand-placed 2D sketch (x 0–900, y 0–470), cluster colour index c.
  const MAP = [
    ['a cat asleep on the sofa', 120, 90, 1], ['a kitten napping on a rug', 160, 130, 1], ['dog chasing a ball', 70, 150, 1], ['puppy training tips', 110, 195, 1],
    ['sourdough bread recipe', 690, 80, 2], ['how to bake a cake', 760, 120, 2], ['spicy paneer curry', 650, 150, 2], ['picnic sandwiches by the river', 600, 215, 2],
    ['bank loan interest rates', 690, 370, 0], ['opening a savings account', 770, 330, 0], ['credit card annual fee', 620, 410, 0], ['stock market crash', 780, 420, 0],
    ['paid medical leave policy', 260, 330, 3], ['sick note from a doctor', 210, 380, 3], ['flu symptoms and fever', 150, 420, 3], ['annual holiday allowance', 340, 380, 3],
    ['cricket world cup final', 430, 110, 4], ['football match result', 480, 60, 4], ['marathon training plan', 380, 190, 4],
  ];
  const MAPQ = [
    ['I feel unwell, can I take a day off?', 225, 350],
    ['my puppy chewed my shoe', 95, 170],
    ['interest on my savings', 735, 355],
    ['picnic on the river bank', 625, 185],
    ['my knee hurts after running', 280, 270],
  ];
  const MAPN = {
    'picnic on the river bank': 'It contains the word “bank”, yet it lands with food and outdoor sentences, far from banking. The context changed the meaning.',
    'my knee hurts after running': 'It falls between health and sports, because it really is about both. Its neighbours come from two clusters.',
  };

  const SEARCH_PRESETS = [
    ['How many sick days do I get?', 'c4', 'Semantic search wins: “sick” never appears in the handbook, so keyword search grabs chunks that happen to contain “days”. Look at Hybrid too: at 50/50 the keyword noise still drags the wrong chunk to #1. Slide the weight to about 60% semantic and watch it recover. The weight is a tuning knob, not magic.'],
    ['What is Form HR-27?', 'c7', 'Keyword search wins: “HR-27” is a rare, exact token. The toy embedding has no idea what HR-27 means and prefers the chunk about the HR portal.'],
    ['My computer is broken, who do I contact?', 'c9', 'Keyword search finds nothing: the handbook says “laptop” and “helpdesk”, not “computer” or “contact”. Semantic search understands.'],
    ['Is lunch paid when I meet a customer?', 'c8', 'Keyword search latches on to “paid” (leave chunks). Semantic search links lunch → meals and customer → client.'],
    ['Can I carry unused holidays to next year?', 'c2', 'Both agree here: plenty of shared words and shared meaning. Hybrid is confident.'],
  ];

  const RRF_QS = [
    ['Form HR-27 deadline', 'c7', 'Semantic search puts the HR-portal chunk first (wrong). Keyword search is sure about HR-27, and since semantic also ranks it 2nd, the fused list puts the right chunk on top.'],
    ['Do I need a doctor note if I am ill for 4 days?', 'c5', 'This time keyword search is fooled by “days” and ranks annual leave first. Semantic search puts the doctor’s-certificate rule first, and keyword ranks it 3rd, so fusion picks it.'],
  ];

  // Re-ranking demo: illustrative cross-encoder scores for "Can I carry over my sick days?"
  const CROSS = { c11: 0.94, c4: 0.46, c2: 0.12, c5: 0.31, c1: 0.07, c3: 0.04, c6: 0.02, c8: 0.02, c7: 0.01, c9: 0.01, c10: 0.01 };

  // Evaluation test set: question + ids of the chunks that truly answer it.
  const EVAL_SET = [
    ['How many sick days do I get?', ['c4']], ['What is Form HR-27?', ['c7']], ['My computer is broken, who do I contact?', ['c9']],
    ['Is lunch paid when I meet a customer?', ['c8']], ['Can I carry over my medical leave?', ['c11']], ['When must I submit a leave request?', ['c3']],
    ['Do I need a doctor note if I am ill for 4 days?', ['c5']], ['Which leave can I carry over to next year?', ['c2', 'c11']],
  ];
  const SHORT = { c1: '24 days annual', c2: 'annual carry-over', c3: 'request 2 weeks ahead', c4: '12 days medical', c11: 'medical: no carry-over',
    c5: 'doctor’s certificate', c6: 'expenses in 30 days', c7: 'Form HR-27', c8: 'client meals', c9: 'laptop ticket', c10: 'never share password' };

  return { TOPICS, QUIZ, GLOSS, MAP, MAPQ, MAPN, SEARCH_PRESETS, RRF_QS, CROSS, EVAL_SET, SHORT };
})();
if (typeof module !== 'undefined') module.exports = Data;
