#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""补游戏名：给「有实测标记、但 data/names.json 里还没有名字」的 APPID 查 Steam。

只查需要的那几十个 APPID，不是全库 2793 个；查不到就跳过，不会让 CI 红。
用法：
    python pipeline/fetch_names.py            # 补缺失的
    python pipeline/fetch_names.py --all      # 连没有实测标记的游戏也补（慎用，会跑很久）
    python pipeline/fetch_names.py --dry-run  # 只打印要查哪些，不写文件
"""
import argparse
import glob
import io
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'data')
NAMES = os.path.join(DATA, 'names.json')

CJK = re.compile(r'[\u4e00-\u9fff]')
LATIN = re.compile(r'[A-Za-z]{2,}')
API = 'https://store.steampowered.com/api/appdetails?appids=%s&cc=%s&l=%s&filters=basic'


def load(path, default):
    try:
        return json.load(io.open(path, encoding='utf-8'))
    except Exception:
        return default


def marked_appids():
    """返回有实测标记/作者标记的游戏 APPID 集合。"""
    out = set()
    for path in glob.glob(os.path.join(DATA, 'g', '*.json')):
        try:
            bucket = json.load(io.open(path, encoding='utf-8'))
        except Exception:
            continue
        for appid, game in bucket.items():
            for patch in game.get('p') or []:
                if patch.get('m') or patch.get('vf'):
                    out.add(str(appid))
                    break
    return out


def all_appids():
    out = set()
    for path in glob.glob(os.path.join(DATA, 'g', '*.json')):
        try:
            out.update(str(k) for k in json.load(io.open(path, encoding='utf-8')))
        except Exception:
            continue
    return out


def need(appid):
    """还缺什么：'all' / 'en' / 'zh' / None。"""
    cur = NAMES_CACHE.get(appid) or {}
    en, zh = (cur.get('en') or '').strip(), (cur.get('zh') or '').strip()
    if en and zh:
        return None
    if not en:
        return 'all'
    return 'zh'


def fetch(appid, cc, lang):
    url = API % (urllib.parse.quote(str(appid)), cc, lang)
    req = urllib.request.Request(url, headers={'User-Agent': 'steam-patch-badge/names'})
    with urllib.request.urlopen(req, timeout=20) as r:
        data = json.loads(r.read().decode('utf-8'))
    item = data.get(str(appid)) or {}
    if not item.get('success'):
        return ''
    return (item.get('data') or {}).get('name') or ''


def clean(name, want_cjk):
    name = (name or '').strip()
    if not name:
        return ''
    if want_cjk:
        return name if CJK.search(name) and not LATIN.search(name) else ''
    return '' if CJK.search(name) else name


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--all', action='store_true', help='连没有实测标记的游戏也补')
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--sleep', type=float, default=0.4)
    args = ap.parse_args()

    global NAMES_CACHE
    NAMES_CACHE = load(NAMES, {})
    games = load(os.path.join(DATA, 'meta.json'), {})

    targets = sorted(all_appids() if args.all else marked_appids())
    todo = [(a, need(a)) for a in targets]
    todo = [(a, w) for a, w in todo if w]
    print('有实测标记的游戏 %d 个，缺名字 %d 个' % (len(targets), len(todo)))
    if not todo:
        print('名字都是全的')
        return 0
    if args.dry_run:
        for a, w in todo:
            print('  %s  缺 %s' % (a, w))
        return 0

    changed = 0
    for appid, what in todo:
        cur = dict(NAMES_CACHE.get(appid) or {})
        try:
            if what in ('all', 'en'):
                en = clean(fetch(appid, 'us', 'english'), False)
                if en:
                    cur['en'] = en
            if what in ('all', 'zh'):
                zh = clean(fetch(appid, 'cn', 'schinese'), True)
                if zh:
                    cur['zh'] = zh
        except Exception as e:  # 网络问题不让 CI 红
            print('  %s 查询失败：%s' % (appid, e))
            continue
        finally:
            time.sleep(args.sleep)

        if not cur.get('en') and not cur.get('zh'):
            continue
        if cur != (NAMES_CACHE.get(appid) or {}):
            NAMES_CACHE[appid] = cur
            changed += 1
            print('  %s → %s / %s' % (appid, cur.get('en') or '（无英文名）', cur.get('zh') or '（无中文名）'))

    if changed:
        io.open(NAMES, 'w', encoding='utf-8', newline='\n').write(
            json.dumps(NAMES_CACHE, ensure_ascii=False, indent=1, sort_keys=True) + '\n')
        print('写入 %d 条' % changed)
    else:
        print('没有新名字')
    return 0


NAMES_CACHE = {}

if __name__ == '__main__':
    sys.exit(main())
