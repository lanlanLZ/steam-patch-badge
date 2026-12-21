#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成实测结果用的彩色胶囊徽章（PNG，2x），供实测记录表引用。"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'docs', 'badges')
FONT = r'C:\Windows\Fonts\msyhbd.ttc'

BADGES = [
    ('能下载', '#2ea043', 'ok-download'),
    ('可打开', '#2ea043', 'ok-open'),
    ('下载页能打开', '#2ea043', 'ok-page'),
    ('打不开', '#d1242f', 'bad'),
    ('备用可用', '#bf8700', 'bak'),
    ('原帖有另链', '#0969da', 'alt'),
    ('补丁已失效', '#8250df', 'broken'),
    ('标题修正', '#bf8700', 'title'),
    ('能下载（已过时）', '#2ea043', 'ok-download-stale', True),
    ('可打开（已过时）', '#2ea043', 'ok-open-stale', True),
    ('下载页能打开（已过时）', '#2ea043', 'ok-page-stale', True),
]

S = 2
FS = 24


def build(text, color, gradient=False):
    font = ImageFont.truetype(FONT, FS * S)
    tw = int(font.getlength(text))
    w = tw + 20 * S * 2
    h = 20 * S * 2
    if gradient:
        # 绿→紫 45° 对角渐变（左上绿 → 右下紫），和「已过时」徽章一个意思
        c1, c2 = (0x2e, 0xa0, 0x43), (0x82, 0x50, 0xdf)
        bg = Image.new('RGB', (w, h))
        px = bg.load()
        for y in range(h):
            for x in range(w):
                t = (x / max(w - 1, 1) + y / max(h - 1, 1)) / 2
                px[x, y] = tuple(int(c1[i] * (1 - t) + c2[i] * t) for i in range(3))
        mask = Image.new('L', (w, h), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], radius=h // 2, fill=255)
        img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        img.paste(bg, (0, 0), mask)
    else:
        img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        d.rounded_rectangle([0, 0, w - 1, h - 1], radius=h // 2, fill=color)
    d = ImageDraw.Draw(img)
    d.text((w / 2, h / 2), text, font=font, fill='white', anchor='mm')
    return img


def main():
    os.makedirs(OUT, exist_ok=True)
    for entry in BADGES:
        if len(entry) == 4:
            text, color, name, gradient = entry
        else:
            text, color, name = entry
            gradient = False
        img = build(text, color, gradient)
        img.save(os.path.join(OUT, 'verdict-%s.png' % name))
        print('wrote', name, img.size)


if __name__ == '__main__':
    main()
