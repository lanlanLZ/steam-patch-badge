#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成脚本猫（scriptcat.org）专用构建：@downloadURL/@updateURL 指向站内脚本地址。

    python pipeline/make_scriptcat_build.py
输出：scriptcat/steam-patch-badge.user.js
脚本页：https://scriptcat.org/zh-CN/script-show-page/9639
站内地址：https://scriptcat.org/scripts/code/9639/9639.user.js

脚本猫的「源代码同步」从仓库 raw 拉代码；同步地址应指向本脚本（而不是主脚本，
主脚本的更新地址是 GitHub raw，国内不一定连得上）。
"""
import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'steam-patch-badge.user.js')
OUT = os.path.join(ROOT, 'scriptcat', 'steam-patch-badge.user.js')
SC_URL = 'https://scriptcat.org/scripts/code/9639/9639.user.js'
LIMIT = 2 * 1024 * 1024


def main():
    s = io.open(SRC, encoding='utf-8').read()
    out, seen = [], 0
    for l in s.split('\n'):
        if l.startswith('// @downloadURL') or l.startswith('// @updateURL'):
            l = re.sub(r'https?://\S+', SC_URL, l, count=1)
            seen += 1
        out.append(l)
    if seen != 2:
        print('主脚本里应有 @downloadURL / @updateURL 各一行，实际找到 %d 行' % seen)
        return 1
    text = '\n'.join(out)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    io.open(OUT, 'w', encoding='utf-8', newline='\n').write(text)
    size = os.path.getsize(OUT)
    ver = re.search(r'@version\s+(\S+)', text).group(1)
    print('已生成 %s（%.0f KB，@version %s）' % (OUT, size / 1024, ver))
    print('  更新地址：%s' % SC_URL)
    print('  脚本猫上限 2 MB：%s' % ('OK' if size <= LIMIT else '超了'))
    return 0 if size <= LIMIT else 1


if __name__ == '__main__':
    sys.exit(main())
