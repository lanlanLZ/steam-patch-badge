#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把「实测反馈」issue 转成 overrides.json 里的一条实测记录。

两种输入都能吃：
1. 正文里有脚本导出的 ```json 块 —— 直接用（最准）。
2. 只有模板里那几个字段 —— 按「游戏 / 补丁名称 / 结果 / 补充说明」自己拼：
   游戏认 appid 或商店链接；补丁名称按标题模糊匹配 data/ 里的条目；
   结果映射成 post / dl；补充说明进 reason。

用法：
    python pipeline/issue_feedback.py issue.md
    python pipeline/issue_feedback.py issue.md --apply --issue 12
    python pipeline/issue_feedback.py issue.md --remove      # 撤销：删掉这条 issue 写入的实测
    python pipeline/issue_feedback.py issue.md --data data --apply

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

# 顺序有讲究：先判「装不上」，再判「打不开」，最后才是「能打开」
RESULT_RULES = (
    ('装不上', {'post': 'ok', 'dl': 'open_only'}, '能下载但装不上'),
    ('打不开', {'post': 'dead', 'dl': 'dead'}, '打不开'),
    ('失效', {'post': 'dead', 'dl': 'dead'}, '打不开/已失效'),
    ('能打开', {'post': 'ok', 'dl': 'ok'}, ''),
    ('可以打开', {'post': 'ok', 'dl': 'ok'}, ''),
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


def result_to_mark(result, detail):
    text = (result or '').strip()
    detail = (detail or '').strip()
    if detail.startswith('```'):
        detail = ''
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


def resolve_sections(sections, data_dir):
    """只用模板字段拼：返回 (keys_all, {主链接: mark}, 说明)。"""
    appid = appid_from(field(sections, '游戏'))
    if not appid:
        return [], None, '正文里没认出 appid / 商店链接'
    wanted = field(sections, '补丁名称', '补丁')
    patches = load_patches(data_dir, appid)
    patch, why = pick_patch(patches, wanted)
    if patch is None:
        return [], None, why
    mark = result_to_mark(field(sections, '结果'), field(sections, '补充说明'))
    if mark is None:
        return [], None, '正文里没认出「结果」（能打开 / 打不开 / 能下载但装不上）'
    return patch_keys(appid, patch), {f'{appid}|{patch["u"]}': mark}, ''


def mark_from_sections(sections, data_dir):
    """兼容旧调用：返回 ({key: mark}, 说明)。"""
    _, marks, why = resolve_sections(sections, data_dir)
    return marks, why


def resolve(text, data_dir):
    """返回 (keys_all, {主链接: mark}, 说明)。keys_all 供撤销时删干净。"""
    payload = extract_json_payload(text)
    if payload is not None:
        marks, skipped = apply_feedback.normalize_marks(payload)
        for s in skipped:
            print('跳过：' + s, file=sys.stderr)
        if not marks:
            return [], None, '导出的 JSON 里没有合法条目'
        return list(marks), marks, ''
    return resolve_sections(split_sections(text), data_dir)


def main():
    ap = argparse.ArgumentParser(description='从 issue 正文提取或拼出实测记录')
    ap.add_argument('source', help='issue 正文文件，或 - 表示标准输入')
    ap.add_argument('--apply', action='store_true', help='提取后直接合并进 overrides.json')
    ap.add_argument('--remove', action='store_true', help='撤销：把这条 issue 对应的实测从 overrides 删掉')
    ap.add_argument('--issue', type=int, help='来源 issue 编号，写进 overrides 便于追溯')
    ap.add_argument('--build', action='store_true', help='改动后重建 data/')
    ap.add_argument('--data', default=os.path.join(REPO, 'data'), help='数据目录，默认仓库里的 data/')
    args = ap.parse_args()

    text = sys.stdin.read() if args.source == '-' else open(args.source, encoding='utf-8').read()
    keys, marks, why = resolve(text, args.data)
    if marks is None:
        print(why, file=sys.stderr)
        return 2

    if args.remove:
        data = apply_feedback.load_overrides()
        removed = apply_feedback.delete(data, keys)
        if not removed:
            print('overrides 里没有这条实测，未改动。', file=sys.stderr)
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
        added, updated = apply_feedback.merge(data, marks, args.issue)
        apply_feedback.save_overrides(data)
        print(f'已合并：新增 {len(added)} 条，更新 {len(updated)} 条', file=sys.stderr)
        for key in added + updated:
            print('  ' + key, file=sys.stderr)
        if args.build:
            cmd = [sys.executable, os.path.join(HERE, 'build_data.py')]
            cfg = os.environ.get('SPL_CONFIG_DIR')
            if cfg:
                cmd += ['--config', cfg]
            rc = subprocess.call(cmd)
            if rc != 0:
                return rc

    print(json.dumps({'v': 1, 'marks': marks}, ensure_ascii=False))
    return 0


if __name__ == '__main__':
    sys.exit(main())
