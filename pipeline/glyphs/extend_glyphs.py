#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""缺字时手动补字形：扫描统计图里退回 <text> 的字，补进霞鹜文楷子集并重新生成。

用法：
    set WENKAI_TTF=D:\\路径\\LXGWWenKai-Regular.ttf    （可选，脚本里也有默认路径）
    python pipeline/glyphs/extend_glyphs.py

它会循环「找缺字 → 往 build_wenkai_glyphs.py 的 CJK 里加字 → 重建 wenkai_glyphs.py
→ 重新生成两张统计图」，直到 `<text>` 回退归零。
"""
import io
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
BUILDER = os.path.join(HERE, 'build_wenkai_glyphs.py')
COMPACTER = os.path.join(HERE, 'compact_glyphs.py')
SVGS = [os.path.join(ROOT, 'docs', 'statistics', n)
        for n in ('data-stats.svg', 'test-records-summary.svg')]

sys.path.insert(0, os.path.join(ROOT, 'pipeline'))


def missing():
    from wenkai_glyphs import GLYPHS
    miss = set()
    for svg in SVGS:
        if not os.path.exists(svg):
            continue
        with io.open(svg, encoding='utf-8') as f:
            s = f.read()
        for m in re.finditer(r'<text[^>]*>([^<]*)</text>', s):
            for ch in m.group(1):
                if ch not in GLYPHS:
                    miss.add(ch)
    return miss


def run(*args):
    subprocess.run([sys.executable, *args], check=True, cwd=ROOT,
                   stdout=subprocess.DEVNULL)


def main():
    for i in range(8):
        miss = missing()
        if not miss:
            print('no missing glyphs')
            return 0
        chars = ''.join(sorted(miss))
        print('round %d: missing %d -> %s' % (i, len(miss), chars))
        with io.open(BUILDER, encoding='utf-8') as f:
            src = f.read()
        m = re.search(r"(CJK = \(\n    ')([^']*)(')", src)
        if not m:
            print('解析 build_wenkai_glyphs.py 的 CJK 失败')
            return 1
        add = ''.join(c for c in chars if c not in m.group(2))
        src = src[:m.end(2)] + add + src[m.end(2):]
        with io.open(BUILDER, 'w', encoding='utf-8', newline='\n') as f:
            f.write(src)
        run(BUILDER)
        run(COMPACTER)
        run(os.path.join(ROOT, 'pipeline', 'generate_stats.py'))
        run(os.path.join(ROOT, 'pipeline', 'gen_records_summary.py'))
    print('补字超过 8 轮仍未收敛，请检查')
    return 1


if __name__ == '__main__':
    sys.exit(main())
