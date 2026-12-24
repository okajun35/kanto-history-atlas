#!/usr/bin/env python3
"""調査用: URL の HTML を取得してテキスト化し、sources/<slug>.md に保存する。

usage: save_page.py slug url title publisher license [start_marker] [end_marker]
"""
import html.parser
import re
import subprocess
import sys
from pathlib import Path

SKIP = {"script", "style", "noscript", "svg", "head"}
BLOCK = {"p", "div", "br", "li", "tr", "h1", "h2", "h3", "h4", "h5", "h6", "section", "article", "dt", "dd", "table", "caption", "figcaption"}


class P(html.parser.HTMLParser):
    def __init__(self):
        super().__init__()
        self.out = []
        self.skip = 0

    def handle_starttag(self, tag, attrs):
        if tag in SKIP:
            self.skip += 1
        if tag in BLOCK:
            self.out.append("\n")
        if tag in ("h1", "h2", "h3", "h4"):
            self.out.append("#" * (int(tag[1]) + 1) + " ")
        if tag == "img":
            alt = dict(attrs).get("alt")
            if alt:
                self.out.append(f"[画像: {alt}]")

    def handle_endtag(self, tag):
        if tag in SKIP and self.skip:
            self.skip -= 1
        if tag in BLOCK:
            self.out.append("\n")

    def handle_data(self, data):
        if not self.skip:
            self.out.append(data)


def main():
    slug, url, title, publisher, lic = sys.argv[1:6]
    start = sys.argv[6] if len(sys.argv) > 6 and sys.argv[6] else None
    end = sys.argv[7] if len(sys.argv) > 7 and sys.argv[7] else None
    import time
    for attempt in range(8):
        res = subprocess.run(["curl", "-sSfL", "-m", "60", "-A", "Mozilla/5.0", url], capture_output=True)
        if res.returncode == 0:
            break
        time.sleep(3)
    else:
        sys.exit(f"取得失敗: {url} ({res.stderr.decode(errors='replace').strip()})")
    raw = res.stdout
    m = re.search(rb'charset=["\']?([A-Za-z0-9_-]+)', raw[:3000])
    enc = m.group(1).decode() if m else "utf-8"
    text = raw.decode(enc, errors="replace")
    p = P()
    p.feed(text)
    body = "".join(p.out)
    body = re.sub(r"[ \t\u3000]+\n", "\n", body)
    body = re.sub(r"\n{3,}", "\n\n", body).strip()
    if start and start in body:
        body = body[body.index(start):]
    if end and end in body:
        body = body[: body.index(end)]
    header = (
        f"# {title}\n\n"
        f"- URL: {url}\n- タイトル: {title}\n- 発行者: {publisher}\n"
        f"- 閲覧日: 2026-12-22\n- ライセンス・利用条件: {lic}\n"
        f"- 保存方法: curl で HTML を取得し、本文をテキスト化(社内調査用の控え。公開物には転載しない)\n\n---\n\n"
    )
    out = Path(__file__).resolve().parent.parent / "sources" / f"{slug}.md"
    out.write_text(header + body + "\n", encoding="utf-8")
    print(out, len(body))


if __name__ == "__main__":
    main()
