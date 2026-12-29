// Teaching content rendered by ui.js: quiz, glossary, map points, captions.
const Data = (() => {
  const TOPICS = { why: 'Why RAG', pipeline: 'Pipeline', chunking: 'Chunking', embeddings: 'Embeddings', similarity: 'Similarity',
    vectordb: 'Vector DB', search: 'Search', better: 'Hybrid, re-rank, re-index', prompt: 'Prompt', eval: 'Failures', evaluation: 'Evaluation' };

  // t: topic, q: question, o: options, a: right option index, x: explanation
  const QUIZ = [
    { t: 'why', q: 'A support bot confidently quotes a 60-day refund policy. The company has never had one. What is this called?', o: ['Knowledge cutoff', 'Hallucination', 'Context overflow', 'Tokenisation error'], a: 1, x: 'The model produced fluent, plausible text that is not true. A knowledge cutoff is about information that is missing because it is too recent; it can <i>lead</i> to hallucination, but inventing a policy is the hallucination itself.' },
    { t: 'why', q: 'A law firm’s policies change every week, and lawyers need answers with the source paragraph. Best approach?', o: ['Fine-tune the LLM every week', 'RAG over the policy documents', 'Use a bigger LLM', 'Raise the temperature'], a: 1, x: 'RAG picks up a changed document as soon as it is re-indexed, and it can cite the chunk it used. Weekly fine-tuning is slow, expensive and cannot cite sources.' },
    { t: 'why', q: 'What changes inside the LLM when you add RAG?', o: ['Its weights are updated with your documents', 'Nothing: relevant text is added to the prompt at question time', 'Its vocabulary grows', 'Its context window doubles'], a: 1, x: 'RAG is “open book”: the model’s parameters stay frozen. Knowledge lives outside the model (non-parametric memory) and is handed over per question.' },
    { t: 'why', q: 'Which task suits fine-tuning better than RAG?', o: ['Answering from this morning’s sales report', 'Always replying in the company’s strict JSON format and tone', 'Citing page numbers from manuals', 'Answering about a PDF uploaded today'], a: 1, x: 'Fine-tuning changes behaviour: style, format, tone. The other three need fresh or citable knowledge, which is RAG’s job.' },
    { t: 'pipeline', q: 'Which steps run for every single user question?', o: ['Load and chunk the documents', 'Embed the question, search, build the prompt, generate', 'Train the embedding model', 'Re-embed every chunk'], a: 1, x: 'Loading, chunking and embedding documents happen at indexing time. Per question, only the question is embedded, then search, augment and generate.' },
    { t: 'pipeline', q: 'Correct order of the indexing phase?', o: ['Embed → chunk → store → load', 'Load → chunk → embed → store', 'Load → embed → store → chunk', 'Chunk → load → store → embed'], a: 1, x: 'You need the text (load) before you can cut it (chunk), and pieces before you can embed them, and vectors before you can store them.' },
    { t: 'pipeline', q: 'In a RAG system, which model turns text into vectors for searching?', o: ['The LLM that writes the answer', 'An embedding model', 'The vector database', 'The tokenizer'], a: 1, x: 'An embedding model creates vectors. The LLM generates the answer. The vector DB stores and searches the vectors, and the tokenizer only splits text into tokens.' },
    { t: 'chunking', q: 'The only retrieved chunk is: “It must be approved by your manager.” What is the main problem?', o: ['Chunk too large', 'Chunk too small, so it lost its context', 'Wrong similarity metric', 'The vector DB is too slow'], a: 1, x: 'A lone sentence does not say what “it” is. Use larger chunks, overlap, structure-based chunks, or prefix chunks with their section title.' },
    { t: 'chunking', q: 'An entire 40-page manual is stored as one chunk. Most likely result?', o: ['Embedding fails with an error', 'One blurry vector that matches many questions weakly and floods the prompt', 'Cosine similarity becomes greater than 1', 'Perfect retrieval'], a: 1, x: 'The vector becomes an average of dozens of topics. Retrieval gets vague, prompts fill with irrelevant text, and the text may exceed the embedding model’s input limit and be cut off.' },
    { t: 'chunking', q: 'Fixed-size chunking with size 500 and overlap 100 characters. Where does chunk 2 start?', o: ['Character 400', 'Character 500', 'Character 100', 'Character 600'], a: 0, x: 'Each new chunk starts (size − overlap) = 400 characters after the previous one, so characters 400–500 appear in both chunks.' },
    { t: 'chunking', q: 'Which strategy tries paragraph breaks first, then line breaks, then sentences, then words, until every piece fits the size limit?', o: ['Fixed-size', 'Semantic', 'Recursive', 'Sentence-based'], a: 2, x: 'Recursive splitting falls back to finer separators only when a piece is still too big, so it keeps natural units where it can while capping the size.' },
    { t: 'chunking', q: 'How does semantic chunking decide where to cut?', o: ['Every 300 characters', 'Where similarity between neighbouring sentences drops', 'At every heading', 'At random'], a: 1, x: 'It embeds sentences and starts a new chunk where the meaning shifts, that is, where neighbouring sentences are no longer similar enough.' },
    { t: 'chunking', q: 'Main downside of a large overlap (say 50%)?', o: ['Sentences get cut', 'Duplicate text: more storage, embedding cost and near-duplicate results', 'Fewer chunks', 'Cosine similarity stops working'], a: 1, x: 'Overlap repeats text, so the index grows and the top-k results can contain near-copies of the same passage, wasting prompt space.' },
    { t: 'chunking', q: 'A Markdown policy with clear headings. You want each chunk to be a full section, with the heading kept for citations. Pick:', o: ['Fixed-size', 'Structure-based (document-aware)', 'Sentence-based', 'No chunking'], a: 1, x: 'Structure-based chunking splits on headings and can store the heading as metadata, which is ideal for citations like “Handbook › Medical leave”.' },
    { t: 'embeddings', q: 'Best description of an embedding?', o: ['A compressed copy of the text', 'A list of numbers capturing meaning, where similar meanings lie close together', 'A keyword index', 'The LLM’s answer'], a: 1, x: 'An embedding is a dense vector. Its position in meaning space, not the exact words, is what makes semantic search work.' },
    { t: 'embeddings', q: 'Documents were embedded with model A and questions with model B. Both output 768 numbers. Result?', o: ['Works fine, same size', 'Meaningless scores: different meaning spaces', 'Faster search', 'Only Euclidean distance breaks'], a: 1, x: 'Equal dimensions do not mean compatible spaces. Each model arranges meaning differently. Use one model for both, or re-embed everything.' },
    { t: 'embeddings', q: 'A 3-word query and a 300-word chunk are embedded with the same model. How long are their vectors?', o: ['The chunk’s is 100× longer', 'Exactly the same number of dimensions', 'It depends on the vocabulary', '3 and 300'], a: 1, x: 'An embedding model always outputs a fixed number of dimensions, whatever the input length (up to its input limit).' },
    { t: 'embeddings', q: 'Which is a sparse vector?', o: ['1,536 numbers from an embedding model', 'A vocabulary-sized vector, mostly zeros, one slot per word', 'A 2D point on a chart', 'An HNSW graph'], a: 1, x: 'Keyword methods (TF-IDF, BM25) produce sparse vectors: huge, mostly zeros. Embeddings are dense: shorter, almost all non-zero.' },
    { t: 'embeddings', q: '“I deposited cash at the bank” and “we fished from the river bank”. What does a good embedding model do with “bank”?', o: ['Same meaning in both, same contribution', 'Different meaning depending on the surrounding words', 'Ignores the word', 'Raises an error'], a: 1, x: 'Modern embedding models are contextual: the surrounding words shape the meaning, so the two sentences land in different regions.' },
    { t: 'similarity', q: 'Two vectors point in exactly the same direction; one is 3× longer. Cosine similarity?', o: ['0.33', '1', '3', '0'], a: 1, x: 'Cosine only measures the angle. Same direction means an angle of 0°, so the cosine is 1, whatever the lengths.' },
    { t: 'similarity', q: 'A cosine similarity of 0 means the two texts are…', o: ['Identical', 'Unrelated (arrows at 90°)', 'Opposite in meaning', 'Too long'], a: 1, x: '0 means perpendicular: no shared direction. Opposite would be −1 at 180°.' },
    { t: 'similarity', q: 'The DB reports cosine DISTANCE: chunk A 0.08, chunk B 0.41. Which is more similar to the question?', o: ['Chunk A', 'Chunk B', 'Equal', 'Cannot tell'], a: 0, x: 'Distance = 1 − similarity, so lower is closer. A’s similarity is 0.92 and B’s is 0.59.' },
    { t: 'similarity', q: 'If all vectors are normalised to length 1…', o: ['Dot product gives the same ranking as cosine', 'Euclidean distance stops working', 'All similarities become 1', 'Search becomes impossible'], a: 0, x: 'With unit-length vectors, dot product equals cosine, and Euclidean distance orders results the same way. That is why many systems normalise and then use the cheaper dot product.' },
    { t: 'vectordb', q: 'Why use approximate nearest neighbour (ANN) search for 50 million vectors?', o: ['It is always more accurate', 'Huge speed-up for a small loss in recall', 'It needs no memory', 'It avoids embeddings'], a: 1, x: 'Exact search compares with all 50M vectors. ANN indexes (HNSW, IVF) check a small fraction and occasionally miss a true neighbour: speed vs recall.' },
    { t: 'vectordb', q: 'In an IVF index, you raise nprobe (clusters searched) from 1 to 8. Effect?', o: ['Faster and less accurate', 'Slower and higher recall', 'No change', 'Fewer clusters exist'], a: 1, x: 'More clusters searched means more vectors compared: you are less likely to miss a neighbour sitting just across a cluster border, but each search takes longer.' },
    { t: 'vectordb', q: 'You ask for the top 5 HR chunks and get only 2, though hundreds exist. Most likely cause?', o: ['Pre-filtering', 'Post-filtering: the top 5 were chosen first, then non-HR results removed', 'The vectors are not normalised', 'Chunk overlap'], a: 1, x: 'Post-filtering searches everything first and filters afterwards, so you can end up with fewer than k results. Pre-filtering restricts the search to HR chunks first.' },
    { t: 'vectordb', q: 'Main difference between FAISS and a vector database such as Chroma or Pinecone?', o: ['FAISS cannot do similarity search', 'FAISS is an index library; vector databases add storage, metadata, updates and scaling', 'Pinecone does not use vectors', 'They are identical'], a: 1, x: 'FAISS is a very fast search library you embed in your own code. Vector databases wrap indexes with persistence, metadata filtering, CRUD operations and APIs.' },
    { t: 'search', q: 'Users search “error E-4012” and get generic troubleshooting pages from pure semantic search. Fix?', o: ['Larger chunks', 'Add keyword (BM25) search: go hybrid', 'Lower the temperature', 'Use cosine distance'], a: 1, x: 'Exact rare tokens are BM25’s strength and an embedding’s weakness. Hybrid search keeps semantic matching for normal questions and exact matching for codes.' },
    { t: 'search', q: 'Question: “sick days”. Document: “medical leave”. Why does keyword search miss it?', o: ['BM25 is broken', 'Vocabulary mismatch: no shared words', 'Chunks too small', 'Cosine is negative'], a: 1, x: 'Keyword search can only match words that literally appear. Synonyms need semantic search.' },
    { t: 'search', q: 'In BM25, why does “HR-27” count more than “days”?', o: ['It is longer', 'It is rare across the collection (high IDF)', 'It has a number', 'It appears first'], a: 1, x: 'Inverse document frequency: words found in few chunks are strong evidence; words found everywhere carry little information.' },
    { t: 'search', q: 'You raise k from 3 to 30. Most likely effect?', o: ['Only benefits', 'More likely to include the right chunk, but more noise, cost and lost-in-the-middle risk', 'Fewer tokens used', 'Embedding quality improves'], a: 1, x: 'Higher k improves recall but sends more irrelevant text to the LLM. Re-ranking lets you search wide and still send only a few chunks.' },
    { t: 'better', q: 'Why does Reciprocal Rank Fusion use ranks instead of raw scores?', o: ['Ranks are faster to store', 'BM25 and cosine scores are on different scales; ranks are comparable', 'Scores are secret', 'It only works with two lists'], a: 1, x: 'BM25 scores are unbounded, cosine scores mostly 0–1. Converting to ranks puts both lists on the same footing with no rescaling.' },
    { t: 'better', q: 'With RRF (constant 60), which chunk ends up higher?', o: ['Rank 1 in keyword only, missing from semantic', 'Rank 2 in both lists', 'They tie exactly', 'Neither is scored'], a: 1, x: 'Rank 2 in both: 1/62 + 1/62 ≈ 0.0323. Rank 1 in one list only: 1/61 ≈ 0.0164. RRF rewards agreement.' },
    { t: 'better', q: 'A cross-encoder re-ranker is more accurate than a bi-encoder retriever because it…', o: ['Uses more dimensions', 'Reads the question and the chunk together', 'Is a vector database', 'Skips tokenisation'], a: 1, x: 'Seeing both texts at once lets it judge how they relate. A bi-encoder embeds each separately, before it ever sees the question.' },
    { t: 'better', q: 'Why not run the cross-encoder over all 2 million chunks directly?', o: ['It cannot read chunks', 'It must run once per (question, chunk) pair at query time: far too slow', 'It only supports English', 'It needs the LLM'], a: 1, x: 'Nothing can be precomputed for a cross-encoder. So: a fast retriever narrows to around 50 candidates, then the re-ranker orders those.' },
    { t: 'better', q: 'You switch to a newer embedding model. What re-indexing is needed?', o: ['Only new documents', 'Full re-index: re-embed every chunk', 'None', 'Only the queries'], a: 1, x: 'Vectors from different models live in different spaces. Every stored vector must be regenerated with the new model.' },
    { t: 'better', q: 'An HR policy is withdrawn and its file deleted, but the bot still quotes it. What was missed?', o: ['Re-ranking', 'Deleting that document’s chunks from the index', 'Larger chunks', 'Hybrid search'], a: 1, x: 'The index is a copy. Deleting the source file does nothing to the index unless you delete its chunks too, usually found by a document id in the metadata.' },
    { t: 'better', q: 'How does an incremental re-indexing job know which files to process?', o: ['It re-embeds everything every night', 'It compares a fingerprint (hash) or last-modified date with what was indexed', 'It asks the LLM', 'It checks cosine similarity'], a: 1, x: 'If a file’s content hash or modified date is unchanged, skip it. Only changed, new or deleted files are processed.' },
    { t: 'prompt', q: 'Purpose of “If the answer is not in the context, say you don’t know”?', o: ['To make answers longer', 'To prevent made-up answers when retrieval misses', 'To speed up search', 'To shrink the context window'], a: 1, x: 'Without an escape hatch, a model handed irrelevant chunks tends to answer from memory or guess. This instruction turns a hallucination into an honest “I don’t know”.' },
    { t: 'prompt', q: '25 chunks are sent; the right one is number 13 and the LLM misses it. Name of this effect?', o: ['Vocabulary mismatch', 'Lost in the middle', 'Knowledge cutoff', 'Overfitting'], a: 1, x: 'LLMs attend best to the start and end of long contexts. Send fewer chunks, put the best first, and use a re-ranker.' },
    { t: 'prompt', q: 'Window 8,000 tokens. Instructions 300, question 50, answer reserve 1,000, chunks 500 each. Maximum chunks?', o: ['16', '13', '14', '10'], a: 1, x: '8,000 − 1,350 = 6,650 tokens for chunks; 6,650 ÷ 500 = 13.3, so 13 whole chunks.' },
    { t: 'prompt', q: 'Can RAG eliminate hallucination completely?', o: ['Yes, always', 'No: it reduces it, but bad retrieval or ignored context can still cause it', 'Only with fine-tuning', 'Only with cosine similarity'], a: 1, x: 'RAG grounds the model but does not force it. Retrieval quality, prompt instructions and evaluation all still matter.' },
    { t: 'eval', q: 'A policy changed last month and the bot gives the old answer, with a citation. Most likely cause?', o: ['Hallucination', 'Stale index: the changed document was not re-indexed', 'Chunk overlap', 'Low temperature'], a: 1, x: 'The bot faithfully quoted what is in the index, and the index is out of date. Re-index on change and keep updated dates in the metadata.' },
    { t: 'evaluation', q: '“Did the correct chunk appear anywhere in the top-k?” measures…', o: ['Faithfulness', 'Retrieval recall@k (hit rate)', 'Answer fluency', 'Latency'], a: 1, x: 'That is a retrieval metric. Faithfulness instead checks whether the generated answer is supported by the retrieved context.' },
    { t: 'evaluation', q: 'The answer is fluent and relevant, but one claim appears in none of the retrieved chunks. Which metric catches this?', o: ['Recall@k', 'Faithfulness / groundedness', 'Chunk size', 'Top-k'], a: 1, x: 'Faithfulness checks every claim against the context. An unsupported claim means the model added something from memory or invented it.' },
    { t: 'evaluation', q: 'Over 10 test questions, a correct chunk appears in the top 3 for 8 of them. Hit rate@3?', o: ['0.3', '0.8', '8', '0.27'], a: 1, x: 'Hit rate@k is the share of questions with at least one correct chunk in the top k: 8 of 10 = 0.8.' },
    { t: 'evaluation', q: 'The first correct chunk is ranked 1st for Q1, 2nd for Q2 and not found for Q3. MRR?', o: ['0.5', '0.67', '1.5', '0.33'], a: 0, x: 'Reciprocal ranks are 1, ½ and 0. Their average is 1.5 ÷ 3 = 0.5.' },
    { t: 'evaluation', q: 'An answer is perfectly faithful to its retrieved context, but that context is last year’s policy. Is the answer correct?', o: ['Yes, faithfulness guarantees correctness', 'No: faithful to wrong context is still wrong', 'Only if k is large', 'Only with hybrid search'], a: 1, x: 'Faithfulness only checks answer against context. Correctness needs a reference answer, and fixing it here means re-indexing the updated policy.' },
    { t: 'evaluation', q: 'Retrieval metrics are excellent, but answers often contain facts that are not in the retrieved chunks. Where should you focus?', o: ['Chunk size', 'Generation: grounding instructions, fewer chunks, stronger model', 'The embedding model', 'The vector index'], a: 1, x: 'Retrieval is doing its job; the LLM is adding material. That is a faithfulness problem on the generation side.' },
    { t: 'evaluation', q: 'What is “LLM-as-judge”?', o: ['An LLM that writes the documents', 'A strong LLM grading answers with a rubric, spot-checked by people', 'A vector database feature', 'A type of chunking'], a: 1, x: 'It scales evaluation to thousands of answers cheaply, but judges can be biased or inconsistent, so their verdicts are checked against human ratings on a sample.' },
    { t: 'evaluation', q: 'Why build a fixed golden test set before changing the chunk size?', o: ['To train the LLM', 'To compare before and after on exactly the same questions', 'To speed up search', 'It is required by vector databases'], a: 1, x: 'A fixed test set turns “I think it is better” into a measurement. Re-running it after every change is regression testing.' },
    { t: 'evaluation', q: 'Each test question has exactly one correct chunk. What is the highest possible precision@5?', o: ['1.0', '0.5', '0.2', '5'], a: 2, x: 'At best 1 of the 5 retrieved chunks is correct: 1 ÷ 5 = 0.2. That is why precision and recall are read together, always with k stated.' },
    { t: 'evaluation', q: 'Which metric needs a reference (ground-truth) answer?', o: ['Faithfulness', 'Answer relevance', 'Context recall', 'None of them'], a: 2, x: 'Context recall asks whether retrieval found everything the reference answer needs, so it needs that reference. Faithfulness and answer relevance only compare question, context and answer.' },
  ];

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
