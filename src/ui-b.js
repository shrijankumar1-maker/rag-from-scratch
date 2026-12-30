// ---------- vector DB: brute force vs IVF, metadata filters ----------
function initIVF() {
  const svg = $('#ivfSvg');
  const r = rng(42);
  const centers = [[140, 105], [330, 315], [500, 115], [700, 310], [810, 100], [130, 335]];
  const depts = ['HR', 'HR', 'Finance', 'Finance', 'IT', 'IT'];
  const gauss = () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };
  const pts = [];
  centers.forEach(([cx, cy], c) => {
    for (let k = 0; k < 20; k++) pts.push({ x: Math.max(18, Math.min(882, cx + gauss() * 55)), y: Math.max(18, Math.min(412, cy + gauss() * 42)), d: r() < 0.25 ? depts[Math.floor(r() * 6)] : depts[c] });
  });
  const cent = centers.map((_, c) => { const p = pts.slice(c * 20, c * 20 + 20); return [p.reduce((t, q) => t + q.x, 0) / 20, p.reduce((t, q) => t + q.y, 0) / 20]; });
  const near = (x, y) => cent.map((c, i) => [Math.hypot(c[0] - x, c[1] - y), i]).sort((a, b) => a[0] - b[0]).map((z) => z[1]);
  pts.forEach((p) => { p.c = near(p.x, p.y)[0]; });
  const st = { mode: 'ivf', np: 1, dept: '', when: 'pre', q: { x: 238, y: 222 } };
  const segs = (id, opts, key) => {
    const el = $('#' + id);
    el.innerHTML = opts.map(([v, l]) => `<button data-v="${v}" aria-pressed="${st[key] === v}">${l}</button>`).join('');
    el.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; st[key] = b.dataset.v; $$('button', el).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); draw(); };
  };
  segs('ivfMode', [['exact', 'Brute force (exact)'], ['ivf', 'IVF clusters (approximate)']], 'mode');
  segs('ivfWhen', [['pre', 'Pre-filter'], ['post', 'Post-filter']], 'when');
  $('#np').addEventListener('input', (e) => { st.np = +e.target.value; $('#npV').textContent = st.np; draw(); });
  $('#ivfDept').addEventListener('change', (e) => { st.dept = e.target.value; draw(); });
  svg.addEventListener('click', (e) => { const p = svgPoint(svg, e); st.q = { x: p.x, y: p.y }; draw(); });
  const dist = (a) => Math.hypot(a.x - st.q.x, a.y - st.q.y);
  function draw() {
    const ok = (p) => !st.dept || p.d === st.dept;
    const order = near(st.q.x, st.q.y);
    const probed = st.mode === 'exact' ? order : order.slice(0, st.np);
    let cand = pts.filter((p) => probed.includes(p.c));
    if (st.dept && st.when === 'pre') cand = cand.filter(ok);
    let res = cand.slice().sort((a, b) => dist(a) - dist(b)).slice(0, 3);
    if (st.dept && st.when === 'post') res = res.filter(ok);
    const truth = pts.filter(ok).sort((a, b) => dist(a) - dist(b)).slice(0, 3);
    const found = truth.filter((t) => res.includes(t)).length;
    const comps = (st.mode === 'ivf' ? cent.length : 0) + cand.length;
    const missed = truth.filter((t) => !res.includes(t));
    $('#np').disabled = st.mode === 'exact';
    svg.innerHTML =
      pts.map((p, i) => {
        const on = st.mode === 'exact' || probed.includes(p.c);
        const fill = kc(p.c);
        const hollow = st.dept && !ok(p);
        return `<circle class="${on ? 'ping' : ''}" style="animation-delay:${on ? (i % 40) * 12 : 0}ms" cx="${p.x}" cy="${p.y}" r="5.5" fill="${hollow ? 'var(--panel)' : fill}" stroke="${fill}" stroke-width="2" opacity="${on ? 1 : 0.22}"/>`;
      }).join('') +
      cent.map((c, i) => `<path d="M${c[0] - 9} ${c[1] - 9}l18 18m0 -18l-18 18" stroke="${kc(i)}" stroke-width="${st.mode === 'ivf' && probed.includes(i) ? 5 : 3}" opacity="${st.mode === 'ivf' ? 1 : 0.35}"/>`).join('') +
      res.map((p) => `<line x1="${st.q.x}" y1="${st.q.y}" x2="${p.x}" y2="${p.y}" stroke="var(--ink)" stroke-width="2"/><circle cx="${p.x}" cy="${p.y}" r="9" fill="none" stroke="var(--ink)" stroke-width="3"/>`).join('') +
      missed.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="13" fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-dasharray="4 3"/><text x="${p.x + 16}" y="${p.y + 4}" font-size="13" font-weight="700" fill="var(--acc)">missed</text>`).join('') +
      `<path d="M${st.q.x} ${st.q.y - 15}l4.4 10 10.6 1-8.1 7 2.5 10.5-9.4-5.5-9.4 5.5 2.5-10.5-8.1-7 10.6-1z" fill="var(--acc)" stroke="var(--panel)" stroke-width="2"/>`;
    $('#ivfRead').innerHTML = `<div class="big"><b>${comps}</b>comparisons (${pts.length} vectors stored${st.mode === 'ivf' ? ', incl. 6 centres' : ''})</div><div><b>${res.length} of 3</b>results returned</div><div><b>${truth.length ? Math.round(found / truth.length * 100) : 100}%</b>recall: true top-3 found</div>`;
    const notes = [];
    if (st.mode === 'exact') notes.push('Brute force compares the question with every stored vector, so it can never miss, but the work grows with every vector you add.');
    else notes.push(`IVF compared the question with 6 cluster centres, then searched only ${st.np === 1 ? 'the nearest cluster' : `the nearest ${st.np} clusters`}.`);
    if (missed.length && st.mode === 'ivf' && !(st.dept && st.when === 'post')) notes.push(`It missed ${missed.length} true neighbour${missed.length > 1 ? 's' : ''} sitting in a cluster it did not search. Raise nprobe to fix it, at the cost of more comparisons.`);
    if (st.dept && st.when === 'post' && res.length < 3) notes.push(`Post-filter: the top 3 overall contained only ${res.length} ${st.dept} vector${res.length === 1 ? '' : 's'}, so you got fewer than 3 results. Switch to pre-filter.`);
    if (st.dept && st.when === 'pre') notes.push(`Pre-filter: only ${st.dept} vectors (filled dots) were searched. Hollow dots belong to other departments.`);
    $('#ivfNote').textContent = notes.join(' ');
  }
  draw();
}

// ---------- HNSW ----------
function initHNSW() {
  const svg = $('#hnswSvg');
  const r = rng(5);
  const P = Array.from({ length: 18 }, () => [r(), r()]);
  const byU = P.map((p, i) => [p[0], i]).sort((a, b) => a[0] - b[0]).map((z) => z[1]);
  const L2 = [byU[0], byU[9], byU[17]];
  const L1 = [...L2, byU[3], byU[6], byU[12], byU[14]];
  const layers = [byU, L1, L2];
  const Y0 = [228, 124, 20];
  const Q = [0.9, 0.78];
  const xy = (u, v, L) => [70 + u * 360 + v * 60, Y0[L] + 15 + v * 55];
  const d = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]);
  const dq = (i) => Math.hypot(P[i][0] - Q[0], P[i][1] - Q[1]);
  const nb = layers.map((ids) => {
    const m = new Map(ids.map((i) => [i, new Set()]));
    ids.forEach((i) => ids.filter((j) => j !== i).sort((a, b) => d(i, a) - d(i, b)).slice(0, 2).forEach((j) => { m.get(i).add(j); m.get(j).add(i); }));
    return m;
  });
  let cur = L2[0];
  const route = [];
  for (let L = 2; L >= 0; L--) {
    const path = [cur];
    for (;;) {
      const best = [...nb[L].get(cur)].sort((a, b) => dq(a) - dq(b))[0];
      if (best === undefined || dq(best) >= dq(cur)) break;
      cur = best; path.push(cur);
    }
    route.push({ L, path });
  }
  const p = (i, L) => xy(P[i][0], P[i][1], L);
  const names = ['Layer 0 · every vector, short links', 'Layer 1 · fewer points', 'Layer 2 · few points, long jumps'];
  const base = [0, 1, 2].map((L) => {
    const c = [[-0.05, -0.12], [1.05, -0.12], [1.05, 1.12], [-0.05, 1.12]].map(([u, v]) => xy(u, v, L).join(',')).join(' ');
    let s = `<polygon points="${c}" fill="var(--sunk)" stroke="var(--line)" stroke-width="1.5"/><text x="512" y="${Y0[L] + 6}" text-anchor="end" font-size="13" font-weight="600" fill="var(--mute)">${names[L]}</text>`;
    nb[L].forEach((set, i) => set.forEach((j) => { if (i < j) { const [a, b] = [p(i, L), p(j, L)]; s += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="var(--line)" stroke-width="2"/>`; } }));
    layers[L].forEach((i) => { const [x, y] = p(i, L); s += `<circle cx="${x}" cy="${y}" r="5" fill="var(--k1)"/>`; });
    return s;
  }).join('');
  const [qx, qy] = xy(Q[0], Q[1], 0);
  const notes = [
    'Three layers of the same vectors. The top layer keeps only a few, linked by long jumps; the bottom layer holds every vector.',
    'Search starts at a fixed entry point on the top layer and hops to whichever neighbour is closer to the question (★), until no neighbour is closer.',
    'Drop down one layer at the same point and keep hopping, now with shorter, more precise links.',
    'On the bottom layer the last few short hops reach the nearest neighbour. Only a handful of vectors were visited, not all 18.',
  ];
  stepper('hnswCtrl', 4, (i) => {
    let s = base + `<path d="M${qx} ${qy - 11}l3.2 7.4 7.8.7-5.9 5.1 1.8 7.7-6.9-4-6.9 4 1.8-7.7-5.9-5.1 7.8-.7z" fill="var(--acc)"/>`;
    route.slice(0, i).forEach(({ L, path }, k) => {
      const pts = path.map((j) => p(j, L));
      if (pts.length > 1) s += `<polyline points="${pts.map((z) => z.join(',')).join(' ')}" fill="none" stroke="var(--acc)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
      pts.forEach(([x, y]) => { s += `<circle cx="${x}" cy="${y}" r="7" fill="var(--acc)" stroke="var(--panel)" stroke-width="2"/>`; });
      const last = path[path.length - 1];
      if (k < i - 1 && L > 0) { const [x1, y1] = p(last, L), [x2, y2] = p(last, L - 1); s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--acc)" stroke-width="2.5" stroke-dasharray="5 4"/>`; }
    });
    if (i === 3) { const [x, y] = p(cur, 0); s += `<circle cx="${x}" cy="${y}" r="13" fill="none" stroke="var(--ok)" stroke-width="3"/>`; }
    svg.innerHTML = s;
    $('#hnswNote').textContent = notes[i];
  });
}

// ---------- keyword vs semantic vs hybrid ----------
function initSearch() {
  const sq = $('#sq'), al = $('#alpha'), tk = $('#topk');
  $('#sPresets').innerHTML = Data.SEARCH_PRESETS.map((p) => `<button>${esc(p[0])}</button>`).join('');
  $('#sPresets').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; sq.value = b.textContent; draw(); };
  const mark = (t, h) => t.split(/([A-Za-z0-9][A-Za-z0-9'-]*[A-Za-z0-9]|[A-Za-z0-9])/).map((p, i) => (i % 2 && h.includes(p.toLowerCase()) ? `<mark>${esc(p)}</mark>` : esc(p))).join('');
  function draw() {
    const q = sq.value, a = +al.value / 100, k = +tk.value;
    $('#aV').textContent = a === 0 ? 'keyword only' : a === 1 ? 'semantic only' : `${Math.round((1 - a) * 100)}% keyword + ${Math.round(a * 100)}% semantic`;
    $('#kV').textContent = k;
    const pre = Data.SEARCH_PRESETS.find((p) => p[0].toLowerCase() === q.trim().toLowerCase());
    const gold = pre ? pre[1] : null;
    const kw = Core.bm25(q, CORPUS), ks = kw.map((x) => x.score), sem = Core.semanticScores(q, CORPUS), hy = Core.hybrid(ks, sem, a);
    const col = (title, sc, fmt, hl, c) => {
      const mx = Math.max(...sc) || 1;
      return `<div><h4>${title}</h4>${Core.ranks(sc).slice(0, 6).map((i, r) => `<div class="hit ${r < k && sc[i] > 0 ? 'top' : ''} ${CORPUS[i].id === gold ? 'gold' : ''}"><small>#${r + 1} · ${CORPUS[i].sec}</small><div>${hl ? mark(CORPUS[i].text, kw[i].hits) : esc(CORPUS[i].text)}</div><div class="sc"><i style="width:${sc[i] / mx * 100}%;--c:${c}"></i><em>${sc[i] > 0 ? fmt(sc[i]) : 'no match'}</em></div></div>`).join('')}</div>`;
    };
    $('#sRes').innerHTML = col('Keyword (BM25)', ks, f2, true, 'var(--k2)') + col('Semantic (embeddings)', sem, f2, false, 'var(--k1)') + col('Hybrid', hy, f2, false, 'var(--acc)');
    $('#sNote').innerHTML = pre ? `<b>What to notice.</b> ${pre[2]}` : ks.every((x) => x === 0) && sem.every((x) => x === 0) ? 'None of these words appear in the handbook or in the toy model’s vocabulary, so every score is zero. Try a preset.' : ks.every((x) => x === 0) ? '<b>What to notice.</b> No exact word overlap, so keyword search has nothing to go on; only meaning can help.' : '<b>What to notice.</b> Compare the three columns. Where do keyword and semantic disagree, and which one does hybrid side with?';
  }
  [sq, al, tk].forEach((x) => x.addEventListener('input', draw));
  draw();
}

// ---------- bi-encoder vs cross-encoder diagram ----------
function initEncoders() {
  const box = (x, y, w, h, t, fill = 'var(--panel)') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="${fill}" stroke="var(--ink)" stroke-width="2"/><text x="${x + w / 2}" y="${y + h / 2 + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink)">${t}</text>`;
  const ar = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--mute)" stroke-width="2" marker-end="url(#ea)"/>`;
  const bars = (x, y, c) => [8, 14, 5, 11, 16, 7].map((h, i) => `<rect x="${x + i * 5}" y="${y - h / 2}" width="3.5" height="${h}" fill="${c}"/>`).join('');
  const t = (x, y, s, c = 'var(--mute)', w = 600) => `<text x="${x}" y="${y}" font-size="13" font-weight="${w}" fill="${c}">${s}</text>`;
  $('#encSvg').innerHTML = `<defs><marker id="ea" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--mute)"/></marker></defs>
    ${t(8, 18, 'Bi-encoder · stage-1 retriever (fast)', 'var(--k1)', 800)}
    ${box(8, 30, 110, 34, 'Question')}${box(8, 84, 110, 34, 'Chunk')}
    ${ar(118, 47, 152, 47)}${ar(118, 101, 152, 101)}
    ${box(154, 30, 100, 34, 'Encoder', 'var(--sunk)')}${box(154, 84, 100, 34, 'Encoder', 'var(--sunk)')}
    ${ar(254, 47, 284, 47)}${ar(254, 101, 284, 101)}
    ${bars(290, 47, 'var(--acc)')}${bars(290, 101, 'var(--k1)')}
    ${ar(322, 47, 372, 70)}${ar(322, 101, 372, 80)}
    <circle cx="400" cy="75" r="26" fill="var(--panel)" stroke="var(--ink)" stroke-width="2"/><text x="400" y="80" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">cosine</text>
    ${ar(426, 75, 452, 75)}${t(456, 80, '0.85', 'var(--ink)', 800)}
    ${t(8, 138, 'Chunk vectors are computed once, at indexing time.')}
    <line x1="8" y1="156" x2="512" y2="156" stroke="var(--line)" stroke-width="1.5"/>
    ${t(8, 180, 'Cross-encoder · re-ranker (accurate, slower)', 'var(--acc)', 800)}
    <rect x="8" y="194" width="170" height="64" rx="9" fill="var(--panel)" stroke="var(--ink)" stroke-width="2"/>
    <rect x="18" y="204" width="150" height="18" rx="4" fill="var(--acc)" opacity=".25"/><text x="93" y="218" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink)">Question</text>
    <rect x="18" y="230" width="150" height="18" rx="4" fill="var(--k1)" opacity=".25"/><text x="93" y="244" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink)">+ Chunk, together</text>
    ${ar(178, 226, 214, 226)}
    <rect x="216" y="194" width="140" height="64" rx="9" fill="var(--sunk)" stroke="var(--ink)" stroke-width="2"/>
    <path d="M236 212L336 242M236 242L336 212M236 227H336" stroke="var(--line)" stroke-width="2"/>
    <text x="286" y="231" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink)">Cross-encoder</text>
    ${ar(356, 226, 392, 226)}
    <rect x="394" y="210" width="118" height="32" rx="16" fill="var(--ok)"/><text x="453" y="231" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">relevance 0.94</text>
    ${t(8, 284, 'Runs once per (question, chunk) pair, at question time.')}`;
}

// ---------- hybrid with RRF ----------
function initRRF() {
  let qi = 0, s = null;
  $('#rrfQ').innerHTML = Data.RRF_QS.map((q, i) => `<button aria-pressed="${i === 0}">${esc(q[0])}</button>`).join('');
  $('#rrfQ').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; qi = $$('#rrfQ button').indexOf(b); $$('#rrfQ button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); s.go(s.i); };
  const notes = [
    'Two ranked lists for the same question: keyword (BM25) on the left, semantic on the right. Their raw scores are on completely different scales.',
    'Each list hands out points by position only: 1st place gets 1/61, 2nd gets 1/62, and so on. The raw scores are thrown away.',
    'Add each chunk’s points from both lists. A chunk missing from a list simply gets nothing from it. Sorted by total.',
  ];
  s = stepper('rrfCtrl', 4, (i) => {
    const [q, gold, note] = Data.RRF_QS[qi];
    const kw = Core.bm25(q, CORPUS).map((x) => x.score), sem = Core.semanticScores(q, CORPUS);
    const kr = Core.ranks(kw).filter((j) => kw[j] > 0).slice(0, 5), sr = Core.ranks(sem).filter((j) => sem[j] > 0).slice(0, 5);
    const f = Core.rrf([kr, sr], 60, CORPUS.length), fr = Core.ranks(f).filter((j) => f[j] > 0).slice(0, 5);
    const pts = (r) => `1/${61 + r} = ${(1 / (61 + r)).toFixed(4)}`;
    const row = (j, r, extra, cls = '') => `<div class="rrow ${cls}"><b>#${r + 1}</b>${esc(CORPUS[j].text)}<span class="pts">${extra}</span></div>`;
    const g = (j) => (i >= 3 && CORPUS[j].id === gold ? 'gold' : '');
    const part = (list, j) => { const r = list.indexOf(j); return r < 0 ? '0' : (1 / (61 + r)).toFixed(4); };
    $('#rrfStage').innerHTML = `
      <div><h4>Keyword list</h4>${kr.length ? kr.map((j, r) => row(j, r, i === 0 ? `BM25 score ${f2(kw[j])}` : pts(r), g(j))).join('') : '<p class="muted">No keyword matches.</p>'}</div>
      <div><h4>Semantic list</h4>${sr.map((j, r) => row(j, r, i === 0 ? `cosine ${f2(sem[j])}` : pts(r), g(j))).join('')}</div>
      <div><h4>Fused (RRF)</h4>${i < 2 ? '<div class="rrow wait">Waiting for points…</div>' : fr.map((j, r) => row(j, r, `${part(kr, j)} + ${part(sr, j)} = ${f[j].toFixed(4)}`, (i >= 3 && r < 3 ? 'top ' : '') + g(j))).join('')}</div>`;
    $('#rrfNote').innerHTML = i < 3 ? notes[i] : `<b>Result.</b> ${note} The green outline marks the chunk that truly answers the question.`;
  });
}

// ---------- re-ranking ----------
function initRerank() {
  const q = 'Can I carry over my sick days?';
  const sem = Core.semanticScores(q, CORPUS);
  const cand = Core.ranks(sem).slice(0, 6);
  const cross = (j) => Data.CROSS[CORPUS[j].id] ?? 0.01;
  const byCross = cand.slice().sort((a, b) => cross(b) - cross(a));
  const st = $('#rrStage');
  st.innerHTML = '<div class="rh"><span>Candidate chunk</span><span style="text-align:right">Stage 1</span><span style="text-align:right">Re-ranker</span></div><div class="rl"></div>';
  const list = $('.rl', st);
  const rows = new Map(cand.map((j) => {
    const el = document.createElement('div');
    el.className = 'rw';
    el.innerHTML = `<div><small></small>${esc(CORPUS[j].text)}</div><em>${f2(sem[j])}</em><em class="cs">${f2(cross(j))}</em>`;
    list.appendChild(el);
    return [j, el];
  }));
  const place = (order, anim) => {
    const first = new Map([...rows].map(([j, el]) => [j, el.getBoundingClientRect().top]));
    order.forEach((j) => list.appendChild(rows.get(j)));
    if (!anim || reduce) return;
    order.forEach((j) => {
      const el = rows.get(j), dy = first.get(j) - el.getBoundingClientRect().top;
      if (!dy) return;
      el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 800, easing: 'ease' });
    });
  };
  const notes = [
    'Stage 1, the fast bi-encoder search, returns six candidates. The general medical-leave chunk comes first: right topic, but it does not answer the question. The chunk that does is only 2nd.',
    'Stage 2: the cross-encoder reads the question and each candidate <i>together</i>, one pair at a time, and gives each pair a relevance score.',
    'Re-sorted by the re-ranker’s score. “Medical leave cannot be carried over.” jumps to the top. The annual-leave carry-over chunk sinks: similar words, wrong kind of leave.',
    'Only the top 3 go into the prompt, with the actual answer first. The prompt is shorter, cheaper and safe from lost-in-the-middle.',
  ];
  let last = -1;
  stepper('rrCtrl', 4, (i) => {
    const order = i >= 2 ? byCross : cand;
    place(order, last >= 0 && (i >= 2) !== (last >= 2));
    last = i;
    rows.forEach((el, j) => {
      const pos = order.indexOf(j);
      $('.cs', el).style.opacity = i >= 1 ? 1 : 0;
      el.classList.toggle('keep', i >= 3 && pos < 3);
      el.classList.toggle('drop', i >= 3 && pos >= 3);
      $('small', el).textContent = i >= 3 ? (pos < 3 ? 'sent to the LLM' : 'dropped') : `rank ${pos + 1}`;
    });
    $('#rrNote').innerHTML = notes[i];
  });
}

// ---------- re-indexing ----------
function initReindex() {
  const notes = [
    'Index and documents agree. The bot answers 12 days, correctly, with a citation.',
    'HR edits the handbook: medical leave goes from 12 to 15 days. Nothing told the index, so the bot still says 12, and the citation makes the wrong answer look trustworthy.',
    'A re-indexing job compares each file’s fingerprint (content hash) with the one stored at indexing time. Only handbook.md changed; the other files are skipped, which saves embedding cost.',
    'Delete every chunk whose metadata says doc_id = handbook.md. Skip this and old and new versions would both be searchable and could contradict each other.',
    'Re-load, re-chunk and re-embed only handbook.md, then upsert the new chunks (insert, or update if the id exists) with the new hash.',
    'The index matches the documents again and the bot answers 15 days. Had you changed the embedding model or the chunking instead, every document would need this: a full re-index.',
  ];
  stepper('riCtrl', 6, (i) => {
    const v2 = i >= 1;
    const docs = [['handbook.md', v2 ? '7c2e' : 'a91f', true], ['expenses-policy.pdf', '33b0', false], ['it-faq.html', 'e4d1', false]];
    const docRows = docs.map(([n, h, ch]) => `<div class="rirow ${ch && v2 ? 'chg' : ''}"><span><b>${n}</b><br><span class="small muted">hash ${h}</span>${ch ? `<br><span class="small">Medical leave: up to <b style="color:${v2 ? 'var(--acc)' : 'inherit'}">${v2 ? 15 : 12} days</b> per year</span>` : ''}</span>${i >= 2 && i < 5 ? (ch ? '<span class="tag bad">changed</span>' : '<span class="tag">unchanged · skip</span>') : ''}</div>`).join('');
    const old = [['handbook.md #1', 'Annual leave: 24 days a year…', 'h'], ['handbook.md #2', 'Medical leave: up to 12 days…', 'h'], ['expenses-policy.pdf #1', 'Travel expenses repaid in 30 days…', ''], ['it-faq.html #1', 'Laptop broken? Raise a ticket…', '']];
    const fresh = [['handbook.md #1', 'Annual leave: 24 days a year…'], ['handbook.md #2', 'Medical leave: up to 15 days…']];
    const idx = old.filter((o) => !(i >= 5 && o[2])).map(([id, t, h]) => `<div class="rirow ${h && i >= 3 ? 'del' : ''} ${h && i === 2 ? 'chg' : ''}"><span><b>${id}</b><br><span class="small">${t}</span></span><span class="tag ${h && v2 && i < 3 ? 'bad' : ''}">${h ? (i >= 3 ? 'deleted' : v2 ? 'v1 · stale' : 'v1') : 'v1'}</span></div>`).join('') +
      (i >= 4 ? fresh.map(([id, t]) => `<div class="rirow new"><span><b>${id}</b><br><span class="small">${t}</span></span><span class="tag ok">v2 · new</span></div>`).join('') : '');
    const good = i === 0 || i === 5;
    const ans = `<div class="bub ${good ? 'good' : 'bad'}">You get up to <b>${i === 5 ? 15 : 12} days</b> of paid medical leave per year. [handbook.md]</div><p class="verdict ${good ? 'good' : 'bad'}">${good ? 'Correct' : 'Out of date: the handbook now says 15'}</p>`;
    $('#riStage').innerHTML = `<div class="ri"><h4>Source documents</h4>${docRows}</div><div class="ri"><h4>Vector index</h4>${idx}</div><div class="ri"><h4>Bot</h4><p class="small muted" style="margin:0 0 6px">How many days of medical leave do I get?</p>${ans}</div>`;
    $('#riNote').textContent = notes[i];
  });
}

// ---------- prompt assembly + budget ----------
function initPrompt() {
  const sem = Core.semanticScores(PQ, CORPUS);
  const top = Core.ranks(sem).slice(0, 3).map((i) => CORPUS[i]);
  const sys = 'SYSTEM: You are Brightleaf’s HR assistant. Answer ONLY from the context below.\nIf the answer is not in the context, say "I don’t know". Cite sources as [n].';
  const ctx = 'CONTEXT:\n' + top.map((c, i) => `[${i + 1}] (Handbook › ${c.sec}) ${c.text}`).join('\n');
  const qq = `QUESTION: ${PQ}`;
  const ans = 'You get up to 12 days of paid medical leave per year [1]. If you are off for more than three days in a row, you need a doctor’s certificate [2].';
  const notes = [
    ['The template', 'A fixed template with instructions and empty slots. The instructions set the rules: use only the context, admit when you don’t know, cite sources.'],
    ['Insert the retrieved chunks', 'The top-k chunks are pasted in, each numbered and labelled with its source, so the model can cite [1], [2], [3].'],
    ['Insert the question', 'The user’s question goes in last, right before the model starts writing.'],
    ['The LLM answers', 'The model reads everything and writes an answer citing [1] and [2]. It ignores [3] (annual leave) because it is not relevant. Every claim can be traced to a numbered source.'],
  ];
  stepper('prmCtrl', 4, (i) => {
    $('#prm').innerHTML = `<span class="slot sys">${esc(sys)}</span><span class="slot ctx ${i >= 1 ? '' : 'off'}">${esc(i >= 1 ? ctx : 'CONTEXT:\n{retrieved chunks go here}')}</span><span class="slot qq ${i >= 2 ? '' : 'off'}">${esc(i >= 2 ? qq : 'QUESTION: {user question}')}</span><span class="slot ans ${i >= 3 ? '' : 'off'}">${i >= 3 ? '<b>LLM answer:</b> ' + esc(ans) : '{the LLM writes here}'}</span>`;
    $('#prmText').innerHTML = `<h3 style="margin-top:0">${notes[i][0]}</h3><p>${notes[i][1]}</p>`;
  });
  const bk = $('#bk'), bs = $('#bs'), bw = $('#bw');
  const upd = () => {
    const k = +bk.value, s = +bs.value, W = +bw.value;
    $('#bkV').textContent = k; $('#bsV').textContent = s;
    const used = k * s + 1350, total = Math.max(W, used);
    const parts = [[300, 'var(--k5)', 'instructions'], [k * s, 'var(--k1)', `${k} chunks`], [50, 'var(--k2)', 'question'], [1000, 'var(--ok)', 'answer']];
    $('#bBar').innerHTML = parts.map(([v, c, l]) => `<i style="width:${v / total * 100}%;background:${c}" title="${l}: ${v}">${v / total > 0.09 ? l : ''}</i>`).join('') +
      (used < W ? `<i style="width:${(W - used) / total * 100}%;background:var(--sunk);color:var(--mute)">${(W - used) / total > 0.08 ? 'free' : ''}</i>` : '') +
      (used > W ? `<span class="lim" style="left:${W / total * 100}%"></span>` : '');
    const fit = Math.max(0, Math.floor((W - 1350) / s));
    const n = $('#bNote');
    n.style.color = used > W ? 'var(--acc)' : '';
    n.textContent = used <= W ? `Uses ${used.toLocaleString()} of ${W.toLocaleString()} tokens. Room for up to ${fit} chunks of this size.` : `Over the limit by ${(used - W).toLocaleString()} tokens: the request would fail or be cut off. Send fewer or smaller chunks, or use a bigger window. At most ${fit} chunks of this size fit.`;
  };
  [bk, bs, bw].forEach((x) => x.addEventListener('input', upd));
  upd();
}

// ---------- evaluation: retrieval scorecard ----------
function initEval() {
  const ids = CORPUS.map((c) => c.id);
  const M = { kw: 'Keyword', sem: 'Semantic', hyb: 'Hybrid (RRF)' };
  const run = (m, q) => {
    const kw = Core.bm25(q, CORPUS).map((x) => x.score), se = Core.semanticScores(q, CORPUS);
    const kr = Core.ranks(kw).filter((i) => kw[i] > 0), sr = Core.ranks(se).filter((i) => se[i] > 0);
    if (m === 'kw') return kr.map((i) => ids[i]);
    if (m === 'sem') return sr.map((i) => ids[i]);
    const f = Core.rrf([kr, sr], 60, ids.length);
    return Core.ranks(f).filter((i) => f[i] > 0).map((i) => ids[i]);
  };
  const score = (m, k) => {
    const per = Data.EVAL_SET.map(([q, g]) => { const r = run(m, q); return { q, g, r, s: Core.evalAtK(r, g, k) }; });
    const avg = (key) => per.reduce((t, p) => t + p.s[key], 0) / per.length;
    return { per, hit: avg('hit'), recall: avg('recall'), precision: avg('precision'), mrr: avg('rr') };
  };
  let m = 'kw';
  const seg = $('#evMethod');
  seg.innerHTML = Object.entries(M).map(([k, l]) => `<button data-m="${k}" aria-pressed="${k === m}">${l}</button>`).join('');
  seg.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; m = b.dataset.m; $$('button', seg).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); draw(); };
  const notes = {
    kw: 'Keyword search misses every question worded differently from the handbook: “sick” vs “medical”, “computer” vs “laptop”, even “submit” vs “submitted” (no stemming).',
    sem: 'Our toy embedding model was hand-built for this handbook, so it does unusually well here. Real systems are rarely this tidy, which is exactly why you measure.',
    hyb: 'Hybrid finds a correct chunk for every question by k = 3, but at k = 1 it ranks some answers lower than semantic alone, because keyword noise pulls wrong chunks up. Evaluation is how you discover this for your own data, instead of assuming hybrid always wins.',
  };
  function draw() {
    const k = +$('#evK').value;
    $('#evKV').textContent = k;
    const S = score(m, k);
    $('#evRead').innerHTML = [['Hit rate@' + k, S.hit], ['Recall@' + k, S.recall], ['Precision@' + k, S.precision], ['MRR@' + k, S.mrr]].map(([l, v], i) => `<div class="${i === 0 ? 'big' : ''}"><b>${f2(v)}</b>${l}</div>`).join('');
    $('#evTable').innerHTML = `<thead><tr><th>Test question</th><th>Top ${k} retrieved (green = correct)</th><th>First correct at</th></tr></thead><tbody>` +
      S.per.map((p) => { const top = p.r.slice(0, k); const first = top.findIndex((id) => p.g.includes(id)); return `<tr><td>${esc(p.q)}</td><td><div class="chips">${top.length ? top.map((id) => `<span class="chip ${p.g.includes(id) ? 'ok' : ''}">${esc(Data.SHORT[id])}</span>`).join('') : '<span class="muted small">nothing matched</span>'}</div></td><td>${first < 0 ? '<span style="color:var(--acc);font-weight:700">missed</span>' : `rank ${first + 1}`}</td></tr>`; }).join('') + '</tbody>';
    $('#evNote').innerHTML = notes[m] + (k > 1 ? ` Precision drops as k grows: with one correct chunk per question the best possible precision@${k} is ${f2(1 / k)}.` : '');
    const all = Object.keys(M).map((x) => [x, score(x, k)]);
    $('#evCompare').innerHTML = [['hit', 'Hit rate'], ['mrr', 'MRR'], ['precision', 'Precision']].map(([key, l]) => `<div class="cmp"><h4>${l}@${k}</h4><div class="bars">${all.map(([x, s]) => `<div class="bar"><span>${M[x].replace(' (RRF)', '')}</span><i style="width:${s[key] * 100}%;background:${x === m ? 'var(--acc)' : 'var(--k1)'}"></i><em>${f2(s[key])}</em></div>`).join('')}</div></div>`).join('');
  }
  $('#evK').addEventListener('input', draw);
  draw();
}

// ---------- evaluation: faithfulness checker ----------
function initFaith() {
  const Q = 'How many sick days do I get, and can I carry unused ones over?';
  const ctx = [byId.c4.text, byId.c5.text];
  const claims = [
    ['You get up to 12 days of paid medical leave per year.', 1, 'Supported by [1]'],
    ['You need a doctor’s certificate after three consecutive days off.', 1, 'Supported by [2]'],
    ['Unused medical leave days can be carried over to next year.', 0, 'Not in the context'],
  ];
  const notes = [
    'A question, the two chunks the retriever returned, and the LLM’s answer. It reads smoothly. Is it trustworthy?',
    'Step one of a faithfulness check: break the answer into separate factual claims. (An LLM judge usually does this.)',
    'Check each claim against the retrieved context only, not against what you happen to know. Claim 3 is in neither chunk: the model filled the gap itself.',
    'Faithfulness = supported claims ÷ all claims = 2 ÷ 3 ≈ 0.67. The root cause is retrieval: the chunk “Medical leave cannot be carried over.” was never fetched (low context recall), so the model guessed, and guessed wrong. Fix retrieval, and tell the model to say “I don’t know” for unsupported parts.',
  ];
  stepper('fCtrl', 4, (i) => {
    const left = `<div><h4>Question</h4><div class="bub">${esc(Q)}</div><h4 style="margin-top:12px">Retrieved context</h4>${ctx.map((t, j) => `<p class="chip kc" style="--c:${kc(j + 1)};margin:6px 0">[${j + 1}] ${esc(t)}</p>`).join('')}</div>`;
    let right = '<div><h4>LLM answer</h4>';
    if (i === 0) right += `<div class="bub">${claims.map((c) => esc(c[0])).join(' ')}</div>`;
    else right += claims.map(([t, ok, why], j) => `<div class="claim ${i >= 2 ? (ok ? 'ok' : 'no') : ''}"><span><b>Claim ${j + 1}.</b> ${esc(t)}</span>${i >= 2 ? `<span class="tag ${ok ? 'ok' : 'bad'}">${why}</span>` : ''}</div>`).join('');
    if (i === 3) right += `<h4 style="margin-top:14px">Faithfulness: <span style="color:var(--acc)">0.67</span></h4><div class="meter">${claims.map((c) => `<i class="${c[1] ? 'ok' : 'no'}"></i>`).join('')}</div><p class="small" style="margin:0">Answer relevance: high (it answers both parts). Context recall: low (a needed chunk is missing).</p>`;
    $('#fStage').innerHTML = left + right + '</div>';
    $('#fNote').textContent = notes[i];
  });
}

// ---------- evaluation: RAG triad ----------
function initTriad() {
  const svg = $('#triSvg');
  const P = { q: [230, 76], c: [70, 300], a: [390, 300] };
  const E = [
    ['q', 'c', 'Context relevance', 'Question ↔ Context', 'Are the retrieved chunks actually about the question? Low scores point to retrieval: chunking, embeddings, k, hybrid search. (RAGAS calls a version of this context precision.)', [116, 180, -55]],
    ['c', 'a', 'Faithfulness (groundedness)', 'Context ↔ Answer', 'Is every claim in the answer supported by the retrieved chunks? Low scores mean the LLM is adding things from memory or inventing: tighten the prompt, ask for citations, lower temperature.', [230, 330, 0]],
    ['q', 'a', 'Answer relevance', 'Question ↔ Answer', 'Does the answer address what was asked, completely and without waffle? Low scores point to the prompt or the model, or to retrieval that sent the model off-topic.', [344, 180, 55]],
  ];
  let sel = 1;
  $('#triBtns').innerHTML = E.map((e, i) => `<button aria-pressed="${i === sel}">${e[2]}</button>`).join('');
  $('#triBtns').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; sel = $$('#triBtns button').indexOf(b); draw(); };
  svg.addEventListener('click', (e) => { const g = e.target.closest('.edge'); if (g) { sel = +g.dataset.i; draw(); } });
  function draw() {
    $$('#triBtns button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === sel)));
    svg.innerHTML = E.map(([a, b, name, , , [lx, ly, rot]], i) => {
      const on = i === sel;
      return `<g class="edge" data-i="${i}"><line x1="${P[a][0]}" y1="${P[a][1]}" x2="${P[b][0]}" y2="${P[b][1]}" stroke="transparent" stroke-width="28"/><line x1="${P[a][0]}" y1="${P[a][1]}" x2="${P[b][0]}" y2="${P[b][1]}" stroke="${on ? 'var(--acc)' : 'var(--line)'}" stroke-width="${on ? 7 : 4}" stroke-linecap="round"/><text x="${lx}" y="${ly}" transform="rotate(${rot} ${lx} ${ly})" text-anchor="middle" font-size="14" font-weight="700" fill="${on ? 'var(--acc)' : 'var(--mute)'}">${name}</text></g>`;
    }).join('') + Object.entries({ q: 'Question', c: 'Retrieved context', a: 'Answer' }).map(([k, l]) => `<circle cx="${P[k][0]}" cy="${P[k][1]}" r="30" fill="var(--ink)"/><text x="${k === 'c' ? 30 : k === 'a' ? 430 : P[k][0]}" y="${P[k][1] + (k === 'q' ? -40 : 56)}" text-anchor="${k === 'c' ? 'start' : k === 'a' ? 'end' : 'middle'}" font-size="16" font-weight="800" fill="var(--ink)">${l}</text>`).join('');
    const e = E[sel];
    $('#triText').innerHTML = `<h3 style="margin-top:0">${e[2]}</h3><p class="kicker">${e[3]}</p><p>${e[4]}</p>`;
  }
  draw();
}

// ---------- quiz (one per tab) ----------
// id: answers slot in QZ; pre: element id prefix (Score, Filter, List, Reset); key: localStorage key.
const QZ = { rag: {}, ag: {}, ev: {} };
function initQuiz({ id, pre, bank: Q, topics, key, saved }) {
  try { QZ[id] = saved || JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch { QZ[id] = saved || {}; }
  const save = () => { try { localStorage.setItem(key, JSON.stringify(QZ[id])); } catch { /* storage unavailable: answers last for this visit only */ } };
  const el = (s) => document.getElementById(pre + s);
  let topic = 'all';
  const used = Object.keys(topics).filter((t) => Q.some((q) => q.t === t));
  el('Filter').innerHTML = `<button data-t="all" aria-pressed="true">All (${Q.length})</button>` + used.map((t) => `<button data-t="${t}" aria-pressed="false">${topics[t]} (${Q.filter((q) => q.t === t).length})</button>`).join('');
  el('Filter').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; topic = b.dataset.t; $$('button', el('Filter')).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); list(); };
  const card = (q, i) => {
    const a = QZ[id][i], done = typeof a === 'number', shown = done || a === 'r';
    const L = (j) => String.fromCharCode(65 + j);
    return `<h4><small>${topics[q.t]} · Question ${i + 1}</small>${q.q}</h4><div class="opts">${q.o.map((o, j) => `<button data-j="${j}" class="${shown && j === q.a ? 'right' : ''} ${done && j === a && a !== q.a ? 'wrong' : ''}">${L(j)}. ${o}</button>`).join('')}</div>` +
      (shown ? '' : '<button class="rev">Show answer</button>') +
      `<div class="x" ${shown ? '' : 'hidden'}><b>${done ? (a === q.a ? 'Correct.' : `Not quite. The answer is ${L(q.a)}.`) : `Answer: ${L(q.a)}.`}</b> ${q.x}</div>`;
  };
  const score = () => {
    const nums = Object.entries(QZ[id]).filter(([, v]) => typeof v === 'number');
    const right = nums.filter(([i, v]) => Q[i] && Q[i].a === v).length;
    el('Score').innerHTML = `<div><b>${right}</b> correct</div><div><b>${nums.length}</b> of ${Q.length} answered</div>`;
  };
  function list() {
    el('List').innerHTML = Q.map((q, i) => [q, i]).filter(([q]) => topic === 'all' || q.t === topic).map(([q, i]) => `<div class="q" data-i="${i}">${card(q, i)}</div>`).join('');
    score();
  }
  el('List').onclick = (e) => {
    const box = e.target.closest('.q'); if (!box) return;
    const i = +box.dataset.i;
    const opt = e.target.closest('.opts button');
    if (opt && typeof QZ[id][i] !== 'number') QZ[id][i] = +opt.dataset.j;
    else if (e.target.closest('.rev')) QZ[id][i] = 'r';
    else return;
    save();
    box.innerHTML = card(Q[i], i);
    score();
  };
  el('Reset').onclick = () => { QZ[id] = {}; save(); list(); };
  list();
}

// ---------- glossary (one per tab) ----------
// Name of the place a link leads to, e.g. "Tool calling › Key points": the
// chapter's sidebar name, then the sub-heading, with the tab first when it's another tab.
function placeName(id, fromEl) {
  const el = document.getElementById(id);
  if (!el) return '';
  const section = el.closest('section');
  const navLink = section && document.querySelector(`.toc a[href="#${section.id}"]`);
  const chapter = navLink ? navLink.textContent.trim() : '';
  const heading = el.matches('section') ? '' : el.textContent.replace(/^\d+\.\s*/, '').trim();
  const pane = el.closest('.pane');
  const tab = pane && pane !== fromEl.closest('.pane') && document.querySelector(`#tabbar [data-tab="${pane.dataset.tab}"]`);
  return [tab && tab.textContent, chapter, heading].filter(Boolean).join(' › ');
}

function initGlossary(inputId, listId, terms, links) {
  const input = document.getElementById(inputId), box = document.getElementById(listId);
  const draw = () => {
    const f = input.value.trim().toLowerCase();
    const items = terms.filter(([t, d]) => !f || t.toLowerCase().includes(f) || d.toLowerCase().includes(f));
    box.innerHTML = items.length ? items.map(([t, d]) => {
      const id = links && links[t];
      if (!id) return `<div><b>${esc(t)}</b>${esc(d)}</div>`;
      return `<div><b><a class="term" href="#${id}">${esc(t)}</a></b>${esc(d)}<span class="dest">Explained in: ${esc(placeName(id, box))}</span></div>`;
    }).join('') : '<p class="muted">No matching term.</p>';
  };
  input.addEventListener('input', draw);
  draw();
}

// ---------- side navigation highlight (each tab has its own sidebar) ----------
function initNav() {
  const links = new Map($$('.toc a').map((a) => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const a = links.get(e.target.id);
    if (!a) return;
    const toc = a.closest('.toc');
    $$('a', toc).forEach((x) => x.classList.remove('on'));
    a.classList.add('on');
    if (innerWidth < 1000) toc.scrollLeft = a.offsetLeft - 16;
  }), { rootMargin: '-35% 0px -60% 0px' });
  $$('main section[id]').forEach((s) => io.observe(s));
}

// ---------- top tabs: RAG / Agents / Evaluating LLMs ----------
let TabNav = null; // set by initTabs: { show(tab), current() }
function initTabs() {
  const panes = $$('.pane'), tabs = $$('#tabbar [data-tab]');
  const where = {}; // scroll position remembered per tab
  let cur = '';
  const show = (t) => {
    cur = t;
    panes.forEach((p) => { p.hidden = p.dataset.tab !== t; });
    tabs.forEach((a) => a.setAttribute('aria-selected', String(a.dataset.tab === t)));
  };
  tabs.forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    const t = a.dataset.tab;
    if (t === cur) { scrollTo({ top: 0 }); return; }
    where[cur] = scrollY;
    show(t);
    history.replaceState(null, '', a.getAttribute('href'));
    scrollTo({ top: where[t] || 0, behavior: 'instant' });
  }));
  // A link to any section (#ag-mcp, #ev-ragas, ...) opens the tab that holds it.
  const fromHash = (firstLoad) => {
    const id = decodeURIComponent(location.hash.slice(1));
    const target = id && document.getElementById(id);
    const pane = target && target.closest('.pane');
    if (!pane) return null;
    const switched = pane.dataset.tab !== cur;
    if (switched) { if (cur) where[cur] = scrollY; show(pane.dataset.tab); }
    // Glide within a tab; jump when the tab changed, the page is just opening,
    // or the reader's system asks for reduced motion.
    target.scrollIntoView({ behavior: switched || firstLoad === true || reduce ? 'instant' : 'smooth' });
    return target;
  };
  addEventListener('hashchange', () => fromHash(false));
  TabNav = { show: (t) => { if (t !== cur) { where[cur] = scrollY; show(t); } }, current: () => cur };
  show('rag');
  const target = fromHash(true);
  if (target) {
    // Fonts and demos change heights while the page opens, so check the
    // position again, unless the reader has already started scrolling.
    let moved = false;
    ['wheel', 'touchstart', 'keydown'].forEach((ev) => addEventListener(ev, () => { moved = true; }, { once: true, passive: true }));
    const again = () => { if (!moved) target.scrollIntoView({ behavior: 'instant' }); };
    document.fonts?.ready.then(again);
    setTimeout(again, 500);
  }
}

// ---------- revision sheet and glossary: jump to a topic, then come back ----------
// Clicking a topic link (a.go) or a glossary term (a.term) scrolls to where it is
// taught and briefly highlights it. A "Back to revision" button then returns
// to the exact spot you left, so you can carry on revising.
function initGoLinks() {
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'backbtn';
  back.hidden = true;
  back.textContent = '↩ Back to revision';
  document.body.append(back);
  let from = null; // { tab, y } where the reader clicked

  const flash = (el) => {
    const h = el.matches('section') ? el.querySelector('h1, h2') : el;
    h.classList.remove('flash');
    void h.offsetWidth; // restart the animation if it is already running
    h.classList.add('flash');
  };

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a.go, a.term');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    from = { tab: TabNav.current(), y: scrollY };
    // Changing the hash adds a history entry (so the browser's Back works too)
    // and the tab code scrolls there, switching tabs if needed.
    if (location.hash === '#' + id) el.scrollIntoView({ behavior: reduce ? 'instant' : 'smooth' });
    else location.hash = id;
    flash(el);
    back.hidden = false;
  });

  back.addEventListener('click', () => {
    if (!from) return;
    TabNav.show(from.tab);
    const rev = document.querySelector(`.pane[data-tab="${from.tab}"] section[id$="rev"], .pane[data-tab="${from.tab}"] section#revision`);
    if (rev) history.pushState(null, '', '#' + rev.id);
    scrollTo({ top: from.y, behavior: 'instant' });
    back.hidden = true;
    from = null;
  });
  // Moving on elsewhere (tabs, sidebar) or pressing Esc puts the button away.
  document.addEventListener('click', (e) => { if (e.target.closest('#tabbar a, .toc a')) back.hidden = true; });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') back.hidden = true; });
}
