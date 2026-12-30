#!/usr/bin/env python3
"""The handbook of the catalog: docs/manual/*.md -> ../site/manual/*.html.

One chapter per application of the catalog; the application Handbook and the
browser labs serve the result (deploy/Containerfile.labs), GitHub Pages too.
Run in impl/. With --check nothing is written: the pages in the repository have
to be what the Markdown gives.
"""
import json
import pathlib
import re
import sys

import markdown
import yaml

SRC = pathlib.Path("docs/manual")
OUT = pathlib.Path("../site/manual")
REPOS = pathlib.Path("../marketplace/repos")

PAGE = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} — Paleocomputing handbook</title>
<link rel="stylesheet" href="../style.css">
<style>
  .masthead {{ padding: 2rem 0 0; }}
  h1 {{ font-size: clamp(1.6rem, 4vw, 2.3rem); }}
  main {{ max-width: 44rem; }}
  main h2 {{ margin-top: 2.2rem; }}
  code {{ font-family: var(--f-mono); font-size: 0.85em; }}
  pre {{ background: var(--surface); border: 1px solid var(--rule); padding: 0.8rem; overflow-x: auto; line-height: 1.5; }}
  table {{ border-collapse: collapse; display: block; overflow-x: auto; }}
  th, td {{ text-align: left; vertical-align: top; padding: 0.4rem 1rem 0.4rem 0; border-bottom: 1px solid var(--rule); }}
  nav.turn {{ display: flex; justify-content: space-between; gap: 1rem; margin: 3rem 0 2rem; }}
</style>
</head>
<body>
<div class="sheet">
  <header class="masthead"><p class="eyebrow">{up}</p></header>
  <main>
{body}
  </main>
  <nav class="turn">{prev}<span></span>{next}</nav>
</div>
</body>
</html>
"""


def chapters():
    files = [f for f in sorted(SRC.glob("[0-9]*.md")) if not f.name.endswith(".ru.md")]
    return [(f, re.match(r"# (.+)", f.read_text(encoding="utf-8")).group(1)) for f in files]


def problems(found) -> list[str]:
    """Every application has a chapter that shows how to order it, with values its schema knows."""
    bad = []
    orders = {}
    for f, _ in found:
        text = f.read_text(encoding="utf-8")
        for link in re.findall(r"\]\(([\w-]+\.md)\)", text):
            if not (SRC / link).exists():
                bad.append(f"{f.name}: no chapter {link}")
        for block in re.findall(r"```yaml\n(.*?)```", text, re.S):
            doc = yaml.safe_load(block)
            if doc.get("kind"):
                orders[doc["kind"]] = (f.name, doc)
    for defs in REPOS.glob("*/packages/system/*-rd/appdefs.yaml"):
        for app in yaml.safe_load(defs.read_text(encoding="utf-8"))["apps"]:
            kind, chart = app["kind"], defs.parents[2] / app["chartPath"]
            if not any(f"`{kind}`" in f.read_text(encoding="utf-8") or kind in orders or
                       f" {app['dashboard']['singular']}" in f.read_text(encoding="utf-8") for f, _ in found):
                bad.append(f"no chapter mentions {kind}")
            if kind in orders:
                name, doc = orders[kind]
                known = json.loads((chart / "values.schema.json").read_text(encoding="utf-8"))["properties"]
                for key in doc.get("spec") or {}:
                    if key not in known:
                        bad.append(f"{name}: {kind} has no value {key}")
    return bad


def html(path, title, up, prev="", nxt=""):
    text = re.sub(r"\]\(([\w-]+)\.md\)", r"](\1.html)", path.read_text(encoding="utf-8"))
    return PAGE.format(title=title, up=up, prev=prev, next=nxt,
                       body=markdown.markdown(text, extensions=["tables", "fenced_code"]))


def main() -> int:
    found = chapters()
    bad = problems(found)
    pages = {}
    link = lambda i, arrow: f'<a href="{found[i][0].stem}.html">{arrow.format(found[i][1])}</a>' if 0 <= i < len(found) else ""
    for i, (f, title) in enumerate(found):
        pages[f"{f.stem}.html"] = html(f, title, '<a href="index.html">← Handbook</a>', link(i - 1, "← {}"), link(i + 1, "{} →"))
    index = html(SRC / "README.md", "Contents", "Paleocomputing")
    toc = "<ol>" + "".join(f'<li><a href="{f.stem}.html">{t}</a></li>' for f, t in found) + "</ol>\n  </main>"
    pages["index.html"] = index.replace("  </main>", toc)
    if "--check" in sys.argv:
        for name, text in pages.items():
            if not (OUT / name).exists() or (OUT / name).read_text(encoding="utf-8") != text:
                bad.append(f"site/manual/{name} is not what docs/manual gives: run python3 tools/mkmanual.py")
    else:
        OUT.mkdir(parents=True, exist_ok=True)
        for name, text in pages.items():
            (OUT / name).write_text(text, encoding="utf-8")
    for b in bad:
        print("  ❌ " + b)
    print(f"  handbook: {len(found)} chapters" + ("" if bad else ", every application has one ✅"))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
