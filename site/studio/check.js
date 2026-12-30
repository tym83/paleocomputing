// Whether a run does what a task asks: the text it printed, the configuration
// and the cycles. A task is a line of impl/studio/labs.json.
export function passes(check, config, r) {
  let lines = (r.log + r.output).split('\n');
  if (check.after) {
    const from = lines.findIndex((l) => l.includes(check.after));
    if (from < 0) return false;
    const to = lines.findIndex((l, i) => i > from && l.includes(check.until));
    lines = lines.slice(from, to < 0 ? undefined : to);
  }
  const has = (re) => lines.some((l) => new RegExp(re).test(l));
  return (!check.config || check.config === config) &&
    (!check.has || has(check.has)) && (!check.hasNot || !has(check.hasNot)) &&
    (!check.cycles || (r.code === 0 && r.cycles >= check.cycles[0] && r.cycles <= check.cycles[1]));
}
