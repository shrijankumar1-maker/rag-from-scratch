#!/bin/sh
# Assemble the single-file page from src/ (readable, not minified).
cd "$(dirname "$0")"
python3 - <<'PY'
src = lambda f: open('src/' + f).read()
body_b = src('body-b.html')
mark = '<!-- ============ PROMPT ============ -->'
assert mark in body_b
qmark = '<!-- ============ QUIZ ============ -->'
assert qmark in body_b
rag = src('body-a.html') + body_b.replace(mark, src('body-better.html') + '\n' + mark).replace(qmark, src('body-eval.html') + '\n' + qmark)
assert rag.startswith('<body>\n')
# Tab bar first, then one pane per tab: RAG, Agents and tool calling, Evaluating LLM output.
body = '<body>\n' + src('tabs.html') + rag[len('<body>\n'):] + '\n' + src('body-agents.html') + '\n' + src('body-evals.html')
js = '\n'.join(src(f) for f in ['corpus.js', 'core.js', 'data.js', 'data2.js', 'links.js', 'ui-a.js', 'ui-b.js', 'ui-agents.js', 'ui-evals.js', 'boot.js'])
page = src('head.html') + body + '\n<script>\n{\n' + js + '\n}\n</script>\n</body>\n</html>\n'
open('rag-visual-guide.html', 'w').write(page)
open('index.html', 'w').write(page)  # GitHub Pages entry point
print(len(page.splitlines()), 'lines,', len(page) // 1024, 'KB')
PY
