// Assembles an ELAN program with asm/x8asm.py, unchanged, on Python compiled to
// WebAssembly, puts the tape into the reader of the X8 (x8.wasm), presses LS and
// IP and runs the machine as fast as it goes.
importScripts('x8.js', 'pyodide-url.js');

const CPM = 800;   // cycles per millisecond (1.25 us a cycle)
let python = null;

async function assembler(asm) {
  importScripts(PYODIDE_URL + 'pyodide.js');
  const py = await loadPyodide({ indexURL: new URL(PYODIDE_URL, self.location.href).href });
  py.FS.writeFile('/x8asm.py', asm);
  return py;
}

function assemble(py, source) {
  py.FS.writeFile('/program.elan', source, { encoding: 'utf8' });
  return JSON.parse(py.runPython(`
import contextlib, io, json, os, runpy, sys
err = io.StringIO()
code = 0
if os.path.exists('/program.tape'): os.remove('/program.tape')
sys.argv = ['x8asm.py', '/program.elan', '-o', '/program.tape']
with contextlib.redirect_stderr(err):
    try:
        runpy.run_path('/x8asm.py', run_name='__main__')
    except SystemExit as e:
        code = e.code or 0
json.dumps({'code': code, 'errors': err.getvalue()})`));
}

// the operator's keys: lines "milliseconds text", as x8emu -keys reads them
const parseKeys = (text) => text.split('\n').filter((l) => /^\d/.test(l)).map((l) => {
  const [, ms, rest] = /^(\d+)\s*(.*)$/.exec(l);
  return { ms: Number(ms), text: rest.replace(/\\n/g, '\n') };
}).sort((a, b) => a.ms - b.ms);

async function run(tape, keys, seconds) {
  const m = await X8Module();
  const p = m._malloc(tape.length);
  m.HEAPU8.set(tape, p);
  m._x8w_boot(p, tape.length);
  m._free(p);
  let telex = '', printer = '', column = 0, stopped = false;
  const buf = m._malloc(6000);
  const drain = () => {
    for (let n; (n = m._x8w_out(buf, 6000));) {
      for (let i = buf; i < buf + n; i += 6) {
        const h = m.HEAPU8, ch = String.fromCharCode(h[i + 1]);
        if (h[i] !== 1) { printer += ch; continue; }
        const ms = h[i + 2] | (h[i + 3] << 8) | (h[i + 4] << 16) | (h[i + 5] << 24);
        if (column === 0) telex += `[${(ms / 1000).toFixed(3).padStart(8)} s] `;
        telex += ch;
        column = ch === '\n' ? 0 : column + 1;
      }
    }
  };
  // 100 ms at a time: the buffer of the output holds ten thousand characters
  const until = (ms) => {
    while (!stopped && m._x8w_cycles() < ms * CPM) {
      stopped = !!m._x8w_run(Math.min(100 * CPM, ms * CPM - m._x8w_cycles()));
      drain();
    }
  };
  for (const k of keys) {
    until(Math.min(k.ms, seconds * 1000));
    if (stopped || k.ms > seconds * 1000) break;
    for (const ch of k.text) m._x8w_key(ch.charCodeAt(0));
  }
  until(seconds * 1000);
  return { console: telex, printer, stopped, seconds: m._x8w_cycles() / CPM / 1000, drum: m._x8w_drum() };
}

self.onmessage = async ({ data: { asm, source, keys, seconds } }) => {
  try {
    if (!python) { postMessage({ stage: 'loading Python for the assembler…' }); python = await assembler(asm); }
    postMessage({ stage: 'assembling…' });
    const a = assemble(python, source);
    if (a.code) { postMessage({ result: { errors: a.errors.replace(/\/program\.elan/g, 'program') } }); return; }
    postMessage({ stage: 'running…' });
    postMessage({ result: await run(python.FS.readFile('/program.tape'), parseKeys(keys || ''), seconds) });
  } catch (e) {
    postMessage({ result: { failed: String(e && e.message || e) } });
  }
};
