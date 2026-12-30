// The labs of the Oberon studio on the files the site serves: the solution of
// every task passes its check, and the untouched program does not (except for
// "look", which asks for that). Usage: node impl/studio/test.mjs
import fs from 'node:fs';
import Norebo from '../../site/studio/norebo.js';
import { run } from '../../site/studio/oberon.js';
import { passes } from '../../site/studio/check.js';
import { PROGRAMS } from '../../site/studio/programs.js';

const site = new URL('../../site/studio/', import.meta.url);
const toolchains = JSON.parse(fs.readFileSync(new URL('toolchains.json', site)));
const files = { 'LM.Weights': fs.readFileSync(new URL('LM.Weights', site)).toString('base64') };
const solutions = JSON.parse(fs.readFileSync(new URL('solutions.json', import.meta.url)));
const go = (p, s = {}) => {
  let source = p.source;
  for (const [a, b] of s.edit || []) {
    if (!source.includes(a)) throw new Error(`${p.id}: the program has no ${a}`);
    source = source.replace(a, () => b);
  }
  return run(Norebo, toolchains, { config: s.config || 'B', source, command: s.command || p.command, files });
};

let bad = 0;
const say = (ok, what, r) => { console.log(`${ok ? '✅' : '❌'} ${what}`); if (!ok) { bad++; console.log(r); } };
for (const p of PROGRAMS) {
  const plain = await go(p);
  if (!p.tasks.length) say(plain.compiled && plain.code === 0 && plain.output, p.id, plain);
  for (const t of p.tasks) {
    const k = `${p.id}/${t.kind}`, s = solutions[k];
    if (!s) { say(false, `${k}: no solution`); continue; }
    const r = await go(p, s);
    say(passes(t.check, s.config || 'B', r), `${k} solution passes`, r);
    if (Object.keys(s).length) say(!passes(t.check, 'B', plain), `${k} untouched program does not pass`, plain);
  }
}
const listing = await run(Norebo, toolchains, { config: 'F', source: PROGRAMS[4].source, command: '', decode: true });
say(/BLR|SUB SP SP/.test(listing.output), 'the listing of the machine code', listing);
const wrong = await run(Norebo, toolchains, { config: 'B', source: 'MODULE X; BEGIN y := 1 END X.', command: 'X.Y' });
say(!wrong.compiled && /undef/.test(wrong.log), 'an error of the compiler reaches the page', wrong);
process.exit(bad ? 1 : 0);
