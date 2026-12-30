// Links from the revision sheets and glossaries must lead somewhere real.
// Reads the built page, so run ./build.sh first.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const LINKS = require('../src/links.js');
const D = require('../src/data.js');
const E = require('../src/data2.js');

const page = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const html = page.slice(0, page.lastIndexOf('<script>')); // markup only, not the page's code
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
const idSet = new Set(ids);

test('every id on the page is unique', () => {
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert.deepEqual(dupes, []);
});

test('every glossary term links to a place that exists', () => {
  for (const [name, terms, map] of [['RAG', D.GLOSS, LINKS.RAG], ['Agents', E.AG_GLOSS, LINKS.AG], ['Evaluation', E.EV_GLOSS, LINKS.EV]]) {
    const missing = terms.map(([t]) => t).filter((t) => !map[t]);
    assert.deepEqual(missing, [], `${name} glossary terms without a link`);
    const broken = Object.entries(map).filter(([, id]) => !idSet.has(id));
    assert.deepEqual(broken, [], `${name} links to ids that do not exist`);
    const stale = Object.keys(map).filter((t) => !terms.some(([x]) => x === t));
    assert.deepEqual(stale, [], `${name} links for terms no longer in the glossary`);
  }
});

test('every revision-sheet link leads to a place that exists', () => {
  const hrefs = [...html.matchAll(/<a class="go" href="#([^"]+)"/g)].map((m) => m[1]);
  assert.ok(hrefs.length >= 40, `expected 40+ revision links, found ${hrefs.length}`);
  assert.deepEqual(hrefs.filter((id) => !idSet.has(id)), []);
});

test('every revision point has at least one link', () => {
  const lists = [...html.matchAll(/<ol class="rev">([\s\S]*?)<\/ol>/g)].map((m) => m[1]);
  assert.equal(lists.length, 3);
  for (const list of lists) {
    const items = list.split('<li>').slice(1);
    assert.deepEqual(items.filter((li) => !li.includes('class="go"')), []);
  }
});
