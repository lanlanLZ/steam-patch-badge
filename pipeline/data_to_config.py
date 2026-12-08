#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把仓库里的 data/ 还原成补丁库配置目录。

背景：CI 里没有 SteamPatchLibrary 的配置库（上游只在安装包里带配置，
git 仓库的 config/ 只有 _template.json），但重建设据又必须从配置目录出发。
这里做一次无损往返：data/index.json + data/g/*.json 里的每个补丁行都能还原成
配置里的 appid / name / patches[{url, name, category, type, version,
description, altUrls, verified, needsProxy}]，正是 build_data.load_upstream
读取的全部字段。所以 CI 可以「从 data 还原配置 → 应用实测浮层 → 重建 data」，
不需要下载几十兆的安装包，也不需要联网。

用法：
    python pipeline/data_to_config.py --data data --out /tmp/cfg
"""
import argparse
import json
import os
import sys


def load_json(path, default=None):
    try:
        with open(path, 'r', encoding='utf-8') as f:
            return json.load(f)
    except (OSError, ValueError):
        return default


def save_json(path, obj, indent=None):
    os.makedirs(os.path.dirname(path) or '.', exist_ok=True)
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(obj, f, ensure_ascii=False, indent=indent, sort_keys=True)
        f.write('\n')


def rows_to_patch(rows):
    """data/g/<桶>.json 里的补丁行 → 配置里的 patch 条目。"""
    out = []
    for row in rows or []:
        url = row.get('u')
        if not url:
            continue
        p = {
            'url': url,
            'name': row.get('t') or '汉化补丁',
            'category': row.get('c') or 'language',
            'type': row.get('y') or 'archive',
        }
        if row.get('v'):
            p['version'] = row['v']
        if row.get('d'):
            p['description'] = row['d']
        alts = [a.get('u') for a in (row.get('alts') or []) if a.get('u')]
        # 行里的 pu 是「原帖地址」，重建时被 split_links 从 alts 里挑出来、不留在 alts，
        # 所以还原时要把它补回 altUrls，否则这一行的原帖链接会丢。
        post = row.get('pu')
        if post and post != url and post not in alts:
            alts.append(post)
        if alts:
            p['altUrls'] = alts
        if row.get('vf'):
            p['verified'] = True
        if row.get('px'):
            p['needsProxy'] = True
        out.append(p)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--data', default='data', help='仓库里的 data 目录')
    ap.add_argument('--out', default='', help='输出配置目录')
    args = ap.parse_args()

    index = load_json(os.path.join(args.data, 'index.json'))
    if not isinstance(index, dict) or not index.get('games'):
        print(f'读不到 {args.data}/index.json 里的 games', file=sys.stderr)
        return 1
    if not args.out:
        print('请用 --out 指定输出目录', file=sys.stderr)
        return 1

    games = index['games']
    buckets = {}
    names = {}
    for appid, meta in sorted(games.items()):
        bucket = str(int(appid) % 256)
        if bucket not in buckets:
            payload = load_json(os.path.join(args.data, 'g', f'{bucket}.json')) or {}
            buckets[bucket] = payload
        name = meta.get('n') or appid
        rows = (buckets[bucket].get(appid) or {}).get('p') or []
        cfg = {'appid': appid, 'name': name, 'patches': rows_to_patch(rows)}
        save_json(os.path.join(args.out, f'{appid}.json'), cfg, indent=2)
        names[appid] = len(cfg['patches'])

    patches = sum(names.values())
    print(f'还原配置 {len(names)} 份，补丁 {patches} 条 → {args.out}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
