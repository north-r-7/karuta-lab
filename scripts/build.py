#!/usr/bin/env python3
"""
Rebuild single-file index.html from src/karuta_lab.template.html, data/poems.json, and assets/poets/*.jpg.
Requires: Pillow (pip install pillow)
"""
import base64
import io
import json
import os
import re
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "src", "karuta_lab.template.html")
DATA = os.path.join(ROOT, "data", "poems.json")
OUT = os.path.join(ROOT, "index.html")


def main():
    poems = json.load(open(DATA, encoding="utf-8"))
    poems_json = json.dumps(poems, ensure_ascii=False, separators=(",", ":"))
    html = open(SRC, encoding="utf-8").read()
    assert "__POEMS_JSON__" in html, "__POEMS_JSON__ placeholder missing"
    html = html.replace("__POEMS_JSON__", poems_json)

    cache = {}

    def inline_img(match):
        rel = match.group(2)
        full = os.path.join(ROOT, rel)
        if not os.path.exists(full):
            return match.group(0)
        if rel not in cache:
            im = Image.open(full).convert("RGB")
            im.thumbnail((320, 427), Image.Resampling.LANCZOS)
            buf = io.BytesIO()
            im.save(buf, format="JPEG", quality=82, optimize=True)
            cache[rel] = "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()
        return match.group(1) + cache[rel] + match.group(3)

    html = re.sub(r"""(src=["']|["'](?=assets/poets/))([^"']+)(["'])""", inline_img, html)
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(html)
    print(f"Built {OUT} ({len(html) // 1024} KB, {len(cache)} portraits embedded)")


if __name__ == "__main__":
    main()
