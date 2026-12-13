#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成 Greasy Fork 专用的用户脚本：去掉 @downloadURL/@updateURL，交给 GF 托管更新。

    python pipeline/make_gf_build.py
输出：dist/steam-patch-badge-greasyfork.user.js
"""
import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'steam-patch-badge.user.js')
OUT = os.path.join(ROOT, 'dist', 'steam-patch-badge-greasyfork.user.js')
LIMIT = 2 * 1024 * 1024


def main():
    s = io.open(SRC, encoding='utf-8').read()
    out = '\n'.join(l for l in s.split('\n')
                    if not l.startswith('// @downloadURL') and not l.startswith('// @updateURL'))
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    io.open(OUT, 'w', encoding='utf-8', newline='\n').write(out)
    size = os.path.getsize(OUT)
    ver = re.search(r'@version\s+(\S+)', out).group(1)
    name = re.search(r'@name\s+(.+)', out).group(1).strip()
    print('已生成 %s（%.0f KB，@version %s）' % (OUT, size / 1024, ver))
    print('  脚本名：%s' % name)
    print('  GF 上限 2 MB：%s' % ('OK' if size <= LIMIT else '超了'))
    return 0 if size <= LIMIT else 1


if __name__ == '__main__':
    sys.exit(main())
