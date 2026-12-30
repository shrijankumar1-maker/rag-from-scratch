// ---------- Light / Dark switch in the top bar ----------
function initTheme() {
  const root = document.documentElement;
  const sys = matchMedia('(prefers-color-scheme: dark)');
  const btns = [...document.querySelectorAll('[data-theme-pick]')];
  // With no saved choice, the page follows the computer's setting.
  const current = () => root.dataset.theme || (sys.matches ? 'dark' : 'light');
  const paint = () => btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.themePick === current())));
  btns.forEach((b) => b.addEventListener('click', () => {
    root.dataset.theme = b.dataset.themePick;
    try { localStorage.setItem('guide-theme', b.dataset.themePick); } catch (e) { /* storage blocked: still switches */ }
    paint();
  }));
  sys.addEventListener('change', paint);
  paint();
}

// ---------- boot: start every demo on all three tabs ----------
function start(data) {
  const d = data || {};
  const parts = [
    // Tab 1: RAG
    initHero, initPipeline, initChunking, initEmbeddings, initCosine, initIVF, initHNSW, initSearch, initEncoders, initRRF, initRerank, initReindex, initPrompt, initEval, initFaith, initTriad,
    // Tab 2: Agents and tool calling
    initLadder, initToolCall, initLoop, initGraph, initMulti, initMcpCount, initMcpSeq,
    // Tab 3: Evaluating LLM output
    initEvHero, initRegress, initMetrics, initRagasMap, initRagasScen, initClaims, initJudge, initCycle,
    // Quizzes and glossaries, one per tab
    () => initQuiz({ id: 'rag', pre: 'q', bank: Data.QUIZ, topics: Data.TOPICS, key: 'rag-quiz-v3', saved: d.quiz }),
    () => initQuiz({ id: 'ag', pre: 'aq', bank: Data2.AG_QUIZ, topics: Data2.AG_TOPICS, key: 'agents-quiz-v1', saved: d.quizAg }),
    () => initQuiz({ id: 'ev', pre: 'eq', bank: Data2.EV_QUIZ, topics: Data2.EV_TOPICS, key: 'llmeval-quiz-v1', saved: d.quizEv }),
    initNav, initTabs, initTheme, initGoLinks,
    // Glossaries come after the tabs, so the tab bar can name another tab's sections.
    () => initGlossary('glQ', 'gl', Data.GLOSS, LINKS.RAG),
    () => initGlossary('agGlQ', 'agGl', Data2.AG_GLOSS, LINKS.AG),
    () => initGlossary('evGlQ', 'evGl', Data2.EV_GLOSS, LINKS.EV),
  ];
  const errs = [];
  for (const f of parts) { try { f(); } catch (e) { errs.push((f.name || 'part') + ': ' + e.message); console.error(e); } }
  document.documentElement.dataset.errors = errs.join(' | ');
  window.claude?.hot?.snapshot?.(() => ({ quiz: QZ.rag, quizAg: QZ.ag, quizEv: QZ.ev }));
}
const hot = window.claude?.hot;
if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});
