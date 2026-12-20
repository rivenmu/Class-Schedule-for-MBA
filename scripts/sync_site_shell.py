#!/usr/bin/env python3
"""把 partials/site_shell.{css,html,js} 渲染进各页面的 SHELL_* 标记区间。

唯一来源是 partials/，页面里不要在标记区间内手改；改完跑一次：
  python3 scripts/sync_site_shell.py
校验（CI/提交前）：
  python3 scripts/sync_site_shell.py --check
"""
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parent.parent
PART = ROOT / "partials"

STYLE_MARK = ("<!-- SHELL_STYLE:START -->", "<!-- SHELL_STYLE:END -->")
HEADER_MARK = ("<!-- SHELL_HEADER:START -->", "<!-- SHELL_HEADER:END -->")
SCRIPT_MARK = ("<!-- SHELL_SCRIPT:START -->", "<!-- SHELL_SCRIPT:END -->")

NAV = [
    ("home", "首页", "/"),
    ("schedule", "课表", "/schedule"),
    ("countdown", "同窗", "/countdown"),
    ("study", "会计", "/accounting_study"),
    ("reports", "报告", "/reports"),
    ("calendar", "台历", "/calendar"),
]

PAGES = [
    ("home/index.html", {"page": "首页", "nav": "home", "class_aware": False}),
    ("MBA-Schedule.html", {"page": "课表", "nav": "schedule", "class_aware": True}),
    ("countdown/index.html", {"page": "同窗进度", "nav": "countdown", "class_aware": True}),
    ("study/index.html", {"page": "会计练习", "nav": "study", "class_aware": False}),
    ("reports/index.html", {"page": "报告", "nav": "reports", "class_aware": False}),
    ("calendar/index.html", {"page": "2027 台历", "nav": "calendar", "class_aware": False}),
]


def read_version():
    text = (ROOT / "MBA-Schedule.html").read_text(encoding="utf-8")
    m = re.search(r'const VERSION\s*=\s*"([^"]+)"', text)
    if not m:
        raise SystemExit("读不到 MBA-Schedule.html 里的 const VERSION")
    return m.group(1)


def render_nav(active):
    lines = []
    for key, label, href in NAV:
        on = ' class="on" aria-current="page"' if key == active else ""
        lines.append(f'      <a href="{href}" data-nav="{key}"{on}>{label}</a>')
    return "\n".join(lines)


def render(page_meta, version, css, html, js):
    head = html.replace("{{PAGE}}", page_meta["page"])
    head = head.replace("{{VERSION}}", version)
    head = head.replace("{{NAV}}", render_nav(page_meta["nav"]))
    head = head.replace("{{CLASS_AWARE}}", "class" if page_meta["class_aware"] else "plain")

    style_block = STYLE_MARK[0] + "\n<style id=\"sh-style\">\n" + css.strip() + "\n</style>\n" + STYLE_MARK[1]
    header_block = HEADER_MARK[0] + "\n" + head.strip() + "\n" + HEADER_MARK[1]
    script_block = SCRIPT_MARK[0] + "\n<script id=\"sh-script\">\n" + js.strip() + "\n</script>\n" + SCRIPT_MARK[1]
    return style_block, header_block, script_block


class MissingMark(Exception):
    pass


def splice(text, marks, block):
    start, end = marks
    i = text.find(start)
    j = text.find(end)
    if i < 0 or j < 0 or j < i:
        raise MissingMark(f"{start} … {end}")
    return text[:i] + block + text[j + len(end):]


def main():
    check_only = "--check" in sys.argv
    version = read_version()
    css = (PART / "site_shell.css").read_text(encoding="utf-8")
    html = (PART / "site_shell.html").read_text(encoding="utf-8")
    js = (PART / "site_shell.js").read_text(encoding="utf-8")

    drifted = []
    for rel, meta in PAGES:
        path = ROOT / rel
        if not path.exists():
            print(f"{rel}: 不存在，跳过")
            continue
        text = path.read_text(encoding="utf-8")
        style_block, header_block, script_block = render(meta, version, css, html, js)
        try:
            out = splice(text, STYLE_MARK, style_block)
            out = splice(out, HEADER_MARK, header_block)
            out = splice(out, SCRIPT_MARK, script_block)
        except MissingMark as e:
            print(f"{rel}: 缺 shell 标记（{e}），跳过")
            drifted.append(rel)
            continue
        if out == text:
            continue
        if check_only:
            drifted.append(rel)
        else:
            path.write_text(out, encoding="utf-8")
            print(f"{rel}: 已同步")

    if check_only:
        if drifted:
            print("shell 未同步：" + "、".join(drifted))
            print("跑 python3 scripts/sync_site_shell.py 同步")
            return 1
        print(f"shell: ok（{version}）")
        return 0
    print(f"shell: 完成（{version}）")
    return 0


if __name__ == "__main__":
    sys.exit(main())
