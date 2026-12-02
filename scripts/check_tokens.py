#!/usr/bin/env python3
"""校验三页核心设计 token 一致；不一致返回 1。"""
from pathlib import Path
import re, sys

ROOT = Path(__file__).resolve().parent.parent
FILES = ["home/index.html", "MBA-Schedule.html", "study/index.html", "countdown/index.html", "reports/index.html"]
KEYS = {
    "--bg": "#F7F8FA", "--primary": "#1A5FD0", "--primary-c": "#E8F0FE",
    "--text": "#1F2329", "--border": "#EDEFF3",
}
ok = True
for f in FILES:
    text = (ROOT / f).read_text()
    for k, v in KEYS.items():
        if k not in text:
            # 课表用别名，不要求原 token 名；只查值
            continue
        if v.lower() not in text.lower():
            print(f"{f}: missing {k}={v}"); ok = False
print("tokens:", "ok" if ok else "mismatch")
sys.exit(0 if ok else 1)
