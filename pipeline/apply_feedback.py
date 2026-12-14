#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把脚本导出的实测结果（或一条手工填写）合并进社区浮层 overrides.json。

用法：
    python pipeline/apply_feedback.py feedback.json
    python pipeline/apply_feedback.py -            # 从标准输入读
    python pipeline/apply_feedback.py --text '{"v":1,"marks":{...}}'
    python pipeline/apply_feedback.py feedback.json --build   # 合并后顺带重建数据

输入格式与脚本「复制我的实测结果」一致：
    {"v":1,"at":"...","marks":{"<appid>|<url>":{"post":"ok","dl":"open_only","why":"需提取码","at":"..."}}}
也接受单个 mark 对象（此时用 --key 指定 "<appid>|<url>"）。

合并规则：
  - key 形如 "<appid>|<url>"，appid 必须是数字，url 必须是 http(s)
  - post / dl 只接受 ok / open_only / dead / alt / bak / broken，其它（含空）忽略该字段
  - 已有记录只覆盖本次给出的字段，不删旧字段；更新时记 checked_at=今天、origin="issue"
  - aliases 不动

浮层有两段：
  marks  给「上游已有的补丁」标实测 / 标题修正（一个补丁一条）
  adds   社区提交的「上游还没有的补丁」，由 issue_feedback.py 的补丁提交模式写入，
         重建数据时先并进上游再盖 marks；上游哪天收了同一个链接就自动让位
"""
import argparse
import datetime
import json
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
OVERRIDES = os.path.join(HERE, 'community', 'overrides.json')
ALLOWED = {'ok', 'open_only', 'dead', 'alt', 'bak', 'broken'}
KEY_RE = re.compile(r'^(\d+)\|(https?://\S+)$')
CATS = ('language', 'r18', 'other')
PKG_TYPES = ('archive', 'installer')


def load_overrides():
    with open(OVERRIDES, encoding='utf-8') as f:
        return json.load(f)


def save_overrides(data):
    with open(OVERRIDES, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write('\n')


def normalize_marks(payload, single_key=None):
    """返回 {key: {field: value}}，非法条目跳过并报告。"""
    marks, skipped = {}, []
    if not isinstance(payload, dict):
        return marks, skipped
    src = payload.get('marks') if isinstance(payload.get('marks'), dict) else None
    if src is None and single_key:
        src = {single_key: payload}
    if src is None:
        return marks, skipped

    for key, mark in src.items():
        key = str(key).strip()
        m = KEY_RE.match(key)
        if not m:
            skipped.append(f'{key}（key 不合法）')
            continue
        if not isinstance(mark, dict):
            skipped.append(f'{key}（值不是对象）')
            continue
        clean = {}
        for field in ('post', 'dl'):
            val = mark.get(field)
            if val in ALLOWED:
                clean[field] = val
        # 脚本旧版导出的是本地存储格式 {ok: 1|0, ts}：ok 表示下载页能打开
        if not clean and mark.get('broken'):
            clean['dl'] = 'broken'
        if not clean and mark.get('bak'):
            clean['dl'] = 'bak'
        if not clean and mark.get('alt'):
            clean['dl'] = 'alt'
        if not clean and 'ok' in mark:
            clean['dl'] = 'ok' if mark.get('ok') else 'dead'
        # 标题修正：可以单独提交（只改名字，不改「能不能打开」的结论）
        fix = mark.get('title') if mark.get('title') is not None else mark.get('t')
        if isinstance(fix, str) and fix.strip():
            clean['title'] = re.sub(r'\s+', ' ', fix).strip()[:120]
        if not clean:
            skipped.append(f'{key}（post/dl/title 都没有合法值）')
            continue
        for field in ('why', 'reason'):
            if isinstance(mark.get(field), str) and mark[field].strip():
                clean['reason'] = mark[field].strip()[:200]
                break
        marks[key] = clean
    return marks, skipped


def merge(data, marks, issue=None):
    today = datetime.date.today().isoformat()
    current = data.setdefault('marks', {})
    added, updated = [], []
    for key, mark in marks.items():
        old = current.get(key) if isinstance(current.get(key), dict) else None
        old_note = (old or {}).get('note') or ''
        clean = dict(mark)
        clean.pop('note', None)          # 备注由这里统一管，不接受外部传值
        if old is not None:
            old.update(clean)
            updated.append(key)
        else:
            current[key] = clean
            added.append(key)
        if old_note.startswith('已更新'):
            # 之前标过「数据更新过」，现在有人重测了 → 自动改成已重测
            current[key]['note'] = '已更新，已重新实测'
        elif old_note and 'note' not in current[key]:
            current[key]['note'] = old_note
        current[key]['checked_at'] = today
        current[key]['origin'] = 'issue'
        if issue is not None:
            current[key]['issue'] = issue
    return added, updated


def normalize_adds(records):
    """把「补丁提交」模板拼出来的新补丁规整一遍，返回 (adds, skipped)。"""
    adds, skipped = {}, []
    if not isinstance(records, dict):
        return adds, skipped
    for key, rec in records.items():
        key = str(key).strip()
        m = KEY_RE.match(key)
        if not m:
            skipped.append(f'{key}（key 不合法）')
            continue
        if not isinstance(rec, dict):
            skipped.append(f'{key}（值不是对象）')
            continue
        title = rec.get('title')
        if not isinstance(title, str) or not title.strip():
            skipped.append(f'{key}（没有补丁名）')
            continue
        clean = {
            'url': key.partition('|')[2],
            'title': re.sub(r'\s+', ' ', title).strip()[:120],
            'cat': rec.get('cat') if rec.get('cat') in CATS else 'language',
            'type': rec.get('type') if rec.get('type') in PKG_TYPES else 'archive',
        }
        for field, limit in (('name', 80), ('ver', 40), ('desc', 200), ('source', 80)):
            val = rec.get(field)
            if isinstance(val, str) and val.strip():
                clean[field] = re.sub(r'\s+', ' ', val).strip()[:limit]
        alts = [u for u in (rec.get('alts') or []) if isinstance(u, str) and u.startswith('http')]
        if alts:
            clean['alts'] = alts[:4]
        adds[key] = clean
    return adds, skipped


def merge_adds(data, adds, issue=None):
    """把新补丁并进 overrides 的 adds 段，返回 (新增 keys, 更新 keys)。"""
    today = datetime.date.today().isoformat()
    current = data.setdefault('adds', {})
    added, updated = [], []
    for key, rec in adds.items():
        clean = dict(rec)
        if isinstance(current.get(key), dict):
            current[key].update(clean)
            updated.append(key)
        else:
            current[key] = clean
            added.append(key)
        current[key]['at'] = today
        current[key]['origin'] = 'issue'
        if issue is not None:
            current[key]['issue'] = issue
    return added, updated


def delete(data, keys):
    """从 overrides 里删掉这些实测或新补丁，返回真正删掉的 key。"""
    removed = []
    for section in ('marks', 'adds'):
        current = data.setdefault(section, {})
        for key in keys:
            if key in current:
                del current[key]
                removed.append(key)
    return removed


def main():
    ap = argparse.ArgumentParser(description='合并实测结果到 overrides.json')
    ap.add_argument('source', nargs='?', help='JSON 文件路径，或 - 表示标准输入')
    ap.add_argument('--text', help='直接给一段 JSON 文本')
    ap.add_argument('--key', help='当输入是单个 mark 对象时，对应的 "<appid>|<url>"')
    ap.add_argument('--build', action='store_true', help='合并后运行 pipeline/build_data.py')
    ap.add_argument('--dry-run', action='store_true', help='只打印将要写入的内容')
    ap.add_argument('--issue', type=int, help='来源 issue 编号，写进 overrides 便于追溯')
    ap.add_argument('--remove-keys', help='逗号分隔的 key，从 overrides 删掉这些实测（撤销用）')
    args = ap.parse_args()

    if args.remove_keys:
        keys = [k.strip() for k in args.remove_keys.split(',') if k.strip()]
        data = load_overrides()
        removed = delete(data, keys)
        if args.dry_run:
            print('[dry-run] 将删除：' + (', '.join(removed) or '（无匹配）'))
            return 0
        if not removed:
            print('overrides 里没有这些 key，未改动。', file=sys.stderr)
            return 2
        save_overrides(data)
        for key in removed:
            print('已删除 ' + key, file=sys.stderr)
        if args.build:
            rc = subprocess.call([sys.executable, os.path.join(HERE, 'build_data.py')])
            if rc != 0:
                return rc
        return 0

    if args.text:
        raw = args.text
    elif args.source == '-':
        raw = sys.stdin.read()
    elif args.source:
        with open(args.source, encoding='utf-8') as f:
            raw = f.read()
    else:
        ap.error('需要 JSON 文件、- 或 --text')

    try:
        payload = json.loads(raw)
    except json.JSONDecodeError as e:
        print(f'JSON 解析失败：{e}', file=sys.stderr)
        return 2

    marks, skipped = normalize_marks(payload, args.key)
    if not marks:
        print('没有可写入的条目。', file=sys.stderr)
        for s in skipped:
            print('  跳过：' + s, file=sys.stderr)
        return 2

    data = load_overrides()
    added, updated = merge(data, marks, args.issue)
    for key in added:
        print('新增 ' + key)
    for key in updated:
        print('更新 ' + key)
    for s in skipped:
        print('跳过 ' + s)

    if args.dry_run:
        print('\n[dry-run] 未写文件。')
        return 0

    save_overrides(data)
    print(f'\n已写入 {OVERRIDES}：新增 {len(added)}，更新 {len(updated)}')

    if args.build:
        print('\n重建数据……')
        rc = subprocess.call([sys.executable, os.path.join(HERE, 'build_data.py')])
        if rc != 0:
            print('数据重建失败，请手动检查。', file=sys.stderr)
            return rc
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
