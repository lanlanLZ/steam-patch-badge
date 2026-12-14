#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把一条 issue 转成 overrides.json 里的实测记录，或一条社区新补丁。

三种输入都能吃：
1. 正文里有脚本导出的 ```json 块 —— 直接用（最准）。
2. 「实测反馈」模板字段 —— 按「游戏 / 补丁名称 / 结果 / 补充说明」自己拼：
   游戏认 appid 或商店链接；补丁名称按标题模糊匹配 data/ 里的条目；
   结果映射成 post / dl；补充说明进 reason。
3. 「补丁提交」模板字段 —— 上游还没有的新补丁，写进 overrides.adds：
   类型 → cat（汉化 / R18）、包的类型 → type（archive / installer）、
   下载页链接 → url、来源与说明 → desc、版本 → ver；
   游戏名优先用 data/ 里已有的名字，没有就从 issue 标题里取。

用法：
    python pipeline/issue_feedback.py issue.md
    python pipeline/issue_feedback.py issue.md --apply --issue 12
    python pipeline/issue_feedback.py issue.md --remove      # 撤销：删掉这条 issue 写入的实测/新补丁
    python pipeline/issue_feedback.py issue.md --data data --apply
    python pipeline/issue_feedback.py issue.md --apply --issue 31 --title '补丁：某游戏' --report out.json

退出码：0 成功；1 正文里没有可用信息；2 对不上具体补丁。
"""
import argparse
import difflib
import json
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import apply_feedback  # noqa: E402

FENCE_RE = re.compile(r'```(?:json)?\s*\n(.*?)```', re.S | re.I)
HEADING_RE = re.compile(r'^#{1,3}\s*(.+?)\s*$')
NOISE_RE = re.compile(r'[\s·•\-—_/\\|,，。.、:：;；!！?？"“”\'‘’()（）\[\]【】{}<>《》®™©]+')
TAIL_WORDS = ('汉化补丁', '汉化包', '汉化版', '中文补丁', '简体中文', '汉化', '补丁', '安装包', '压缩包')

# 顺序有讲究：「能下载但补丁失效」「装不上」都在「打不开 / 失效」之前，最后才是「能打开」
RESULT_RULES = (
    # 「打不开但原帖里有别的可用链接」要先于「打不开」匹配
    ('备用', {'post': 'ok', 'dl': 'bak'}, '主链接打不开，备用链接能打开'),
    ('另链', {'post': 'ok', 'dl': 'alt'}, '下载页打不开，原帖里另有可用链接'),
    ('原帖里', {'post': 'ok', 'dl': 'alt'}, '下载页打不开，原帖里另有可用链接'),
    ('别的链接', {'post': 'ok', 'dl': 'alt'}, '下载页打不开，原帖里另有可用链接'),
    # 「装不上」先判：说装不上的是安装失败，归 open_only，不算补丁失效
    ('装不上', {'post': 'ok', 'dl': 'open_only'}, '能下载但装不上'),
    # 下载正常、补丁本身失效：排在「打不开 / 失效」前面，否则会被「失效」当成打不开
    ('补丁已失效', {'post': 'ok', 'dl': 'broken'}, '能下载，但补丁已失效'),
    ('补丁失效', {'post': 'ok', 'dl': 'broken'}, '能下载，但补丁已失效'),
    ('装了没用', {'post': 'ok', 'dl': 'broken'}, '能下载，但补丁装了没用'),
    ('装上没用', {'post': 'ok', 'dl': 'broken'}, '能下载，但补丁装了没用'),
    ('还是英文', {'post': 'ok', 'dl': 'broken'}, '能下载，但补丁装了还是英文'),
    ('版本对不上', {'post': 'ok', 'dl': 'broken'}, '能下载，但补丁版本对不上'),
    ('版本不符', {'post': 'ok', 'dl': 'broken'}, '能下载，但补丁版本不符'),
    ('不生效', {'post': 'ok', 'dl': 'broken'}, '能下载，但补丁不生效'),
    ('打不开', {'post': 'dead', 'dl': 'dead'}, '打不开'),
    ('失效', {'post': 'dead', 'dl': 'dead'}, '打不开/已失效'),
    ('能打开', {'post': 'ok', 'dl': 'ok'}, ''),
    ('可以打开', {'post': 'ok', 'dl': 'ok'}, ''),
    ('可打开', {'post': 'ok', 'dl': 'ok'}, ''),
)


def extract_json_payload(text):
    """返回最后一个能解析成 dict 的 JSON 代码块。"""
    for block in reversed(FENCE_RE.findall(text or '')):
        block = block.strip()
        if not block.startswith('{'):
            continue
        try:
            payload = json.loads(block)
        except json.JSONDecodeError:
            continue
        if isinstance(payload, dict) and (payload.get('marks') or payload.get('v') or payload.get('post')):
            return payload
    return None


BULLET_RE = re.compile(r'^\s*[-*]\s*([^：:\n]{1,20})[：:]\s*(.*)$', re.M)


def bullets_of(text):
    """issue 正文里的「- 字段：值」列表。community.html 生成的就是这种。"""
    out = {}
    for m in BULLET_RE.finditer(text or ''):
        out.setdefault(m.group(1).strip(), m.group(2).strip())
    return out


def field_any(sections, bullets, *prefixes):
    for prefix in prefixes:
        for key, value in bullets.items():
            if key.startswith(prefix) and value:
                return value
    return field(sections, *prefixes)


def load_index(data_dir):
    try:
        with open(os.path.join(data_dir, 'index.json'), encoding='utf-8') as f:
            return (json.load(f) or {}).get('games') or {}
    except (OSError, ValueError):
        return {}


def appid_by_name(name, data_dir):
    """模板里只填了游戏名时，回索引里按名字找 appid。"""
    wanted = norm_title(name)
    if not wanted:
        return None
    games = load_index(data_dir)
    exact = [a for a, g in games.items() if norm_title(g.get('n', '')) == wanted]
    if len(exact) == 1:
        return exact[0]
    scored = sorted(((score(g.get('n', ''), name), a) for a, g in games.items()), key=lambda x: -x[0])[:2]
    if scored and scored[0][0] >= 0.86 and (len(scored) < 2 or scored[0][0] - scored[1][0] >= 0.05):
        return scored[0][1]
    return None


def split_sections(text):
    """把 issue 正文按 ### 标题切成 {标题: 内容}。"""
    out, cur, buf = {}, None, []
    for line in (text or '').splitlines():
        m = HEADING_RE.match(line)
        if m:
            if cur is not None:
                out[cur] = '\n'.join(buf).strip()
            cur, buf = m.group(1), []
        elif cur is not None:
            buf.append(line)
    if cur is not None:
        out[cur] = '\n'.join(buf).strip()
    return out


def field(sections, *prefixes):
    for title, value in sections.items():
        if not value:
            continue
        for prefix in prefixes:
            if title.startswith(prefix):
                return value
    return ''


def appid_from(text):
    m = re.search(r'store\.steampowered\.com/app/(\d+)', text or '')
    if m:
        return m.group(1)
    m = re.search(r'\b(\d{3,8})\b', text or '')
    return m.group(1) if m else None


def load_patches(data_dir, appid):
    path = os.path.join(data_dir, 'g', f'{int(appid) % 256}.json')
    try:
        with open(path, encoding='utf-8') as f:
            bucket = json.load(f)
    except (OSError, ValueError):
        return []
    entry = bucket.get(str(appid)) or {}
    return [p for p in (entry.get('p') or []) if isinstance(p, dict) and p.get('u')]


def norm_title(s):
    s = NOISE_RE.sub('', (s or '').lower())
    changed = True
    while changed and s:
        changed = False
        for w in TAIL_WORDS:
            if s.endswith(w) and len(s) > len(w):
                s = s[:-len(w)]
                changed = True
    return s


def score(candidate, target):
    a, b = norm_title(candidate), norm_title(target)
    if not a or not b:
        return 0.0
    if a in b or b in a:
        return max(difflib.SequenceMatcher(None, a, b).ratio(), 0.9)
    return difflib.SequenceMatcher(None, a, b).ratio()


def pick_patch(patches, wanted):
    """返回 (patch, 说明)。patch 为 None 表示需要人来判断。"""
    if not patches:
        return None, '这个游戏在数据里没有任何补丁条目'
    if not wanted:
        if len(patches) == 1:
            return patches[0], ''
        titles = '、'.join(p.get('t', '?')[:30] for p in patches[:5])
        return None, f'这个游戏有 {len(patches)} 条补丁，请补「补丁名称」。候选：{titles}'
    scored = sorted(((score(p.get('t', ''), wanted), p) for p in patches), key=lambda x: -x[0])
    best, patch = scored[0]
    second = scored[1][0] if len(scored) > 1 else 0.0
    if best < 0.5 or (best - second) < 0.1:
        titles = '、'.join(p.get('t', '?')[:30] for p in patches[:5])
        return None, f'「{wanted}」对不上唯一的补丁。候选：{titles}'
    return patch, ''


URL_RE = re.compile(r'https?://[^\s)<>\]"\'，。；]+')


NO_RESPONSE = ('_No response_', '_No response_.', '无', '无。')


def clean_value(value, limit=200):
    text = re.sub(r'\s+', ' ', (value or '').strip())
    return '' if text in NO_RESPONSE else text[:limit]


def game_name_from_title(title):
    """issue 标题形如「补丁：<游戏名> · <补丁名>」，取游戏名那一截。"""
    head = (title or '').strip()
    if not head:
        return ''
    head = head.splitlines()[0]
    for sep in ('：', ':'):
        if sep in head:
            head = head.split(sep, 1)[1]
            break
    else:
        return ''
    return clean_value(head.split('·')[0], 80)


def kind_to_cat(kind):
    """补丁类型 → 数据里的 cat；返回 (cat, 是否同时含 R18)。"""
    text = (kind or '').upper()
    has_r18 = 'R18' in text or '去码' in text or '无码' in text
    has_zh = '汉化' in text
    if has_r18 and has_zh:
        # 汉化 + R18 都含：按汉化入库（角标要能看见中文），R18 在说明里注明
        return 'language', True
    return ('r18', False) if has_r18 else ('language', False)


def is_submission(sections):
    """有「下载页链接」、没有「结果」，就是补丁提交模板。"""
    return bool(field(sections, '下载页链接')) and not field(sections, '结果')


def resolve_submission(text, data_dir, title=''):
    """「补丁提交」模板 → (key, {新补丁记录}, 说明)。"""
    sections = split_sections(text)
    bullets = bullets_of(text)
    appid = appid_from(field_any(sections, bullets, '游戏', 'APPID'))
    if not appid:
        return None, None, '正文里没认出 appid / 商店链接（新补丁也要能定位到商店页）'
    patch_title = clean_value(field_any(sections, bullets, '补丁名称', '补丁'), 120)
    if not patch_title:
        return None, None, '正文里没有「补丁名称」'
    link = URL_RE.search(field_any(sections, bullets, '下载页链接', '下载页', '补丁链接') or '')
    if not link:
        return None, None, '正文里没有可用的「下载页链接」'
    url = link.group(0).rstrip('/')
    cat, both = kind_to_cat(field_any(sections, bullets, '类型', '补丁类型'))
    pkg = field_any(sections, bullets, '包的类型') or ''
    ptype = 'installer' if ('安装包' in pkg or 'exe' in pkg.lower()) else 'archive'
    index = load_index(data_dir)
    name = ''
    if isinstance(index.get(appid), dict):
        name = index[appid].get('n') or ''
    name = (name or clean_value(field_any(sections, bullets, '游戏名', '游戏名称'), 80)
            or game_name_from_title(title))
    desc = clean_value(field_any(sections, bullets, '说明', '备注'))
    source = clean_value(field_any(sections, bullets, '来源'), 80)
    ver = clean_value(field_any(sections, bullets, '版本'), 40)
    if both:
        desc = '（含 R18 / 去码内容）' + desc
    if source:
        desc = (desc + '｜' if desc else '') + '来源：' + source
    rec = {'url': url, 'title': patch_title, 'cat': cat, 'type': ptype}
    if name:
        rec['name'] = name
    if ver:
        rec['ver'] = ver
    if desc:
        rec['desc'] = desc[:200]
    if source:
        rec['source'] = source
    return f'{appid}|{url}', rec, ''


def patch_from_url(text, patches):
    """正文/说明里直接出现了某个补丁链接，就按链接选，省得同名补丁打架。"""
    urls = URL_RE.findall(text or '')
    for patch in patches:
        cands = [patch.get('u')] + list(patch.get('alts') or [])
        for cand in cands:
            if not isinstance(cand, str) or not cand.startswith('http'):
                continue
            for url in urls:
                if url.rstrip('/.') == cand.rstrip('/.') or url.startswith(cand):
                    return patch
    return None


def result_to_mark(result, detail):
    text = (result or '').strip()
    detail = (detail or '').strip()
    if detail.startswith('```'):
        detail = ''
    if re.fullmatch(r'https?://\S+', detail):
        detail = ''  # 说明里只贴了个链接，不当成原因
    for keyword, mark, label in RESULT_RULES:
        if keyword in text:
            mark = dict(mark)
            if label:
                mark['reason'] = (label + '：' + detail) if detail else label
            elif detail:
                mark['reason'] = detail[:200]
            return mark
    return None


def patch_keys(appid, patch):
    """主链接 + 备用链接，撤销时这些 key 一起删。"""
    keys = [f'{appid}|{patch["u"]}']
    for alt in patch.get('alts') or []:
        if isinstance(alt, str) and alt.startswith('http'):
            keys.append(f'{appid}|{alt}')
    return keys


def resolve_sections(text, data_dir):
    """只用模板字段拼：返回 (keys_all, {主链接: mark}, 说明)。"""
    sections = split_sections(text)
    bullets = bullets_of(text)
    raw_game = field_any(sections, bullets, '游戏', 'APPID')
    appid = appid_from(raw_game) or appid_by_name(raw_game, data_dir)
    if not appid:
        return [], None, '正文里没认出 appid / 商店链接 / 游戏名'
    wanted = field_any(sections, bullets, '补丁名称', '补丁')
    patches = load_patches(data_dir, appid)
    patch = patch_from_url(text, patches)
    if patch is None:
        patch, why = pick_patch(patches, wanted)
    else:
        why = ''
    if patch is None:
        return [], None, why
    mark = result_to_mark(field_any(sections, bullets, '结果'), field_any(sections, bullets, '补充说明', '说明'))
    fix = field_any(sections, bullets, '标题修正', '正确名称', '改标题', '名称修正')
    fix = re.sub(r'\s+', ' ', fix or '').strip()[:120]
    if mark is None and not fix:
        return [], None, '正文里没认出「结果」（能打开 / 打不开 / 原帖里有另链 / 能下载但装不上），也没有「标题修正」'
    mark = dict(mark or {})
    if fix:
        mark['title'] = fix
    return patch_keys(appid, patch), {f'{appid}|{patch["u"]}': mark}, ''


def mark_from_sections(sections, data_dir):
    """兼容旧调用：返回 ({key: mark}, 说明)。"""
    _, marks, why = resolve_sections(sections, data_dir)
    return marks, why


def resolve(text, data_dir, title=''):
    """返回 (keys_all, {'marks': {...}} 或 {'adds': {...}}, 说明)。keys_all 供撤销时删干净。"""
    payload = extract_json_payload(text)
    if payload is not None:
        marks, skipped = apply_feedback.normalize_marks(payload)
        for s in skipped:
            print('跳过：' + s, file=sys.stderr)
        if marks:
            return list(marks), {'marks': marks}, ''
        print('导出的 JSON 里没有合法条目，改按模板字段拼', file=sys.stderr)
    if is_submission(split_sections(text)):
        key, rec, why = resolve_submission(text, data_dir, title)
        if rec is None:
            return [], None, why
        return [key], {'adds': {key: rec}}, ''
    keys, marks, why = resolve_sections(text, data_dir)
    if marks is None:
        return [], None, why
    return keys, {'marks': marks}, ''


def main():
    ap = argparse.ArgumentParser(description='从 issue 正文提取实测记录，或拼出一条社区新补丁')
    ap.add_argument('source', help='issue 正文文件，或 - 表示标准输入')
    ap.add_argument('--apply', action='store_true', help='提取后直接合并进 overrides.json')
    ap.add_argument('--remove', action='store_true', help='撤销：把这条 issue 对应的实测/新补丁从 overrides 删掉')
    ap.add_argument('--issue', type=int, help='来源 issue 编号，写进 overrides 便于追溯')
    ap.add_argument('--title', default='', help='issue 标题；补丁提交的新游戏靠它取游戏名')
    ap.add_argument('--build', action='store_true', help='改动后重建 data/')
    ap.add_argument('--report', help='把本次写入统计写成 JSON（工作流判断 PR 标题用）')
    ap.add_argument('--data', default=os.path.join(REPO, 'data'), help='数据目录，默认仓库里的 data/')
    args = ap.parse_args()

    text = sys.stdin.read() if args.source == '-' else open(args.source, encoding='utf-8').read()
    keys, plan, why = resolve(text, args.data, args.title)
    if plan is None:
        print(why, file=sys.stderr)
        return 2
    adds = plan.get('adds') or {}
    marks = plan.get('marks') or {}
    report = {'marks': 0, 'adds': 0}

    if args.remove:
        data = apply_feedback.load_overrides()
        removed = apply_feedback.delete(data, keys)
        if not removed:
            print('overrides 里没有这条实测/补丁，未改动。', file=sys.stderr)
            return 2
        apply_feedback.save_overrides(data)
        for key in removed:
            print('已撤销 ' + key, file=sys.stderr)
        if args.build:
            cmd = [sys.executable, os.path.join(HERE, 'build_data.py')]
            cfg = os.environ.get('SPL_CONFIG_DIR')
            if cfg:
                cmd += ['--config', cfg]
            rc = subprocess.call(cmd)
            if rc != 0:
                return rc
        print(json.dumps({'v': 1, 'removed': removed}, ensure_ascii=False))
        return 0

    if args.apply:
        data = apply_feedback.load_overrides()
        if adds:
            adds, skipped = apply_feedback.normalize_adds(adds)
            for s in skipped:
                print('跳过：' + s, file=sys.stderr)
            if not adds:
                print('没有可写入的新补丁', file=sys.stderr)
                return 2
            added, updated = apply_feedback.merge_adds(data, adds, args.issue)
            print(f'已新增补丁 {len(added)} 条，更新 {len(updated)} 条', file=sys.stderr)
            report['adds'] = len(added) + len(updated)
        else:
            added, updated = apply_feedback.merge(data, marks, args.issue)
            print(f'已合并：新增 {len(added)} 条，更新 {len(updated)} 条', file=sys.stderr)
            report['marks'] = len(added) + len(updated)
        for key in added + updated:
            print('  ' + key, file=sys.stderr)
        apply_feedback.save_overrides(data)
        if args.build:
            cmd = [sys.executable, os.path.join(HERE, 'build_data.py')]
            cfg = os.environ.get('SPL_CONFIG_DIR')
            if cfg:
                cmd += ['--config', cfg]
            rc = subprocess.call(cmd)
            if rc != 0:
                return rc

    if args.report:
        with open(args.report, 'w', encoding='utf-8', newline='\n') as f:
            json.dump(report, f, ensure_ascii=False)
            f.write('\n')
    payload = {'v': 1}
    payload.update({'adds': adds} if adds else {'marks': marks})
    print(json.dumps(payload, ensure_ascii=False))
    return 0


if __name__ == '__main__':
    sys.exit(main())
