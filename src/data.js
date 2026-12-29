// Teaching content rendered by ui.js: quiz, glossary, map points, captions.
const Data = (() => {
  const TOPICS = { why: 'Why RAG', pipeline: 'Pipeline', chunking: 'Chunking', embeddings: 'Embeddings', similarity: 'Similarity',
    vectordb: 'Vector DB', search: 'Search', better: 'Hybrid, re-rank, re-index', prompt: 'Prompt', eval: 'Failures', evaluation: 'Evaluation' };

  // Each item: [topic, question, correct option, [three wrong options], explanation].
  // POS places the correct option (A–D) so answers are balanced (A13 B13 C14 D13) with no pattern.
  const RAW = [
    ['why', 'A support bot confidently quotes a 60-day refund policy that the company has never had. Which LLM limitation does this show?', 'Hallucination', ['Knowledge cutoff', 'Context overflow', 'Vocabulary mismatch'], 'The model produced fluent, plausible text that is not true. A knowledge cutoff means recent facts are missing, context overflow means the prompt is too long, and vocabulary mismatch is a keyword-search problem.'],
    ['why', 'A law firm’s policies change every week, and lawyers need answers that quote the source paragraph. Which approach fits best?', 'RAG search over the policy documents', ['Weekly fine-tuning on the policies', 'A larger model with a later cutoff', 'Pasting every policy into each prompt'], 'RAG picks up a changed policy as soon as it is re-indexed and can cite the chunk it used. Fine-tuning is slow and cannot cite, a later cutoff is stale again next week, and pasting everything overflows the context window and raises cost.'],
    ['why', 'What changes inside the LLM when you add RAG to an application?', 'Nothing; your text is added to each prompt', ['Its weights are updated with your documents', 'Its vocabulary grows to include all your terms', 'Its context window is enlarged for retrieval'], 'RAG is “open book”: the model’s parameters stay frozen. Knowledge lives outside the model (non-parametric memory) and is handed over in the prompt for each question.'],
    ['why', 'Which requirement is a better fit for fine-tuning than for RAG?', 'Always replying in one strict format and tone', ['Answering from this morning’s new sales report', 'Citing the page number behind each answer', 'Answering questions about a PDF uploaded today'], 'Fine-tuning changes behaviour: style, format, tone. The other three need fresh or citable knowledge, which is RAG’s job.'],
    ['pipeline', 'Which steps run for every single user question in a RAG system?', 'Embed the question, search, augment, generate', ['Load, chunk and embed the documents, then search', 'Re-embed all chunks, then search and generate', 'Chunk the question, then search and generate'], 'Loading, chunking and embedding documents happen at indexing time, before any question arrives. Per question, only the question is embedded; then come search, augment and generate.'],
    ['pipeline', 'What is the correct order of the indexing phase?', 'Load → chunk → embed → store', ['Chunk → load → embed → store', 'Load → embed → chunk → store', 'Load → chunk → store → embed'], 'You need the text before you can cut it, the pieces before you can embed them, and the vectors before you can store them. Storing before embedding would leave nothing to search by.'],
    ['pipeline', 'In a RAG system, which component turns text into vectors for searching?', 'An embedding model', ['The LLM that writes the answer', 'The vector database index', 'The tokenizer'], 'The embedding model creates vectors. The LLM generates the answer, the vector database stores and searches vectors, and the tokenizer only splits text into tokens.'],
    ['chunking', 'The only chunk retrieved is: “It must be approved by your manager.” What is the main problem?', 'Chunks are too small and lost their context', ['Chunks are too large and mix several topics together', 'The similarity metric is the wrong one', 'The vector index is approximate rather than exact'], 'A lone sentence does not say what “it” is. Larger chunks, overlap, structure-based chunks or a section-title prefix fix it. Chunks that are too large cause the opposite symptom: vague, diluted matches.'],
    ['chunking', 'An entire 40-page manual is stored as a single chunk. What is the most likely result?', 'A blurry vector that matches all weakly', ['An error, because embedding models reject long text', 'Cosine similarity scores that rise above 1', 'Exact matches for every question in the manual'], 'One vector averages dozens of topics, so retrieval becomes vague and prompts fill with irrelevant text. Text beyond the input limit is cut off rather than rejected, and cosine similarity never exceeds 1.'],
    ['chunking', 'Fixed-size chunking uses a size of 500 and an overlap of 100 characters. Where does the second chunk start?', 'Character 400', ['Character 500', 'Character 100', 'Character 600'], 'Each new chunk starts (size − overlap) = 400 characters after the previous one, so characters 400–500 appear in both chunks.'],
    ['chunking', 'Which strategy tries paragraph breaks first, then line breaks, then sentences, then words, until every piece fits the size limit?', 'Recursive splitting', ['Semantic chunking', 'Fixed-size chunking', 'Sentence-based chunking'], 'Recursive splitting falls back to finer separators only when a piece is still too big, keeping natural units where it can while capping the size.'],
    ['chunking', 'How does semantic chunking decide where to cut?', 'Where similarity between sentences drops', ['At every heading or section title it finds', 'After a fixed number of characters', 'At every blank line between two paragraphs'], 'It embeds each sentence and starts a new chunk where neighbouring sentences stop being similar. Cutting at headings is structure-based, fixed counts are fixed-size, and blank lines are paragraph chunking.'],
    ['chunking', 'What is the main downside of a large overlap, such as 50%?', 'Duplicated text and near-copy results', ['Sentences get cut in half much more often', 'Fewer chunks are created from each file', 'Cosine similarity stops working properly'], 'Overlap repeats text, so the index grows, embedding costs more, and the top-k can contain near-copies of the same passage. Overlap creates more chunks, not fewer, and it reduces broken ideas rather than causing them.'],
    ['chunking', 'A Markdown policy has clear headings. You want each chunk to be one full section, with the heading kept for citations. Which strategy fits?', 'Structure-based chunking', ['Fixed-size chunking with overlap', 'Sentence-based chunking', 'Semantic chunking'], 'Structure-based chunking splits on headings and can store each heading as metadata, ideal for citations like “Handbook › Medical leave”. The other strategies ignore the document’s sections.'],
    ['embeddings', 'Which statement best describes an embedding?', 'A list of numbers where similar meanings sit close', ['A compressed copy of the text that can be unzipped', 'A list of the keywords found in the text', 'A short summary written by the LLM'], 'An embedding is a dense vector: its position in meaning space, not the exact words, is what makes semantic search work. It is not a compressed copy, a keyword list or a summary.'],
    ['embeddings', 'Documents were embedded with model A and questions with model B. Both output 768 numbers. What happens?', 'Meaningless: the spaces differ', ['Search works, because the sizes match', 'Search works, but only with Euclidean distance', 'Search works after normalising both sets'], 'Equal size does not mean compatible meaning spaces; each model arranges meaning differently. Changing the metric or normalising cannot fix that. Use one model for both, or re-embed everything.'],
    ['embeddings', 'A 3-word query and a 300-word chunk are embedded with the same model. How do their vectors compare in size?', 'They have the same number of dimensions', ['The chunk’s vector is about 100 times longer', 'It depends on how many of the words are known', 'The chunk gets one vector per sentence'], 'An embedding model always outputs a fixed number of dimensions, whatever the input length (up to its input limit). One vector per sentence happens only if you chunk by sentence.'],
    ['embeddings', 'Which of these is a sparse vector?', 'A word-count vector that is mostly zeros', ['A 1,536-number vector from an embedding model', 'A 384-number embedding of one full sentence', 'A 2D point on a meaning map'], 'Keyword methods (TF-IDF, BM25) produce sparse vectors: one slot per vocabulary word, almost all zero. Embeddings of any size are dense.'],
    ['embeddings', '“I deposited cash at the bank” and “we fished from the river bank”. What does a good embedding model do with “bank”?', 'Reads meaning from nearby words', ['Gives it one fixed meaning in both sentences', 'Ignores it, as it is a very common word', 'Splits it into two separate vectors'], 'Modern embedding models are contextual: the surrounding words shape the meaning, so the two sentences land in different regions of meaning space.'],
    ['similarity', 'Two vectors point in exactly the same direction; one is three times longer. What is their cosine similarity?', '1', ['0.33', '3', '0'], 'Cosine similarity only measures the angle. The same direction means an angle of 0°, so the cosine is 1 whatever the lengths. Euclidean distance, by contrast, would be large.'],
    ['similarity', 'Two text embeddings have a cosine similarity of 0. What does that say about the texts?', 'They are unrelated in meaning', ['They are exact opposites in meaning', 'They are identical in meaning', 'They are too long to compare'], '0 means the arrows are perpendicular (90°): no shared direction. Opposite meaning would be −1 (180°) and identical would be 1.'],
    ['similarity', 'A vector database reports cosine distance: chunk A 0.08, chunk B 0.41. Which is more similar to the question?', 'Chunk A', ['Chunk B', 'They are equally similar', 'Cannot tell without the vectors'], 'Cosine distance = 1 − cosine similarity, so lower is closer. As similarities, A is 0.92 and B is 0.59.'],
    ['similarity', 'All stored and query vectors are normalised to length 1. What follows?', 'Dot product and cosine give the same scores', ['Euclidean distance can no longer be used at all', 'Every similarity score becomes exactly 1', 'Cosine similarity starts to depend on length'], 'With unit-length vectors, dot product equals cosine, and Euclidean distance still works and orders results the same way. That is why many systems normalise and then use the cheaper dot product.'],
    ['vectordb', 'Why use approximate nearest neighbour (ANN) search for 50 million vectors?', 'Much faster, at a small cost in recall', ['Always more accurate than exact search', 'Needs no memory beyond the raw vectors', 'Works without computing any embeddings'], 'Exact search compares the question with all 50 million vectors. ANN indexes such as HNSW and IVF check a small fraction and occasionally miss a true neighbour. They also use extra memory (HNSW stores its graph links).'],
    ['vectordb', 'In an IVF index you raise nprobe (clusters searched) from 1 to 8. What is the effect?', 'Slower search, higher recall', ['Faster search, lower recall', 'Faster search, higher recall', 'Slower search, lower recall'], 'More clusters searched means more vectors compared, so a neighbour sitting just across a cluster border is less likely to be missed, but each search takes longer.'],
    ['vectordb', 'You ask for the top 5 HR chunks and receive only 2, though the database holds hundreds. What is the most likely cause?', 'The filter ran after the search (post-filter)', ['The filter ran before the search (a pre-filter)', 'The vectors were not normalised to length 1', 'The chunks were created with far too much overlap'], 'Post-filtering takes the global top 5 first and then removes non-HR results, so fewer than 5 can remain. Pre-filtering searches only HR chunks and returns a full 5.'],
    ['vectordb', 'What is the main difference between FAISS and a vector database such as Chroma or Pinecone?', 'FAISS is a library; databases add storage', ['FAISS cannot do similarity search on vectors', 'Pinecone and Chroma do not store any vectors', 'FAISS is a database; Chroma is only a library'], 'FAISS is a fast similarity-search library you run inside your own code. Vector databases wrap such indexes with persistence, metadata filters, add/update/delete and APIs.'],
    ['search', 'Users search “error E-4012” and pure semantic search returns generic troubleshooting pages. What should you change?', 'Add BM25 keyword search (hybrid)', ['Use larger chunks with more overlap', 'Lower the LLM’s temperature to 0', 'Switch from cosine to Euclidean'], 'An exact, rare code is what BM25 is good at and what embeddings are weak at. Chunk size, temperature and the distance metric do not help an embedding recognise an identifier.'],
    ['search', 'A user asks about “sick days”; the document says “medical leave”. Why does keyword search miss it?', 'The two texts share no words at all', ['BM25 ignores rare words in queries', 'The chunk is too short to be scored', 'Keyword search needs normalised vectors'], 'This is the vocabulary mismatch problem: keyword search only matches words that literally appear. BM25 actually boosts rare words, and normalised vectors belong to semantic search.'],
    ['search', 'In BM25, why does a token like “HR-27” count more than the word “days”?', 'It is rare across the collection', ['It has more letters than other words', 'It contains digits and a hyphen', 'It appears first in the question'], 'Inverse document frequency (IDF): words found in few chunks are strong evidence, while words found everywhere carry little information. Length, characters and position do not matter.'],
    ['search', 'You raise k from 3 to 30 retrieved chunks. What is the most likely effect?', 'More recall, more noise and cost', ['Better recall with no downside at all', 'Fewer tokens are sent to the LLM each time', 'Better embedding quality across the board'], 'A higher k makes it more likely the right chunk is included, but sends more irrelevant text, costs more tokens and risks lost-in-the-middle. Re-ranking lets you search wide and still send only a few.'],
    ['better', 'Why does Reciprocal Rank Fusion (RRF) combine ranks instead of raw scores?', 'Raw scores sit on very different scales', ['Ranks are cheaper to store and compare', 'Raw scores are hidden by most databases', 'Ranks work only when there are two lists'], 'BM25 scores are unbounded while cosine scores sit mostly between 0 and 1. Converting both to ranks puts them on the same footing with no rescaling. RRF works with any number of lists.'],
    ['better', 'With RRF (constant 60), chunk X is ranked 1st by keyword search but missing from the semantic list. Chunk Y is ranked 2nd in both lists. Which scores higher?', 'Chunk Y', ['Chunk X', 'They tie exactly', 'Neither gets any points'], 'Y gets 1/62 + 1/62 ≈ 0.0323. X gets only 1/61 ≈ 0.0164, because a list it is missing from gives nothing. RRF rewards agreement between methods.'],
    ['better', 'A cross-encoder re-ranker is more accurate than a bi-encoder retriever mainly because it…', 'reads the question and chunk together', ['uses many more embedding dimensions', 'stores its chunk vectors in advance', 'searches with an exact, not ANN, index'], 'Seeing both texts at once lets it judge how they relate. A bi-encoder embeds each separately; storing vectors in advance is what makes the bi-encoder fast, not the cross-encoder accurate.'],
    ['better', 'Why not run a cross-encoder directly over all 2 million chunks?', 'It must run once per question–chunk pair', ['It cannot read chunks longer than a sentence', 'It only works for text written in English', 'It needs the LLM to run first'], 'Nothing can be precomputed for a cross-encoder, so every chunk would need a model run for every question. A fast retriever narrows to about 20–100 candidates, then the re-ranker orders those.'],
    ['better', 'You switch to a newer embedding model. What re-indexing is needed?', 'A full re-index of every chunk', ['Re-embed only the new documents', 'Re-embed only the user questions', 'None; the old vectors still work'], 'Vectors from different models live in different meaning spaces and cannot be compared, so every stored vector must be regenerated with the new model.'],
    ['better', 'An HR policy is withdrawn and its file deleted, but the bot still quotes it. What was missed?', 'Deleting its chunks from the index', ['Re-ranking the retrieved chunks first', 'Lowering the overlap between chunks', 'Switching retrieval to hybrid search'], 'The index is a copy of the documents. Deleting the source file does nothing to the index unless that file’s chunks are deleted too, usually found by a document id in the metadata.'],
    ['better', 'How does an incremental re-indexing job decide which files to process?', 'Checks each file’s hash or modified date', ['Asks the LLM which files look out of date', 'Compares each file’s cosine similarity', 'Re-embeds every file on every run'], 'If a file’s content hash or modified date is unchanged since the last run, it is skipped. Only new, changed or deleted files are processed; re-embedding everything is a full re-index.'],
    ['prompt', 'What is the purpose of the instruction “If the answer is not in the context, say you don’t know”?', 'To stop guessing when retrieval misses', ['To make the answers shorter and cheaper', 'To speed up the vector similarity search', 'To shrink the size of the context window'], 'Without an escape hatch, a model handed irrelevant chunks tends to answer from memory or guess. The instruction turns a likely hallucination into an honest “I don’t know”.'],
    ['prompt', '25 chunks are sent and the key one is number 13; the LLM overlooks it. What is this effect called?', 'Lost in the middle', ['Vocabulary mismatch', 'Knowledge cutoff', 'Context window overflow'], 'LLMs attend best to the start and end of long contexts. Send fewer chunks, put the best first, and use a re-ranker.'],
    ['prompt', 'Context window 8,000 tokens. Instructions 300, question 50, answer reserve 1,000, chunks 500 tokens each. What is the maximum number of chunks?', '13', ['16', '14', '10'], '8,000 − 1,350 = 6,650 tokens are left for chunks; 6,650 ÷ 500 = 13.3, so 13 whole chunks fit.'],
    ['prompt', 'Can RAG eliminate hallucination completely?', 'No, it only reduces it', ['Yes, as long as citations are shown', 'Yes, once the model is also fine-tuned', 'Yes, if cosine similarity is used'], 'RAG grounds the model but cannot force it. Bad retrieval or ignored context can still produce made-up answers; citations only make them easier to check.'],
    ['eval', 'A policy changed last month and the bot gives the old answer, with a real citation. What is the most likely cause?', 'The index was never updated', ['A hallucination made up by the LLM', 'Too much overlap between the chunks', 'A temperature setting that is too low'], 'The bot faithfully quoted what is in the index, and the index is out of date. Re-index on change and keep updated dates in the metadata. A hallucination would not be backed by a real, matching chunk.'],
    ['evaluation', '“Did a correct chunk appear anywhere in the top k?” Which metric is this?', 'Hit rate@k', ['Faithfulness', 'Answer relevance', 'Precision@k'], 'Hit rate@k checks whether at least one correct chunk was retrieved. Precision@k asks what share of the k were correct; faithfulness and answer relevance judge the generated answer.'],
    ['evaluation', 'The answer is fluent and relevant, but one claim appears in none of the retrieved chunks. Which metric catches this?', 'Faithfulness', ['Recall@k', 'Answer relevance', 'Hit rate@k'], 'Faithfulness checks every claim against the context. Recall@k and hit rate@k only look at retrieval, and answer relevance would still be high.'],
    ['evaluation', 'Over 10 test questions, a correct chunk appears in the top 3 for 8 of them. What is hit rate@3?', '0.8', ['0.3', '8', '0.27'], 'Hit rate@k is the share of questions with at least one correct chunk in the top k: 8 ÷ 10 = 0.8.'],
    ['evaluation', 'The first correct chunk is ranked 1st for Q1, 2nd for Q2 and not found for Q3. What is the MRR?', '0.5', ['0.67', '1.5', '0.33'], 'Reciprocal ranks are 1, ½ and 0. Their average is 1.5 ÷ 3 = 0.5.'],
    ['evaluation', 'An answer is perfectly faithful to its retrieved context, but that context is last year’s policy. Is the answer correct?', 'No, the context was wrong', ['Yes, faithfulness guarantees correctness', 'Only if hit rate@k is also high', 'Only when hybrid search is used'], 'Faithfulness only compares the answer with the context. Correctness needs a reference answer; the fix here is re-indexing the updated policy.'],
    ['evaluation', 'Retrieval metrics are excellent, but answers often contain facts that are not in the retrieved chunks. Where should you focus?', 'Generation: grounding and fewer chunks', ['Chunking: try smaller, overlapping chunks', 'Embeddings: switch to a larger model', 'Indexing: rebuild the vector index'], 'Retrieval is already doing its job; the LLM is adding material. That is a faithfulness problem on the generation side: tighten the prompt, send fewer chunks, or try a stronger model.'],
    ['evaluation', 'What is “LLM-as-judge”?', 'A strong LLM grading answers by rubric', ['An LLM that writes the golden test questions', 'A vector database feature for scoring', 'An LLM that re-ranks retrieved chunks'], 'It scales evaluation to thousands of answers cheaply, but judges can be biased or inconsistent, so their verdicts are spot-checked against human ratings.'],
    ['evaluation', 'Why build a fixed golden test set before changing the chunk size?', 'To measure before and after fairly', ['To give the LLM extra training examples', 'To make retrieval faster at query time', 'Because vector databases require one'], 'A fixed set of questions turns “I think it is better” into a measurement on exactly the same questions. Re-running it after every change is regression testing.'],
    ['evaluation', 'Each test question has exactly one correct chunk. What is the highest possible precision@5?', '0.2', ['1.0', '0.5', '5'], 'At best 1 of the 5 retrieved chunks is correct: 1 ÷ 5 = 0.2. That is why precision and recall are read together, always with k stated.'],
    ['evaluation', 'Which of these metrics needs a reference (ground-truth) answer?', 'Context recall', ['Faithfulness', 'Answer relevance', 'None of them'], 'Context recall asks whether retrieval found everything the reference answer needs, so it needs that reference. Faithfulness and answer relevance only compare question, context and answer.'],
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
