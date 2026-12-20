#!/usr/bin/env python3
"""依站台內容雜湊寫入 sw.js 的 VERSION；--check 只檢查是否最新。"""
from __future__ import annotations

import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SW = ROOT / "sw.js"
PATTERN = re.compile(r'^const VERSION = "([^"]*)";$', re.M)


def content_hash() -> str:
    h = hashlib.sha256(PATTERN.sub("", SW.read_text(encoding="utf-8")).encode())
    files = [ROOT / "index.html", ROOT / "manifest.webmanifest"]
    for folder, pattern in (("lib", "*.js"), ("data", "*.json"), ("icons", "*.png")):
        files += sorted((ROOT / folder).glob(pattern))
    for f in files:
        h.update(f.name.encode())
        h.update(f.read_bytes())
    return h.hexdigest()[:12]


def main() -> int:
    text = SW.read_text(encoding="utf-8")
    current, want = PATTERN.search(text).group(1), content_hash()
    if "--check" in sys.argv:
        print(f"sw.js VERSION {current} ({'OK' if current == want else '過期，請跑 make stamp'})")
        return 0 if current == want else 1
    SW.write_text(PATTERN.sub(f'const VERSION = "{want}";', text), encoding="utf-8")
    print(f"sw.js VERSION = {want}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
