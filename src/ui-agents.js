// ================= Tab 2: Agents & tool calling =================

// ---------- small SVG helpers shared by the Agents and Evaluation tabs ----------
const markers = (id) => `<defs>
  <marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--mute)"/></marker>
  <marker id="${id}On" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--acc)"/></marker></defs>`;
const dbox = (x, y, w, h, t, sub, cls = '') => `<g class="dbox ${cls}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12"/>` +
  `<text x="${x + w / 2}" y="${y + h / 2 + (sub ? -3 : 5)}" text-anchor="middle">${t}</text>` +
  (sub ? `<text class="sub" x="${x + w / 2}" y="${y + h / 2 + 15}" text-anchor="middle">${sub}</text>` : '') + '</g>';
const dpath = (d, on, id, faint) => `<path class="dline ${on ? 'on' : ''}" d="${d}" marker-end="url(#${id}${on ? 'On' : ''})"${faint ? ' opacity=".35"' : ''}/>`;
const dlab = (x, y, t, on, anchor = 'middle') => `<text class="dlab ${on ? 'on' : ''}" x="${x}" y="${y}" text-anchor="${anchor}">${t}</text>`;
const msg = (cls, label, html, isNew) => `<div class="msg ${cls}${isNew ? ' new' : ''}"><b>${label}</b>${html}</div>`;
// Line from the edge of box a to the edge of box b (centres, half-width, half-height).
function edgeBetween(a, b, hw = 55, hh = 25) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = Math.min(dx ? hw / Math.abs(dx) : 9, dy ? hh / Math.abs(dy) : 9);
  return [a[0] + dx * t, a[1] + dy * t, b[0] - dx * t, b[1] - dy * t];
}
// Sequence diagram: lanes = [{x, t}], steps[k].arrows = [[fromLane, toLane, label]]; steps up to i are drawn.
function drawSequence(svg, id, lanes, steps, i, y0, dy) {
  const H = +svg.getAttribute('viewBox').split(' ')[3];
  let s = markers(id);
  lanes.forEach((l) => {
    s += `<line x1="${l.x}" y1="52" x2="${l.x}" y2="${H - 6}" stroke="var(--line)" stroke-dasharray="4 5" stroke-width="2"/>`;
    s += dbox(l.x - 62, 8, 124, 44, l.t, '', '');
  });
  let row = 0;
  steps.forEach((st, k) => {
    st.arrows.forEach(([a, b, label]) => {
      const y = y0 + row * dy; row++;
      if (k > i) return;
      const on = k === i, x1 = lanes[a].x, x2 = lanes[b].x, dir = Math.sign(x2 - x1);
      s += dpath(`M${x1 + dir * 4} ${y}H${x2 - dir * 6}`, on, id, !on);
      s += dlab((x1 + x2) / 2, y - 7, esc(label), on);
    });
  });
  svg.innerHTML = s;
}

// ---------- who decides the next step? (single call → chain → router → agent) ----------
const LADDER = [
  { k: 'Single LLM call', desc: 'One prompt in, one answer out. No tools and no loop.', who: 'Your code (a single call)', pred: 'Very high', cost: 'Lowest', good: 'Summaries, rewriting, classification, extraction' },
  { k: 'Chain (workflow)', desc: 'Several LLM calls in a fixed order, with code checks in between. The steps never change.', who: 'Your code', pred: 'High', cost: 'Low', good: 'Known multi-step jobs: classify → retrieve → draft → check' },
  { k: 'Router', desc: 'One LLM call picks which fixed path to follow. Each path is still a workflow.', who: 'The LLM picks a branch; code runs it', pred: 'Medium-high', cost: 'Low', good: 'Sending billing, technical and sales questions to different flows' },
  { k: 'Agent', desc: 'The LLM picks a tool, sees the result, and decides again, as many times as it needs, then decides when it is done.', who: 'The LLM, at every step', pred: 'Lower', cost: 'Highest (many calls)', good: 'Open-ended tasks where the steps can’t be known in advance' },
];
function initLadder() {
  const svg = $('#ladSvg');
  let sel = 3;
  $('#ladSeg').innerHTML = LADDER.map((l, i) => `<button aria-pressed="${i === sel}" data-i="${i}">${l.k}</button>`).join('');
  $('#ladSeg').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; sel = +b.dataset.i; $$('#ladSeg button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); draw(); };
  function draw() {
    const id = 'lad';
    let s = markers(id);
    if (sel === 0) {
      s += dbox(20, 97, 120, 56, 'Input') + dbox(220, 97, 120, 56, 'LLM', '', 'on') + dbox(420, 97, 120, 56, 'Output');
      s += dpath('M140 125H216', true, id) + dpath('M340 125H416', true, id);
    } else if (sel === 1) {
      const xs = [6, 116, 226, 336, 446], t = [['Input', ''], ['LLM', 'classify'], ['LLM', 'draft'], ['Code', 'check'], ['Output', '']];
      xs.forEach((x, i) => { s += dbox(x, 97, 100, 56, t[i][0], t[i][1], t[i][0] === 'LLM' ? 'on' : ''); if (i) s += dpath(`M${x - 10} 125H${x - 2}`, true, id); });
      s += dlab(280, 200, 'The order is written in your code', false);
    } else if (sel === 2) {
      s += dbox(10, 97, 100, 56, 'Input') + dbox(150, 97, 120, 56, 'LLM', 'router', 'on');
      [['Billing flow', 25], ['Technical flow', 97], ['Sales flow', 169]].forEach(([t, y], i) => {
        s += dbox(350, y, 170, 56, t, 'a fixed workflow');
        s += dpath(`M270 125C310 125 310 ${y + 28} 346 ${y + 28}`, i === 1, id);
      });
      s += dpath('M110 125H146', true, id);
    } else {
      s += dbox(10, 112, 100, 56, 'Input') + dbox(190, 112, 130, 56, 'LLM', 'decides', 'on');
      s += dbox(410, 20, 140, 56, 'Tools', 'search, APIs, code') + dbox(410, 182, 140, 56, 'Final answer', 'when done');
      s += dpath('M110 140H186', true, id);
      s += dpath('M300 112C320 60 360 48 406 48', true, id) + dlab(338, 52, 'act', true);
      s += dpath('M430 76C420 120 360 135 324 132', true, id) + dlab(436, 112, 'observe', true, 'start');
      s += dpath('M300 168C330 205 370 210 406 210', false, id) + dlab(345, 222, 'stop', false);
      s += dlab(255, 196, '↻ repeat until done', true);
    }
    svg.innerHTML = s;
    const l = LADDER[sel];
    $('#ladText').innerHTML = `<h3 style="margin-top:0">${l.k}</h3><p>${l.desc}</p><dl class="kv"><dt>Who decides the steps</dt><dd>${l.who}</dd><dt>Predictability</dt><dd>${l.pred}</dd><dt>Cost and speed</dt><dd>${l.cost}</dd><dt>Good for</dt><dd>${l.good}</dd></dl>`;
  }
  draw();
}

// ---------- tool calling: one round trip ----------
const TC_LANES = [{ x: 70, t: 'User' }, { x: 210, t: 'Your app' }, { x: 350, t: 'LLM' }, { x: 490, t: 'Weather API' }];
const TC_STEPS = [
  { arrows: [[0, 1, 'question']], title: '1. The user asks', note: 'Your application receives the message. The model hasn’t seen anything yet.', log: ['r-user', 'User', 'Do I need an umbrella in Pune tomorrow?'] },
  { arrows: [[1, 2, 'question + tool definitions']], title: '2. The app calls the model, with tools', note: 'Along with the conversation, the app sends the tool definitions: name, description and parameter schema for each tool.', log: ['r-app', 'App → LLM', 'messages + <code>tools: [get_weather(city, day)]</code>'] },
  { arrows: [[2, 1, 'tool call (JSON)']], title: '3. The model asks for a tool', note: 'This is a request, not an answer, and nothing has run yet. The model picked the tool and filled in the arguments from the question.', log: ['r-llm', 'LLM: tool call', '<code>{"id": "call_1", "name": "get_weather",\n "arguments": {"city": "Pune", "day": "tomorrow"}}</code>'] },
  { arrows: [[1, 3, 'get_weather("Pune", "tomorrow")']], title: '4. Your code runs the tool', note: 'Your app checks the arguments against the schema, then calls the real weather service. This is where permissions and confirmations belong.', log: ['r-app', 'App runs the tool', '<code>get_weather(city="Pune", day="tomorrow")</code>'] },
  { arrows: [[3, 1, 'forecast']], title: '5. The tool returns data', note: 'Plain data comes back. If something failed, the error message would come back here instead.', log: ['r-tool', 'Tool result', '<code>{"rain_chance": 0.8, "temp_c": 24}</code>'] },
  { arrows: [[1, 2, 'tool result (call_1)']], title: '6. The app sends the result to the model', note: 'The result is added to the conversation as a tool message, linked to the call id, and the model is called again.', log: ['r-tool', 'App → LLM: tool message', '<code>{"tool_call_id": "call_1", "content": "{rain_chance: 0.8, ...}"}</code>'] },
  { arrows: [[2, 1, 'final answer']], title: '7. The model writes the answer', note: 'No tool call this time, so the loop ends. The model turns the data into a helpful reply.', log: ['r-final', 'LLM: final answer', 'Yes: there’s an 80% chance of rain in Pune tomorrow. Take an umbrella.'] },
  { arrows: [[1, 0, 'answer']], title: '8. The user sees one smooth reply', note: 'Behind it: two model calls and one tool run. The model chose the tool; your code did the work.', log: null },
];
function initToolCall() {
  const svg = $('#tcSvg');
  stepper('tcCtrl', TC_STEPS.length, (i) => {
    drawSequence(svg, 'tc', TC_LANES, TC_STEPS, i, 84, 36);
    $('#tcTitle').textContent = TC_STEPS[i].title;
    $('#tcNote').textContent = TC_STEPS[i].note;
    const logs = TC_STEPS.slice(0, i + 1).filter((s) => s.log);
    $('#tcLog').innerHTML = logs.map((s, k) => msg(s.log[0], s.log[1], s.log[2], k === logs.length - 1 && TC_STEPS[i].log)).join('');
  });
}

// ---------- the agent loop: think → act → observe ----------
const SERIAL_OK = '{"serial": "BL-88231", "model": "T14", "bought": "2024-03-10"}';
const LOOP_SCEN = {
  smooth: { k: 'Smooth run', lesson: 'Three tool calls, then a reply with no tool call: that missing tool call is the stop signal.', steps: [
    ['think', 'I need this employee’s laptop serial number first.'],
    ['act', 'lookup_device(employee="E-1042")'], ['obs', SERIAL_OK],
    ['think', 'Now check whether that serial is still under warranty.'],
    ['act', 'check_warranty(serial="BL-88231")'], ['obs', '{"covered": true, "until": "2027-03-10"}'],
    ['think', 'It is covered, so raise a repair ticket.'],
    ['act', 'create_ticket(serial="BL-88231", issue="Frequent crashes")'], ['obs', '{"ticket": "IT-5531", "status": "open"}'],
    ['final', 'Your laptop is under warranty until March 2027. I’ve raised repair ticket IT-5531.'],
  ] },
  error: { k: 'Tool error', lesson: 'The error went back to the model as a tool result, so it fixed its own argument and carried on. Crashing would have ended the task.', steps: [
    ['think', 'I need this employee’s laptop serial number first.'],
    ['act', 'lookup_device(employee="E-1042")'], ['obs', SERIAL_OK],
    ['think', 'Now check the warranty for that serial.'],
    ['act', 'check_warranty(serial="88231")'], ['err', '{"error": "Serial must start with BL-"}'],
    ['think', 'I dropped the prefix. Retry with BL-88231.'],
    ['act', 'check_warranty(serial="BL-88231")'], ['obs', '{"covered": true, "until": "2027-03-10"}'],
    ['think', 'Covered, so raise a repair ticket.'],
    ['act', 'create_ticket(serial="BL-88231", issue="Frequent crashes")'], ['obs', '{"ticket": "IT-5531", "status": "open"}'],
    ['final', 'Your laptop is under warranty until March 2027. I’ve raised repair ticket IT-5531.'],
  ] },
  stuck: { k: 'Stuck in a loop', lesson: 'Without a step limit this would loop forever, costing more each round. Notice it also never checked the warranty: a clearer goal or a plan would have helped.', steps: [
    ['think', 'Maybe there’s a known fix. Search the knowledge base.'],
    ['act', 'search_kb("laptop crash fix")'], ['obs', '{"results": []}'],
    ['think', 'Nothing. Try different wording.'],
    ['act', 'search_kb("laptop keeps crashing")'], ['obs', '{"results": []}'],
    ['think', 'Still nothing. Try again.'],
    ['act', 'search_kb("computer crash solution")'], ['obs', '{"results": []}'],
    ['think', 'One more search…'],
    ['act', 'search_kb("crashing laptop help")'], ['obs', '{"results": []}'],
    ['stop', 'Step limit reached (4 tool calls). Stop, and hand the case to the IT helpdesk with a note of what was tried.'],
  ] },
};
const LOOP_ROLE = { think: ['r-llm', 'Think'], act: ['r-app', 'Act: tool call'], obs: ['r-tool', 'Observe'], err: ['r-err', 'Observe: error'], final: ['r-final', 'Final answer'], stop: ['r-err', 'Stopped by the guard'] };
function initLoop() {
  const svg = $('#loopSvg');
  let key = 'smooth';
  $('#loopSeg').innerHTML = Object.entries(LOOP_SCEN).map(([k, v]) => `<button aria-pressed="${k === key}" data-k="${k}">${v.k}</button>`).join('');
  $('#loopSeg').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; key = b.dataset.k; $$('#loopSeg button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); run(); };
  const P = { think: [220, 120], act: [345, 285], obs: [95, 285] };
  function draw(phase, calls) {
    const id = 'lp', node = phase === 'err' ? 'obs' : phase;
    let s = markers(id);
    const into = { think: 'M150 270C110 210 130 160 166 136', act: 'M268 150C320 180 345 205 348 230', obs: 'M290 300H164' };
    Object.entries(into).forEach(([n, d]) => { s += dpath(d, n === node, id); });
    [['think', 'Think', 'what next?'], ['act', 'Act', 'call a tool'], ['obs', 'Observe', 'read result']].forEach(([n, t, sub]) => {
      const [x, y] = P[n];
      s += `<g class="dbox ${n === node ? 'on' : ''}"><circle cx="${x}" cy="${y}" r="54"/><text x="${x}" y="${y - 2}" text-anchor="middle">${t}</text><text class="sub" x="${x}" y="${y + 17}" text-anchor="middle">${sub}</text></g>`;
    });
    s += dbox(300, 18, 130, 46, 'Final answer', '', phase === 'final' ? 'on' : '') + dpath('M270 96C290 70 300 55 300 46', phase === 'final', id);
    s += dbox(10, 18, 130, 46, 'Stop & escalate', '', phase === 'stop' ? 'on' : '') + dpath('M168 96C150 70 140 55 140 46', phase === 'stop', id);
    s += `<text x="220" y="218" text-anchor="middle" font-size="15" font-weight="800" fill="var(--ink)">tool calls: ${calls} / 4 max</text>`;
    svg.innerHTML = s;
  }
  function run() {
    const sc = LOOP_SCEN[key];
    $('#loopLesson').textContent = '';
    stepper('loopCtrl', sc.steps.length, (i) => {
      const [phase] = sc.steps[i];
      const calls = sc.steps.slice(0, i + 1).filter(([p]) => p === 'act').length;
      draw(phase, calls);
      $('#loopMeta').innerHTML = `<span class="badge${calls >= 4 ? ' warn' : ''}">Tool calls: ${calls} of 4</span> <span class="badge">Messages in context: ${2 + i}</span>`;
      $('#loopLog').innerHTML = sc.steps.slice(Math.max(0, i - 4), i + 1).map(([p, t], k, arr) => {
        const [cls, label] = LOOP_ROLE[p];
        const body = p === 'act' || p === 'obs' || p === 'err' ? `<code>${esc(t)}</code>` : esc(t);
        return msg(cls, label, body, k === arr.length - 1);
      }).join('');
      $('#loopLesson').textContent = i === sc.steps.length - 1 ? sc.lesson : '';
    });
  }
  run();
}

// ---------- LangGraph: the agent loop as a graph ----------
const LG_POS = { start: [50, 65], agent: [200, 65], cond: [350, 65], tools: [200, 255], end: [470, 65] };
const LG_STEPS = [
  { at: 'start', edge: '', title: 'START: the state is created', note: 'The graph starts with the user’s message in the state. State is the one object every node can read and update.', add: 0 },
  { at: 'agent', edge: 'sa', title: 'Node: agent', note: 'The agent node calls the LLM (with tools bound) on the messages. The LLM replies with a tool call, which is appended to the state.', add: 1 },
  { at: 'cond', edge: 'ac', title: 'Conditional edge: tool calls?', note: 'tools_condition looks at the last message. It contains a tool call, so the route is “tools”.', add: 0, route: 'yes' },
  { at: 'tools', edge: 'ct', title: 'Node: tools', note: 'ToolNode runs get_order("A17") and appends the result to the state as a tool message.', add: 1 },
  { at: 'agent', edge: 'ta', title: 'Normal edge back to agent: the loop', note: 'This edge always leads back to the agent. The LLM now sees the tool result and writes the answer, which is appended.', add: 1 },
  { at: 'cond', edge: 'ac', title: 'Conditional edge again', note: 'This time the last message has no tool call, so the route is END.', add: 0, route: 'no' },
  { at: 'end', edge: 'ce', title: 'END, with a checkpoint saved', note: 'Compiled with a checkpointer, the graph saved the state after every step under thread_id “user-42”. The next message continues this same conversation, and an interrupt could have paused it for human approval.', add: 0, saved: true },
];
const LG_MSGS = [
  'HumanMessage("Where is order A17?")',
  'AIMessage(tool_calls=[get_order(id="A17")])',
  'ToolMessage(\'{"status": "shipped", "eta": "14 June"}\')',
  'AIMessage("Order A17 has shipped and should arrive on 14 June.")',
];
function initGraph() {
  const svg = $('#lgSvg');
  stepper('lgCtrl', LG_STEPS.length, (i) => {
    const st = LG_STEPS[i], id = 'lg', P = LG_POS;
    let s = markers(id);
    const E = { sa: 'M76 65H126', ac: 'M270 65H312', ce: 'M386 65H438', ct: 'M350 99V255H274', ta: 'M160 225Q80 160 160 97' };
    Object.entries(E).forEach(([k, d]) => { s += dpath(d, k === st.edge, id); });
    s += dlab(412, 55, 'no', st.edge === 'ce') + dlab(362, 185, 'yes', st.edge === 'ct', 'start') + dlab(88, 165, 'loop', st.edge === 'ta');
    s += `<g class="dbox ${st.at === 'start' ? 'on' : ''}"><circle cx="50" cy="65" r="26"/><text x="50" y="70" text-anchor="middle" font-size="12">START</text></g>`;
    s += dbox(130, 35, 140, 60, 'agent', 'LLM decides', st.at === 'agent' ? 'on' : '');
    s += `<g class="dbox ${st.at === 'cond' ? 'on' : ''}"><polygon points="350,31 384,65 350,99 316,65"/><text x="350" y="70" text-anchor="middle" font-size="13">?</text></g>`;
    s += dlab(350, 122, 'tool calls?', st.at === 'cond');
    s += `<g class="dbox ${st.at === 'end' ? 'on' : ''}"><circle cx="470" cy="65" r="28"/><text x="470" y="70" text-anchor="middle" font-size="13">END</text></g>`;
    s += dbox(130, 225, 140, 60, 'tools', 'ToolNode', st.at === 'tools' ? 'on' : '');
    if (st.saved) s += `<text x="470" y="120" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ok)">checkpoint saved</text>`;
    const [tx, ty] = P[st.at]; // the token floats just above the active node
    s += `<g class="token" style="transform:translate(${tx}px,${ty - 44}px)"><circle r="9" fill="var(--acc)" stroke="var(--panel)" stroke-width="3"/><path d="M-5 9L0 16L5 9" fill="var(--acc)"/></g>`;
    svg.innerHTML = s;
    $('#lgTitle').textContent = st.title;
    $('#lgNote').textContent = st.note;
    const n = 1 + LG_STEPS.slice(1, i + 1).reduce((a, x) => a + x.add, 0);
    const lines = LG_MSGS.slice(0, n).map((m, k) => (k === n - 1 && st.add ? `<mark>${esc(m)}</mark>` : esc(m)));
    $('#lgState').innerHTML = `messages: [\n  ${lines.join(',\n  ')}\n]` + (st.saved ? '\n\n<mark>checkpoint · thread_id: "user-42"</mark>' : '');
  });
}

// ---------- multi-agent patterns ----------
const MA_POS = { User: [70, 165], Supervisor: [270, 50], Analyst: [130, 285], Researcher: [270, 285], Writer: [410, 285] };
const MA_COL = { User: 'r-user', Supervisor: 'r-llm', Analyst: 'r-tool', Researcher: 'r-app', Writer: 'r-final' };
const MA = {
  supervisor: { k: 'Supervisor', links: [['User', 'Supervisor'], ['Supervisor', 'Analyst'], ['Supervisor', 'Researcher'], ['Supervisor', 'Writer']],
    lesson: 'The supervisor sees every result, so it can pick the next specialist based on what was found. The price: every step passes through it, which means more LLM calls.',
    steps: [
      ['User', 'Supervisor', 'Why did sign-ups drop last week? Write a one-page brief.'],
      ['Supervisor', 'Analyst', 'Pull daily sign-ups for the last three weeks, split by platform.'],
      ['Analyst', 'Supervisor', 'Down 30% from Tuesday, and only on Android.'],
      ['Supervisor', 'Researcher', 'Did anything change on Android on Tuesday?'],
      ['Researcher', 'Supervisor', 'App version 4.2 shipped on Tuesday. Reviews mention a broken sign-up button.'],
      ['Supervisor', 'Writer', 'Draft the brief: 30% drop, Android only, from Tuesday, most likely the v4.2 sign-up bug.'],
      ['Supervisor', 'User', 'Here is the brief, with the evidence attached.'],
    ] },
  pipeline: { k: 'Pipeline', links: [['User', 'Analyst'], ['Analyst', 'Researcher'], ['Researcher', 'Writer'], ['Writer', 'User']],
    lesson: 'Fixed order, fewest calls, easy to predict. But if the writer needed one more number, there is no way back to the analyst.',
    steps: [
      ['User', 'Analyst', 'Why did sign-ups drop last week? Write a one-page brief.'],
      ['Analyst', 'Researcher', 'Sign-ups down 30% from Tuesday, Android only.'],
      ['Researcher', 'Writer', 'v4.2 shipped Tuesday; users report a broken sign-up button. (Earlier findings attached.)'],
      ['Writer', 'User', 'Here is the brief.'],
    ] },
  network: { k: 'Network (hand-offs)', links: [['User', 'Analyst'], ['Analyst', 'Researcher'], ['Researcher', 'Writer'], ['Analyst', 'Writer'], ['Writer', 'User']],
    lesson: 'Agents pass control directly, so the flow adapts as they learn. But nobody sees the whole picture: tracing who said what, and stopping agents bouncing work back and forth, is harder.',
    steps: [
      ['User', 'Analyst', 'Why did sign-ups drop last week? Write a one-page brief.'],
      ['Analyst', 'Researcher', 'Hand-off: the drop is Android-only, from Tuesday. Find out why.'],
      ['Researcher', 'Analyst', 'Hand-off back: is it every country, or only some?'],
      ['Analyst', 'Writer', 'Hand-off: every country. The likely cause is the v4.2 sign-up bug. Please write the brief.'],
      ['Writer', 'User', 'Here is the brief.'],
    ] },
};
function initMulti() {
  const svg = $('#maSvg');
  let key = 'supervisor';
  $('#maSeg').innerHTML = Object.entries(MA).map(([k, v]) => `<button aria-pressed="${k === key}" data-k="${k}">${v.k}</button>`).join('');
  $('#maSeg').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; key = b.dataset.k; $$('#maSeg button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); run(); };
  function run() {
    const p = MA[key];
    stepper('maCtrl', p.steps.length, (i) => {
      const [from, to, text] = p.steps[i], id = 'ma';
      let s = markers(id);
      p.links.forEach(([a, b]) => { const [x1, y1, x2, y2] = edgeBetween(MA_POS[a], MA_POS[b]); s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--line)" stroke-width="2" stroke-dasharray="5 5"/>`; });
      const [x1, y1, x2, y2] = edgeBetween(MA_POS[from], MA_POS[to], 58, 28);
      s += dpath(`M${x1} ${y1}L${x2} ${y2}`, true, id);
      Object.entries(MA_POS).forEach(([n, [x, y]]) => {
        const used = n === 'User' || p.links.some((l) => l.includes(n));
        s += `<g opacity="${used ? 1 : 0.25}">${dbox(x - 55, y - 25, 110, 50, n, '', n === from || n === to ? 'on' : '')}</g>`;
      });
      svg.innerHTML = s;
      $('#maTitle').textContent = `Step ${i + 1}: ${from} → ${to}`;
      const box = $('#maMsg');
      box.className = 'msg ' + MA_COL[from];
      box.innerHTML = `<b>${from} → ${to}</b>${esc(text)}`;
      $('#maLesson').textContent = i === p.steps.length - 1 ? p.lesson : '';
    });
  }
  run();
}

// ---------- MCP: N × M integrations vs N + M ----------
const MCP_APPS = ['Chat app', 'IDE assistant', 'Support bot', 'Analytics agent', 'Mobile app', 'Browser helper'];
const MCP_TOOLS = ['GitHub', 'Database', 'Google Drive', 'Slack', 'Jira', 'CRM', 'File system', 'Calendar'];
function initMcpCount() {
  const svg = $('#mcpSvg');
  let withMcp = false;
  $('#mcpSeg').innerHTML = '<button aria-pressed="true" data-m="0">Without MCP</button><button aria-pressed="false" data-m="1">With MCP</button>';
  $('#mcpSeg').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; withMcp = b.dataset.m === '1'; $$('#mcpSeg button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); draw(); };
  function draw() {
    const A = +$('#mcpA').value, T = +$('#mcpT').value;
    $('#mcpNA').textContent = A; $('#mcpNT').textContent = T;
    const ys = (n) => Array.from({ length: n }, (_, i) => 30 + (i + 0.5) * (240 / n));
    const ay = ys(A), ty = ys(T);
    let s = '';
    if (!withMcp) ay.forEach((y1) => ty.forEach((y2) => { s += `<line x1="160" y1="${y1}" x2="480" y2="${y2}" stroke="var(--acc)" stroke-width="1.6" opacity=".7"/>`; }));
    else {
      s += `<rect x="290" y="20" width="60" height="260" rx="14" fill="color-mix(in srgb,var(--k3) 22%,transparent)" stroke="var(--k3)" stroke-width="2"/><text x="320" y="155" text-anchor="middle" transform="rotate(-90 320 150)" font-weight="800" font-size="15" fill="var(--ink)">MCP protocol</text>`;
      ay.forEach((y) => { s += `<line x1="160" y1="${y}" x2="290" y2="${y}" stroke="var(--k3)" stroke-width="2.4"/>`; });
      ty.forEach((y) => { s += `<line x1="350" y1="${y}" x2="480" y2="${y}" stroke="var(--k3)" stroke-width="2.4"/>`; });
    }
    ay.forEach((y, i) => { s += dbox(20, y - 15, 140, 30, MCP_APPS[i]).replace('rx="12"', 'rx="8"'); });
    ty.forEach((y, i) => { s += dbox(480, y - 15, 140, 30, MCP_TOOLS[i]).replace('rx="12"', 'rx="8"'); });
    svg.innerHTML = s;
    $('#mcpCount').innerHTML = withMcp
      ? `<b>${A} clients + ${T} servers = ${A + T} pieces</b>, all speaking one protocol. Adding one more tool means writing one more server, and every app can use it.`
      : `<b>${A} apps × ${T} tools = ${A * T} custom integrations</b>, each built and maintained separately. Adding one more tool means ${A} new integrations.`;
  }
  $('#mcpA').addEventListener('input', draw);
  $('#mcpT').addEventListener('input', draw);
  draw();
}

// ---------- MCP: one tool call through the protocol ----------
const MS_LANES = [{ x: 62, t: 'User' }, { x: 196, t: 'Host + LLM' }, { x: 340, t: 'MCP client' }, { x: 486, t: 'MCP server' }];
const MS_STEPS = [
  { arrows: [[2, 3, 'connect']], title: '1. Connect', note: 'The host starts one MCP client for this server. A local server runs as a subprocess and talks over stdio; a remote one is reached over Streamable HTTP.', json: '// the host launches a local "files" server\ntransport: stdio' },
  { arrows: [[2, 3, 'initialize']], title: '2. Handshake: initialize', note: 'The client says which protocol version and features it supports.', json: '{"jsonrpc": "2.0", "id": 1, "method": "initialize",\n "params": {"protocolVersion": "…", "capabilities": {},\n            "clientInfo": {"name": "host-app"}}}' },
  { arrows: [[3, 2, 'capabilities']], title: '3. The server replies with its capabilities', note: 'Both sides now know what the other supports: this server offers tools and resources.', json: '{"jsonrpc": "2.0", "id": 1, "result": {\n  "capabilities": {"tools": {}, "resources": {}},\n  "serverInfo": {"name": "files-server"}}}' },
  { arrows: [[2, 3, 'tools/list']], title: '4. Discovery: what tools do you have?', note: 'The server describes itself. Nothing about its tools was hard-coded into the host.', json: '{"jsonrpc": "2.0", "id": 2, "method": "tools/list"}' },
  { arrows: [[3, 2, 'tool definitions']], title: '5. The server lists its tools', note: 'Each tool has a name, a description and an input schema: the same ingredients as any tool definition.', json: '{"result": {"tools": [{\n  "name": "read_file",\n  "description": "Read a text file from the notes folder",\n  "inputSchema": {"type": "object",\n    "properties": {"path": {"type": "string"}}}}]}}' },
  { arrows: [[0, 1, '“Summarise notes.md”']], title: '6. The user asks', note: 'The host passes the message to its LLM together with the tools it discovered.', json: '// the LLM sees read_file as an ordinary tool' },
  { arrows: [[1, 2, 'tool call'], [2, 3, 'tools/call']], title: '7. The LLM calls a tool; the client forwards it', note: 'The LLM emits a normal tool call. The host can ask the user to approve it, then its client sends tools/call to the server.', json: '{"jsonrpc": "2.0", "id": 3, "method": "tools/call",\n "params": {"name": "read_file",\n            "arguments": {"path": "notes.md"}}}' },
  { arrows: [[3, 2, 'result'], [2, 1, 'result']], title: '8. The server runs it and returns content', note: 'The server does the real work (here, reading the file) and sends the content back.', json: '{"jsonrpc": "2.0", "id": 3, "result": {\n  "content": [{"type": "text",\n               "text": "Meeting notes: launch moved to 14 June…"}]}}' },
  { arrows: [[1, 0, 'summary']], title: '9. The LLM answers', note: 'To the user it is one smooth reply. Any other MCP host could use this same server without new code.', json: '// "The launch has moved to 14 June; two action items…"' },
];
function initMcpSeq() {
  const svg = $('#mseqSvg');
  stepper('mseqCtrl', MS_STEPS.length, (i) => {
    drawSequence(svg, 'ms', MS_LANES, MS_STEPS, i, 80, 26);
    $('#mseqTitle').textContent = MS_STEPS[i].title;
    $('#mseqNote').textContent = MS_STEPS[i].note;
    $('#mseqJson').textContent = MS_STEPS[i].json;
  });
}
