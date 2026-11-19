#!/usr/bin/env python3
"""把 assets/fonts 内联进 MBA-Schedule.html，保证单文件离线可用。
用法: python3 scripts/embed_fonts.py [--check]
"""
from pathlib import Path
import base64, re, sys

ROOT = Path(__file__).resolve().parent.parent
CSS = ROOT / "assets" / "fonts.css"
HTML = ROOT / "MBA-Schedule.html"
MARK = "/*__FONTS__*/"

def build():
    css = CSS.read_text()
    def repl(m):
        rel = m.group(1).lstrip("/")
        data = (ROOT / rel).read_bytes()
        return "data:font/woff2;base64," + base64.b64encode(data).decode()
    css = re.sub(r"url\('(/assets/fonts/[^']+)'\)", lambda m: "url('"+repl(m)+"')", css)
    return css

def main():
    css = build()
    html = HTML.read_text()
    if MARK not in html:
        print("missing marker", MARK, file=sys.stderr); return 1
    new = re.sub(re.escape(MARK) + r".*?" + re.escape(MARK), MARK + "\n" + css + "\n" + MARK, html, flags=re.S)
    if "--check" in sys.argv:
        ok = new == html
        print("fonts inline:", "ok" if ok else "stale")
        return 0 if ok else 1
    HTML.write_text(new)
    print(f"embedded {len(css)} bytes css; html={HTML.stat().st_size}")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
