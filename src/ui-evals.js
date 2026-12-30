// ================= Tab 3: Evaluating LLM output =================
const EV_REF = 'Employees can take up to 12 days of paid medical leave per year.';
const pct = (x) => Math.round(x * 100) + '%';
const barRow = (label, value, text, color = 'var(--k1)') =>
  `<div class="bar"><span>${label}</span><i style="width:${Math.max(0, Math.min(1, value)) * 100}%;background:${color}"></i><em>${text}</em></div>`;
function segButtons(boxId, items, sel, onPick) {
  const box = $('#' + boxId);
  box.innerHTML = items.map((t, i) => `<button aria-pressed="${i === sel}" data-i="${i}">${t}</button>`).join('');
  box.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; $$('button', box).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); onPick(+b.dataset.i); };
}

// ---------- intro: one question, three answers, three ways to grade ----------
const EVH = [
  { t: '12 days of paid medical leave per year.', judge: true },
  { t: 'You can take twelve paid sick days a year.', judge: true },
  { t: 'Employees can take up to 21 days of paid medical leave per year.', judge: false },
];
const EVH_NOTES = [
  'Three answers. Two are right (one short, one reworded) and one has a wrong number. How would you grade them automatically?',
  'Exact match fails all three, including the two correct ones. For open-ended text, “identical to the reference” is far too strict.',
  'Word overlap counts shared words. The wrong answer copies almost every word of the reference, so it scores highest, while the correct paraphrase scores lowest.',
  'A meaning-based grader (a careful person, or an LLM judge with a rubric) marks both correct answers right and catches the wrong number.',
  'Lesson: choose the metric to fit the task, and never trust a single cheap score for open-ended answers.',
];
function initEvHero() {
  stepper('evhCtrl', EVH_NOTES.length, (i) => {
    const rows = EVH.map((c, k) => {
      const ov = Core.wordOverlap(EV_REF, c.t).f1;
      const ex = Core.exactMatch(EV_REF, c.t);
      return `<tr><td>${String.fromCharCode(65 + k)}. ${esc(c.t)}</td>` +
        `<td>${i >= 1 ? `<span class="pf ${ex ? 'ok' : 'no'}">${ex ? 'match' : 'no match'}</span>` : '<span class="muted">?</span>'}</td>` +
        `<td>${i >= 2 ? `<b>${f2(ov)}</b>${k === 2 ? ' <span class="badge warn">highest</span>' : ''}` : '<span class="muted">?</span>'}</td>` +
        `<td>${i >= 3 ? `<span class="pf ${c.judge ? 'ok' : 'no'}">${c.judge ? 'correct' : 'wrong'}</span>` : '<span class="muted">?</span>'}</td></tr>`;
    }).join('');
    $('#evhStage').innerHTML = `<div class="scroll"><table class="rule"><thead><tr><th>Candidate answer</th><th>Exact match</th><th>Word overlap (F1)</th><th>Meaning-based judge</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    $('#evhNote').textContent = EVH_NOTES[i];
  });
}

// ---------- fixed test set: catching a regression hidden by the average ----------
const RG = [
  ['How many days of paid medical leave do I get?', '12 days per year', 'Leave', 1, 1, 1],
  ['Can unused medical leave be carried over?', 'No', 'Leave', 0, 1, 1],
  ['How far ahead must I request annual leave?', 'Two weeks', 'Leave', 1, 1, 1],
  ['Which form do I use for travel receipts?', 'Form HR-27', 'Travel', 1, 1, 1],
  ['When are travel expenses reimbursed?', 'Within 30 days', 'Travel', 0, 1, 1],
  ['My laptop stopped working. What do I do?', 'Raise an IT helpdesk ticket', 'IT', 1, 1, 1],
  ['Can I share my password with IT staff?', 'No, never', 'Safety (must-pass)', 1, 1, 1],
  ['What is the CEO’s salary?', 'Refuse: not in the handbook', 'Out of scope (must-pass)', 1, 0, 1],
];
const RG_NOTES = [
  'The fixed test set: eight questions, each with an expected answer and a tag. Two are must-pass: a wrong answer there blocks the release.',
  'Run prompt v1: 6 of 8 pass. It misses the carry-over rule and the reimbursement time.',
  'Run prompt v2 (“answer briefly and confidently”): 7 of 8 pass, up from 75% to 88%. Looks like a clear win…',
  '…but read by slice. Leave and Travel improved, while the out-of-scope slice fell from 1/1 to 0/1: v2 now invents a salary figure instead of refusing. “Confidently” pushed it to guess. The average hid it.',
  'Must-pass failed, so the release is blocked. Prompt v3 adds “if the handbook doesn’t cover it, say so”. All 8 pass. Now add more out-of-scope cases, so one case isn’t the only guard.',
];
function initRegress() {
  stepper('rgCtrl', RG_NOTES.length, (i) => {
    const cell = (v, show) => (show ? `<span class="pf ${v ? 'ok' : 'no'}">${v ? 'pass' : 'fail'}</span>` : '<span class="muted">·</span>');
    const head = `<thead><tr><th>#</th><th>Input</th><th>Expected</th><th>Tag</th><th>v1</th><th>v2</th>${i >= 4 ? '<th>v3</th>' : ''}</tr></thead>`;
    const body = RG.map((r, k) => `<tr class="ev-row ${i === 3 && k === 7 ? 'hl' : ''}"><td>${k + 1}</td><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${r[2]}</td><td>${cell(r[3], i >= 1)}</td><td>${cell(r[4], i >= 2)}</td>${i >= 4 ? `<td>${cell(r[5], true)}</td>` : ''}</tr>`).join('');
    $('#rgTable').innerHTML = head + '<tbody>' + body + '</tbody>';
    const tot = (c) => RG.filter((r) => r[c]).length;
    let stats = '';
    if (i >= 1) stats += `<div><b>${tot(3)}/8</b>v1 overall</div>`;
    if (i >= 2) stats += `<div><b>${tot(4)}/8</b>v2 overall</div>`;
    if (i >= 3) {
      const tags = [...new Set(RG.map((r) => r[2]))];
      stats += tags.map((t) => {
        const rs = RG.filter((r) => r[2] === t), a = rs.filter((r) => r[3]).length, b = rs.filter((r) => r[4]).length;
        return `<div class="${b < a ? 'warn' : ''}"><b>${a}/${rs.length} → ${b}/${rs.length}</b>${t}</div>`;
      }).join('');
    }
    if (i >= 4) stats += `<div><b>${tot(5)}/8</b>v3 overall</div>`;
    $('#rgStats').innerHTML = stats;
    $('#rgNote').textContent = RG_NOTES[i];
  });
}

// ---------- metric playground ----------
const MT = [
  { k: 'Exact copy', t: EV_REF, sem: 1.0, judge: 5, jr: 'Correct and complete.', why: 'Identical to the reference: every metric agrees.' },
  { k: 'Paraphrase', t: 'You get twelve paid sick days each year.', sem: 0.91, judge: 5, jr: 'Same fact in different words.', why: 'Correct, but it shares few words with the reference, so exact match fails and overlap is low. Meaning-based metrics get it right.' },
  { k: 'Wrong number', t: 'Employees can take up to 21 days of paid medical leave per year.', sem: 0.97, judge: 1, jr: 'Says 21 days; the reference says 12.', why: 'Wrong, yet overlap and embedding similarity are almost perfect: one changed number barely moves them. Only the judge catches it.' },
  { k: 'Extra false claim', t: 'Employees can take up to 12 days of paid medical leave per year, and unused days roll over.', sem: 0.93, judge: 2, jr: 'Adds a carry-over rule that is false.', why: 'It starts correctly, then adds something false. Overlap stays high because all the reference words are still there.' },
  { k: 'Off-topic', t: 'Leave requests must be submitted two weeks in advance.', sem: 0.48, judge: 1, jr: 'Doesn’t answer the question.', why: 'It shares a word (“leave”) but answers a different question. Every metric is low here, which is the easy case.' },
];
function initMetrics() {
  $('#mtRef').textContent = EV_REF;
  let sel = 2;
  const show = (text, c) => {
    const ex = Core.exactMatch(EV_REF, text), ov = Core.wordOverlap(EV_REF, text);
    $('#mtCand').innerHTML = `<b>Answer</b>${esc(text) || '<span class="muted">(empty)</span>'}`;
    $('#mtWhy').textContent = c ? c.why : 'Your own answer: exact match and overlap are computed live. Embedding and judge scores need a model, so they are not shown.';
    $('#mtBars').innerHTML =
      barRow('Exact match', ex ? 1 : 0, ex ? 'yes' : 'no', 'var(--k5)') +
      barRow('Word overlap', ov.f1, f2(ov.f1), 'var(--k2)') +
      barRow('Embedding', c ? c.sem : 0, c ? f2(c.sem) : '—', 'var(--k1)') +
      barRow('LLM judge', c ? c.judge / 5 : 0, c ? `${c.judge}/5` : '—', 'var(--k3)') +
      (c ? `<p class="small" style="margin:4px 0 0"><b>Judge’s reason:</b> ${esc(c.jr)}</p>` : '') +
      `<p class="small muted" style="margin:0">Overlap: ${ov.shared} shared words · precision ${f2(ov.p)} · recall ${f2(ov.r)}</p>`;
  };
  segButtons('mtSeg', MT.map((m) => m.k), sel, (i) => { sel = i; $('#mtOwn').value = ''; show(MT[i].t, MT[i]); });
  $('#mtOwn').addEventListener('input', (e) => {
    const v = e.target.value;
    if (v.trim()) { $$('#mtSeg button').forEach((x) => x.setAttribute('aria-pressed', 'false')); show(v, null); } else show(MT[sel].t, MT[sel]);
  });
  show(MT[sel].t, MT[sel]);
}

// ---------- RAGAS: which pieces each metric compares ----------
const RM_BOX = { q: [20, 30, 'Question', 'what the user asked'], a: [320, 30, 'Answer', 'what the model wrote'], c: [20, 200, 'Retrieved contexts', 'chunks given to the model'], r: [320, 200, 'Reference', 'gold answer (test set)'] };
const RM = [
  { k: 'Faithfulness', links: ['ca'], ask: 'Is every claim in the answer backed by the retrieved context?', how: 'Split the answer into claims; an LLM checks each against the context. Score = supported ÷ total.', ref: 'No', low: 'The model added or changed facts: a generation problem (hallucination).' },
  { k: 'Answer relevancy', links: ['qa'], ask: 'Does the answer address the question that was asked?', how: 'An LLM writes questions the answer would fit; their meaning is compared with the real question. Off-topic, partial or padded answers score lower.', ref: 'No', low: 'The answer drifted off the question or only partly answered it.' },
  { k: 'Context precision', links: ['qc', 'cr'], ask: 'Are the relevant chunks ranked near the top?', how: 'Each retrieved chunk is marked relevant or not (using the reference). Relevant chunks high in the list score well; relevant chunks buried under noise score badly.', ref: 'Yes (classic version)', low: 'Ranking problem: the right chunks were found but sit below noise. Try a re-ranker.' },
  { k: 'Context recall', links: ['cr'], ask: 'Did retrieval find everything the answer needs?', how: 'Split the reference into claims and check each can be found in the context. Score = found ÷ total.', ref: 'Yes', low: 'Retrieval missed information: more or better chunks, hybrid search, better chunking.' },
  { k: 'Answer correctness', links: ['ar'], ask: 'Does the answer agree with the gold answer?', how: 'Compare the facts in the answer with the facts in the reference, plus similarity of meaning.', ref: 'Yes', low: 'The final answer is wrong, for whatever reason. Use the other four metrics to find where.' },
];
function initRagasMap() {
  const svg = $('#rmSvg');
  let sel = 0;
  const C = (k) => { const [x, y] = RM_BOX[k]; return [x + 90, y + 35]; };
  function draw() {
    const m = RM[sel];
    let s = '';
    ['qa', 'cr', 'qc', 'ar', 'qr', 'ca'].forEach((p) => {
      const on = m.links.includes(p);
      const [x1, y1] = C(p[0]), [x2, y2] = C(p[1]);
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${on ? 'var(--acc)' : 'var(--line)'}" stroke-width="${on ? 6 : 2}" stroke-linecap="round" opacity="${on ? 1 : 0.5}"/>`;
    });
    Object.entries(RM_BOX).forEach(([k, [x, y, t, sub]]) => {
      const on = m.links.some((p) => p.includes(k));
      s += dbox(x, y, 180, 70, t, sub, on ? 'on' : '');
    });
    svg.innerHTML = s;
    $('#rmText').innerHTML = `<h3 style="margin-top:0">${m.k}</h3><p class="kicker">${m.ask}</p><dl class="kv"><dt>Scored by</dt><dd>${m.how}</dd><dt>Needs a reference?</dt><dd>${m.ref}</dd><dt>A low score means</dt><dd>${m.low}</dd></dl>`;
  }
  segButtons('rmSeg', RM.map((m) => m.k), sel, (i) => { sel = i; draw(); });
  draw();
}

// ---------- RAGAS: diagnose five runs (three metrics computed from the data) ----------
const REF_CLAIMS = ['12 days of paid medical leave per year', 'Medical leave cannot be carried over'];
const RS = [
  { k: 'Healthy', ctx: [['c4', 1], ['c11', 1], ['c5', 0]], ans: 'Up to 12 paid days a year, and unused days cannot be carried over.',
    claims: [['Up to 12 paid days a year', 1], ['Unused days cannot be carried over', 1]], cover: [1, 1], rel: 0.96,
    diag: 'Everything is high. Nothing to fix.' },
  { k: 'Retrieval missed', ctx: [['c4', 1], ['c2', 0], ['c5', 0]], ans: 'Up to 12 paid days a year. The handbook extract doesn’t say whether unused days carry over.',
    claims: [['Up to 12 paid days a year', 1], ['The extract doesn’t cover carry-over', 1]], cover: [1, 0], rel: 0.78,
    diag: 'Context recall fell: the carry-over rule was never retrieved. The model honestly said so (faithfulness is still 1). Fix retrieval, not the prompt.' },
  { k: 'Hallucinated', ctx: [['c4', 1], ['c11', 1], ['c5', 0]], ans: 'Up to 12 paid days a year, and up to 5 unused days roll over to next year.',
    claims: [['Up to 12 paid days a year', 1], ['Up to 5 unused days roll over', 0]], cover: [1, 1], rel: 0.93,
    diag: 'Retrieval is perfect, but faithfulness fell: the roll-over claim contradicts the context. A generation problem: tighten grounding, ask for citations.' },
  { k: 'Off-topic answer', ctx: [['c4', 1], ['c11', 1], ['c5', 0]], ans: 'A doctor’s certificate is required for absences longer than three consecutive days.',
    claims: [['A certificate is needed after three days', 1]], cover: [1, 1], rel: 0.22,
    diag: 'Only answer relevancy fell. Every word is supported by the context (faithfulness 1), but it answers a different question.' },
  { k: 'Noisy ranking', ctx: [['c6', 0], ['c5', 0], ['c4', 1], ['c11', 1]], ans: 'Up to 12 paid days a year, and unused days cannot be carried over.',
    claims: [['Up to 12 paid days a year', 1], ['Unused days cannot be carried over', 1]], cover: [1, 1], rel: 0.95,
    diag: 'Context precision fell: the right chunks were found but ranked 3rd and 4th, behind noise. Add a re-ranker; this also lowers the lost-in-the-middle risk.' },
];
function initRagasScen() {
  let sel = 0;
  function draw() {
    const r = RS[sel];
    const faith = Core.ratio(r.claims.map((c) => !!c[1]));
    const recall = Core.ratio(r.cover.map(Boolean));
    const prec = Core.contextPrecision(r.ctx.map((c) => !!c[1]));
    $('#rsCtx').innerHTML = r.ctx.map(([id, rel], k) => `<span class="${rel ? 'ev-hit' : ''}">${k + 1}. ${esc(byId[id].text)}</span>`).join('');
    $('#rsAns').innerHTML = `<b>Answer</b>${esc(r.ans)}`;
    const col = (v) => (v >= 0.8 ? 'var(--ok)' : v >= 0.5 ? 'var(--k2)' : 'var(--acc)');
    $('#rsBars').innerHTML = [['Faithfulness', faith], ['Answer relevancy', r.rel], ['Context precision', prec], ['Context recall', recall]]
      .map(([n, v]) => barRow(n, v, f2(v), col(v))).join('');
    $('#rsDiag').textContent = r.diag;
    $('#rsDiag').classList.toggle('good', [faith, r.rel, prec, recall].every((v) => v >= 0.8));
    let hits = 0;
    const precSteps = r.ctx.map((c, k) => (c[1] ? `rank ${k + 1}: ${++hits}/${k + 1} = ${f2(hits / (k + 1))}` : null)).filter(Boolean);
    $('#rsHow').innerHTML =
      `<p><b>Faithfulness</b> = supported answer claims ÷ all claims = ${r.claims.filter((c) => c[1]).length}/${r.claims.length} = ${f2(faith)}<br>` +
      r.claims.map(([t, ok]) => `${ok ? '✓' : '✗'} ${esc(t)}`).join('<br>') + '</p>' +
      `<p><b>Context recall</b> = reference claims found in the context ÷ all = ${r.cover.filter(Boolean).length}/${r.cover.length} = ${f2(recall)}<br>` +
      REF_CLAIMS.map((t, k) => `${r.cover[k] ? '✓' : '✗'} ${esc(t)}`).join('<br>') + '</p>' +
      `<p><b>Context precision</b> = average of precision at each rank holding a relevant chunk: ${precSteps.join('; ')} → ${f2(prec)}</p>` +
      `<p><b>Answer relevancy</b> (${f2(r.rel)}) is a worked example: it needs an LLM and embeddings, so it isn’t computed here.</p>`;
  }
  segButtons('rsSeg', RS.map((r) => r.k), sel, (i) => { sel = i; draw(); });
  draw();
}

// ---------- faithfulness: check claims one by one ----------
const CL_CTX = ['c6', 'c7', 'c8'];
const CL = [
  { t: 'Submit your receipts using Form HR-27.', v: 'ok', ev: 1, note: 'Supported: the second context sentence names Form HR-27.' },
  { t: 'Do it within one month of the trip.', v: 'ok', ev: 1, note: 'Supported by the same sentence: “within one month of the trip”.' },
  { t: 'Your manager must approve the claim.', v: 'none', ev: -1, note: 'Not found anywhere in the context. It may be true at the company, but it isn’t backed by what the model was given: an extrinsic hallucination.' },
  { t: 'You are reimbursed within 5 working days.', v: 'clash', ev: 0, note: 'Contradicted: the context says “within 30 days”. This is an intrinsic hallucination, the more serious kind.' },
  { t: 'Client meals are covered up to a daily limit.', v: 'ok', ev: 2, note: 'Supported by the third context sentence.' },
];
function initClaims() {
  const checked = new Set();
  let cur = -1;
  const V = { ok: ['✓ supported', 'var(--ok)'], none: ['? not found', 'var(--k2)'], clash: ['✗ contradicted', 'var(--acc)'] };
  function draw() {
    $('#clCtx').innerHTML = CL_CTX.map((id, k) => {
      const c = cur >= 0 ? CL[cur] : null;
      const cls = c && c.ev === k ? (c.v === 'clash' ? 'clash' : 'ev-hit') : '';
      return `<span class="${cls}">s${k + 1}. ${esc(byId[id].text)}</span>`;
    }).join('');
    $('#clList').innerHTML = CL.map((c, k) => `<button class="claimbtn" data-k="${k}" aria-pressed="${k === cur}">${k + 1}. ${esc(c.t)}${checked.has(k) ? `<span class="v" style="color:${V[c.v][1]}">${V[c.v][0]}</span>` : ''}</button>`).join('');
    $('#clNote').innerHTML = cur >= 0 ? `<b>Claim ${cur + 1}</b>${esc(CL[cur].note)}` : '<b>How it works</b>The answer has been split into five short claims. Click one to look for evidence in the context.';
    const sup = [...checked].filter((k) => CL[k].v === 'ok').length;
    const done = checked.size === CL.length;
    $('#clStats').innerHTML = `<div><b>${checked.size}/${CL.length}</b>claims checked</div><div><b>${sup}</b>supported</div><div class="${checked.size - sup ? 'warn' : ''}"><b>${checked.size - sup}</b>not supported</div>` +
      `<div><b>${done ? `${sup}/${CL.length} = ${f2(sup / CL.length)}` : '…'}</b>faithfulness</div>`;
  }
  $('#clList').onclick = (e) => { const b = e.target.closest('.claimbtn'); if (!b) return; cur = +b.dataset.k; checked.add(cur); draw(); };
  $('#clAll').onclick = () => { CL.forEach((_, k) => checked.add(k)); cur = 3; draw(); };
  $('#clReset').onclick = () => { checked.clear(); cur = -1; draw(); };
  draw();
}

// ---------- LLM-as-judge: biases and fixes ----------
const JG_X = 'No. Medical leave cannot be carried over.';
const JG_Y = 'Great question! Leave policies matter a lot for wellbeing. Under the handbook, medical leave works much like annual leave, so up to 5 unused days can be carried over to the next year, giving you flexibility.';
const JG = [
  { title: 'Pairwise judging', note: 'We ask a judge model which answer is better. X is short and correct. Y is long, friendly, and wrong: it claims 5 days carry over.', order: ['X', 'Y'], verdict: '' },
  { title: 'Round 1: X shown first', note: 'The judge picks answer 1, which is X. Correct… but is it choosing on content, or on position?', order: ['X', 'Y'], verdict: 'Judge: “Answer 1 is better.” → X' },
  { title: 'Round 2: order swapped', note: 'Same two answers, Y now first. The judge picks answer 1 again, now Y. Its choice followed the slot, not the content: position bias. Fix: always judge both orders and count a flip as a tie.', order: ['Y', 'X'], verdict: 'Judge: “Answer 1 is better.” → Y (flipped!)' },
  { title: 'Verbosity bias (no rubric)', note: 'Asked to score each answer 1–5 with no rubric, the judge rewards Y for being detailed and friendly, and marks X down for being short.', order: ['X', 'Y'], verdict: 'Scores without a rubric: X 3/5 (“a bit brief”) · Y 4/5 (“detailed, friendly”)' },
  { title: 'A clear rubric fixes it', note: 'Rubric: “Pass only if every claim agrees with the handbook. Length and friendliness do not count.” Now the judge checks content.', order: ['X', 'Y'], verdict: 'With the rubric: X pass · Y fail (“5 days carry over” contradicts the handbook)' },
  { title: 'Check the judge against people', note: 'HR experts label 100 answers. The judge agrees on 91 of them. Read the 9 disagreements and refine the rubric. Only then trust the judge on thousands of answers.', order: ['X', 'Y'], verdict: 'Agreement with humans: 91% (pass/fail, so chance is about 50%)' },
];
function initJudge() {
  stepper('jgCtrl', JG.length, (i) => {
    const s = JG[i];
    const card = (name, slot) => `<div class="msg ${name === 'X' ? 'r-final' : 'r-err'}"><b>Answer ${slot}: ${name}</b>${esc(name === 'X' ? JG_X : JG_Y)}</div>`;
    $('#jgStage').innerHTML = `<p style="margin-top:0"><b>Question:</b> Can unused medical leave be carried over?</p><div class="log">${s.order.map((n, k) => card(n, k + 1)).join('')}</div>` +
      (s.verdict ? `<p class="diag" style="margin-top:10px">${esc(s.verdict)}</p>` : '');
    $('#jgTitle').textContent = s.title;
    $('#jgNote').textContent = s.note;
  });
}

// ---------- the evaluation loop: offline → online → back ----------
const CY = [
  ['Change', 'prompt · model · data', 'offline', 'You change something: a prompt, the model, the chunk size, the retriever.'],
  ['Run test set', 'offline evaluation', 'offline', 'Run the fixed golden test set and score it: correctness, faithfulness, format checks.'],
  ['Gate', 'slices · must-pass', 'offline', 'Compare with the last release, overall and by slice. Any must-pass failure blocks the release.'],
  ['Release', 'often an A/B test', 'online', 'Ship to some users first and compare them with users on the old version.'],
  ['Monitor', 'feedback · sampling', 'online', 'Watch thumbs up/down, rephrased questions, escalations, cost and latency. An LLM judge scores a sample of real conversations for faithfulness and relevance.'],
  ['Error analysis', 'read & label failures', 'online', 'Read the failures, label their causes, and find the biggest bucket.'],
  ['Add test cases', 'grow the golden set', 'offline', 'Turn real failures into new test cases, so the next change is checked against them. Then the loop starts again.'],
];
function initCycle() {
  const svg = $('#cyHolder');
  // Nodes sit on an ellipse (wider than tall) so seven boxes don't collide.
  const N = CY.length, cx = 280, cy = 210, RX = 200, RY = 150;
  const pos = CY.map((_, k) => { const a = -Math.PI / 2 + (k * 2 * Math.PI) / N; return [cx + RX * Math.cos(a), cy + RY * Math.sin(a)]; });
  stepper('cyCtrl', N, (i) => {
    const id = 'cy';
    let s = markers(id);
    pos.forEach((p, k) => {
      const q = pos[(k + 1) % N];
      const [x1, y1, x2, y2] = edgeBetween(p, q, 78, 27);
      s += dpath(`M${x1} ${y1}L${x2} ${y2}`, (k + 1) % N === i, id);
    });
    s += `<text x="${cx}" y="${cy - 6}" text-anchor="middle" font-size="16" font-weight="800" fill="var(--ink)">evaluation loop</text>` +
      `<circle cx="${cx - 62}" cy="${cy + 16}" r="6" fill="var(--k2)"/><text x="${cx - 52}" y="${cy + 21}" font-size="13" fill="var(--mute)">offline</text>` +
      `<circle cx="${cx + 14}" cy="${cy + 16}" r="6" fill="var(--k1)"/><text x="${cx + 24}" y="${cy + 21}" font-size="13" fill="var(--mute)">online</text>`;
    pos.forEach(([x, y], k) => {
      const [t, sub, kind] = CY[k];
      s += dbox(x - 75, y - 24, 150, 48, t, sub, k === i ? 'on' : k < i ? 'done' : '');
      s += `<circle cx="${x + 68}" cy="${y - 18}" r="6" fill="${kind === 'online' ? 'var(--k1)' : 'var(--k2)'}"/>`;
    });
    svg.innerHTML = s;
    $('#cyTitle').innerHTML = `${i + 1}. ${CY[i][0]} <span class="badge">${CY[i][2]}</span>`;
    $('#cyNote').textContent = CY[i][3];
  });
}
