#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把 pipeline/wenkai_glyphs.py 里的路径压成整数、紧凑格式，体积减半。"""
import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
P = os.path.join(ROOT, 'pipeline', 'wenkai_glyphs.py')

src = io.open(P, encoding='utf-8').read()
ns = {}
exec(compile(src, P, 'exec'), ns)
G = ns['GLYPHS']


def compact(d: str) -> str:
    if not d:
        return d
    # 数字四舍五入成整数
    d = re.sub(r'-?\d+\.\d+', lambda m: str(int(round(float(m.group(0))))), d)
    # 去掉命令后的空格，参数之间用空格分隔即可
    d = re.sub(r'([MLQZ])\s+', r'\1', d)
    d = re.sub(r'\s+', ' ', d).strip()
    d = d.replace(' Z', 'Z')
    return d


out = io.StringIO()
out.write('# -*- coding: utf-8 -*-\n')
out.write('"""自动生成，勿手改：霞鹜文楷（OFL）单字轮廓 + 字宽。\n\n')
out.write('坐标：1000 单位 em，基线 y=0，y 轴已翻转（字形在 y<0 一侧）。\n')
out.write('生成脚本：pipeline/build_wenkai_glyphs.py + pipeline/compact_glyphs.py。\n"""\n\n')
out.write('from __future__ import annotations\n\n')
out.write('GLYPHS = {\n')
n = 0
for ch in sorted(G):
    d, adv = G[ch]
    d = compact(d)
    out.write('    %r: (%r, %d),\n' % (ch, d, adv))
    n += 1
out.write('}\n')
text = out.getvalue()
io.open(P, 'w', encoding='utf-8', newline='\n').write(text)
print('chars', n, 'bytes', len(text.encode('utf-8')))
