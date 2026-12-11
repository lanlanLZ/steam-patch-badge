#!/usr/bin/env python3
"""生成 README / 首页用的统计图（纯 SVG，不依赖第三方库）。

用法：
    python pipeline/generate_stats.py                 # 写 docs/statistics/data-stats.svg
    python pipeline/generate_stats.py --out x.svg

数据来源：
    data/index.json  data/g/*.json  pipeline/community/overrides.json
"""
from __future__ import annotations

import argparse
import json
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent

W, H = 1200, 620
BG = "#0d1117"
CARD = "#161b22"
LINE = "#30363d"
TEXT = "#e6edf3"
MUTED = "#8b949e"
GREEN = "#3fb950"
AMBER = "#d29922"
BLUE = "#58a6ff"
PURPLE = "#bc8cff"

HOST_LABEL = [
    ("baidu", "百度网盘"),
    ("keylol", "其乐帖子"),
    ("ventacorius", "Ventacorius"),
    ("ctfile", "城通网盘"),
    ("moyu", "萌游"),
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
    return (s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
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

    return {
        "games": games, "patches": patches,
        "language": cat.get("language", 0), "r18": cat.get("r18", 0),
        "archive": kind.get("archive", 0), "installer": kind.get("installer", 0),
        "hosts": host, "marks": marks, "verified": verified, "fixes": fixes,
        "upstream": (json.loads((ROOT / "data/meta.json").read_text(encoding="utf-8"))
                     .get("upstream") or "?"),
        "rev": (json.loads((ROOT / "data/meta.json").read_text(encoding="utf-8"))
                .get("rev") or 0),
    }


def bar(x, y, w, h, ratio, color):
    ratio = max(0.0, min(1.0, ratio))
    return (
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{h/2}" fill="{LINE}"/>'
        f'<rect x="{x}" y="{y}" width="{max(2, w*ratio):.1f}" height="{h}" rx="{h/2}" fill="{color}"/>'
    )


def svg(s: dict) -> str:
    total = max(1, s["patches"])
    lang_ratio = s["language"] / total
    arch_ratio = s["archive"] / max(1, s["archive"] + s["installer"])
    top = [(host_label(k), v) for k, v in s["hosts"].most_common(6)]
    top_max = max((v for _, v in top), default=1)

    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" '
        f'role="img" aria-label="Steam 汉化补丁角标 数据概况">',
        f'<rect width="{W}" height="{H}" fill="{BG}"/>',
        f'<rect x="0.5" y="0.5" width="{W-1}" height="{H-1}" rx="14" fill="none" stroke="{LINE}"/>',
        # 标题
        f'<text x="40" y="62" fill="{TEXT}" font-size="28" font-weight="700" '
        f'font-family="Segoe UI, Microsoft YaHei, sans-serif">补丁数据概况</text>',
        f'<text x="40" y="92" fill="{MUTED}" font-size="15" '
        f'font-family="Segoe UI, Microsoft YaHei, sans-serif">'
        f'{s["games"]} 款游戏 · {s["patches"]} 条补丁 · 数据 v{s["upstream"]} r{s["rev"]}</text>',
        # 卡片 1：语言 / R18
        f'<rect x="40" y="120" width="340" height="180" rx="10" fill="{CARD}" stroke="{LINE}"/>',
        f'<text x="64" y="156" fill="{MUTED}" font-size="14" '
        f'font-family="Segoe UI, Microsoft YaHei, sans-serif">补丁构成</text>',
        f'<text x="64" y="200" fill="{GREEN}" font-size="34" font-weight="700" '
        f'font-family="Segoe UI, Microsoft YaHei, sans-serif">{s["language"]}</text>',
        f'<text x="64" y="224" fill="{MUTED}" font-size="13" '
        f'font-family="Segoe UI, Microsoft YaHei, sans-serif">语言补丁</text>',
        f'<text x="210" y="200" fill="{AMBER}" font-size="34" font-weight="700" '
        f'font-family="Segoe UI, Microsoft YaHei, sans-serif">{s["r18"]}</text>',
        f'<text x="210" y="224" fill="{MUTED}" font-size="13" '
        f'font-family="Segoe UI, Microsoft YaHei, sans-serif">R18 / 去码</text>',
        bar(64, 248, 292, 12, lang_ratio, GREEN),
        f'<text x="64" y="282" fill="{MUTED}" font-size="12" '
        f'font-family="Segoe UI, Microsoft YaHei, sans-serif">'
        f'{lang_ratio*100:.1f}% 是语言补丁</text>',
        # 卡片 2：压缩包 / 安装包
        f'<rect x="400" y="120" width="340" height="180" rx="10" fill="{CARD}" stroke="{LINE}"/>',
        f'<text x="424" y="156" fill="{MUTED}" font-size="14" '
        f'font-family="Segoe UI, Microsoft YaHei, sans-serif">分发形式</text>',
        f'<text x="424" y="200" fill="{BLUE}" font-size="34" font-weight="700" '
        f'font-family="Segoe UI, Microsoft YaHei, sans-serif">{s["archive"]}</text>',
        f'<text x="424" y="224" fill="{MUTED}" font-size="13" '
        f'font-family="Segoe UI, Microsoft YaHei, sans-serif">压缩包</text>',
        f'<text x="570" y="200" fill="{PURPLE}" font-size="34" font-weight="700" '
        f'font-family="Segoe UI, Microsoft YaHei, sans-serif">{s["installer"]}</text>',
        f'<text x="570" y="224" fill="{MUTED}" font-size="13" '
        f'font-family="Segoe UI, Microsoft YaHei, sans-serif">安装包</text>',
        bar(424, 248, 292, 12, arch_ratio, BLUE),
        f'<text x="424" y="282" fill="{MUTED}" font-size="12" '
        f'font-family="Segoe UI, Microsoft YaHei, sans-serif">'
        f'{arch_ratio*100:.0f}% 直接解压即用</text>',
        # 卡片 3：实测覆盖
        f'<rect x="760" y="120" width="400" height="180" rx="10" fill="{CARD}" stroke="{LINE}"/>',
        f'<text x="784" y="156" fill="{MUTED}" font-size="14" '
        f'font-family="Segoe UI, Microsoft YaHei, sans-serif">实测覆盖</text>',
        f'<text x="784" y="200" fill="{GREEN}" font-size="34" font-weight="700" '
        f'font-family="Segoe UI, Microsoft YaHei, sans-serif">{s["verified"]}</text>',
        f'<text x="834" y="200" fill="{MUTED}" font-size="14" '
        f'font-family="Segoe UI, Microsoft YaHei, sans-serif">条作者实测</text>',
        f'<text x="784" y="228" fill="{TEXT}" font-size="14" '
        f'font-family="Segoe UI, Microsoft YaHei, sans-serif">社区实测 {s["marks"]} 条 · 标题修正 {s["fixes"]} 条</text>',
        bar(784, 248, 352, 12, s["verified"] / total, GREEN),
        f'<text x="784" y="282" fill="{MUTED}" font-size="12" '
        f'font-family="Segoe UI, Microsoft YaHei, sans-serif">'
        f'以上游管理器的 verified 标记和社区提交为准；标题修正只统计已入库的</text>',
        # 来源榜
        f'<rect x="40" y="330" width="1120" height="230" rx="10" fill="{CARD}" stroke="{LINE}"/>',
        f'<text x="64" y="364" fill="{MUTED}" font-size="14" '
        f'font-family="Segoe UI, Microsoft YaHei, sans-serif">补丁来源 Top 6</text>',
    ]
    y = 390
    for name, val in top:
        parts.append(
            f'<text x="64" y="{y+11}" fill="{TEXT}" font-size="13" '
            f'font-family="Segoe UI, Microsoft YaHei, sans-serif">{esc(name)}</text>')
        parts.append(bar(220, y, 760, 14, val / top_max, GREEN))
        parts.append(
            f'<text x="1000" y="{y+12}" fill="{MUTED}" font-size="13" '
            f'font-family="Segoe UI, Microsoft YaHei, sans-serif">{val}</text>')
        y += 28
    parts.append(
        f'<text x="40" y="{H-22}" fill="{MUTED}" font-size="12" '
        f'font-family="Segoe UI, Microsoft YaHei, sans-serif">'
        f'数据 {s["upstream"]} r{s["rev"]} · 生成于 '
        f'{datetime.now(timezone.utc).strftime("%Y-%m-%d")} UTC · 脚本只读索引，不托管补丁</text>')
    parts.append("</svg>")
    return "\n".join(parts)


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
