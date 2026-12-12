#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把某条实测标记成「已更新，已重新实测」。

用法：
    python pipeline/mark_retested.py 261550 https://545c.com/file/2014893-436097313

做两件事：
1. pipeline/community/overrides.json 里对应的 mark 加上 note、刷新 checked_at；
2. 顺手把本地 data/g/*.json 里同一条的 m 也改掉，表格可以马上重新生成。
之后跑 python pipeline/gen_test_records.py 刷新 TEST_RECORDS.md 即可。
"""

import argparse
import datetime
import glob
import io
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OVERRIDES = os.path.join(HERE, 'community', 'overrides.json')


def load_json(path, default=None):
    try:
        with io.open(path, encoding='utf-8') as f:
            return json.load(f)
    except FileNotFoundError:
        return default


def save_json(path, data):
    with io.open(path, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(data, f, ensure_ascii=False, indent=1, sort_keys=True)


def main():
    ap = argparse.ArgumentParser(description='标记某条实测为「已更新，已重新实测」')
    ap.add_argument('appid')
    ap.add_argument('url')
    ap.add_argument('--note', default='已更新，已重新实测')
    args = ap.parse_args()

    today = datetime.date.today().isoformat()
    ov = load_json(OVERRIDES, {}) or {}
    marks = ov.setdefault('marks', {})
    key = '%s|%s' % (args.appid, args.url)
    rec = marks.get(key)
    if rec is None:
        # 允许传旧链接：找同 appid 下 url 尾部相同的 key
        tail = args.url.rstrip('/').split('/')[-1]
        cand = [k for k in marks if k.startswith(args.appid + '|') and k.rstrip('/').split('/')[-1] == tail]
        if len(cand) == 1:
            key = cand[0]
            rec = marks[key]
    if rec is None:
        print('overrides 里没找到 %s，先确认链接（可只传链接尾部）' % key, file=sys.stderr)
        return 1
    rec['note'] = args.note
    rec['checked_at'] = today
    save_json(OVERRIDES, ov)

    # 同步改本地 data，方便立刻重建表格
    url = key.split('|', 1)[1]
    bucket = os.path.join(ROOT, 'data', 'g', '%d.json' % (int(args.appid) % 256))
    data = load_json(bucket, {}) or {}
    game = data.get(args.appid)
    hit = False
    if game:
        for p in game.get('p') or []:
            if (p.get('u') or '') == url and isinstance(p.get('m'), dict):
                p['m']['note'] = args.note
                p['m']['checked_at'] = today
                hit = True
                break
    if hit:
        save_json(bucket, data)
        print('已更新 overrides 和本地 data：%s' % key)
    else:
        print('已更新 overrides：%s（本地 data 里没找到这条，等下次 build_data 生效）' % key)
    print('下一步：python pipeline/gen_test_records.py')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
