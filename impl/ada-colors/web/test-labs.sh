#!/usr/bin/env bash
# The labs of site/red/labs.html in headless Chrome: every reference solution
# from labs/solutions/ passes its task, and the unchanged program does not.
#
# Usage: impl/ada-colors/web/test-labs.sh   (CHROME=..., TIMEOUT_MS=...)
set -euo pipefail
cd "$(dirname "$0")/.."
chrome=${CHROME:-}
for c in google-chrome google-chrome-stable chromium chromium-browser; do
  [ -n "$chrome" ] && break
  command -v "$c" >/dev/null 2>&1 && chrome=$c
done
[ -n "$chrome" ] || { echo "Chrome not found (set CHROME=...)"; exit 1; }

tmp=$(mktemp -d)
cp -R ../../site "$tmp/site"
node web/build.mjs --solutions "$tmp/site/red/test-solutions.json"
port=${PORT:-$(python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1])')}
python3 web/serve.py "$tmp/site" "$port" &
srv=$!
trap 'kill $srv 2>/dev/null; rm -rf "$tmp"' EXIT
sleep 1
node web/results.mjs "$chrome" "http://127.0.0.1:$port/red/labs.html?test=1" "${TIMEOUT_MS:-900000}" > "$tmp/results.json" || true
python3 - "$tmp/results.json" <<'PY'
import json, sys
text = open(sys.argv[1]).read()
if not text:
    sys.exit("❌ the page did not finish the labs in time")
bad = 0
for r in json.loads(text):
    # 08/change: any crash point passes, the original one too (labs/verify.sh)
    ok = "error" not in r and r["solution"] and (not r["unchanged"] or r["key"] == "08/change")
    bad += not ok
    print(("  ✅ " if ok else "  ❌ ") + r["key"] + ("" if ok else f": {r}"))
sys.exit(1 if bad else 0)
PY
