#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""从「实测反馈」issue 正文里抠出脚本导出的 JSON，转成 apply_feedback.py 能吃的格式。

用法：
    python pipeline/issue_feedback.py issue.md          # 打印规范化后的 JSON
    python pipeline/issue_feedback.py - < issue.md
    python pipeline/issue_feedback.py issue.md --apply  # 直接合并进 overrides.json

issue 正文里那一段形如：

    ### 脚本导出的实测记录（可选）

    ```json
    {"v":1,"at":"...","marks":{"10150|https://keylol.com/t1014221-1-1":{...}}}
    ```

正文里没有可用 JSON 时以非零退出，方便 workflow 判断「这条 issue 不归我管」。
"""
import argparse
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import apply_feedback  # noqa: E402

FENCE_RE = re.compile(r'```(?:json)?\s*\n(.*?)```', re.S | re.I)


def extract_payload(text):
    """返回最后一个能解析成 dict 的 JSON 代码块。"""
    for block in reversed(FENCE_RE.findall(text or '')):
        block = block.strip()
        if not block.startswith('{'):
            continue
        try:
            payload = json.loads(block)
        except json.JSONDecodeError:
            continue
        if isinstance(payload, dict) and (payload.get('marks') or payload.get('v')):
            return payload
        if isinstance(payload, dict) and payload.get('post'):
            return payload
    return None


def main():
    ap = argparse.ArgumentParser(description='从 issue 正文提取实测 JSON')
    ap.add_argument('source', help='issue 正文文件，或 - 表示标准输入')
    ap.add_argument('--apply', action='store_true', help='提取后直接合并进 overrides.json')
    args = ap.parse_args()

    if args.source == '-':
        text = sys.stdin.read()
    else:
        with open(args.source, encoding='utf-8') as f:
            text = f.read()

    payload = extract_payload(text)
    if payload is None:
        print('正文里没有可解析的实测 JSON，跳过。', file=sys.stderr)
        return 1

    marks, skipped = apply_feedback.normalize_marks(payload)
    for s in skipped:
        print('跳过：' + s, file=sys.stderr)
    if not marks:
        print('实测 JSON 里没有合法条目，跳过。', file=sys.stderr)
        return 1

    out = {'v': 1, 'marks': marks}
    if args.apply:
        data = apply_feedback.load_overrides()
        added, updated = apply_feedback.merge(data, marks)
        apply_feedback.save_overrides(data)
        print(f'已合并：新增 {len(added)} 条，更新 {len(updated)} 条', file=sys.stderr)
        for key in added + updated:
            print('  ' + key, file=sys.stderr)
    print(json.dumps(out, ensure_ascii=False))
    return 0


if __name__ == '__main__':
    sys.exit(main())
