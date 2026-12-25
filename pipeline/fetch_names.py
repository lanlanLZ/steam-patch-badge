#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""补游戏名：给「有实测标记、但 data/names.json 里还没有名字」的 APPID 查 Steam。

Steam 的简中商店名不一定有中文（很多独立游戏只有英文名），这时再从补丁标题里
找中文名：书名号里的名字、括号前的中文名、标题修正里的名字。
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
STOP_WORDS = ('汉化', '补丁', '简体', '繁体', '简中', '繁中', '官中', '中文', '官方', '移植', '修正', '汉化组',
              '解压', '覆盖', '即用')

# Steam 简中、补丁库名字、补丁标题里都没有中文名，但公开中文叫法能对上的，人工核对后放这里。
# （真人快打X：Steam 社区评测；幽港迷城：Steam 鉴赏家；遗忘之沙：波斯王子系列通行译名；全面混沌：3DM 新闻）
KNOWN_ZH = {
    '307780': '真人快打X',
    '33320': '波斯王子：遗忘之沙',
    '780290': '幽港迷城',
    '2208350': '全面混沌',
}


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


def valid_zh(name):
    """像不像一个中文游戏名：2~24 字、必须含中文、不能有英文；排除「汉化组」「补丁」这类词。"""
    name = (name or '').strip(' 　:：-—·')
    if not 2 <= len(name) <= 24:
        return ''
    if not CJK.search(name) or LATIN.search(name):
        return ''
    if any(w in name for w in STOP_WORDS):
        return ''
    return name


def zh_from_name(text):
    """补丁库的名字有时是「中文（English）」或「中文English」的混写，从里面取中文部分。

    小丑牌（Balatro） → 小丑牌
    Unavowed（秘密结社） → 秘密结社
    超自然推理之旅 布莱克庄园降灵会The Seance of Blake Manor → 超自然推理之旅 布莱克庄园降灵会
    """
    s = (text or '').strip()
    if not s:
        return ''
    m = re.search(r'[（(]([^（）()]{2,24})[）)]', s)
    if m:
        v = valid_zh(m.group(1))
        if v:
            return v
    pre = re.split(r'[（(]', s)[0].strip()
    m = re.match(r'^([\u4e00-\u9fff][\u4e00-\u9fff0-9：:\-· ]*?)(?=[A-Za-z®™©]|$)', pre)
    if m:
        v = valid_zh(m.group(1).strip())
        if v:
            return v
    return valid_zh(pre)


def name_candidates(text):
    """从补丁标题里抠中文游戏名。

    《逃生：试炼》游侠汉化补丁   → 书名号里
    寂静岭2（Silent Hill 2）汉化 → 括号前的通名
    皇家守卫军 汉化补丁          → 行首中文，到「汉化」之前
    """
    out = []
    for m in re.finditer(r'《([^《》]{2,24})》', text):
        v = valid_zh(m.group(1))
        if v:
            out.append(v)
    for m in re.finditer(r'[（(]([^（）()]{2,24})[）)]', text):
        v = valid_zh(m.group(1))
        if v:
            out.append(v)
    for m in re.finditer(r'[（(]([^（）()]{0,40}[A-Za-z][^（）()]{0,40})[）)]', text):
        pre = text[max(0, m.start() - 24):m.start()]
        mm = re.search(r'([\u4e00-\u9fff][\u4e00-\u9fff0-9：:\- ]{1,23})$', pre)
        if mm:
            v = valid_zh(mm.group(1))
            if v:
                out.append(v)
    mm = re.match(r'\s*([\u4e00-\u9fff][\u4e00-\u9fff0-9：:\-· ]{1,23}?)\s*(?:汉化|简体|繁体|中文|官方|补丁|汉化组)', text)
    if mm:
        v = valid_zh(mm.group(1))
        if v:
            out.append(v)
    # 「波斯王子 武者之心 优化MOD适配 汉化补丁」：取「汉化」前的中文片段，遇到英文 token 就停
    head = re.split(r'汉化|简体|繁体|中文|官方|补丁', text)[0].strip()
    if head and head != text:
        toks = []
        for tok in head.split():
            if LATIN.search(tok) or any(w in tok for w in STOP_WORDS):
                break
            toks.append(tok)
        v = valid_zh(' '.join(toks))
        if v:
            out.append(v)
    return out


def name_from_title_fix(text):
    """「[汉化临时修补工]帝国时代2决定版-增补汉化-优化字体」→ 帝国时代2决定版。"""
    s = re.sub(r'^\s*(?:[\[【][^\]】]{1,20}[\]】]\s*)+', '', text or '')
    m = re.match(r'([\u4e00-\u9fff0-9：:· ]{2,24}?)\s*[-—–]', s)
    return valid_zh(m.group(1)) if m else ''


def guess_zh(game):
    """Steam 没给中文名时，从本库的数据里找：库名 → 各补丁标题/标题修正里出现最多的中文名。"""
    if not game:
        return ''
    lib = zh_from_name(game.get('n'))
    if lib:
        return lib
    counts = {}
    for patch in game.get('p') or []:
        texts = [patch.get('t') or '']
        fix = (patch.get('m') or {}).get('title') or ''
        cands = []
        for t in texts:
            cands += name_candidates(t)
        cands += name_candidates(fix)
        v = name_from_title_fix(fix)
        if v:
            cands.append(v)
        for v in cands:
            counts[v] = counts.get(v, 0) + 1
    if not counts:
        return ''
    return max(counts, key=counts.get)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--all', action='store_true', help='连没有实测标记的游戏也补')
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--sleep', type=float, default=0.4)
    args = ap.parse_args()

    global NAMES_CACHE
    NAMES_CACHE = load(NAMES, {})
    games = load(os.path.join(DATA, 'meta.json'), {})
    global GAMES
    GAMES = {}
    for path in glob.glob(os.path.join(DATA, 'g', '*.json')):
        try:
            GAMES.update(json.load(io.open(path, encoding='utf-8')))
        except Exception:
            continue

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
                if not zh:
                    zh = KNOWN_ZH.get(str(appid), '')
                if not zh:
                    zh = guess_zh(GAMES.get(appid))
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
GAMES = {}

if __name__ == '__main__':
    sys.exit(main())
