#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把 SteamPatchLibrary 的补丁数据整理成「在线数据层」，并叠加社区实测浮层。

用法：
    python build_data.py                      # 用默认补丁库
    python build_data.py --config <目录> --version 1.2.6
    python build_data.py --check              # 只统计，不写文件

输出（默认在 ../data/）：
    index.json        全量索引：appid -> 名字、条数、是否有 R18
    g/<appid>.json    单游戏详情
    meta.json         版本、构建时间、统计
另在 pipeline/report/ 下生成：
    orphans.json        浮层对不上上游的条目
    pending_review.json 疑似同源、等人工确认的条目
"""
import argparse
import gzip
import hashlib
import io
import json
import os
import re
import json
import re
import sys
from datetime import datetime, timezone
from urllib.parse import urlsplit, parse_qs

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)               # steam-patch-badge/
def _spb_candidates():
    """常见安装位置，按优先级排；找不到就让调用方报错提示。"""
    home = os.path.expanduser('~')
    here = HERE
    return [
        os.path.join(home, 'OneDrive', 'Desktop', 'SteamPatchLibrary', 'config'),
        os.path.join(home, 'Desktop', 'SteamPatchLibrary', 'config'),
        os.path.join(home, 'SteamPatchLibrary', 'config'),
        os.path.join(here, 'SteamPatchLibrary', 'config'),
        os.path.join(os.path.dirname(here), 'SteamPatchLibrary', 'config'),
        r'D:\SteamPatchLibrary\config',
        r'E:\SteamPatchLibrary\config',
    ]


def _spb_looks_like_config(path):
    try:
        return os.path.isdir(path) and any(f.endswith('.json') for f in os.listdir(path))
    except OSError:
        return False


def _spb_find_config():
    for p in _spb_candidates():
        if _spb_looks_like_config(p):
            return p
    return ''

DEFAULT_CONFIG = _spb_find_config()
DEFAULT_OUT = os.path.join(ROOT, 'data')
OVERRIDES = os.path.join(HERE, 'community', 'overrides.json')
REPORT_DIR = os.path.join(HERE, 'report')
SCHEMA = 1
MAX_PATCHES = 12
DESC_LIMIT = 200

# 原帖类域名（来源页，不是文件）
POST_DOMAINS = (
    'keylol.com', 'steamcommunity.com', 'steamcommunity.com', 'itch.io',
    'patreon.com', 'afdian.net', 'gamemodding.com', 'nexusmods.com',
)
# 下载 / 网盘类域名
DL_DOMAINS = (
    'pan.baidu.com', 'yun.baidu.com', 'ctfile.com', 'url61.ctfile.com',
    'pan.quark.cn', 'quark.cn', '123pan.com', 'aliyundrive.com',
    'alipan.com', 'drive.google.com', 'mega.nz', 'mediafire.com',
    'dropbox.com', 'onedrive.live.com', '1drv.ms', 'lanzou.com',
    'ventacorius.com', 'moyu.moe', 'kaguragamespatch.com', 'kaguraserver.com',
    'patch.moe', 'usercontent.google.com', 'kagurachan.com', 'saikeystudios.com',
    'lanzoux.com', 'cowtransfer.com', 'weiyun.com', '115.com',
)

TRACKING_PARAMS = {
    'p', 'pwd', 'password', 'code', 'extract', 'from', 'spm', 'share_token',
    'utm_source', 'utm_medium', 'utm_campaign', 'ref', 'refer',
}


def human(n):
    return f'{n/1024/1024:.1f} MB' if n > 1024 * 1024 else f'{n/1024:.0f} KB'


def load_json(path, default=None):
    try:
        with io.open(path, encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return default


def save_json(path, obj, indent=None):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with io.open(path, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(obj, f, ensure_ascii=False, separators=(',', ':')) if indent is None \
            else json.dump(obj, f, ensure_ascii=False, indent=indent)
        f.write('\n')


def host_of(url):
    try:
        return (urlsplit(url).hostname or '').lower()
    except Exception:
        return ''


def classify(url):
    h = host_of(url)
    if not h:
        return 'unknown'
    for d in POST_DOMAINS:
        if h == d or h.endswith('.' + d):
            return 'post'
    for d in DL_DOMAINS:
        if h == d or h.endswith('.' + d):
            return 'dl'
    return 'unknown'


def extract_code(url):
    q = parse_qs(urlsplit(url).query)
    for k in ('pwd', 'p', 'password', 'code'):
        if k in q and q[k]:
            return q[k][0]
    return ''


def normalize(url):
    """去掉 tracking 参数和末尾斜杠，用来做稳定指纹。"""
    s = urlsplit(url)
    path = (s.path or '/').rstrip('/') or '/'
    return f'{s.scheme.lower()}://{(s.hostname or "").lower()}{path}'


def key_of(appid, url):
    return hashlib.sha256(f'{appid}|{normalize(url)}'.encode('utf-8')).hexdigest()[:16]




def find_manager_version(config_dir):
    """从补丁库根目录的 version.json / version.env / version.ini 里读管理器版本。"""
    bases = [config_dir, os.path.dirname(os.path.abspath(config_dir))]
    names = ('version.json', 'version.env', 'version.ini')
    pat = re.compile(r'(\d+\.\d+\.\d+)')
    for base in bases:
        for name in names:
            path = os.path.join(base, name)
            if not os.path.isfile(path):
                continue
            try:
                text = io.open(path, encoding='utf-8', errors='ignore').read(4096)
            except Exception:
                continue
            if name.endswith('.json'):
                try:
                    obj = json.loads(text)
                    val = str(obj.get('version') or obj.get('Version') or '')
                    if pat.fullmatch(val.strip()):
                        return val.strip()
                except Exception:
                    pass
            m = pat.search(text)
            if m:
                return m.group(1)
    return ''

def load_upstream(config_dir):
    games = {}
    stats = {'games': 0, 'patches': 0, 'zh': 0, 'r18': 0, 'skipped': 0, 'dropped': 0}
    for name in sorted(os.listdir(config_dir)):
        if not name.lower().endswith('.json') or name.startswith('_'):
            continue  # _template.json 之类是管理器的示例文件，不能当数据
        data = load_json(os.path.join(config_dir, name))
        if not isinstance(data, dict):
            stats['skipped'] += 1
            continue
        appid = str(data.get('appid') or os.path.splitext(name)[0]).strip()
        patches = [p for p in (data.get('patches') or []) if isinstance(p, dict) and p.get('url')]
        if not appid or not patches:
            continue
        if appid in games and len(games[appid]['p']) >= len(patches):
            continue  # 同一 appid 的多份配置，保留补丁更多的那份
        rows = []
        for p in patches:
            if len(rows) >= MAX_PATCHES:
                stats['dropped'] += 1
                continue
            cat = p.get('category') or 'language'
            url = p.get('url')
            alts = [u for u in (p.get('altUrls') or []) if isinstance(u, str) and u.startswith('http')]
            rows.append({
                'key': key_of(appid, url),
                'name': p.get('name') or '汉化补丁',
                'cat': cat,
                'type': p.get('type') or 'archive',
                'url': url,
                'post': classify(url),
                'alts': [{'url': u, 'post': classify(u), 'code': extract_code(u)} for u in alts],
                'code': extract_code(url),
                'ver': p.get('version') or '',
                'desc': (p.get('description') or '')[:DESC_LIMIT],
                'verified': bool(p.get('verified')),
                'proxy': bool(p.get('needsProxy')),
            })
            stats['patches'] += 1
            stats['zh' if cat == 'language' else 'r18'] += 1
        games[appid] = {'n': data.get('name') or appid, 'p': rows}
        stats['games'] += 1
    return games, stats


def load_prev_flags(out_dir):
    """上一版数据里手工补的 vf（作者实测）/ px（需要代理）要保住，重建时别丢。"""
    flags = {}
    gdir = os.path.join(out_dir, 'g')
    if not os.path.isdir(gdir):
        return flags
    for name in os.listdir(gdir):
        if not name.endswith('.json'):
            continue
        try:
            with open(os.path.join(gdir, name), encoding='utf-8') as f:
                bucket = json.load(f)
        except (OSError, ValueError):
            continue
        if not isinstance(bucket, dict):
            continue
        for entry in bucket.values():
            for p in (entry or {}).get('p') or []:
                if not isinstance(p, dict) or not (p.get('vf') or p.get('px')):
                    continue
                flags[p.get('k')] = {'vf': bool(p.get('vf')), 'px': bool(p.get('px'))}
    return flags


def apply_adds(games, ov):
    """把社区提交的新补丁（issue「补丁提交」→ overrides.adds）并进上游数据。

    上游还没有这款游戏时用记录里的游戏名建一条；上游已经收了同一个链接就让位，
    避免同一条补丁在数据里出现两遍。
    """
    adds = ov.get('adds') or {}
    stat = {'added': 0, 'absorbed': 0, 'skipped': 0, 'games': 0}
    for key, rec in adds.items():
        if not isinstance(rec, dict):
            stat['skipped'] += 1
            continue
        appid, _, tail = key.partition('|')
        appid = appid.strip()
        url = (rec.get('url') or tail).strip()
        if not (appid.isdigit() and url.startswith('http')):
            stat['skipped'] += 1
            continue
        game = games.get(appid)
        if game is None:
            game = {'n': (rec.get('name') or appid), 'p': []}
            games[appid] = game
            stat['games'] += 1
        elif not game.get('n') or game['n'] == appid:
            game['n'] = rec.get('name') or game['n']
        norm = normalize(url)
        if any(normalize(p['url']) == norm
               or any(normalize(a['url']) == norm for a in p['alts'])
               for p in game['p']):
            stat['absorbed'] += 1
            continue
        if len(game['p']) >= MAX_PATCHES:
            stat['skipped'] += 1
            continue
        cat = rec.get('cat') if rec.get('cat') in ('language', 'r18', 'other') else 'language'
        ptype = rec.get('type') if rec.get('type') in ('archive', 'installer') else 'archive'
        alts = [u for u in (rec.get('alts') or []) if isinstance(u, str) and u.startswith('http')]
        game['p'].append({
            'key': key_of(appid, url),
            'name': rec.get('title') or '汉化补丁',
            'cat': cat,
            'type': ptype,
            'url': url,
            'post': classify(url),
            'alts': [{'url': u, 'post': classify(u), 'code': extract_code(u)} for u in alts],
            'code': extract_code(url),
            'ver': rec.get('ver') or '',
            'desc': (rec.get('desc') or '')[:DESC_LIMIT],
            'verified': False,
            'proxy': False,
        })
        stat['added'] += 1
    return stat


def apply_overrides(games, ov):
    """把实测浮层盖到上游数据上。返回匹配统计。"""
    marks = ov.get('marks') or {}
    aliases = ov.get('aliases') or {}
    used = set()
    stat = {'applied': 0, 'rematched': 0, 'missed': 0, 'partial': 0}

    # 建立 key -> (appid, patch) 索引
    # 注意 overrides 里的 key 是 "<appid>|<url>"（见 apply_feedback.py），
    # 而补丁自身的 p['key'] 是 appid|规范化url 的哈希，两者都要能命中。
    idx = {}
    for appid, g in games.items():
        for p in g['p']:
            hit = (appid, p)
            idx[p['key']] = hit
            for link in [p['url']] + [a['url'] for a in p['alts']]:
                if not isinstance(link, str) or not link.startswith('http'):
                    continue
                idx.setdefault(f'{appid}|{link}', hit)
                idx.setdefault(f'{appid}|{normalize(link)}', hit)

    def apply_mark(target, rec):
        # 只覆盖实测相关字段，其余保持上游
        target['m'] = {k: rec[k] for k in ('post', 'dl', 'reason', 'checked_at', 'origin', 'title', 'note')
                       if k in rec}

    for key, rec in marks.items():
        real_key = aliases.get(key, key)
        hit = idx.get(real_key)
        if not hit and '|' in real_key:
            # 社区提交的链接可能带末尾斜杠 / 查询串，规范化后再试一次
            head, _, tail = real_key.partition('|')
            if head.strip().isdigit() and tail.startswith('http'):
                hit = idx.get(f'{head.strip()}|{normalize(tail)}')
        if not hit:
            stat['missed'] += 1
            continue
        appid, patch = hit
        apply_mark(patch, rec)
        used.add(real_key)
        stat['applied'] += 1
        if real_key != key:
            stat['rematched'] += 1
        if rec.get('origin') == 'inherited':
            stat['partial'] += 1
    return stat


def split_links(patch):
    """把 url / alts 拆成 原帖 + 下载 两组，供脚本直接渲染。"""
    post, dl = None, []
    for item in [{'url': patch['url'], 'post': patch['post'], 'code': patch['code']}] + patch['alts']:
        if item['post'] == 'post' and not post:
            post = item
        else:
            dl.append(item)
    return post, dl


def build(games, ov, version, prev_flags=None):
    prev_flags = prev_flags or {}
    meta = {
        'schema': SCHEMA,
        'upstream': version,
        'built': datetime.now(timezone.utc).astimezone().strftime('%Y-%m-%d'),
        'counts': {
            'games': len(games),
            'patches': sum(len(g['p']) for g in games.values()),
        },
    }
    index = {'schema': SCHEMA, 'upstream': version, 'built': meta['built'],
             'counts': meta['counts'], 'games': {}}
    details = {}
    mark_stat = {'unknown': 0, 'ok': 0, 'open_only': 0, 'dead': 0, 'broken': 0}
    for appid, g in games.items():
        index['games'][appid] = {
            'n': g['n'],
            'c': len(g['p']),
            'r': sum(1 for p in g['p'] if p['cat'] == 'r18'),
        }
        rows = []
        for p in g['p']:
            post, dl = split_links(p)
            m = p.get('m') or {}
            row = {
                'k': p['key'],
                't': p['name'],
                'c': p['cat'],
                'y': p['type'],
                'u': p['url'],
                'd': p['desc'],
                'v': p['ver'],
            }
            if post:
                row['pu'] = post['url']
            prev = prev_flags.get(p['key']) or {}
            if p.get('verified') or prev.get('vf'):
                row['vf'] = 1
            if p.get('proxy') or prev.get('px'):
                row['px'] = 1
            if len(dl) > 1:
                row['alts'] = [{'u': x['url'], 'c': x['code']} for x in dl[1:]]
            if m:
                row['m'] = m
                for f in ('post', 'dl'):
                    v = m.get(f)
                    if v in mark_stat:
                        mark_stat[v] += 1
            else:
                mark_stat['unknown'] += 1
            rows.append(row)
        details[appid] = {'n': g['n'], 'p': rows}
    return index, details, meta, mark_stat


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--config', default=os.environ.get('SPL_CONFIG_DIR') or DEFAULT_CONFIG)
    ap.add_argument('--version', default=os.environ.get('SPL_MANAGER_VERSION') or '')
    ap.add_argument('--out', default=DEFAULT_OUT)
    ap.add_argument('--check', action='store_true', help='只统计，不写文件')
    args = ap.parse_args()

    if not _spb_looks_like_config(args.config):
        print(f'找不到补丁库目录：{args.config or "（未找到）"}', file=sys.stderr)
        print('  用 --config 指定，或设置 SPL_CONFIG_DIR', file=sys.stderr)
        return 1

    games, up = load_upstream(args.config)
    if not games:
        print(f'配置目录里没有可用的游戏配置：{args.config}', file=sys.stderr)
        print('  每份配置要有 appid 字段和非空的 patches[].url', file=sys.stderr)
        return 1
    ov = load_json(OVERRIDES, {}) or {}
    add_stat = apply_adds(games, ov)
    stat = apply_overrides(games, ov)
    prev_flags = load_prev_flags(args.out)
    version = args.version or find_manager_version(args.config)
    if not version:
        # 本机补丁库没有 version.json 时，沿用现有 data/meta.json 的版本，
        # 避免把 1.2.8 的数据重新标回 1.2.6
        try:
            version = (load_json(os.path.join(args.out, 'meta.json'), {}) or {}).get('upstream') or ''
        except Exception:
            version = ''
    version = version or '1.2.6'
    index, details, meta, marks = build(games, ov, version, prev_flags)

    # 分类统计（用于判断域名表够不够）
    unknown_hosts = {}
    for g in games.values():
        for p in g['p']:
            for u in [p['url']] + [a['url'] for a in p['alts']]:
                if classify(u) == 'unknown':
                    h = host_of(u) or '(空)'
                    unknown_hosts[h] = unknown_hosts.get(h, 0) + 1

    print(f'上游 {version}：{up["games"]} 款 / {up["patches"]} 条'
          f'（汉化 {up["zh"]} / R18 {up["r18"]}，超 {MAX_PATCHES} 条丢弃 {up["dropped"]}）')
    print(f'浮层：标记 {len(ov.get("marks") or {})} 条 → 应用 {stat["applied"]}'
          f'（别名重连 {stat["rematched"]}、继承 {stat["partial"]}），失配 {stat["missed"]}')
    if ov.get('adds'):
        print(f'社区新补丁：新增 {add_stat["added"]} 条（新游戏 {add_stat["games"]}，'
              f'上游已收编 {add_stat["absorbed"]}，跳过 {add_stat["skipped"]}）')
    print(f'标记分布：未实测 {marks["unknown"]}，ok {marks["ok"]}，open_only {marks["open_only"]}，dead {marks["dead"]}')
    if unknown_hosts:
        top = sorted(unknown_hosts.items(), key=lambda kv: -kv[1])[:8]
        print('未收录域名 Top：' + '，'.join(f'{h}×{c}' for h, c in top))

    if args.check:
        return 0

    idx_path = os.path.join(args.out, 'index.json')
    buckets = {}
    for appid, d in details.items():
        try:
            b = int(appid) % 256
        except ValueError:
            b = 0
        buckets.setdefault(b, {})[appid] = d
    for b, payload in buckets.items():
        save_json(os.path.join(args.out, 'g', f'{b}.json'), payload)
    prev = load_json(os.path.join(args.out, 'meta.json'), {}) or {}
    body = json.dumps({'index': index, 'details': details}, ensure_ascii=False, sort_keys=True)
    digest = hashlib.sha256(body.encode('utf-8')).hexdigest()[:12]
    if prev.get('hash') == digest:
        rev = prev.get('rev', 1)
    else:
        # r 是整个数据集的修订号，跨补丁库版本继续累加，不从 1 重来
        rev = int(prev.get('rev', 0)) + 1 if prev.get('rev') else 1
    meta['rev'] = rev
    meta['hash'] = digest
    index['rev'] = rev
    save_json(idx_path, index)
    save_json(os.path.join(args.out, 'meta.json'), meta, indent=2)

    raw = os.path.getsize(idx_path)
    gz = len(gzip.compress(json.dumps(index, ensure_ascii=False).encode('utf-8'), 9))
    sample = details[sorted(details)[0]] if details else None
    print(f'数据版本：{version} · r{rev}（schema {SCHEMA}）')
    print(f'index.json {human(raw)}（gzip {human(gz)}），详情 {len(buckets)} 个桶，'
          f'桶均值 {human(sum(os.path.getsize(os.path.join(args.out, "g", f)) for f in os.listdir(os.path.join(args.out, "g"))) / max(1, len(buckets)))}')
    print(f'输出目录：{args.out}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
