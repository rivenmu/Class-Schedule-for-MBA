#!/usr/bin/env python3
"""Build the standalone single-file decision board.

Inputs : src/template.html, src/styles.css, src/model.js, src/charts.js, src/app.js,
         data/site_data.json
Output : index.html (all CSS/JS/data inlined; no external network dependency)
"""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def main() -> None:
    template = read(SRC / "template.html")
    css = read(SRC / "styles.css")
    model = read(SRC / "model.js")
    charts = read(SRC / "charts.js")
    app = read(SRC / "app.js")
    data = json.loads((ROOT / "data" / "site_data.json").read_text(encoding="utf-8"))
    data_json = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")

    for label, js in (("model.js", model), ("charts.js", charts), ("app.js", app)):
        if "</script" in js.lower():
            raise SystemExit(f"{label} contains a literal </script> sequence")

    replacements = {
        "/*__CSS__*/": css,
        "/*__DATA__*/": data_json,
        "/*__MODEL__*/": model,
        "/*__CHARTS__*/": charts,
        "/*__APP__*/": app,
    }
    html = template
    for placeholder, value in replacements.items():
        if placeholder not in html:
            raise SystemExit(f"template placeholder missing: {placeholder}")
        html = html.replace(placeholder, value)

    if "/*__" in html:
        raise SystemExit("unreplaced placeholder remains in output")
    out = ROOT / "index.html"
    out.write_text(html, encoding="utf-8")
    print(f"built {out} ({out.stat().st_size:,} bytes, {len(data_json):,} bytes data)")


if __name__ == "__main__":
    main()
