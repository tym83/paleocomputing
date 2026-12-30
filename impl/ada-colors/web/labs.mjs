// The labs of the browser page (site/red/labs.html), read from the repository:
// the program and the tasks of a lab, and the check of each task. The checks
// are not written here a second time: they are the lines of the case in
// labs/check.sh, so a lab is done in the browser exactly when it is done on
// the command line.
import fs from 'node:fs';
import path from 'node:path';

const LANGS = [['red', '.red', /^\d/], ['green', '.grn', /^g/], ['blue', '.blu', /^b/], ['yellow', '.yel', /^y/]];
// labs 10 and 11 change the compiler and the sources of 1979 in the repository
const NEEDS_REPOSITORY = new Set(['10', '11']);

const TITLES = {
  '01': 'A capsule hides what it does not export', '02': 'A procedure is a closed scope',
  '03': 'Mailboxes, and a rendezvous of size 0', '04': 'WAIT: a message or a timeout',
  '05': 'A region gives its lock back', '06': 'Priorities', '07': 'Generics without instantiation',
  '08': 'Process pairs of Tandem NonStop', '09': 'Kubernetes with a dying API server', '12': 'THE in five levels',
  g1: 'The rendezvous', g2: 'Guards', g3: 'A private type', g4: 'Generics with instantiation',
  g5: 'A lock whose owner died', g6: 'Semaphores made of tasks',
  b1: 'One literal, two types', b2: 'Generics with ?T', b3: 'Imports of a procedure', b4: 'Types and bits',
  b5: 'Semaphores that a dying path returns', b6: 'THE in BLUE', b7: 'A timeout is a race',
  y1: 'Operators that are not associative', y2: 'CONST, VAR and OUT', y3: 'Ordered and unordered enumerations',
  y4: 'Module templates', y5: 'Monitors with Hoare\'s signals', y6: 'Functions without side effects',
  y7: 'What a module exports', y8: 'THE in YELLOW',
};

// a string between double quotes in sh
const unquote = (s) => s.replace(/\\(["\\$`])/g, '$1');
// a basic regular expression of grep, as JavaScript writes it
const regex = (s) => s.replace(/[+?(){}|]/g, '\\$&');
const STR = '"((?:[^"\\\\]|\\\\.)*)"';

// The checks that are not one grep.
const OWN = {
  '03/change': { order: ['got 1', 'send 2'] },
  '06/change': { first: 'a' },
  'b5/change': { has: 'balance 110', hasNot: 'signals FAILED' },
};

function parseChecks(text) {
  const out = {};
  for (const line of text.split('\n')) {
    const m = /^ {2}(\w+)\/(look|change|break|build)\)\s+(.*) ;;$/.exec(line);
    if (!m) continue;
    const [, lab, kind, body] = m;
    if (NEEDS_REPOSITORY.has(lab)) continue;
    const key = `${lab}/${kind}`;
    const want = new RegExp(`^want ${STR} ${STR} ${STR}$`).exec(body);
    if (want) {
      out[key] = { check: { has: regex(unquote(want[1])) }, done: unquote(want[2]), todo: unquote(want[3]) };
      continue;
    }
    const ok = new RegExp(`\\bok ${STR}`).exec(body), no = new RegExp(`\\bno ${STR}`).exec(body);
    if (!OWN[key] || !ok || !no) throw new Error(`labs/check.sh: cannot read ${key}`);
    out[key] = { check: OWN[key], done: unquote(ok[1]), todo: unquote(no[1]) };
  }
  return out;
}

// withLibs puts BLUE's library segments in front of a program, as on Linux
export function readLabs(root, withLibs) {
  const checks = parseChecks(fs.readFileSync(path.join(root, 'labs/check.sh'), 'utf8'));
  const labs = [];
  for (const key of Object.keys(checks)) {
    const [id, kind] = key.split('/');
    let lab = labs.find((l) => l.id === id);
    if (!lab) {
      const [lang, ext] = LANGS.find(([, , re]) => re.test(id));
      const file = fs.readdirSync(path.join(root, 'labs', lang)).find((f) => f.startsWith(`${id}-`) && f.endsWith(ext));
      if (!file || !TITLES[id]) throw new Error(`lab ${id}: no program or no title`);
      const source = fs.readFileSync(path.join(root, 'labs', lang, file), 'utf8');
      lab = { id, lang, title: TITLES[id], file, source: lang === 'blue' ? withLibs(source) : source, tasks: [] };
      labs.push(lab);
    }
    lab.tasks.push({ kind, ...checks[key] });
  }
  const missing = Object.keys(TITLES).filter((id) => !labs.some((l) => l.id === id));
  if (missing.length) throw new Error(`labs/check.sh: no tasks of labs ${missing}`);
  // look, change and build, break: the order of the exercises
  const order = ['look', 'change', 'build', 'break'];
  for (const l of labs) l.tasks.sort((x, y) => order.indexOf(x.kind) - order.indexOf(y.kind));
  return labs.sort((x, y) => LANGS.findIndex(([l]) => l === x.lang) - LANGS.findIndex(([l]) => l === y.lang) || (x.id < y.id ? -1 : 1));
}

// The solutions in labs/solutions/, for the test of the page.
export function readSolutions(root, withLibs) {
  const dir = path.join(root, 'labs/solutions');
  return fs.readdirSync(dir).sort().map((f) => {
    const [, id, kind, ext] = /^(\w+)-(\w+)(\.\w+)$/.exec(f);
    const source = fs.readFileSync(path.join(dir, f), 'utf8');
    return { id, kind, source: ext === '.blu' ? withLibs(source) : source };
  });
}
