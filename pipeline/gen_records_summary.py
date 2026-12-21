#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成「实测记录」汇总图（纸片手绘风，纯 SVG，按游戏聚合，高度可控）。

用法：
    python pipeline/gen_records_summary.py           # 写 docs/statistics/test-records-summary.svg

数据来源：data/g/*.json（vf 标记与 m 标记）、data/names.json、data/meta.json
"""
from __future__ import annotations

import argparse
import glob
import json
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))

import generate_stats as gs  # noqa: E402

PAPER = gs.PAPER
INK = gs.INK
SUB = gs.SUB
RULE = gs.RULE
GREEN = "#9BD7A8"
GREEN_T = "#3F8F5E"
BLUE = "#8FC7E8"
BLUE_T = "#2E7FB0"
AMBER = "#F5C46B"
AMBER_T = "#B98423"
PINK = "#E8555F"
PINK_T = "#A61B24"
PURPLE = "#C9A7F5"
PURPLE_T = "#7442B8"

MAX_GAMES = 11
W, H = 1200, 760  # 与统计图同尺寸

# 实测结果的六种颜色（顺序 = 列顺序）：绿、绿→紫、黄、蓝、紫、红
# 绿→紫 = 能打开但已过时（和 TEST_RECORDS 的渐变徽章同色）
OKSTALE_FILL = "url(#spbOkStale)"
KINDS = [
    ("ok", GREEN, GREEN_T, "可打开"),
    ("bak", AMBER, AMBER_T, "备用可用"),
    ("alt", BLUE, BLUE_T, "另有链接"),
    ("okstale", OKSTALE_FILL, PURPLE_T, "可打开（已过时）"),
    ("broken", PURPLE, PURPLE_T, "补丁失效"),
    ("bad", PINK, PINK_T, "打不开"),
]
COLS = [674, 730, 786, 842, 898, 954]  # 实测结果 六列固定位置，每种颜色一列
RECENT_X = 1040  # 最近更新（右移，给五个结果列让位）


def result_kind(m: dict) -> str:
    post, dl = (m or {}).get("post"), (m or {}).get("dl")
    if dl == "broken" or post == "broken":
        return "broken"
    if dl == "bak" or post == "bak":
        return "bak"
    if dl == "alt" or post == "alt":
        return "alt"
    if dl == "ok" or post == "ok":
        return "okstale" if (m or {}).get("stale") is True else "ok"
    return "bad"


def load() -> dict:
    names = {}
    try:
        names = json.loads((ROOT / "data/names.json").read_text(encoding="utf-8"))
    except Exception:
        pass
    meta = json.loads((ROOT / "data/meta.json").read_text(encoding="utf-8"))

    games = {}
    marks = 0
    author = 0
    fixes = 0
    for path in sorted(glob.glob(str(ROOT / "data/g/*.json"))):
        bucket = json.loads(Path(path).read_text(encoding="utf-8"))
        for appid, g in bucket.items():
            for p in g.get("p") or []:
                vf = bool(p.get("vf"))
                m = p.get("m") if isinstance(p.get("m"), dict) else None
                if not vf and not m:
                    continue
                e = games.setdefault(appid, {
                    "en": (names.get(appid) or {}).get("en") or (g.get("n") or appid),
                    "zh": (names.get(appid) or {}).get("zh") or "",
                    "patches": 0, "kinds": Counter(), "latest": "",
                })
                e["patches"] += 1
                if vf:
                    author += 1
                    e["kinds"]["ok"] += 1
                if m:
                    marks += 1
                    e["kinds"][result_kind(m)] += 1
                    if m.get("title"):
                        fixes += 1
                    d = str(m.get("checked_at") or "")
                    if d > e["latest"]:
                        e["latest"] = d
    return {"games": games, "marks": marks, "author": author, "fixes": fixes, "meta": meta}


def svg(data: dict) -> str:
    games = list(data["games"].items())
    for _a, e in games:
        if not e["latest"]:
            e["latest"] = ""
    games.sort(key=lambda kv: (kv[1]["latest"], kv[1]["patches"]), reverse=True)
    shown = games[:MAX_GAMES]

    rows = len(shown)
    out = []
    out.append(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" '
               f'role="img" aria-label="实测记录汇总">')
    out.append('<defs><linearGradient id="spbOkStale" x1="0" y1="0" x2="1" y2="1">'
               '<stop offset="0" stop-color="#2ea043"/><stop offset="1" stop-color="#8250df"/>'
               '</linearGradient></defs>')
    out.append(f'<path d="{gs.rough_rect(3, 3, W-6, H-6, 16, 1.4, 31)}" fill="{PAPER}" stroke="{INK}" '
               f'stroke-width="2.2" stroke-linejoin="round"/>')

    out.append(gs.label(46, 62, "实测记录", 32, INK, "700"))
    out.append(gs.label(46, 92, f'共 {data["marks"] + data["author"]} 条实测 · 作者 {data["author"]} · 社区 {data["marks"]} · '
                                f'标题修正 {data["fixes"]} · 数据 v{data["meta"].get("upstream", "?")} r{data["meta"].get("rev", "?")}',
                        15, SUB))
    out.append(gs.label(46, 118, "点开仓库里的 TEST_RECORDS.md 看逐条明细（可搜索、可点链接）", 12))
    out.append(gs.label(46, 136, f'下表只显示最近更新的 {MAX_GAMES} 个游戏。', 12))

    # 表头（下移，给图例让位）
    hy = 160
    out.append(f'<line x1="46" y1="{hy + 12}" x2="{W-46}" y2="{hy + 12}" stroke="{INK}" stroke-width="1.2"/>')
    out.append(gs.label(46, hy, "游戏", 13))
    out.append(gs.label(560, hy, "补丁", 13))
    out.append(gs.label(674, hy, "实测结果", 13))
    out.append(gs.label(RECENT_X, hy, "最近更新", 13))

    y = hy + 44
    for appid, e in shown:
        name = e["en"]
        if e["zh"]:
            name = f'{name} · {e["zh"]}'
        if len(name) > 52:
            name = name[:51] + "…"
        # 书写线：文字基线正好落在这条线上
        out.append(f'<line x1="46" y1="{y + 2}" x2="{W-46}" y2="{y + 2}" stroke="{RULE}" '
                   f'stroke-width="1" stroke-dasharray="6 6"/>')
        out.append(gs.label(46, y, name, 15, INK, "700"))
        out.append(gs.label(560, y, str(e["patches"]), 18, INK, "700"))

        for i, (kind, col, txt, _lab) in enumerate(KINDS):
            n = e["kinds"].get(kind, 0)
            if not n:
                continue
            cx = COLS[i]
            out.append(f'<circle cx="{cx + 5}" cy="{y - 5}" r="4.5" fill="{col}" stroke="{INK}" stroke-width="0.8"/>')
            out.append(gs.label(cx + 14, y, str(n), 14, txt, "700"))

        out.append(gs.label(RECENT_X, y, e["latest"] or "—", 13, SUB))
        y += 44

    # 合计行：放在 11 个游戏下面一行，同时充当结果颜色的图例（颜色顺序 = 列顺序）。
    # 标签写明「全部 N 个游戏（M 条补丁）」，避免被当成上面 11 个游戏的小计。
    tot = Counter()
    for _a, e in games:
        tot.update(e["kinds"])
    tot_lab = f'全部 {len(games)} 个游戏（{sum(tot.values())} 条补丁）'
    out.append(gs.label(46, y + 4, tot_lab, 15, INK, "700"))
    lx = 46 + gs.label_width(tot_lab, 15) + 86
    for _k, col, txt, lab in KINDS:
        out.append(f'<circle cx="{lx + 7}" cy="{y - 1}" r="6" fill="{col}" stroke="{INK}" stroke-width="0.9"/>')
        out.append(gs.label(lx + 19, y + 4, f'{lab} {tot.get(_k, 0)}', 17, txt, "700"))
        lx += 19 + gs.label_width(f'{lab} {tot.get(_k, 0)}', 17) + 18

    out.append(f'<line x1="46" y1="{H-42}" x2="{W-46}" y2="{H-42}" stroke="{RULE}" stroke-width="1.2" '
               f'stroke-dasharray="6 6"/>')
    out.append(gs.label(46, H - 18, f'生成于 {datetime.now(timezone.utc).strftime("%Y-%m-%d")} UTC', 12))
    out.append("</svg>")

    defs = ""
    if gs.USED:
        items = []
        for ch in sorted(gs.USED):
            d, _a = gs.GLYPHS[ch]
            if d:
                items.append(f'<path id="g{ord(ch):X}" d="{d}"/>')
        if items:
            defs = "<defs>" + "".join(items) + "</defs>"
    body = "\n".join(out)
    if defs:
        i = body.index(">", body.index("<svg")) + 1
        body = body[:i] + defs + body[i:]
    return body


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=str(ROOT / "docs/statistics/test-records-summary.svg"))
    args = ap.parse_args()
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    data = load()
    text = svg(data)
    if "<<<<<<<" in text or ">>>>>>>" in text:
        raise SystemExit("生成结果里混进了合并冲突标记，先修冲突再生成")
    try:
        import xml.etree.ElementTree as ET
        ET.fromstring(text)
    except Exception as e:  # noqa: BLE001
        raise SystemExit(f"生成的 SVG 不是合法 XML：{e}")
    out.write_text(text, encoding="utf-8", newline="\n")
    print(f"已生成: {out} ({len(text)} bytes, {min(len(data['games']), MAX_GAMES)} 行)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
