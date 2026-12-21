#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""从 data/ 生成「TEST_RECORDS.md」（放在 CHANGELOG.md 旁边）。

表格用内嵌 HTML：同一游戏的「游戏名 / APPID / Steam 链接」用 rowspan 合并；
补丁标题里的标题修正写进补丁格，来源/日期/原因写进实测结果格。

用法：
    python pipeline/gen_test_records.py
"""
import glob
import io
import re
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, 'TEST_RECORDS.md')


def result_text(m):
    post = (m or {}).get('post')
    dl = (m or {}).get('dl')
    if dl == 'broken' or post == 'broken':
        return '能下载，但补丁已失效'
    if dl == 'bak' or post == 'bak':
        return '主链接打不开，备用链接可用'
    if dl == 'alt' or post == 'alt':
        return '下载页打不开，原帖里有可用链接'
    if dl == 'ok' and post == 'ok':
        return '可打开'
    if post == 'ok':
        return '下载页能打开'
    if dl == 'ok':
        return '能下载'
    return '打不开'


def with_stale(res, m):
    """stale=True 的记录在结果后加（已过时），对应渐变徽章。"""
    if m and m.get('stale') is True:
        return res + '（已过时）'
    return res


def esc(s):
    return (str(s or '').replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
            .replace('\n', ' ').replace('|', '｜').strip())



def fix_badge(fix):
    """补丁名下面的「标题修正」小胶囊（amber），后面跟修正后的名字。"""
    return ('<br><img src="docs/badges/verdict-title.png" height="20" alt="标题修正"> '
            + esc(fix))


def patch_cell(item):
    patch, fix = item[0], item[1]
    html = esc(patch) or '（未命名补丁）'
    if fix:
        html += fix_badge(fix)
    return html


BADGES = {
    '主链接打不开，备用链接可用': 'docs/badges/verdict-bak.png',
    '下载页打不开，原帖里有可用链接': 'docs/badges/verdict-alt.png',
    '可打开': 'docs/badges/verdict-ok-open.png',
    '下载页能打开': 'docs/badges/verdict-ok-page.png',
    '能下载': 'docs/badges/verdict-ok-download.png',
    '能下载，但补丁已失效': 'docs/badges/verdict-broken.png',
    '打不开': 'docs/badges/verdict-bad.png',
    '能下载（已过时）': 'docs/badges/verdict-ok-download-stale.png',
    '可打开（已过时）': 'docs/badges/verdict-ok-open-stale.png',
    '下载页能打开（已过时）': 'docs/badges/verdict-ok-page-stale.png',
}


def badge_img(res, extra):
    path = BADGES.get(res) or ('docs/badges/verdict-bak.png' if '备用' in res
                               else 'docs/badges/verdict-alt.png' if '原帖' in res
                               else 'docs/badges/verdict-broken.png' if '补丁失效' in res
                               else 'docs/badges/verdict-bad.png' if '打不开' in res
                               else 'docs/badges/verdict-ok-download.png')
    return '<img src="%s" height="20" alt="%s">' % (path, res)


def result_cell(item):
    res, extra = item[2], item[3]
    out = badge_img(res, extra)
    if extra:
        out += '<br><code>{%s}</code>' % esc(extra)
    return out


def note_cell(item):
    note = item[4]
    return esc(note) if note else ''


def main():
    meta = json.load(io.open(os.path.join(ROOT, 'data', 'meta.json'), encoding='utf-8'))
    try:
        names = json.load(io.open(os.path.join(ROOT, 'data', 'names.json'), encoding='utf-8'))
    except Exception:
        names = {}
    rows = []
    for path in sorted(glob.glob(os.path.join(ROOT, 'data', 'g', '*.json'))):
        data = json.load(io.open(path, encoding='utf-8'))
        for appid, game in data.items():
            name = game.get('n') or appid
            for p in game.get('p') or []:
                vf = bool(p.get('vf'))
                m = p.get('m') if isinstance(p.get('m'), dict) else None
                if not vf and not m:
                    continue
                patch = (p.get('t') or '').strip()
                fix = None
                if m:
                    res = with_stale(result_text(m), m)
                    src = '作者实测 + 社区反馈' if vf else (
                        '社区反馈 #%s' % m['issue'] if m.get('issue') else '社区反馈')
                    extra = [src]
                    if m.get('checked_at'):
                        extra.append(str(m['checked_at']))
                    if m.get('reason'):
                        extra.append(str(m['reason']))
                    fix = str(m['title']) if m.get('title') else None
                else:
                    res = '可打开'
                    extra = ['作者实测']
                note = str(m.get('note')) if m and m.get('note') else ''
                # stale 字段存在（true=过时，false=检查过、没过时）就表示「时效性检查」看过了
                age = '✔' if (m and 'stale' in m) else ''
                rows.append((str(appid), name, patch, fix, res, ' · '.join(extra), p.get('u') or '', note, age))

    # 按「这个游戏最近一次实测日期」倒序排，同一天再按 APPID / 链接，保证同游戏的行聚在一起
    latest = {}
    for r in rows:
        d = ''
        mm = re.search(r'(\d{4}-\d{2}-\d{2})', r[5])
        if mm:
            d = mm.group(1)
        if d > latest.get(r[0], ''):
            latest[r[0]] = d
    count = {}
    for r in rows:
        count[r[0]] = count.get(r[0], 0) + 1
    rows.sort(key=lambda r: (-int((latest.get(r[0]) or '0').replace('-', '') or 0),
                             -count[r[0]],
                             int(r[0]) if r[0].isdigit() else 0,
                             r[6]))
    seen = set()
    uniq = []
    for r in rows:
        key = (r[0], r[6], r[2], r[3], r[4], r[5], r[7], r[8])
        if key in seen:
            continue
        seen.add(key)
        uniq.append(r)
    rows = uniq

    groups = []
    for row in rows:
        appid, name, patch, fix, res, extra, _url, note, age = row
        if not groups or groups[-1][0] != appid:
            groups.append((appid, name, []))
        groups[-1][2].append((patch, fix, res, extra, note, age))

    lines = [
        '# 实测记录',
        '',
        '<img src="docs/statistics/test-records-summary.svg" alt="实测记录汇总" width="100%">',
        '',
        '补丁下载页的实际可用性记录。作者自己试过的、社区反馈并被采纳的都在这里，面板上的「作者实测 / 社区实测」就是逐条对应这张表。',
        '',
        '数据来自 `data/`（补丁库 %s · r%s），由 `pipeline/gen_test_records.py` 生成，不要手改；要加记录去提交实测反馈。'
        % (meta.get('upstream', '?'), meta.get('rev', '?')),
        '',
        '共 %d 款游戏、%d 条补丁实测：作者实测 %d 条，社区反馈 %d 条；其中 %d 条两条都在，合并成一行。'
        % (len({r[0] for r in rows}), len(rows), sum(1 for r in rows if '作者实测' in r[5]),
           sum(1 for r in rows if '社区' in r[5]),
           sum(1 for r in rows if '作者实测 + 社区反馈' in r[5])),
        '',
        '统计图里的「作者实测 / 社区实测 / 标题修正」跟本表同源、同口径，数字一致。',
        '',
        '「时效性检查」列的 ✔ 表示这条补丁的时效性（有没有过时）已经人工看过；空白 = 还没检查过。',
        '',
        '<table>',
        '<thead>',
        '<tr><th align="center" width="180">🎮 游戏名（英）</th>'
        '<th align="center" width="150">🀄 游戏名（中）</th>'
        '<th align="center" width="72">链接</th>'
        '<th align="center">🧩 补丁</th>'
        '<th align="center" width="190">✅ 实测结果</th>'
        '<th align="center" width="90">⏳ 时效性检查</th>'
        '<th align="center" width="80">📝 备注</th></tr>',
        '</thead>',
        '<tbody>',
    ]

    for appid, name, items in groups:
        span = len(items)
        first = items[0]
        en = (names.get(appid) or {}).get('en') or ''
        zh = (names.get(appid) or {}).get('zh') or ''
        lines.append(
            '<tr><td rowspan="%d" align="center">%s</td><td rowspan="%d" align="center">%s</td>'
            '<td rowspan="%d" align="center"><a href="https://store.steampowered.com/app/%s/">商店页</a><br><sub>%s</sub></td>'
            '<td>%s</td><td align="center">%s</td><td align="center">%s</td><td align="center">%s</td></tr>'
            % (span, esc(en), span, esc(zh), span, appid, appid,
               patch_cell(first), result_cell(first), first[5], note_cell(first)))
        for it in items[1:]:
            lines.append('<tr><td>%s</td><td align="center">%s</td><td align="center">%s</td><td align="center">%s</td></tr>'
                         % (patch_cell(it), result_cell(it), it[5], note_cell(it)))
    lines += ['</tbody>', '</table>', '']
    io.open(OUT, 'w', encoding='utf-8', newline='\n').write('\n'.join(lines))
    print('wrote %s (%d rows)' % (OUT, len(rows)))


if __name__ == '__main__':
    main()
