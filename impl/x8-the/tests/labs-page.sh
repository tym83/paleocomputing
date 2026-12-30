#!/usr/bin/env bash
# The labs of web/lab.html in headless Chrome: every solution of
# labs/solutions.json passes its task, and the unchanged program does not.
#
# Usage: tests/labs-page.sh   (CHROME=..., PYODIDE=<a directory with the npm
# package pyodide, so that nothing is downloaded>)
set -euo pipefail
cd "$(dirname "$0")/../../.."
chrome=${CHROME:-}
for c in google-chrome google-chrome-stable chromium chromium-browser; do
  [ -n "$chrome" ] && break
  command -v "$c" >/dev/null 2>&1 && chrome=$c
done
[ -n "$chrome" ] || { echo "Chrome not found (set CHROME=...)"; exit 1; }
tmp=$(mktemp -d)
./tools/build-site.sh "$tmp/site" > "$tmp/site.log" || { cat "$tmp/site.log"; exit 1; }
cp impl/x8-the/labs/solutions.json "$tmp/site/x8/test-solutions.json"
if [ -n "${PYODIDE:-}" ]; then
  cp -R "$PYODIDE" "$tmp/site/x8/pyodide"
  echo "self.PYODIDE_URL = './pyodide/';" > "$tmp/site/x8/pyodide-url.js"
fi
port=${PORT:-$(python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1])')}
python3 impl/ada-colors/web/serve.py "$tmp/site" "$port" &
srv=$!
trap 'kill $srv 2>/dev/null; rm -rf "$tmp"' EXIT
sleep 1
node impl/ada-colors/web/results.mjs "$chrome" "http://127.0.0.1:$port/x8/lab.html?test=1" 300000 > "$tmp/results.json" || true
python3 - "$tmp/results.json" <<'PY'
import json, sys
text = open(sys.argv[1]).read()
if not text:
    sys.exit("❌ the page did not finish the labs in time")
bad = 0
for r in json.loads(text):
    ok = "error" not in r and r["solution"] and not r["unchanged"]
    bad += not ok
    print(("  ✅ " if ok else "  ❌ ") + r["key"] + ("" if ok else f": {r}"))
sys.exit(1 if bad else 0)
PY
