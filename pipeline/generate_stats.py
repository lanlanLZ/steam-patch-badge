#!/usr/bin/env python3
"""生成 README / 首页用的统计图（纸片手绘风，纯 SVG，不依赖第三方库）。

用法：
    python pipeline/generate_stats.py                 # 写 docs/statistics/data-stats.svg
    python pipeline/generate_stats.py --out x.svg

数据来源：
    data/index.json  data/g/*.json  pipeline/community/overrides.json  data/meta.json
"""
from __future__ import annotations

import argparse
import json
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
try:
    from wenkai_glyphs import GLYPHS
except Exception:  # 字体子集没生成时退回系统字体
    GLYPHS = {}

USED = set()

W, H = 1200, 760
PAPER = "#FBF6EA"
CARD = "#FFFDF6"
INK = "#26221C"
SUB = "#6B6457"
RULE = "#D9CDB4"
TRACK = "#EEE4D0"
BLUE = "#8FC7E8"
AMBER = "#F5C46B"
GREEN = "#9BD7A8"
PINK = "#F4A6B0"
LAV = "#B9B4E8"
GREEN_T = "#3F8F5E"
BLUE_T = "#2E7FB0"
AMBER_T = "#B98423"

FONT = "KaiTi, STKaiti, LXGW WenKai, serif"

HOST_LABEL = [
    ("baidu", "百度网盘"),
    ("keylol", "其乐帖子"),
    ("ventacorius", "Ventacorius"),
    ("ctfile", "城通网盘"),
    ("moyu", "鲲Galgame"),
    ("kagura", "Kagura"),
    ("patch.moe", "patch.moe"),
    ("saikey", "Saikey"),
    ("quark", "夸克网盘"),
    ("dropbox", "Dropbox"),
]


def host_label(key: str) -> str:
    for needle, name in HOST_LABEL:
        if needle in key:
            return name
    return key


def esc(s: str) -> str:
    return (str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
            .replace('"', "&quot;"))


def load_stats() -> dict:
    index = json.loads((ROOT / "data/index.json").read_text(encoding="utf-8"))
    counts = index.get("counts") or {}
    games = counts.get("games") or 0
    patches = counts.get("patches") or 0

    cat, kind, host = Counter(), Counter(), Counter()
    verified = 0
    fixes = 0
    for f in sorted((ROOT / "data/g").glob("*.json")):
        bucket = json.loads(f.read_text(encoding="utf-8"))
        for appid, g in bucket.items():
            for p in g.get("p") or []:
                cat[p.get("c") or "other"] += 1
                kind[p.get("y") or "archive"] += 1
                if p.get("vf"):
                    verified += 1
                if (p.get("m") or {}).get("title"):
                    fixes += 1
                netloc = urlparse(p.get("u") or "").netloc
                parts = netloc.split(".")
                key = ".".join(parts[-2:]) if len(parts) >= 2 else netloc
                host[key] += 1

    ov = ROOT / "pipeline/community/overrides.json"
    marks = 0
    if ov.exists():
        marks = len((json.loads(ov.read_text(encoding="utf-8")).get("marks") or {}))

    meta = json.loads((ROOT / "data/meta.json").read_text(encoding="utf-8"))
    return {
        "games": games, "patches": patches,
        "language": cat.get("language", 0), "r18": cat.get("r18", 0),
        "archive": kind.get("archive", 0), "installer": kind.get("installer", 0),
        "hosts": host, "marks": marks, "verified": verified, "fixes": fixes,
        "upstream": meta.get("upstream") or "?",
        "rev": meta.get("rev") or 0,
    }


def num(x: float) -> str:
    return f"{x:.2f}".rstrip("0").rstrip(".")


def rough_rect(x, y, w, h, r=10, amp=1.2, seed=1):
    """手绘感的圆角矩形路径（确定性抖动）。"""
    import random
    rnd = random.Random(seed)
    pts = []

    def line(x1, y1, x2, y2, n):
        for i in range(n):
            t = i / n
            pts.append((x1 + (x2 - x1) * t + rnd.uniform(-amp, amp) * 0.25,
                        y1 + (y2 - y1) * t + rnd.uniform(-amp, amp) * 0.25))

    def arc(cx, cy, a0, a1, n):
        import math
        for i in range(n):
            a = a0 + (a1 - a0) * (i / n)
            rr = r + rnd.uniform(-amp, amp) * 0.35
            pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))

    line(x + r, y, x + w - r, y, 30)
    arc(x + w - r, y + r, -1.5708, 0, 6)
    line(x + w, y + r, x + w, y + h - r, 14)
    arc(x + w - r, y + h - r, 0, 1.5708, 6)
    line(x + w - r, y + h, x + r, y + h, 30)
    arc(x + r, y + h - r, 1.5708, 3.1416, 6)
    line(x, y + h - r, x, y + r, 14)
    arc(x + r, y + r, 3.1416, 4.7124, 6)
    pts.append(pts[0])
    return "M " + " L ".join(f"{p[0]:.2f} {p[1]:.2f}" for p in pts) + " Z"


def card(x, y, w, h, seed):
    return (f'<g><path d="{rough_rect(x, y, w, h, 12, 1.1, seed)}" fill="{CARD}" '
            f'stroke="{INK}" stroke-width="1.6" stroke-linejoin="round"/></g>')


def label(x, y, text, size=14, color=SUB, weight="400"):
    """文字用霞鹜文楷的字形路径画出来，跨平台像素一致；缺字时退回系统字体。"""
    s = str(text)
    if not GLYPHS or any(ch not in GLYPHS for ch in s):
        return (f'<text x="{x}" y="{y}" fill="{color}" font-size="{size}" font-weight="{weight}" '
                f'font-family="{FONT}">{esc(s)}</text>')
    k = size / 1000.0
    stroke = 0 if weight in ("400", "normal") else (22 if weight in ("700", "bold") else 14)
    head = (f'<g transform="translate({x} {y}) scale({k:.5f})" fill="{color}"')
    if stroke:
        head += f' stroke="{color}" stroke-width="{stroke}" stroke-linejoin="round"'
    parts = [head + '>']
    adv = 0
    for ch in s:
        d, a = GLYPHS[ch]
        USED.add(ch)
        if d:
            parts.append(f'<use href="#g{ord(ch):X}" x="{adv}"/>')
        adv += a
    parts.append('</g>')
    return ''.join(parts)


def label_width(text, size):
    """按字形的进位宽度估算 label() 画完这段文字占的像素宽度（缺字走 <text> 时估 0.62em）。"""
    s = str(text)
    if GLYPHS and all(ch in GLYPHS for ch in s):
        return sum(GLYPHS[ch][1] for ch in s) * size / 1000.0
    return len(s) * size * 0.62


def track(x, y, w, h, ratio, color):
    ratio = max(0.0, min(1.0, ratio))
    return (
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{h/2}" fill="{TRACK}" '
        f'stroke="{INK}" stroke-width="0.9"/>'
        f'<rect x="{x}" y="{y}" width="{max(3, w*ratio):.1f}" height="{h}" rx="{h/2}" fill="{color}" '
        f'stroke="{INK}" stroke-width="0.9"/>'
    )


def svg(s: dict) -> str:
    total = max(1, s["patches"])
    lang_ratio = s["language"] / total
    dsum = max(1, s["archive"] + s["installer"])
    arch_ratio = s["archive"] / dsum
    top = [(host_label(k), v) for k, v in s["hosts"].most_common(6)]
    top_max = max((v for _, v in top), default=1)
    out = []

    out.append(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" '
               f'role="img" aria-label="Steam 汉化补丁角标 数据概况">')
    # 纸底 + 外框
    out.append(f'<path d="{rough_rect(3, 3, W-6, H-6, 16, 1.4, 7)}" fill="{PAPER}" stroke="{INK}" '
               f'stroke-width="2.2" stroke-linejoin="round"/>')

    # 标题
    out.append(label(46, 62, "补丁数据概况", 32, INK, "700"))
    out.append(label(46, 90, f'{s["games"]} 款游戏 · {s["patches"]} 条补丁 · 数据 v{s["upstream"]} r{s["rev"]}', 15, SUB))

    # 卡片 A：收录概况
    out.append(card(40, 112, 360, 196, 11))
    out.append(label(64, 142, "收录概况", 14))
    out.append(label(64, 192, f'{s["games"]:,}', 34, INK, "700"))
    out.append(label(162, 190, "款游戏", 13))
    out.append(label(250, 192, f'{s["patches"]:,}', 34, INK, "700"))
    out.append(label(348, 190, "条补丁", 13))
    out.append(label(64, 230, "补丁库只做索引，托管在各自网盘和论坛", 12))
    out.append(label(64, 256, "数据每天自动更新，不用重装脚本", 12))

    # 卡片 B：补丁构成
    out.append(card(420, 112, 360, 196, 12))
    out.append(label(444, 142, "补丁构成", 14))
    out.append(track(444, 160, 250, 16, lang_ratio, BLUE))
    out.append(label(444, 200, "语言补丁", 14, INK))
    out.append(label(648, 200, f'{s["language"]:,}', 14, INK, "700"))
    out.append(label(704, 200, f'{lang_ratio*100:.1f}%', 13))
    r18_ratio = s["r18"] / total
    out.append(track(444, 214, 250, 16, r18_ratio, AMBER))
    out.append(label(444, 254, "R18 / 去码", 14, INK))
    out.append(label(648, 254, f'{s["r18"]:,}', 14, INK, "700"))
    out.append(label(704, 254, f'{r18_ratio*100:.1f}%', 13))
    out.append(label(444, 286, "两类会重叠：同一条补丁可能既是汉化也含 R18", 12))

    # 卡片 C：分发形式
    out.append(card(800, 112, 360, 196, 13))
    out.append(label(824, 142, "分发形式", 14))
    out.append(track(824, 160, 250, 16, arch_ratio, GREEN))
    out.append(label(824, 200, "压缩包", 14, INK))
    out.append(label(1028, 200, f'{s["archive"]:,}', 14, INK, "700"))
    out.append(label(1084, 200, f'{arch_ratio*100:.0f}%', 13))
    inst_ratio = s["installer"] / dsum
    out.append(track(824, 214, 250, 16, inst_ratio, PINK))
    out.append(label(824, 254, "安装包", 14, INK))
    out.append(label(1028, 254, f'{s["installer"]:,}', 14, INK, "700"))
    out.append(label(1084, 254, f'{inst_ratio*100:.0f}%', 13))
    out.append(label(824, 286, "压缩包多数解压即用，安装包一般要选游戏根目录", 12))

    # 实测高亮带：本项目独有的数据
    out.append(f'<path d="{rough_rect(40, 324, 1120, 96, 12, 1.1, 19)}" fill="#FFF6DE" '
               f'stroke="{INK}" stroke-width="1.6" stroke-linejoin="round"/>')
    out.append(f'<rect x="40" y="324" width="6" height="96" fill="{AMBER}" stroke="{INK}" stroke-width="1.2"/>')
    out.append(label(66, 358, "实测覆盖", 20, INK, "700"))
    cols = [("作者实测", s["verified"], GREEN, GREEN_T, 66), ("社区实测", s["marks"], BLUE, BLUE_T, 366), ("标题修正", s["fixes"], AMBER, AMBER_T, 666)]
    for name, val, col, txt, x in cols:
        out.append(f'<circle cx="{x + 5}" cy="{386}" r="4.5" fill="{col}" stroke="{INK}" stroke-width="0.8"/>')
        val_s = str(val)
        out.append(label(x + 18, 396, val_s, 38, txt, "700"))
        # 「条」跟在数字后面，不能写死 x：数字涨到三位（如 108）就会压上去
        out.append(label(x + 18 + label_width(val_s, 38) + 6, 393, "条", 12))
        out.append(label(x + 18, 414, name, 13, SUB))

    # 卡片 D：来源排行
    out.append(card(40, 440, 1120, 268, 14))
    out.append(label(66, 476, "补丁来源 Top 6", 16, INK, "700"))
    colors = [BLUE, GREEN, AMBER, PINK, LAV, BLUE]
    y = 496
    for i, (name, val) in enumerate(top):
        out.append(label(66, y + 13, name, 14.5, INK))
        out.append(track(230, y, 800, 15, val / top_max, colors[i % len(colors)]))
        out.append(label(1044, y + 13, f'{val:,}', 14, INK, "700"))
        y += 32

    # 页脚
    out.append(f'<line x1="46" y1="{H-40}" x2="{W-46}" y2="{H-52}" stroke="{RULE}" stroke-width="1.2" '
               f'stroke-dasharray="6 6"/>')
    out.append(label(46, H - 16,
                     f'数据 v{s["upstream"]} r{s["rev"]} · 生成于 {datetime.now(timezone.utc).strftime("%Y-%m-%d")} UTC · 脚本只读索引，不托管补丁', 12))
    out.append("</svg>")
    defs = ''
    if USED:
        items = []
        for ch in sorted(USED):
            d, _a = GLYPHS[ch]
            if d:
                items.append(f'<path id="g{ord(ch):X}" d="{d}"/>')
        if items:
            defs = '<defs>' + ''.join(items) + '</defs>'
    body = "\n".join(out)
    if defs:
        i = body.index('>', body.index('<svg')) + 1
        body = body[:i] + defs + body[i:]
    return body


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=str(ROOT / "docs/statistics/data-stats.svg"))
    args = ap.parse_args()
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    text = svg(load_stats())
    out.write_text(text, encoding="utf-8", newline="\n")
    print(f"已生成: {out} ({len(text)} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
