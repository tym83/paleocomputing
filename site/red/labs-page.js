import { LABS } from './labs.js';
import { passes } from './check.js';
import { run } from './paleo.js';

const $ = (id) => document.getElementById(id);
const pick = $('pick'), src = $('src'), out = $('out'), status = $('status'), verdict = $('verdict');
const NAMES = { look: 'Look', change: 'Change', build: 'Build', break: 'Break' };

// What the reader has written and done stays in this browser.
const KEY = 'paleo-ada-labs';
let saved = { done: {}, text: {} };
try { saved = { ...saved, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* a private window: nothing is kept */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* the same */ } };

let lab = LABS[0], task = lab.tasks[0];
const key = () => `${lab.id}/${task.kind}`;
const sentence = (s) => s[0].toUpperCase() + s.slice(1) + (/[.;!?]$/.test(s) ? '' : '.');

const groups = {};
for (const l of LABS) {
  if (!groups[l.lang]) {
    groups[l.lang] = document.createElement('optgroup');
    groups[l.lang].label = l.lang.toUpperCase();
    pick.append(groups[l.lang]);
  }
  groups[l.lang].append(new Option(`${l.id.toUpperCase()}. ${l.title}`, l.id));
}

function draw() {
  pick.value = lab.id;
  $('tabs').replaceChildren(...lab.tasks.map((t) => {
    const b = document.createElement('button');
    b.role = 'tab';
    b.textContent = NAMES[t.kind];
    b.ariaSelected = String(t === task);
    b.tabIndex = t === task ? 0 : -1;
    b.classList.toggle('done', !!saved.done[`${lab.id}/${t.kind}`]);
    b.onclick = () => go(lab.id, t.kind);
    return b;
  }));
  $('task').textContent = sentence(task.todo);
  const all = LABS.flatMap((l) => l.tasks).length;
  $('count').textContent = `${Object.keys(saved.done).length} of ${all} tasks done`;
}

function go(id, kind, focus) {
  lab = LABS.find((l) => l.id === id) || LABS[0];
  task = lab.tasks.find((t) => t.kind === kind) || lab.tasks[0];
  src.value = saved.text[key()] ?? lab.source;
  out.textContent = ''; verdict.textContent = ''; verdict.className = ''; status.textContent = '';
  history.replaceState(null, '', `#${key()}`);
  draw();
  if (focus) $('tabs').querySelector('[aria-selected=true]').focus();
}

pick.onchange = () => go(pick.value);
$('tabs').onkeydown = (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  const n = lab.tasks.length;
  go(lab.id, lab.tasks[(lab.tasks.indexOf(task) + step + n) % n].kind, true);
};
src.oninput = () => {
  if (src.value === lab.source) delete saved.text[key()]; else saved.text[key()] = src.value;
  save();
};
$('reset').onclick = () => { delete saved.text[key()]; save(); go(lab.id, task.kind); src.focus(); };

function show(fd, s) {
  const span = document.createElement('span');
  if (fd === 2) span.className = 'err';
  span.textContent = s;
  out.append(span);
}

const STAGE = { translate: 'translating to C…', compile: 'compiling C…', run: 'running…' };
async function execute(l, source, onOut) {
  const r = await run(l.lang, source, {
    onOut,
    stage: (s) => { status.textContent = STAGE[s]; },
    progress: (p) => { status.textContent = `downloading the C compiler: ${Math.round(100 * p.done / p.total)}%`; },
  });
  return r.error ? { ...r, text: r.error } : { ...r, text: r.all };
}

async function runAndCheck() {
  if ($('run').disabled) return;
  if (!self.crossOriginIsolated) {
    verdict.className = 'not';
    verdict.textContent = 'The browser gave no shared memory. Open the page over https or on localhost, in a current Chrome, Firefox or Safari, and reload it once.';
    return;
  }
  const [l, t, k] = [lab, task, key()];
  $('run').disabled = pick.disabled = true;
  out.textContent = ''; verdict.textContent = ''; verdict.className = '';
  try {
    const r = await execute(l, src.value, show);
    if (r.error) show(2, r.error + '\n');
    const ok = passes(t.check, r.text);
    if (ok) saved.done[k] = 1;
    save();
    if (key() === k) {
      status.textContent = r.error ? '' : r.timedOut ? 'stopped after two minutes' : `exit code ${r.code}`;
      verdict.className = ok ? 'done' : 'not';
      verdict.textContent = ok ? `Done. ${t.done}` : `Not yet: ${t.todo}.`;
      draw();
    }
  } catch (e) {
    show(2, String(e && e.message || e) + '\n');
    status.textContent = '';
  }
  $('run').disabled = pick.disabled = false;
}
$('run').onclick = runAndCheck;
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); runAndCheck(); }
});

const [id, kind] = location.hash.slice(1).split('/');
const lang = new URLSearchParams(location.search).get('open');
go(id || (LABS.find((l) => l.lang === lang) || LABS[0]).id, kind);
addEventListener('hashchange', () => { const [i, k] = location.hash.slice(1).split('/'); if (`${i}/${k}` !== key()) go(i, k); });

// ?test=1, with test-solutions.json next to the page (impl/ada-colors/web/test-labs.sh):
// every reference solution must pass its task and the unchanged program must not
if (new URLSearchParams(location.search).get('test')) {
  (async () => {
    const res = [];
    const unchanged = {};
    const outputOf = async (l) => (unchanged[l.id] ??= (await execute(l, l.source, () => {})).text);
    for (const s of await (await fetch('test-solutions.json')).json()) {
      const l = LABS.find((x) => x.id === s.id), t = l && l.tasks.find((x) => x.kind === s.kind);
      if (!t) { res.push({ key: `${s.id}/${s.kind}`, error: 'no such task on the page' }); continue; }
      const r = await execute(l, s.source, () => {});
      res.push({ key: `${s.id}/${s.kind}`, solution: passes(t.check, r.text), unchanged: passes(t.check, await outputOf(l)), out: r.text.slice(-300) });
    }
    for (const l of LABS) for (const t of l.tasks)
      if (t.kind === 'look') res.push({ key: `${l.id}/look`, solution: passes(t.check, await outputOf(l)), unchanged: false });
    const pre = document.createElement('pre');
    pre.id = 'test-results';
    pre.textContent = JSON.stringify(res);
    document.body.append(pre);
  })();
}
document.body.dataset.scriptOk = '1';
