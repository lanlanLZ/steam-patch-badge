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
]

S = 2
FS = 24


def build(text, color):
    font = ImageFont.truetype(FONT, FS * S)
    tw = int(font.getlength(text))
    w = tw + 20 * S * 2
    h = 20 * S * 2
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, w - 1, h - 1], radius=h // 2, fill=color)
    d.text((w / 2, h / 2), text, font=font, fill='white', anchor='mm')
    return img


def main():
    os.makedirs(OUT, exist_ok=True)
    for text, color, name in BADGES:
        img = build(text, color)
        img.save(os.path.join(OUT, 'verdict-%s.png' % name))
        print('wrote', name, img.size)


if __name__ == '__main__':
    main()
