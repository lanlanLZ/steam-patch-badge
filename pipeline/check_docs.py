#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""文档数字校验：README / index.html / 版本表 跟 data/、脚本产物对一遍。

用途：
    python pipeline/check_docs.py            # 本地跑，有问题退出码 1
    CI 的 stats.yml 每次 push 也会跑，防止 README 写死的数字和生成器漂移

检查项：
    1. README「只列最近更新的 N 个」== gen_records_summary.MAX_GAMES
    2. README「数据 1.2.x · rN」== data/meta.json 的 upstream / rev
    3. README / index.html 的「约 xxx KB」与脚本实际字节数（KiB）相差不超过 5%
    4. README 版本表里的联网版 / 离线版版本号 == 两个 user.js 的 @version
    5. TEST_RECORDS.md 的「共 N 条 / 作者 A 条 / 社区 C 条」== 实际数据
    6. index.html 的统计图 alt 里的款数 / 条数 / 实测数 == 实际数据
"""
import io
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def read(path):
    with io.open(os.path.join(ROOT, path), encoding='utf-8') as f:
        return f.read()


def load_meta():
    return json.loads(read('data/meta.json'))


def load_marks():
    path = os.path.join(ROOT, 'pipeline', 'community', 'overrides.json')
    try:
        return json.loads(io.open(path, encoding='utf-8').read()).get('marks', {})
    except Exception:
        return {}


def count_vf():
    import glob
    n = 0
    for path in glob.glob(os.path.join(ROOT, 'data', 'g', '*.json')):
        data = json.loads(io.open(path, encoding='utf-8').read())
        for game in data.values():
            for p in game.get('p') or []:
                if p.get('vf'):
                    n += 1
    return n


def max_games():
    text = read('pipeline/gen_records_summary.py')
    m = re.search(r'^MAX_GAMES\s*=\s*(\d+)', text, re.M)
    return int(m.group(1)) if m else 0


def user_js(path):
    text = read(path)
    ver = re.search(r'@version\s+(\S+)', text)
    return (ver.group(1) if ver else ''), len(text.encode('utf-8'))


def kb(nbytes):
    return nbytes / 1024.0


def apply_fixes(meta, vf, marks, fixes, rows):
    """把 README / index 里会随数据漂移的数字改成当前值，返回改动条数。"""
    changed = 0
    for path in ('README.md', 'index.html'):
        full = os.path.join(ROOT, path)
        text = io.open(full, encoding='utf-8').read()
        orig = text
        text = re.sub(r'(数据\s*)\d+\.\d+\.\d+(\s*·\s*)[rR]\d+',
                      lambda m: '%s%s%s%s' % (m.group(1), meta['upstream'], m.group(2), 'r%d' % int(meta['rev'])),
                      text)
        cur = r'只列最近更新的 \d+ 个'
        text = re.sub(cur, '只列最近更新的 %d 个' % max_games(), text)
        alt_old = r'alt="补丁数据概况：[0-9,]+ 款游戏、[0-9,]+ 条补丁、[0-9,]+ 条作者实测、[0-9,]+ 条社区实测、[0-9,]+ 条标题修正"'
        alt_new = ('alt="补丁数据概况：%s 款游戏、%s 条补丁、%s 条作者实测、%s 条社区实测、%s 条标题修正"'
                   % ('{:,}'.format(meta['counts']['games']), '{:,}'.format(meta['counts']['patches']),
                      '{:,}'.format(vf), '{:,}'.format(len(marks)), '{:,}'.format(fixes)))
        text = re.sub(alt_old, alt_new, text)
        if text != orig:
            io.open(full, 'w', encoding='utf-8', newline='\n').write(text)
            changed += 1
            print('已修正 %s 里的漂移数字' % path)
    return changed


def check():
    bad = []
    meta = load_meta()
    marks = load_marks()
    vf = count_vf()
    fixes = sum(1 for v in marks.values() if v.get('title'))
    rows_text = read('TEST_RECORDS.md')
    rows = rows_text.count('<tr><td')

    readme = read('README.md')
    index = read('index.html')

    # 1. 汇总图条数
    m = re.search(r'只列最近更新的 (\d+) 个', readme)
    if not m:
        bad.append('README 找不到「只列最近更新的 N 个」')
    elif int(m.group(1)) != max_games():
        bad.append('README 写「最近更新 %s 个」，生成器 MAX_GAMES=%s' % (m.group(1), max_games()))

    # 2. 数据版本 / 修订号
    for src, name in ((readme, 'README'), (index, 'index.html')):
        for mm in re.finditer(r'数据\s*(\d+\.\d+\.\d+)\s*·\s*r(\d+)', src):
            if mm.group(1) != meta['upstream'] or int(mm.group(2)) != int(meta['rev']):
                bad.append('%s 写「数据 %s · r%s」，实际 %s · r%s'
                           % (name, mm.group(1), mm.group(2), meta['upstream'], meta['rev']))

    # 3. 体积
    online_ver, online_bytes = user_js('steam-patch-badge.user.js')
    offline_ver, offline_bytes = user_js('offline/steam-patch-badge.user.js')
    for line_no, line in enumerate(readme.splitlines(), 1):
        for mm in re.finditer(r'约\s*(\d+)\s*KB', line):
            claimed = int(mm.group(1))
            target = offline_bytes if ('离线' in line or '3.x' in line) else online_bytes
            if abs(kb(target) - claimed) / kb(target) > 0.05:
                bad.append('README:%d 写约 %d KB，实际 %.0f KB' % (line_no, claimed, kb(target)))

    # 4. 版本表
    if '**%s（联网版）**' % online_ver not in readme:
        bad.append('README 版本表里没有联网版 %s（脚本实际是 %s）' % (online_ver, online_ver))
    if '**%s（离线版）**' % offline_ver not in readme:
        bad.append('README 版本表里没有离线版 %s（脚本实际是 %s）' % (offline_ver, offline_ver))

    # 4b. 安装入口只留当前版本：README 版本表各线一行，index 按钮/表里的版本号跟脚本一致
    online_rows = re.findall(r'^\|\s*\*\*([0-9][^*]*?)（联网版）\*\*', readme, re.M)
    offline_rows = re.findall(r'^\|\s*\*\*([0-9][^*]*?)（离线版）\*\*', readme, re.M)
    if online_rows != [online_ver]:
        bad.append('README 安装表的联网版应只有 %s 一行，实际 %s' % (online_ver, online_rows))
    if offline_rows != [offline_ver]:
        bad.append('README 安装表的离线版应只有 %s 一行，实际 %s' % (offline_ver, offline_rows))
    if ('安装联网版（%s）' % online_ver) not in index:
        bad.append('index.html 顶部按钮应写「安装联网版（%s）」' % online_ver)
    if ('当前</span> %s（联网版）' % online_ver) not in index:
        bad.append('index.html 版本表应写「当前 %s（联网版）」' % online_ver)
    if '旧版本安装' in index:
        bad.append('index.html 还留著「旧版本安装」的标题或文字')

    # 5. 实测条数
    m = re.search(r'共\s*(?:\d+\s*款游戏、\s*)?(\d+)\s*条补丁实测：作者实测\s*(\d+)\s*条，社区反馈\s*(\d+)\s*条', rows_text)
    if not m:
        bad.append('TEST_RECORDS.md 找不到「共 N 条…作者 A…社区 C」统计句')
    else:
        if int(m.group(1)) != rows:
            bad.append('TEST_RECORDS 写共 %s 条，实际表格 %d 行' % (m.group(1), rows))
        if int(m.group(2)) != vf:
            bad.append('TEST_RECORDS 写作者 %s 条，实际 vf=%d' % (m.group(2), vf))
        if int(m.group(3)) != len(marks):
            bad.append('TEST_RECORDS 写社区 %s 条，实际 marks=%d' % (m.group(3), len(marks)))

    # 6. 统计图 alt
    alt = re.search(r'alt="补丁数据概况：([0-9,]+) 款游戏、([0-9,]+) 条补丁、([0-9,]+) 条作者实测、([0-9,]+) 条社区实测、([0-9,]+) 条标题修正"', index)
    if not alt:
        bad.append('index.html 找不到统计图 alt 的固定格式')
    else:
        want = [meta['counts']['games'], meta['counts']['patches'], vf, len(marks), fixes]
        got = [int(x.replace(',', '')) for x in alt.groups()]
        for name, g, w in zip(('款游戏', '条补丁', '作者实测', '社区实测', '标题修正'), got, want):
            if g != w:
                bad.append('index.html 统计图 alt 写 %s=%d，实际 %d' % (name, g, w))

    # 7. 统计图里不应该再有 <text> 回退：说明字形子集缺字，字重会跟别处不一致
    for svg in ('docs/statistics/data-stats.svg', 'docs/statistics/test-records-summary.svg'):
        if '<text' in read(svg):
            bad.append('%s 里还有 <text> 回退，字形子集缺字（会显示成另一种字重）' % svg)

    if bad and '--fix' in sys.argv:
        fixed = apply_fixes(meta, vf, marks, fixes, rows)
        if fixed:
            print('已自动修正 %d 个文件，重新校验…\n' % fixed)
            return check()
        print('自动修正没有解决全部问题，继续报错：')

    if bad:
        print('文档数字有 %d 处对不上：' % len(bad))
        for item in bad:
            print('  -', item)
        return 1

    print('文档数字全部对得上：')
    print('  数据 %s · r%s · %d/%d' % (meta['upstream'], meta['rev'],
                                     meta['counts']['games'], meta['counts']['patches']))
    print('  实测 %d 行 = 作者 %d + 社区 %d；标题修正 %d' % (rows, vf, len(marks), fixes))
    print('  联网 %s（%.0f KB）/ 离线 %s（%.0f KB）'
          % (online_ver, kb(online_bytes), offline_ver, kb(offline_bytes)))
    return 0


if __name__ == '__main__':
    sys.exit(check())
