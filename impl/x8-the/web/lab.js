import { ASSEMBLER, LABS } from './lab-programs.js';
import { passes } from './lab-check.js';

const $ = (id) => document.getElementById(id);
const pick = $('pick'), src = $('src'), keys = $('keys'), status = $('status'), verdict = $('verdict');
const NAMES = { look: 'Look', change: 'Change', compare: 'Compare', break: 'Break' };

// What the reader has written and done stays in this browser.
const KEY = 'paleo-x8-labs';
let saved = { done: {}, text: {}, keys: {} };
try { saved = { ...saved, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* a private window: nothing is kept */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* the same */ } };

let lab = LABS[0], task = lab.tasks[0];
const taskKey = () => `${lab.id}/${task.kind}`;
for (const l of LABS) pick.append(new Option(`${l.id.toUpperCase()}. ${l.title}`, l.id));

function draw() {
  pick.value = lab.id;
  $('tabs').replaceChildren(...lab.tasks.map((t) => {
    const b = document.createElement('button');
    b.role = 'tab';
    b.textContent = NAMES[t.kind];
    b.ariaSelected = String(t === task);
    b.tabIndex = t === task ? 0 : -1;
    b.classList.toggle('done', !!saved.done[`${lab.id}/${t.kind}`]);
    b.onclick = () => choose(t);
    return b;
  }));
  $('task').textContent = task.todo;
  $('count').textContent = `${Object.keys(saved.done).length} of ${LABS.flatMap((l) => l.tasks).length} tasks done`;
}

function choose(t, focus) {
  task = t;
  verdict.textContent = ''; verdict.className = '';
  history.replaceState(null, '', `#${taskKey()}`);
  draw();
  if (focus) $('tabs').querySelector('[aria-selected=true]').focus();
}

function open(id, kind) {
  lab = LABS.find((l) => l.id === id) || LABS[0];
  src.value = saved.text[lab.id] ?? lab.source;
  keys.value = saved.keys[lab.id] ?? lab.keys;
  $('operator').hidden = !lab.keys;
  $('console').textContent = $('printer').textContent = ''; status.textContent = '';
  choose(lab.tasks.find((t) => t.kind === kind) || lab.tasks[0]);
}

pick.onchange = () => open(pick.value);
$('tabs').onkeydown = (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  const n = lab.tasks.length;
  choose(lab.tasks[(lab.tasks.indexOf(task) + step + n) % n], true);
};
const keep = (box, where, original) => {
  if (box.value === original) delete saved[where][lab.id]; else saved[where][lab.id] = box.value;
  save();
};
src.oninput = () => keep(src, 'text', lab.source);
keys.oninput = () => keep(keys, 'keys', lab.keys);
$('reset').onclick = () => { delete saved.text[lab.id]; delete saved.keys[lab.id]; save(); open(lab.id, task.kind); src.focus(); };

// one worker for the page: Python is loaded once
let worker = null, finish = null;
function execute(job) {
  if (!worker) {
    worker = new Worker('lab-worker.js');
    worker.onmessage = ({ data }) => { if (data.stage) status.textContent = data.stage; else finish(data.result); };
    worker.onerror = (e) => { worker.terminate(); worker = null; finish({ failed: e.message || 'the worker did not start' }); };
  }
  return new Promise((resolve) => { finish = resolve; worker.postMessage({ asm: ASSEMBLER, ...job }); });
}
$('stop').onclick = () => { if (worker) worker.terminate(); worker = null; if (finish) finish({ failed: 'stopped' }); };

async function go() {
  if ($('run').disabled) return;
  const [l, t] = [lab, task];
  const job = { source: src.value, keys: lab.keys ? keys.value : '', seconds: lab.seconds };
  $('run').disabled = true; $('stop').disabled = false;
  $('console').textContent = $('printer').textContent = ''; verdict.textContent = ''; verdict.className = '';
  const r = await execute(job);
  $('run').disabled = false; $('stop').disabled = true;
  if (l !== lab) return;
  if (r.failed) { status.textContent = r.failed; return; }
  $('console').textContent = r.errors || r.console;
  $('printer').textContent = r.printer || '';
  status.textContent = r.errors ? 'not assembled' :
    `${r.stopped ? 'the machine stopped' : 'still running'} after ${r.seconds.toFixed(1)} s of its time, ${r.drum} drum transfers`;
  if (t !== task) return;
  const ok = passes(t.check, job.source, r);
  if (ok) { saved.done[taskKey()] = 1; save(); }
  verdict.className = ok ? 'done' : 'not';
  verdict.textContent = ok ? `Done. ${t.done}` : `Not yet. ${t.todo}`;
  draw();
}
$('run').onclick = go;
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); go(); }
});
addEventListener('hashchange', () => open(...location.hash.slice(1).split('/')));
open(...location.hash.slice(1).split('/'));

// ?test=1, with test-solutions.json next to the page (tests/labs-page.sh):
// every solution passes its task, and the unchanged program does not
if (new URLSearchParams(location.search).get('test')) {
  (async () => {
    const solutions = await (await fetch('test-solutions.json')).json();
    const edit = (text, edits = []) => edits.reduce((s, [a, b]) => { if (!s.includes(a)) throw new Error(`no ${a}`); return s.replace(a, () => b); }, text);
    const res = [], plain = {};
    for (const l of LABS) for (const t of l.tasks) {
      const key = `${l.id}/${t.kind}`, s = solutions[key];
      if (!s) { res.push({ key, error: 'no solution' }); continue; }
      const job = { source: edit(l.source, s.source), keys: edit(l.keys, s.keys), seconds: l.seconds };
      const r = await execute(job);
      const u = plain[l.id] ??= await execute({ source: l.source, keys: l.keys, seconds: l.seconds });
      res.push({ key, solution: passes(t.check, job.source, r), unchanged: Object.keys(s).length > 0 && passes(t.check, l.source, u),
        out: (r.failed || r.errors || r.console + r.printer).slice(-400) });
    }
    const wrong = await execute({ source: LABS[0].source.replace('gotor(stoplink)', 'gotor(nowhere)'), keys: '', seconds: 1 });
    res.push({ key: 'an error of the assembler', solution: /nowhere/.test(wrong.errors || ''), unchanged: false, out: JSON.stringify(wrong) });
    const pre = document.createElement('pre');
    pre.id = 'test-results';
    pre.textContent = JSON.stringify(res);
    document.body.append(pre);
  })();
}
document.body.setAttribute('data-script-ok', '1');
