// Whether a run does what a task asks: the console, the line printer, how the
// machine ended and, where a task names a constant, the program itself.
export function passes(check, source, r) {
  if (r.errors || r.failed) return false;
  const all = (re, text) => [].concat(re).every((x) => new RegExp(x, 'm').test(text));
  return (!check.source || all(check.source, source)) &&
    (!check.console || all(check.console, r.console)) &&
    (!check.consoleNot || !all(check.consoleNot, r.console)) &&
    (!check.printer || all(check.printer, r.printer)) &&
    (!check.printerNot || !all(check.printerNot, r.printer)) &&
    (!check.silent || r.console === '') &&
    (check.stopped === undefined || check.stopped === r.stopped);
}
