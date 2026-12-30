const test = require('node:test');
const assert = require('node:assert/strict');
const { DOC, CORPUS } = require('../src/corpus.js');
const C = require('../src/core.js');

const inBounds = (r) => r.every((c) => c.s >= 0 && c.e <= DOC.length && c.s < c.e);
const texts = (r) => r.map((c) => DOC.slice(c.s, c.e));

test('fixed-size chunks respect size and overlap', () => {
  const r = C.chunkFixed(DOC, 200, 50);
  assert.ok(inBounds(r));
  assert.ok(r.every((c) => c.e - c.s <= 200));
  assert.equal(r[1].s, 150); // step = size - overlap
  assert.equal(r.at(-1).e, DOC.length);
});

test('fixed-size: overlap >= size does not loop forever', () => {
  const r = C.chunkFixed(DOC, 100, 100);
  assert.ok(r.length > 0 && r.length <= DOC.length);
});

test('sentence chunks never cut a sentence', () => {
  const r = C.chunkSentences(DOC, 2);
  assert.ok(inBounds(r));
  for (const t of texts(r)) assert.match(t, /([.!?]|[A-Za-z])$/);
  assert.ok(texts(r).some((t) => t.endsWith('carried over to the next year.')));
});

test('paragraph chunks split on blank lines; headings become their own tiny chunks', () => {
  const t = texts(C.chunkParagraphs(DOC));
  assert.ok(t.includes('## Medical leave'));
  assert.ok(t.some((x) => x.startsWith('Employees can take up to 12 days')));
});

test('recursive chunks stay under the size limit', () => {
  for (const size of [80, 150, 300, 600]) {
    const r = C.chunkRecursive(DOC, size);
    assert.ok(inBounds(r));
    assert.ok(r.every((c) => c.e - c.s <= size), `size ${size}`);
  }
  // with a generous limit, sections stay whole (split at paragraph breaks first)
  const big = texts(C.chunkRecursive(DOC, 600));
  assert.ok(big.some((x) => x.includes('## Medical leave') && x.includes('cannot be carried over')));
});

test('structure chunks: one per heading section', () => {
  const t = texts(C.chunkStructure(DOC));
  assert.equal(t.length, 5);
  assert.ok(t[2].startsWith('## Medical leave') && t[2].endsWith('cannot be carried over.'));
});

test('semantic chunks cut at topic changes', () => {
  const t = texts(C.chunkSemantic(DOC, 0.3).chunks);
  const med = t.find((x) => x.includes('12 days of paid medical'));
  assert.ok(med.includes("doctor's certificate"), 'medical sentences stay together');
  assert.ok(!med.includes('Travel expenses'), 'travel starts a new chunk');
  const it = t.find((x) => x.includes('laptop stops'));
  assert.ok(!it.includes('receipts'));
});

test('cosine / dot / euclid basics and zero vector', () => {
  assert.equal(C.cosine([1, 0], [2, 0]), 1);
  assert.equal(Math.round(C.cosine([1, 0], [0, 3]) * 1e6), 0);
  assert.equal(C.cosine([1, 0], [-1, 0]), -1);
  assert.equal(C.cosine([0, 0], [1, 1]), 0);
  assert.equal(C.dot([1, 2], [3, 4]), 11);
  assert.equal(C.euclid([0, 0], [3, 4]), 5);
});

test('semantic search: "sick days" finds medical leave without sharing the word', () => {
  const s = C.semanticScores('How many sick days do I get?', CORPUS);
  const best = CORPUS[s.indexOf(Math.max(...s))];
  assert.equal(best.id, 'c4');
});

test('keyword search: exact code "Form HR-27" wins', () => {
  const k = C.bm25('What is Form HR-27?', CORPUS);
  const top = k.map((x, i) => [x.score, i]).sort((a, b) => b[0] - a[0])[0][1];
  assert.equal(CORPUS[top].id, 'c7');
  assert.ok(k[top].hits.includes('hr-27'));
});

test('keyword search: "sick" matches nothing in medical chunk', () => {
  const k = C.bm25('sick', CORPUS);
  assert.ok(k.every((x) => x.score === 0));
});

test('nonsense query gives zeros, never NaN', () => {
  const s = C.semanticScores('zzz qqq', CORPUS);
  assert.ok(s.every((x) => x === 0));
  const h = C.hybrid(C.bm25('zzz', CORPUS).map((x) => x.score), s, 0.5);
  assert.ok(h.every((x) => x === 0));
});

test('hybrid blends normalised scores', () => {
  const h = C.hybrid([2, 1, 0], [0, 0.5, 1], 0.5);
  assert.deepEqual(h.map((x) => +x.toFixed(2)), [0.5, 0.5, 0.5]);
  assert.deepEqual(C.hybrid([2, 1, 0], [0, 0.5, 1], 1), [0, 0.5, 1]);
});

test('RRF: rewards chunks ranked well in both lists', () => {
  // list = array of item indices in rank order
  const f = C.rrf([[0, 1, 2], [2, 1, 0]], 60, 3);
  // item 1 is 2nd in both: 2/62 = 0.03226 ; items 0 and 2: 1/61 + 1/63 = 0.03227
  assert.ok(Math.abs(f[1] - 2 / 62) < 1e-9);
  assert.ok(Math.abs(f[0] - (1 / 61 + 1 / 63)) < 1e-9);
  const g = C.rrf([[0, 1], [1, 2]], 60, 3);
  assert.equal(g.indexOf(Math.max(...g)), 1);
  assert.equal(g[2] > 0 && g[0] > 0, true);
});

test('ranks(): indices sorted by score, best first', () => {
  assert.deepEqual(C.ranks([0.2, 0.9, 0.5]), [1, 2, 0]);
});

test('evalAtK: hit, recall, precision, reciprocal rank', () => {
  const r = C.evalAtK(['a', 'b', 'c', 'd'], ['b', 'd'], 3);
  assert.deepEqual(r, { hit: 1, recall: 0.5, precision: 1 / 3, rr: 0.5 });
  const miss = C.evalAtK(['a', 'b', 'c'], ['z'], 3);
  assert.deepEqual(miss, { hit: 0, recall: 0, precision: 0, rr: 0 });
  assert.equal(C.evalAtK(['x', 'y'], ['x'], 1).rr, 1);
});

test('exactMatch ignores case, spaces and trailing punctuation only', () => {
  assert.equal(C.exactMatch('12 days per year.', ' 12 Days per year '), true);
  assert.equal(C.exactMatch('12 days per year', 'twelve days per year'), false);
});

test('wordOverlap: precision, recall and F1 of shared words', () => {
  const r = C.wordOverlap('paid medical leave per year', 'paid leave each year');
  assert.equal(r.shared, 3);           // paid, leave, year
  assert.ok(Math.abs(r.p - 3 / 4) < 1e-9);
  assert.ok(Math.abs(r.r - 3 / 5) < 1e-9);
  assert.ok(Math.abs(r.f1 - 2 * (0.75 * 0.6) / 1.35) < 1e-9);
  assert.deepEqual(C.wordOverlap('a b', ''), { shared: 0, p: 0, r: 0, f1: 0 });
});

test('contextPrecision: mean precision at each relevant rank', () => {
  assert.equal(C.contextPrecision([true, true, false]), 1);
  assert.ok(Math.abs(C.contextPrecision([false, false, true, true]) - (1 / 3 + 2 / 4) / 2) < 1e-9);
  assert.equal(C.contextPrecision([false, false]), 0);
});

test('ratio: share of true flags', () => {
  assert.equal(C.ratio([true, false, true, true]), 0.75);
  assert.equal(C.ratio([]), 0);
});
