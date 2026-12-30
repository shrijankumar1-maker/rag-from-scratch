// Pure logic behind the demos: chunkers, toy embeddings, similarity, keyword search.
// Every chunker returns ranges [{s, e}] into the original text so the page can colour them in place.
const Core = ((K) => {
  const trimRange = (doc, s, e) => {
    while (s < e && /\s/.test(doc[s])) s++;
    while (e > s && /\s/.test(doc[e - 1])) e--;
    return e > s ? { s, e } : null;
  };
  const keep = (doc, list) => list.map(([s, e]) => trimRange(doc, s, e)).filter(Boolean);

  // Sentence units: each line is split at . ! ? ; headings count as one unit.
  function sentences(doc) {
    const out = [];
    const re = /[^.!?\n]+[.!?]*/g;
    let m;
    while ((m = re.exec(doc))) {
      const r = trimRange(doc, m.index, m.index + m[0].length);
      if (r && /[A-Za-z0-9]/.test(doc.slice(r.s, r.e))) out.push(r);
    }
    return out;
  }

  function chunkFixed(doc, size, overlap) {
    const step = Math.max(1, size - overlap);
    const out = [];
    for (let i = 0; i < doc.length; i += step) {
      const e = Math.min(i + size, doc.length);
      out.push({ s: i, e });
      if (e === doc.length) break;
    }
    return out;
  }

  function chunkSentences(doc, n) {
    const u = sentences(doc);
    const out = [];
    for (let i = 0; i < u.length; i += n) out.push({ s: u[i].s, e: u[Math.min(i + n, u.length) - 1].e });
    return out;
  }

  function chunkParagraphs(doc) {
    const out = [];
    let i = 0;
    for (const line of doc.split('\n')) {
      out.push([i, i + line.length]);
      i += line.length + 1;
    }
    return keep(doc, out);
  }

  function chunkRecursive(doc, size, seps = ['\n\n', '\n', '. ', ' ']) {
    const out = [];
    const push = (s, e) => { const r = trimRange(doc, s, e); if (r) out.push(r); };
    function rec(s, e, lv) {
      if (e - s <= size) return push(s, e);
      if (lv >= seps.length) { for (let i = s; i < e; i += size) push(i, Math.min(i + size, e)); return; }
      const sep = seps[lv];
      const pieces = [];
      let i = s;
      while (i < e) {
        const j = doc.indexOf(sep, i);
        if (j === -1 || j >= e) { pieces.push([i, e]); break; }
        pieces.push([i, j + sep.length]);
        i = j + sep.length;
      }
      if (pieces.length === 1) return rec(s, e, lv + 1);
      let cs = pieces[0][0], ce = cs;
      for (const [a, b] of pieces) {
        if (b - a > size) { if (ce > cs) push(cs, ce); rec(a, b, lv + 1); cs = ce = b; continue; }
        if (b - cs > size) { push(cs, ce); cs = a; }
        ce = b;
      }
      if (ce > cs) push(cs, ce);
    }
    rec(0, doc.length, 0);
    return out;
  }

  function chunkStructure(doc) {
    const out = [];
    const re = /^#+ .*$/gm;
    const starts = [];
    let m;
    while ((m = re.exec(doc))) starts.push(m.index);
    if (!starts.length || starts[0] !== 0) starts.unshift(0);
    starts.forEach((s, i) => out.push([s, i + 1 < starts.length ? starts[i + 1] : doc.length]));
    return keep(doc, out);
  }

  // Toy embedding: add up the meaning directions of known words.
  const words = (t) => (t.toLowerCase().match(/[a-z0-9][a-z0-9'-]*[a-z0-9]|[a-z0-9]/g) || []);
  function embed(text) {
    const v = new Array(K.DIMS.length).fill(0);
    for (const w of words(text)) {
      const d = K.LEX[w];
      if (d) for (const k in d) v[k] += d[k];
    }
    return v;
  }
  const dot = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0);
  const norm = (a) => Math.sqrt(dot(a, a));
  const cosine = (a, b) => {
    const n = norm(a) * norm(b);
    return n === 0 ? 0 : Math.max(-1, Math.min(1, dot(a, b) / n));
  };
  const euclid = (a, b) => Math.sqrt(a.reduce((t, x, i) => t + (x - b[i]) ** 2, 0));

  function chunkSemantic(doc, threshold) {
    const u = sentences(doc);
    const vecs = u.map((r) => embed(doc.slice(r.s, r.e)));
    const sims = vecs.slice(1).map((v, i) => cosine(vecs[i], v));
    const chunks = [];
    let start = 0;
    sims.forEach((sim, i) => {
      if (sim < threshold) { chunks.push({ s: u[start].s, e: u[i].e }); start = i + 1; }
    });
    if (u.length) chunks.push({ s: u[start].s, e: u[u.length - 1].e });
    return { chunks, units: u, sims };
  }

  // Keyword search (BM25): rare words count more, repeated words help, long chunks are slightly penalised.
  const terms = (t) => words(t).filter((w) => !K.STOP.has(w));
  function bm25(query, docs, k1 = 1.2, b = 0.75) {
    const dt = docs.map((d) => terms(d.text));
    const avg = dt.reduce((t, x) => t + x.length, 0) / dt.length;
    const q = [...new Set(terms(query))];
    const idf = {};
    for (const w of q) {
      const df = dt.filter((x) => x.includes(w)).length;
      idf[w] = Math.log(1 + (dt.length - df + 0.5) / (df + 0.5));
    }
    return dt.map((x) => {
      let score = 0;
      const hits = [];
      for (const w of q) {
        const tf = x.filter((y) => y === w).length;
        if (!tf) continue;
        hits.push(w);
        score += idf[w] * (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * x.length / avg));
      }
      return { score, hits };
    });
  }

  const semanticScores = (query, docs) => {
    const q = embed(query);
    return docs.map((d) => cosine(q, embed(d.text)));
  };

  // Blend: alpha = weight on semantic, (1 - alpha) on keyword, after scaling each list to 0..1.
  function hybrid(kw, sem, alpha) {
    const sc = (a) => { const m = Math.max(...a); return a.map((x) => (m > 0 ? x / m : 0)); };
    const k = sc(kw), s = sc(sem);
    return k.map((x, i) => alpha * s[i] + (1 - alpha) * x);
  }

  // Indices sorted best-first.
  const ranks = (scores) => scores.map((x, i) => [x, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map((x) => x[1]);

  // Reciprocal Rank Fusion: each list gives an item 1 / (k + rank) points; rank starts at 1.
  function rrf(lists, k = 60, n) {
    const out = new Array(n).fill(0);
    for (const l of lists) l.forEach((item, r) => { out[item] += 1 / (k + r + 1); });
    return out;
  }

  // Retrieval metrics for one question: ranked ids vs the ids that truly answer it.
  function evalAtK(ranked, gold, k) {
    const top = ranked.slice(0, k);
    const hits = top.filter((id) => gold.includes(id)).length;
    const first = top.findIndex((id) => gold.includes(id));
    return { hit: hits > 0 ? 1 : 0, recall: hits / gold.length, precision: hits / k, rr: first < 0 ? 0 : 1 / (first + 1) };
  }

  // ---- output evaluation (Evaluating LLMs tab) ----
  const normText = (s) => s.toLowerCase().replace(/[.!?,;:]+/g, ' ').replace(/\s+/g, ' ').trim();
  const exactMatch = (a, b) => normText(a) === normText(b);

  // Word overlap with a reference, in the spirit of ROUGE-1: shared words, precision, recall, F1.
  function wordOverlap(ref, cand) {
    const toks = (s) => normText(s).split(' ').filter(Boolean);
    const R = toks(ref), A = toks(cand);
    if (!R.length || !A.length) return { shared: 0, p: 0, r: 0, f1: 0 };
    const left = new Map();
    R.forEach((w) => left.set(w, (left.get(w) || 0) + 1));
    let shared = 0;
    A.forEach((w) => { if (left.get(w) > 0) { shared++; left.set(w, left.get(w) - 1); } });
    const p = shared / A.length, r = shared / R.length;
    return { shared, p, r, f1: shared ? (2 * p * r) / (p + r) : 0 };
  }

  // RAGAS-style context precision: average of precision@k at every rank k that holds a relevant chunk.
  function contextPrecision(relevant) {
    let hits = 0, sum = 0;
    relevant.forEach((rel, i) => { if (rel) { hits++; sum += hits / (i + 1); } });
    return hits ? sum / hits : 0;
  }
  const ratio = (flags) => (flags.length ? flags.filter(Boolean).length / flags.length : 0);

  return {
    exactMatch, wordOverlap, contextPrecision, ratio,
    evalAtK,
    ranks, rrf,
    sentences, chunkFixed, chunkSentences, chunkParagraphs, chunkRecursive, chunkStructure, chunkSemantic,
    words, terms, embed, dot, norm, cosine, euclid, bm25, semanticScores, hybrid,
  };
})(typeof Corpus !== 'undefined' ? Corpus : require('./corpus.js'));
if (typeof module !== 'undefined') module.exports = Core;
