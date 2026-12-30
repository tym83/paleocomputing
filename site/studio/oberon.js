// Compile a module with Wirth's Oberon-07 compiler and run its commands. The
// compiler is his own (ORP, ORG, ORB, ORS), it runs on an emulator of his RISC5
// processor (Norebo, compiled to WebAssembly by impl/studio/build.sh), and the
// program it makes runs on the same emulator. The page uses this file in a
// worker, the test (impl/studio/test.mjs) in node.

// the code generators the project measured: impl/tools/measure_desc.sh
export const CONFIGS = {
  B: 'B: Wirth\'s compiler, the check is two instructions',
  A: 'A: no bounds checks',
  E: 'E: the check is one instruction, CHK',
  F: 'F: CHK, and open arrays through descriptors, IDX',
};

const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

export const moduleName = (source) => (/^\s*(?:\(\*[\s\S]*?\*\)\s*)*MODULE\s*\*?\s*(\w+)/.exec(source) || [])[1];

// One run of Norebo: a fresh machine, the toolchain of a configuration in
// /tc, the files of the program in /work.
async function norebo(Norebo, tools, files, args) {
  let text = '';
  let cycles = 0;
  const line = (s) => {
    const m = /^CYCLES (\d+) INSNS (\d+)/.exec(s);
    if (m) cycles = Number(m[1]);
    // the model marks its measuring window with the LEDs
    else if (!s.startsWith('[LEDs:')) text += s + '\n';
  };
  const m = await Norebo({
    thisProgram: 'norebo', noInitialRun: true, print: line, printErr: line,
    preRun: [(x) => { x.ENV.NOREBO_PATH = '/work:/tc'; x.ENV.NOREBO_CYCLES = '1'; }],
  });
  for (const [dir, content] of [['/tc', tools], ['/work', files]]) {
    m.FS.mkdir(dir);
    for (const [name, data] of Object.entries(content)) m.FS.writeFile(`${dir}/${name}`, data);
  }
  m.FS.chdir('/work');
  let code;
  try { code = m.callMain(args); } catch (e) {
    if (e && e.name === 'ExitStatus') code = e.status; else { code = 1; text += `${e && e.message || e}\n`; }
  }
  const out = {};
  for (const f of m.FS.readdir('/work')) if (f !== '.' && f !== '..') out[f] = m.FS.readFile(`/work/${f}`);
  return { text, cycles, code, files: out };
}

// The command line of an Oberon command: words, and strings in quotes.
export const words = (command) => command.trim().match(/"[^"]*"|\S+/g) || [];

/* Compiles `source` in configuration `config` and calls `command`, or lists the
   machine code if `decode` is set. Returns the compiler's log, the output, the
   cycles of the program, and whether it was compiled. */
export async function run(Norebo, toolchains, { config, source, command, files = {}, decode = false }) {
  const tools = Object.fromEntries(Object.entries(toolchains[config]).map(([n, d]) => [n, bytes(d)]));
  const name = moduleName(source);
  if (!name) return { compiled: false, log: 'the text does not begin with MODULE and a name\n', output: '', cycles: 0 };
  const given = Object.fromEntries(Object.entries(files).map(([n, d]) => [n, bytes(d)]));
  const c = await norebo(Norebo, tools, { ...given, [`${name}.Mod`]: source.replace(/\r?\n/g, '\r') }, ['ORP.Compile', `${name}.Mod/s`]);
  const object = c.files[`${name}.rsc`];
  if (!object) return { compiled: false, log: c.text, output: '', cycles: 0 };
  // E and F stamp their objects with version 2 and 3, so that a processor
  // without CHK and IDX does not load them. This one has both instructions: the
  // version goes back to 1, as in impl/tools/rsc_setversion.py.
  object[object.indexOf(0) + 5] = 1;
  const r = await norebo(Norebo, tools, c.files, decode ? ['ORTool.DecObj', `${name}.rsc`] : words(command));
  // Modules.res = 5: the loader did not find the command
  const missing = r.code === 5 && !r.text && !decode ? `${words(command)[0]} is not a command of this module\n` : '';
  return { compiled: true, log: c.text, output: r.text + missing, cycles: decode ? 0 : r.cycles, code: r.code };
}
