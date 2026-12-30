import Norebo from './norebo.js';
import { run } from './oberon.js';

const get = async (f) => {
  const r = await fetch(new URL(f, import.meta.url));
  if (!r.ok) throw new Error(`${f}: HTTP ${r.status}`);
  return r;
};
const b64 = (buf) => { let s = ''; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s); };

self.onmessage = async ({ data: job }) => {
  try {
    const toolchains = await (await get('toolchains.json')).json();
    // the weights go along only when the program asks for them
    const files = /"LM\.Weights"/.test(job.source) ? { 'LM.Weights': b64(await (await get('LM.Weights')).arrayBuffer()) } : {};
    self.postMessage(await run(Norebo, toolchains, { ...job, files }));
  } catch (e) {
    self.postMessage({ error: String(e && e.message || e) });
  }
};
