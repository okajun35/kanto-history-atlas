#!/usr/bin/env python3
"""調査用: sources/ の PDF をテキスト化して sources/<slug>.md に保存する。
uv run --no-project --with pypdf python tools/save_pdf.py slug pdfname url title publisher license [pages]
pages は "1-5,8" の形(1始まり)。省略で全ページ。
"""
import sys
from pathlib import Path

import pypdf

slug, pdfname, url, title, publisher, lic = sys.argv[1:7]
pages = sys.argv[7] if len(sys.argv) > 7 else ""
src = Path(__file__).resolve().parent.parent / "sources"
r = pypdf.PdfReader(src / pdfname)
idx = []
if pages:
    for part in pages.split(","):
        a, _, b = part.partition("-")
        idx += list(range(int(a), int(b or a) + 1))
else:
    idx = list(range(1, len(r.pages) + 1))
import os

def fix(t):
    if not os.environ.get("FIX_SJIS"):
        return t
    out = []
    for ch in t:
        if 0x7F < ord(ch) < 0x10000:
            try:
                out.append(ch.encode("utf-16-be").decode("cp932"))
                continue
            except UnicodeDecodeError:
                pass
        out.append(ch)
    return "".join(out)

parts = []
for i in idx:
    if i <= len(r.pages):
        parts.append(f"\n\n<!-- PDF {i} ページ目 -->\n\n" + (fix(r.pages[i - 1].extract_text() or "") or "(テキストなし)"))
header = (
    f"# {title}\n\n- URL: {url}\n- タイトル: {title}\n- 発行者: {publisher}\n- 閲覧日: 2026-12-22\n"
    f"- ライセンス・利用条件: {lic}\n- 元ファイル: sources/{pdfname}(全{len(r.pages)}ページ)\n"
    f"- 保存方法: pypdf でテキスト抽出(改行・ルビの崩れあり。社内調査用の控え)。抽出ページ: {pages or '全部'}\n"
    + ("- 注意: 文字コード(90msp-RKSJ)を Shift_JIS として読み直した。半角数字(西暦年など)が抽出で落ちている箇所がある。数字は元 PDF で確かめること\n" if os.environ.get("FIX_SJIS") else "")
    + "\n---\n"
)
(src / f"{slug}.md").write_text(header + "".join(parts) + "\n", encoding="utf-8")
print(slug, len(r.pages))
