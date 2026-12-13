#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把统计图里出现、但字库里缺的字补进子集，重复直到没有回退文字。"""
import io, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PY = sys.executable
BUILDER = os.path.join(HERE, 'build_wenkai_glyphs.py')
SVGS = [os.path.join(ROOT, 'docs', 'statistics', n) for n in ('data-stats.svg', 'test-records-summary.svg')]


def missing():
    if os.path.join(HERE) not in sys.path:
        sys.path.insert(0, HERE)
    import importlib
    import wenkai_glyphs
    importlib.reload(wenkai_glyphs)
    GLYPHS = wenkai_glyphs.GLYPHS
    miss = set()
    for svg in SVGS:
        if not os.path.exists(svg):
            continue
        s = io.open(svg, encoding='utf-8').read()
        for m in re.finditer(r'<text[^>]*>([^<]*)</text>', s):
            for ch in m.group(1):
                if ch not in GLYPHS:
                    miss.add(ch)
    return miss


def run(*args):
    subprocess.run([PY, *args], check=True, cwd=ROOT, stdout=subprocess.DEVNULL)


for i in range(8):
    miss = missing()
    if not miss:
        print('no missing glyphs')
        break
    print('round', i, 'missing', len(miss), ''.join(sorted(miss)))
    src = io.open(BUILDER, encoding='utf-8').read()
    m = re.search(r"(CJK = \(\n    ')([^']*)(')", src)
    add = ''.join(c for c in sorted(miss) if c not in m.group(2))
    if not add:
        print('缺字无法补充（不在文楷里？）：', ''.join(sorted(miss)))
        sys.exit(1)
    src = src[:m.start(2)] + m.group(2) + add + src[m.end(2):]
    io.open(BUILDER, 'w', encoding='utf-8', newline='\n').write(src)
    run(BUILDER)
    run(os.path.join(HERE, 'compact_glyphs.py'))
    run(os.path.join(HERE, 'generate_stats.py'))
    run(os.path.join(HERE, 'gen_records_summary.py'))
    run(os.path.join(HERE, 'gen_test_records.py'))
