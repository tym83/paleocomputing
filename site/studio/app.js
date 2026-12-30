import { PROGRAMS } from './programs.js';
import { CONFIGS } from './oberon.js';
import { passes } from './check.js';

const $ = (id) => document.getElementById(id);
const pick = $('pick'), src = $('src'), out = $('out'), status = $('status'), verdict = $('verdict');
const NAMES = { look: 'Look', change: 'Change', compare: 'Compare', fix: 'Fix', break: 'Break' };

// What the reader has written and done stays in this browser.
const KEY = 'paleo-oberon-studio';
let saved = { done: {}, text: {} };
try { saved = { ...saved, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* a private window: nothing is kept */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* the same */ } };

let program = PROGRAMS[0], task = program.tasks[0];
const key = () => program.id;
const taskKey = (p, t) => `${p.id}/${t.kind}`;

for (const [label, list] of [['Labs', PROGRAMS.filter((p) => p.tasks.length)], ['Programs', PROGRAMS.filter((p) => !p.tasks.length)]]) {
  const g = document.createElement('optgroup');
  g.label = label;
  for (const p of list) g.append(new Option(p.tasks.length ? `${p.id.toUpperCase()}. ${p.title}` : p.title, p.id));
  pick.append(g);
}
for (const [id, name] of Object.entries(CONFIGS)) $('config').append(new Option(name, id));

function draw() {
  pick.value = program.id;
  $('tabs').replaceChildren(...program.tasks.map((t) => {
    const b = document.createElement('button');
    b.role = 'tab';
    b.textContent = NAMES[t.kind];
    b.ariaSelected = String(t === task);
    b.tabIndex = t === task ? 0 : -1;
    b.classList.toggle('done', !!saved.done[taskKey(program, t)]);
    b.onclick = () => choose(t);
    return b;
  }));
  $('tabs').hidden = !task;
  $('task').textContent = task ? task.todo : '';
  const all = PROGRAMS.flatMap((p) => p.tasks).length;
  $('count').textContent = `${Object.keys(saved.done).length} of ${all} tasks done`;
}

// the tasks of a lab go on from the same text
function choose(t, focus) {
  task = t;
  verdict.textContent = ''; verdict.className = '';
  history.replaceState(null, '', `#${program.id}${task ? '/' + task.kind : ''}`);
  draw();
  if (focus) $('tabs').querySelector('[aria-selected=true]').focus();
}

function open(id, kind) {
  program = PROGRAMS.find((p) => p.id === id) || PROGRAMS[0];
  src.value = saved.text[key()] ?? program.source;
  $('command').value = program.command;
  $('config').value = 'B';
  out.textContent = ''; status.textContent = '';
  choose(program.tasks.find((t) => t.kind === kind) || program.tasks[0]);
}

pick.onchange = () => open(pick.value);
$('tabs').onkeydown = (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  const n = program.tasks.length;
  choose(program.tasks[(program.tasks.indexOf(task) + step + n) % n], true);
};
src.oninput = () => {
  if (src.value === program.source) delete saved.text[key()]; else saved.text[key()] = src.value;
  save();
};
$('reset').onclick = () => { delete saved.text[key()]; save(); open(program.id, task && task.kind); src.focus(); };

let worker = null;
function execute() {
  return new Promise((resolve) => {
    worker = new Worker('worker.js', { type: 'module' });
    const end = (r) => { if (worker) worker.terminate(); worker = null; resolve(r); };
    worker.onmessage = (e) => end(e.data);
    worker.onerror = (e) => end({ error: e.message || 'the worker did not start' });
    $('stop').onclick = () => end({ error: 'stopped' });
  });
}
const start = (job) => { const p = execute(); worker.postMessage(job); return p; };

async function go(decode) {
  if (worker) return;
  const [p, t] = [program, task];
  const job = { config: $('config').value, source: src.value, command: $('command').value, decode };
  $('run').disabled = $('code').disabled = true; $('stop').disabled = false;
  status.textContent = 'compiling and running…'; out.textContent = ''; verdict.textContent = ''; verdict.className = '';
  const r = await start(job);
  $('run').disabled = $('code').disabled = false; $('stop').disabled = true;
  if (p !== program) return;
  if (r.error) { status.textContent = r.error; return; }
  out.textContent = r.log + '\n' + r.output;
  status.textContent = !r.compiled ? 'not compiled' : r.cycles ? `${r.cycles.toLocaleString('en')} cycles in configuration ${job.config}` : '';
  if (!t || t !== task || decode) return;
  const ok = passes(t.check, job.config, r);
  if (ok) { saved.done[taskKey(p, t)] = 1; save(); }
  verdict.className = ok ? 'done' : 'not';
  verdict.textContent = ok ? `Done. ${t.done}` : `Not yet. ${t.todo}`;
  draw();
}
$('run').onclick = () => go(false);
$('code').onclick = () => go(true);
$('command').onkeydown = (e) => { if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) go(false); };
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); go(false); }
});
addEventListener('hashchange', () => open(...location.hash.slice(1).split('/')));
open(...location.hash.slice(1).split('/'));
document.body.dataset.scriptOk = '1';
