// Whether the output of a program does what a task asks. The checks come from
// impl/ada-colors/labs/check.sh through labs.js; `has` is a regular expression
// matched line by line, as grep does.
export function passes(check, output) {
  const lines = output.split('\n');
  const has = (re) => lines.some((l) => new RegExp(re).test(l));
  if (check.order) {
    const at = check.order.map((s) => lines.findIndex((l) => l.includes(s)));
    return at.every((n, i) => n >= 0 && (i === 0 || n > at[i - 1]));
  }
  if (check.first !== undefined) return lines[0] === check.first;
  return has(check.has) && !(check.hasNot && has(check.hasNot));
}
