// ---------- helpers ----------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const NS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KC = ['var(--k0)', 'var(--k1)', 'var(--k2)', 'var(--k3)', 'var(--k4)', 'var(--k5)'];
const kc = (i) => KC[i % KC.length];
const f2 = (x) => x.toFixed(2);
const { DOC, CORPUS, DIMS } = Corpus;
const byId = Object.fromEntries(CORPUS.map((c) => [c.id, c]));
const unit = (v) => { const n = Core.norm(v); return n ? v.map((x) => x / n) : v; };
function svgPoint(svg, e) {
  const p = svg.createSVGPoint();
  p.x = e.clientX; p.y = e.clientY;
  return p.matrixTransform(svg.getScreenCTM().inverse());
}
function rng(seed) { // mulberry32: repeatable "random" numbers
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------- step-through controls (Prev / Next / Play, dots, arrow keys) ----------
const steppers = [];
function stepper(ctrlId, n, render) {
  const el = document.getElementById(ctrlId);
  const old = steppers.findIndex((s) => s.el === el); // re-created (e.g. a new scenario): drop the old one
  if (old >= 0) { steppers[old].stop(); steppers.splice(old, 1); }
  el.innerHTML = `<button class="btn prev">Prev</button><button class="btn pri next">Next</button><button class="btn play">Play</button><span class="count"></span><div class="dots">${Array.from({ length: n }, (_, k) => `<button aria-label="Step ${k + 1}"></button>`).join('')}</div>`;
  const prev = $('.prev', el), next = $('.next', el), play = $('.play', el), count = $('.count', el);
  const dots = $$('.dots button', el);
  let i = 0, timer = null;
  const go = (k) => {
    i = Math.max(0, Math.min(n - 1, k));
    prev.disabled = i === 0; next.disabled = i === n - 1;
    count.textContent = `Step ${i + 1} of ${n}`;
    dots.forEach((d, j) => d.setAttribute('aria-current', String(j === i)));
    render(i);
  };
  const stop = () => { clearInterval(timer); timer = null; play.textContent = 'Play'; };
  prev.onclick = () => { stop(); go(i - 1); };
  next.onclick = () => { stop(); go(i + 1); };
  dots.forEach((d, j) => { d.onclick = () => { stop(); go(j); }; });
  play.onclick = () => {
    if (timer) return stop();
    if (i === n - 1) go(0);
    play.textContent = 'Pause';
    timer = setInterval(() => { if (i >= n - 1) stop(); else go(i + 1); }, 3400);
  };
  const s = { el, go, stop, get i() { return i; } };
  steppers.push(s);
  go(0);
  return s;
}
addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
  if (e.target.closest?.('input,textarea,select,[contenteditable]')) return;
  let best = null, bv = 0;
  for (const s of steppers) {
    const r = (s.el.closest('.panel') || s.el).getBoundingClientRect();
    const vis = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    if (vis > bv) { bv = vis; best = s; }
  }
  if (!best || bv < 80) return;
  e.preventDefault();
  best.stop();
  best.go(best.i + (e.key === 'ArrowRight' ? 1 : -1));
});

// ---------- hero: closed book vs open book ----------
function initHero() {
  stepper('heroCtrl', 4, (i) => $$('#heroStage .fade').forEach((el) => el.classList.toggle('on', +el.dataset.s <= i)));
}

// ---------- pipeline ----------
const PQ = 'How many sick days do I get?';
function initPipeline() {
  const svg = $('#pipeSvg');
  const N = {
    docs: [30, 70, 160, 96, 'Documents', 'PDF, web, Word'], chunk: [240, 70, 160, 96, 'Chunking', 'split into pieces'],
    embA: [450, 70, 170, 96, 'Embedding model', 'text → vector'], db: [760, 150, 210, 200, 'Vector database', 'vectors + text + metadata'],
    q: [30, 390, 160, 96, 'Question', 'from the user'], embB: [240, 390, 170, 96, 'Embedding model', 'the same model'],
    search: [450, 390, 170, 96, 'Similarity search', 'nearest vectors'], prompt: [650, 390, 150, 96, 'Prompt builder', 'chunks + question'],
    llm: [850, 390, 120, 96, 'LLM', 'writes answer'], ans: [650, 505, 320, 44, 'Answer with sources', ''],
  };
  const W = {
    w1: 'M190 118H240', w2: 'M400 118H450', w3: 'M620 118H700V230H760', w4: 'M190 438H240', w5: 'M410 438H450',
    w6: 'M560 390V330H760', w7: 'M780 350V390', w8: 'M800 438H850', w9: 'M910 486V505', w11: 'M110 486V498H672V486',
  };
  const node = (id, [x, y, w, h, t, s]) => `<g class="node" id="n-${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12"/>` +
    (h < 50 ? `<text x="${x + 16}" y="${y + 28}">${t}</text>` : `<text x="${x + 14}" y="${y + 28}">${t}</text><text class="sub" x="${x + 14}" y="${y + 48}">${s}</text>`) + '</g>';
  const mini = (x, y, c) => [8, 14, 5, 11, 16, 7].map((h, i) => `<rect x="${x - 12 + i * 4}" y="${y - h / 2}" width="3" height="${h}" fill="${c}"/>`).join('');
  let fill = '';
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) fill += mini(800 + c * 40, 232 + r * 34, kc(c + r));
  svg.innerHTML = `
    <defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--mute)"/></marker></defs>
    <rect class="lanebg" x="10" y="42" width="980" height="140" rx="14"/><text class="lane" x="24" y="30">Phase 1 · Indexing: runs ahead of time</text>
    <rect class="lanebg" x="10" y="376" width="980" height="178" rx="14"/><text class="lane" x="24" y="366">Phase 2 · Query time: runs for every question</text>
    ${Object.entries(W).map(([k, d]) => `<path class="wire" id="${k}" d="${d}" marker-end="url(#arr)"/>`).join('')}
    <path class="wire" id="w10" d="M535 166L325 390" stroke-dasharray="6 6"/><text class="lane" x="446" y="292">same model</text>
    ${Object.entries(N).map(([k, v]) => node(k, v)).join('')}
    <g id="dbfill" opacity="0" style="transition:opacity .5s">${fill}</g>
    <g id="pk"></g>`;
  const layer = $('#pk', svg);
  const shape = (k, c, label) => ({
    doc: '<rect x="-10" y="-13" width="20" height="26" rx="2" fill="var(--panel)" stroke="var(--ink)" stroke-width="1.5"/><path d="M-6 -6h12M-6 -1h12M-6 4h8" stroke="var(--mute)" stroke-width="1.5"/>',
    chunk: `<rect x="-12" y="-7" width="24" height="14" rx="4" fill="${c}"/>`,
    vec: mini(0, 0, c),
    q: '<rect x="-14" y="-11" width="28" height="22" rx="8" fill="var(--ink)"/><text y="5" text-anchor="middle" font-size="14" font-weight="800" fill="var(--bg)">?</text>',
    txt: `<rect x="${-(label || '').length * 3.6 - 9}" y="-11" width="${(label || '').length * 7.2 + 18}" height="22" rx="11" fill="${c}"/><text y="5" text-anchor="middle" font-size="12.5" font-weight="700" fill="#fff">${label}</text>`,
  }[k]);
  let raf = 0;
  const along = (pts, e) => {
    const seg = []; let L = 0;
    for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
    let t = e * L;
    for (let i = 0; i < seg.length; i++) {
      if (t <= seg[i] || i === seg.length - 1) { const f = seg[i] ? Math.min(1, t / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; }
      t -= seg[i];
    }
    return pts[0];
  };
  function animate(list) {
    cancelAnimationFrame(raf);
    layer.innerHTML = '';
    const items = list.map((p) => {
      const g = document.createElementNS(NS, 'g');
      g.innerHTML = `<g>${shape(p.a, p.c, p.l)}</g><g opacity="0">${shape(p.b || p.a, p.c, p.l)}</g>`;
      layer.appendChild(g);
      return { p, g, A: g.firstChild, B: g.lastChild };
    });
    const t0 = performance.now();
    const tick = (now) => {
      let live = false;
      for (const it of items) {
        let t = reduce ? 1 : (now - t0 - (it.p.d || 0)) / 1100;
        if (t < 1) live = true;
        t = Math.max(0, Math.min(1, t));
        const e = t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
        const [x, y] = along(it.p.pts, e);
        it.g.setAttribute('transform', `translate(${x} ${y})`);
        it.g.setAttribute('opacity', t === 0 && it.p.d ? 0 : 1);
        if (it.p.b) { it.A.setAttribute('opacity', e < 0.5 ? 1 : 0); it.B.setAttribute('opacity', e < 0.5 ? 0 : 1); }
      }
      if (live) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  // concrete data for the side panel
  const sec = Core.chunkStructure(DOC).slice(1).map((r) => DOC.slice(r.s, r.e));
  const vecTxt = (t) => '[' + unit(Core.embed(t)).map(f2).join(', ') + ', … ]';
  const sem = Core.semanticScores(PQ, CORPUS);
  const order = Core.ranks(sem);
  const top = order.slice(0, 3).map((i) => CORPUS[i]);
  const cites = top.map((c, i) => `[${i + 1}] (Handbook › ${c.sec}) ${c.text}`).join('\n');
  const promptTxt = `You are Brightleaf’s HR assistant. Answer ONLY from the context.\nIf the answer is not in the context, say "I don't know". Cite sources as [n].\n\nCONTEXT:\n${cites}\n\nQUESTION: ${PQ}`;
  const S = [
    { on: ['docs'], w: [], pk: [0, 1, 2].map((i) => ({ a: 'doc', pts: [[70 + i * 25, -20], [80 + i * 30, 142]], d: i * 160 })),
      h: 'Load the documents', x: `<p>Loaders pull plain text out of each file and clean it: remove page headers and footers, menus, and repeated boilerplate. Useful facts such as file name, title and page number are kept as metadata.</p><div class="chips"><span class="chip">handbook.md</span><span class="chip">expenses-policy.pdf</span><span class="chip">it-faq.html</span></div>` },
    { on: ['chunk'], w: ['w1'], pk: [0, 1, 2, 3].map((i) => ({ a: 'chunk', c: kc(i), pts: [[110, 142], [215, 142], [278 + i * 28, 142]], d: i * 120 })),
      h: 'Split into chunks', x: `<p>Each section of the handbook becomes one chunk here (structure-based chunking). Each chunk will get its own vector.</p><div class="chips">${sec.map((t, i) => `<span class="chip kc" style="--c:${kc(i)}">${esc(t.split('\n')[0].replace(/^#+ /, ''))}: ${esc(t.split('\n')[1].slice(0, 46))}…</span>`).join('')}</div>` },
    { on: ['embA'], w: ['w2'], pk: [0, 1, 2, 3].map((i) => ({ a: 'chunk', b: 'vec', c: kc(i), pts: [[278 + i * 28, 142], [425, 118], [494 + i * 28, 142]], d: i * 140 })),
      h: 'Embed every chunk', x: `<p>The embedding model turns each chunk into a list of numbers. Below are vectors from this page’s 10-direction toy model; real models output 384 to 3,072 numbers.</p>${sec.slice(0, 3).map((t, i) => `<p class="small" style="margin:6px 0 2px"><b style="color:${kc(i)}">${esc(t.split('\n')[0].replace(/^#+ /, ''))}</b></p><div class="vec">${vecTxt(t)}</div>`).join('')}` },
    { on: ['db'], w: ['w3'], pk: [0, 1, 2, 3].map((i) => ({ a: 'vec', c: kc(i), pts: [[494 + i * 28, 142], [700, 118], [700, 230], [800 + i * 40, 232]], d: i * 140 })),
      h: 'Store vector + text + metadata', x: `<p>Each record keeps the vector (for searching), the original text (to send to the LLM later) and metadata (for filters and citations).</p><pre class="vec" style="white-space:pre-wrap">{ id: "handbook-medical", vector: ${vecTxt(sec[1])},\n  text: "${esc(sec[1].split('\n')[1].slice(0, 60))}…",\n  metadata: { source: "handbook.md", section: "Medical leave" } }</pre><p class="small muted">Indexing is done. Everything from here on happens when a user asks something.</p>` },
    { on: ['q'], w: [], pk: [{ a: 'q', pts: [[-20, 462], [110, 462]] }],
      h: 'A user asks a question', x: `<div class="hq" style="margin:0 0 10px">${PQ}</div><p>Note that the handbook never uses the word “sick”. It says “medical leave”. Keyword matching would struggle; meaning-based search will not.</p>` },
    { on: ['embB'], w: ['w4', 'w10'], pk: [{ a: 'q', b: 'vec', c: 'var(--acc)', pts: [[110, 462], [215, 438], [325, 462]] }],
      h: 'Embed the question with the same model', x: `<p>The question goes through the <b>same</b> embedding model, so it lands in the same meaning space as the chunks.</p><div class="vec">${vecTxt(PQ)}</div><p class="small muted">Look at the second number (the “health” direction in our toy model): high for the question and for the medical-leave chunk.</p>` },
    { on: ['search', 'db'], w: ['w5', 'w6'], pk: [{ a: 'vec', c: 'var(--acc)', pts: [[325, 462], [430, 438], [535, 462]] }, { a: 'txt', c: 'var(--acc)', l: 'compare', pts: [[560, 420], [560, 330], [760, 330], [810, 300]], d: 900 }],
      h: 'Similarity search', x: `<p>The question vector is compared with stored vectors using cosine similarity (an ANN index makes this fast). Highest first:</p><div class="bars">${order.slice(0, 5).map((i) => `<div class="bar" style="grid-template-columns:minmax(0,1fr) 46px"><span class="small">${esc(CORPUS[i].text)}</span><em>${f2(sem[i])}</em></div>`).join('')}</div>` },
    { on: ['db', 'prompt'], w: ['w7'], pk: [0, 1, 2].map((i) => ({ a: 'chunk', c: kc(i + 1), pts: [[840 + i * 30, 300], [780, 360], [699 + i * 26, 462]], d: i * 150 })),
      h: 'Retrieve the top-k chunks (k = 3)', x: `<p>The database returns the <b>text</b> of the three closest chunks, with their metadata:</p>${top.map((c, i) => `<p class="chip kc" style="--c:${kc(i + 1)};margin:6px 0">[${i + 1}] ${esc(c.text)} <span class="muted">· ${c.sec}</span></p>`).join('')}` },
    { on: ['prompt'], w: ['w11'], pk: [{ a: 'q', pts: [[110, 462], [110, 498], [672, 498], [672, 462]] }],
      h: 'Augment: build the prompt', x: `<p>Instructions + retrieved chunks + question become one prompt:</p><pre class="prompt" style="font-size:13px">${esc(promptTxt)}</pre>` },
    { on: ['llm', 'ans'], w: ['w8', 'w9'], pk: [{ a: 'doc', pts: [[725, 462], [910, 462]] }, { a: 'txt', c: 'var(--ok)', l: '12 days [1]', pts: [[910, 462], [910, 500], [890, 527]], d: 1000 }],
      h: 'Generate a grounded answer', x: `<div class="bub good" style="margin-bottom:10px">You get up to <b>12 days</b> of paid medical leave per year [1]. If you are off for more than three days in a row, you need a doctor’s certificate [2].</div><p>The LLM wrote this by reading the chunks it was given. Chunk [3] was retrieved but not needed; the model only uses what is relevant. The [n] citations let the reader check the source.</p>` },
  ];
  const detail = $('#pipeDetail');
  stepper('pipeCtrl', S.length, (i) => {
    const done = new Set(S.slice(0, i).flatMap((s) => s.on));
    for (const k in N) { const g = $('#n-' + k, svg); g.classList.toggle('on', S[i].on.includes(k)); g.classList.toggle('done', done.has(k) && !S[i].on.includes(k)); }
    $$('.wire', svg).forEach((w) => w.classList.toggle('on', S[i].w.includes(w.id)));
    $('#dbfill', svg).setAttribute('opacity', i >= 3 ? 1 : 0);
    animate(S[i].pk);
    detail.innerHTML = `<p class="kicker">${i < 4 ? 'Indexing' : 'Query time'} · step ${i + 1}</p><h3>${S[i].h}</h3>${S[i].x}`;
  });
}

// ---------- chunking playground ----------
function initChunking() {
  const P = { size: 200, overlap: 40, n: 2, th: 0.3, rsize: 250 };
  const ST = {
    fixed: { name: 'Fixed-size', ctl: ['size', 'overlap'], run: () => Core.chunkFixed(DOC, P.size, P.overlap),
      how: 'Cuts every N characters, wherever that falls. The overlap slider repeats the end of each chunk at the start of the next.',
      pro: 'Simplest possible; every chunk has the same size.', con: 'Cuts words and sentences in half (see “cut mid-word”).', use: 'Quick baselines; uniform text such as logs.' },
    sentence: { name: 'Sentence-based', ctl: ['n'], run: () => Core.chunkSentences(DOC, P.n),
      how: 'Groups every N sentences into one chunk. Headings count as a sentence here.', pro: 'Never breaks a sentence.', con: 'Uneven sizes; blind to topic changes, so a chunk can span two sections.', use: 'Prose such as articles and emails.' },
    para: { name: 'Paragraph / line', ctl: [], run: () => Core.chunkParagraphs(DOC),
      how: 'Splits at the author’s own line breaks.', pro: 'Natural units of thought.', con: 'Every heading becomes a tiny chunk with almost no meaning on its own.', use: 'Well-written documents with medium-length paragraphs.' },
    recursive: { name: 'Recursive', ctl: ['rsize'], run: () => Core.chunkRecursive(DOC, P.rsize),
      how: 'Tries the biggest separator first (blank lines), then line breaks, then sentence ends, then spaces, only going finer when a piece is still over the limit.', pro: 'Keeps natural units where it can and caps the size. The usual default.', con: 'You still have to pick the size limit.', use: 'Almost anything: a strong first choice.' },
    structure: { name: 'Structure-based', ctl: [], run: () => Core.chunkStructure(DOC),
      how: 'Splits at headings (Markdown #, HTML tags, document sections). The heading stays with its text.', pro: 'Chunks match how the author organised the content; the heading is ready-made metadata.', con: 'Needs structured documents; long sections stay long.', use: 'Manuals, wikis, policies, Markdown, HTML, code.' },
    semantic: { name: 'Semantic', ctl: ['th'], run: () => Core.chunkSemantic(DOC, P.th).chunks,
      how: 'Embeds every sentence, measures how similar each one is to the next, and cuts where similarity drops below the threshold.', pro: 'Each chunk stays on one topic, even without headings.', con: 'Embeds every sentence (slower, costs more); the threshold needs tuning; uneven sizes.', use: 'Long unstructured text that drifts between topics, such as transcripts.' },
  };
  const CTL = {
    size: ['chSize', 'Chunk size (characters)', 60, 600, 10], overlap: ['chOverlap', 'Overlap (characters)', 0, 300, 10],
    n: ['chN', 'Sentences per chunk', 1, 5, 1], rsize: ['chRsize', 'Size limit (characters)', 80, 600, 10], th: ['chTh', 'Similarity threshold', 0, 1, 0.05],
  };
  let cur = 'fixed';
  const seg = $('#chStrat');
  seg.innerHTML = Object.entries(ST).map(([k, s]) => `<button data-k="${k}" aria-pressed="${k === cur}">${s.name}</button>`).join('');
  seg.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; cur = b.dataset.k; $$('button', seg).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); params(); draw(); };
  function params() {
    $('#chParams').innerHTML = ST[cur].ctl.map((k) => { const [id, lab, mn, mx, st] = CTL[k]; return `<label class="rng"><span>${lab}: <b id="${id}V">${P[k]}</b></span><input type="range" id="${id}" min="${mn}" max="${k === 'overlap' ? Math.floor(P.size / 2) : mx}" step="${st}" value="${P[k]}" data-p="${k}"></label>`; }).join('');
    $$('#chParams input').forEach((inp) => inp.addEventListener('input', () => {
      P[inp.dataset.p] = +inp.value;
      if (inp.dataset.p === 'size') { const o = $('#chOverlap'); o.max = Math.floor(P.size / 2); P.overlap = Math.min(P.overlap, +o.max); o.value = P.overlap; $('#chOverlapV').textContent = P.overlap; }
      $('#' + inp.id + 'V').textContent = inp.value;
      draw();
    }));
  }
  function draw() {
    const ch = ST[cur].run();
    const pts = [...new Set([0, DOC.length, ...ch.flatMap((c) => [c.s, c.e])])].sort((a, b) => a - b);
    const starts = new Map(ch.map((c, i) => [c.s, i]));
    let html = '';
    for (let j = 0; j < pts.length - 1; j++) {
      const a = pts[j], b = pts[j + 1];
      const cov = ch.map((c, i) => (c.s <= a && c.e >= b ? i : -1)).filter((i) => i >= 0);
      const tag = starts.has(a) ? `<sup style="--c:${kc(starts.get(a))}">${starts.get(a) + 1}</sup>` : '';
      const t = esc(DOC.slice(a, b));
      if (!cov.length) html += tag + `<span class="gap">${t}</span>`;
      else if (cov.length === 1) html += tag + `<mark style="--c:${kc(cov[0])}">${t}</mark>`;
      else html += tag + `<mark class="ov" style="--c:${kc(cov[0])};--c2:${kc(cov[1])}">${t}</mark>`;
    }
    $('#chDoc').innerHTML = html;
    const sz = ch.map((c) => c.e - c.s);
    const w = /[A-Za-z0-9]/;
    const mid = ch.filter((c) => (c.e < DOC.length && w.test(DOC[c.e - 1]) && w.test(DOC[c.e])) || (c.s > 0 && w.test(DOC[c.s - 1]) && w.test(DOC[c.s]))).length;
    const ov = ch.slice(1).reduce((t, c, i) => t + Math.max(0, ch[i].e - c.s), 0);
    $('#chStats').innerHTML = `<div><b>${ch.length}</b>chunks</div><div><b>${Math.round(sz.reduce((a, b) => a + b, 0) / sz.length)}</b>average characters</div><div><b>${Math.min(...sz)}–${Math.max(...sz)}</b>smallest–largest</div><div class="${mid ? 'warn' : ''}"><b>${mid}</b>cut mid-word</div><div><b>${ov}</b>overlapping characters</div>`;
    const s = ST[cur];
    $('#chWhy').innerHTML = `<h4 style="margin-top:0">${s.name}</h4><p style="margin:0 0 6px">${s.how}</p><div class="why"><div><b>Good</b>${s.pro}</div><div><b>Watch out</b>${s.con}</div><div><b>Use for</b>${s.use}</div></div>`;
    $('#chList').innerHTML = ch.map((c, i) => `<div class="citem" style="--c:${kc(i)}"><small>Chunk ${i + 1} · ${c.e - c.s} characters · about ${Math.ceil((c.e - c.s) / 4)} tokens</small>${esc(DOC.slice(c.s, c.e))}</div>`).join('');
    if (cur === 'semantic') {
      const r = Core.chunkSemantic(DOC, P.th);
      const t = (u) => DOC.slice(u.s, u.e).slice(0, 40);
      $('#chSims').innerHTML = `<h4>Similarity between neighbouring sentences</h4><div class="sims">${r.sims.map((x, i) => `<i class="${x < P.th ? 'cut' : ''}" style="height:${Math.max(2, x * 100)}%" title="${esc(t(r.units[i]))} → ${esc(t(r.units[i + 1]))}: ${f2(x)}"></i>`).join('')}<span class="th" style="bottom:${P.th * 100}%"></span></div><p class="note">Each bar compares one sentence with the next. Red bars fall below the dashed threshold, so a new chunk starts there. Drag the threshold up and chunks get smaller.</p>`;
    } else $('#chSims').innerHTML = '';
  }
  params(); draw();
}

// ---------- embeddings ----------
function initEmbeddings() {
  $('#embTok').innerHTML = ['I', 'feel', 'un', 'well', ',', 'can', 'I', 'take', 'a', 'day', 'off', '?'].map((t) => `<span class="tok">${t}</span>`).join('');
  const cols = [[60, 4], [200, 5], [340, 5], [480, 3]];
  let net = '';
  cols.forEach(([x, n], ci) => {
    const ys = Array.from({ length: n }, (_, k) => 45 + (k - (n - 1) / 2) * 17);
    if (ci < cols.length - 1) { const [x2, n2] = cols[ci + 1]; const ys2 = Array.from({ length: n2 }, (_, k) => 45 + (k - (n2 - 1) / 2) * 17); ys.forEach((y) => ys2.forEach((y2) => { net += `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="var(--line)" stroke-width="1"/>`; })); }
    ys.forEach((y) => { net += `<circle cx="${x}" cy="${y}" r="6" fill="var(--panel)" stroke="var(--k1)" stroke-width="2"/>`; });
  });
  $('#embNet').innerHTML = `<text x="0" y="49" font-size="13" fill="var(--mute)">tokens →</text>${net}<text x="510" y="49" font-size="13" fill="var(--mute)">→ vector</text>`;
  const r = rng(7);
  const vals = Array.from({ length: 12 }, () => (r() * 2 - 1) * 0.9);
  $('#embCells').innerHTML = vals.map((v) => `<span style="background:color-mix(in srgb,${v > 0 ? 'var(--k1)' : 'var(--k0)'} ${Math.round(40 + Math.abs(v) * 60)}%,var(--k5))">${v.toFixed(2)}</span>`).join('') + '<span style="color:var(--mute);min-width:auto">… 372 more</span>';
  stepper('embCtrl', 5, (i) => $$('#embStage .fade').forEach((el) => el.classList.toggle('on', +el.dataset.s <= i)));

  // toy model bars
  const presets = ['I feel unwell, can I take a day off?', 'Employees can take up to 12 days of paid medical leave per year.', 'My laptop crashed and I lost my password', 'Who pays for my hotel and dinner on a client trip?'];
  $('#toyPresets').innerHTML = presets.map((p) => `<button>${esc(p)}</button>`).join('');
  $('#toyPresets').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; $('#toyIn').value = b.textContent; bars(); };
  const bars = () => {
    const v = unit(Core.embed($('#toyIn').value));
    const any = v.some((x) => x > 0);
    $('#toyBars').innerHTML = any ? DIMS.map((d, i) => `<div class="bar"><span>${d}</span><i style="width:${Math.max(0, v[i]) * 100}%"></i><em>${f2(v[i])}</em></div>`).join('') : '<p class="muted">None of these words are in the toy model’s small vocabulary, so the vector is all zeros. A real model knows tens of thousands of word pieces.</p>';
  };
  $('#toyIn').addEventListener('input', bars);
  bars();

  // meaning map
  const svg = $('#mapSvg');
  const names = ['money', 'pets', 'food & outdoors', 'health & leave', 'sport'];
  const C = names.map((_, c) => { const p = Data.MAP.filter((m) => m[3] === c); return [p.reduce((t, m) => t + m[1], 0) / p.length, p.reduce((t, m) => t + m[2], 0) / p.length]; });
  const colorOf = [2, 1, 3, 0, 4];
  let q = Data.MAPQ[0].slice();
  const draw = () => {
    const near = Data.MAP.map((m) => [Math.hypot(m[1] - q[1], m[2] - q[2]), m]).sort((a, b) => a[0] - b[0]).slice(0, 3);
    const lab = (x, y, t, cls = '') => `<text class="${cls}" x="${x > 560 ? x - 10 : x + 10}" y="${y + 4}" text-anchor="${x > 560 ? 'end' : 'start'}">${esc(t)}</text>`;
    svg.innerHTML = C.map(([x, y], c) => `<circle cx="${x}" cy="${y}" r="105" fill="${kc(colorOf[c])}" opacity=".09"/><text x="${x}" y="${y - 82}" text-anchor="middle" font-size="14" font-weight="700" fill="${kc(colorOf[c])}">${names[c]}</text>`).join('') +
      near.map(([, m]) => `<line x1="${q[1]}" y1="${q[2]}" x2="${m[1]}" y2="${m[2]}" stroke="var(--acc)" stroke-width="2.5" stroke-dasharray="6 5"/>`).join('') +
      Data.MAP.map((m) => `<g class="pt"><circle cx="${m[1]}" cy="${m[2]}" r="6" fill="${kc(colorOf[m[3]])}"/>${lab(m[1], m[2], m[0])}</g>`).join('') +
      `<g><path d="M${q[1]} ${q[2] - 12}l3.5 8 8.5 .8-6.5 5.6 2 8.4-7.5-4.4-7.5 4.4 2-8.4-6.5-5.6 8.5-.8z" fill="var(--acc)" stroke="var(--panel)" stroke-width="1.5"/>${lab(q[1] + 6, q[2] + 20, q[0], 'ql')}</g>`;
    $('#mapNote').innerHTML = `<b>Nearest neighbours of “${esc(q[0])}”:</b> ${near.map(([, m]) => esc(m[0])).join(' · ')}. ${Data.MAPN[q[0]] || ''}`;
  };
  $('#mapQ').innerHTML = Data.MAPQ.map((m, i) => `<button aria-pressed="${i === 0}">${esc(m[0])}</button>`).join('');
  $('#mapQ').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; q = Data.MAPQ[$$('#mapQ button').indexOf(b)].slice(); $$('#mapQ button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); draw(); };
  svg.addEventListener('click', (e) => { const p = svgPoint(svg, e); q = ['your point', Math.round(p.x), Math.round(p.y)]; $$('#mapQ button').forEach((x) => x.setAttribute('aria-pressed', 'false')); draw(); });
  draw();
}

// ---------- cosine similarity ----------
function initCosine() {
  const svg = $('#cosSvg');
  const O = 220, S = 50, LIM = 4.2;
  let A = [3, 1], B = [2.4, 2.2];
  const P = [['Same direction, B 3× longer', [1.2, 0.6], [3.6, 1.8]], ['Close in meaning', [3, 1], [2.6, 2]], ['Right angle', [3, 0], [0, 2.6]], ['Opposite', [2, 1.5], [-2.4, -1.8]]];
  $('#cosPresets').innerHTML = P.map((p) => `<button>${p[0]}</button>`).join('');
  $('#cosPresets').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const p = P[$$('#cosPresets button').indexOf(b)]; A = p[1].slice(); B = p[2].slice(); $('#cosNorm').checked = false; draw(); };
  const X = (v) => O + v[0] * S, Y = (v) => O - v[1] * S;
  let grid = '';
  for (let k = -4; k <= 4; k++) grid += `<line x1="${O + k * S}" y1="10" x2="${O + k * S}" y2="430" stroke="var(--line)" stroke-width="${k ? 1 : 2}"/><line x1="10" y1="${O + k * S}" x2="430" y2="${O + k * S}" stroke="var(--line)" stroke-width="${k ? 1 : 2}"/>`;
  const read = $('#cosRead'), gauge = $('#cosGauge i'), verdict = $('#cosVerdict');
  function draw() {
    if ($('#cosNorm').checked) { A = unit(A); B = unit(B); }
    const la = Core.norm(A), lb = Core.norm(B);
    const zero = la < 0.05 || lb < 0.05;
    const cos = Core.cosine(A, B);
    const ang = zero ? null : Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI;
    const a1 = Math.atan2(A[1], A[0]), a2 = Math.atan2(B[1], B[0]);
    let d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    const R = 34, p1 = [O + R * Math.cos(a1), O - R * Math.sin(a1)], p2 = [O + R * Math.cos(a1 + d), O - R * Math.sin(a1 + d)];
    const arc = zero ? '' : `<path d="M${p1[0]} ${p1[1]}A${R} ${R} 0 0 ${d > 0 ? 0 : 1} ${p2[0]} ${p2[1]}" fill="none" stroke="var(--ink)" stroke-width="2"/>`;
    const arrow = (v, c, n) => `<line x1="${O}" y1="${O}" x2="${X(v)}" y2="${Y(v)}" stroke="${c}" stroke-width="5" stroke-linecap="round"/><circle class="h" data-v="${n}" cx="${X(v)}" cy="${Y(v)}" r="22" fill="transparent" style="cursor:grab"/><circle cx="${X(v)}" cy="${Y(v)}" r="11" fill="${c}" stroke="var(--panel)" stroke-width="3" pointer-events="none"/><text x="${X(v) + 16}" y="${Y(v) - 14}" font-size="18" font-weight="800" fill="${c}" pointer-events="none">${n}</text>`;
    svg.innerHTML = grid + `<circle cx="${O}" cy="${O}" r="${S}" fill="none" stroke="var(--mute)" stroke-dasharray="4 4"/>` + `<line x1="${X(A)}" y1="${Y(A)}" x2="${X(B)}" y2="${Y(B)}" stroke="var(--k2)" stroke-width="2.5" stroke-dasharray="5 4"/>` + arc + arrow(A, 'var(--acc)', 'A') + arrow(B, 'var(--blue)', 'B');
    const eu = Core.euclid(A, B), dt = Core.dot(A, B);
    read.innerHTML = `<div class="big"><b>${zero ? '—' : f2(cos)}</b>Cosine similarity</div><div><b>${zero ? '—' : Math.round(ang) + '°'}</b>Angle between</div><div><b>${f2(dt)}</b>Dot product</div><div><b style="color:var(--k2)">${f2(eu)}</b>Euclidean distance (dashed)</div><div class="sm"><b>A ${f2(la)}<br>B ${f2(lb)}</b>Arrow lengths</div>`;
    gauge.style.left = zero ? '50%' : `${(cos + 1) * 50}%`;
    let v = zero ? 'A zero-length arrow has no direction, so cosine similarity is undefined.' :
      cos > 0.9 ? 'Nearly the same direction: very similar meaning.' : cos > 0.5 ? 'Pointing roughly the same way: related meaning.' : cos > -0.15 ? 'About 90° apart: unrelated.' : 'Pointing opposite ways: opposite meaning (rare for real text embeddings).';
    if (!zero && cos > 0.98 && Math.abs(la - lb) > 1) v += ' Notice the lengths differ a lot, so the Euclidean distance is large, yet cosine is still 1: cosine ignores length.';
    if ($('#cosNorm').checked && !zero) v += ` Both have length 1, so dot product (${f2(dt)}) equals cosine.`;
    verdict.textContent = v;
  }
  let drag = null;
  svg.addEventListener('pointerdown', (e) => { const h = e.target.closest('.h'); if (!h) return; drag = h.dataset.v; svg.setPointerCapture(e.pointerId); e.preventDefault(); });
  svg.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const p = svgPoint(svg, e);
    const v = [Math.max(-LIM, Math.min(LIM, (p.x - O) / S)), Math.max(-LIM, Math.min(LIM, (O - p.y) / S))];
    if (drag === 'A') A = v; else B = v;
    draw();
  });
  const end = () => { drag = null; };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  $('#cosNorm').addEventListener('change', draw);
  draw();
}
