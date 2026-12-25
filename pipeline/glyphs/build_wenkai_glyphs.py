#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把统计图要用的字，从霞鹜文楷里抽成矢量路径，写成 pipeline/wenkai_glyphs.py。

生成的模块只包含 {字符: (path_d, advance)}，不依赖字体文件；
generate_stats.py 直接 import 它，把文字画成路径，跨平台完全一致。
"""
import io, os, struct, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from extract_glyph import Font, contours_to_path

FONT = os.environ.get('WENKAI_TTF') or os.environ.get('LXGW_FONT') or ''
if not FONT or not os.path.exists(FONT):
    sys.exit('找不到霞鹜文楷字体，请设置 WENKAI_TTF 或 LXGW_FONT 指向 LXGWWenKai-Regular.ttf')
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'pipeline', 'wenkai_glyphs.py')

# 统计图里会出现的汉字（其余按 ASCII 覆盖）
CJK = (
    '补丁数据况款游戏条收录作者实测社区标题修正语言码去两分类会重叠同一条可既是汉也含与些到反家得有没玩盖看覆试身过这里项馈动天新更每特色®—…个主人仓传余共兵制刺剪加国奇孤客导岛巫师开强怪惊承振接控搜明显最杀果演点版物狂猎王的砍示细结荒见记辑近逐野链限霸马骑魂；丝之原合噩坦士失女始岚已幻戮手曲梦歌死泰洞灵空维落镇陨万千恋花＊概下世冲击后器娜弹战末毫炮玛班理疫米经西说锤雪露鼠机黎夜少魔代军决卫守定寂岭帝时炼界皇逃静书冰司噬塔怒松汽灯爆瘟神裂议辰另备打效’侠元切利刻勒园复头威尔庄心星晶杯极漫潜石紫纪终芒英茶蛛蜘行诺谷贝赛连雄领™中双斯波简忘快武沙真遗疯谎全表部吸契存幸幽狙约血鬼怖恐法环登艾七日'
    '分发形式压缩安装包多数解压即用一般要选根目录来源排名只做索引托管在各自网盘论坛'
    '生成于脚本读不库其乐帖子百城通鲲南游夸克暂无论构度坛各管网线索自托和能化'
)
PUNCT = '，。、·（）：%／ /'


def advances(font):
    hhea = font.tab['hhea'][0]
    n = struct.unpack_from('>H', font.b, hhea + 34)[0]
    hmtx = font.tab['hmtx'][0]
    adv = [struct.unpack_from('>H', font.b, hmtx + i * 4)[0] for i in range(n)]
    return adv


def main():
    f = Font(FONT)
    adv = advances(f)
    chars = [chr(c) for c in range(0x20, 0x7F)] + list(CJK) + list(PUNCT)
    seen, table = set(), {}
    for ch in chars:
        if ch in seen:
            continue
        gid = f.map.get(ord(ch))
        if not gid:
            continue
        cs = f.glyph_contours(gid)
        if not cs:
            table[ch] = ('', adv[gid] if gid < len(adv) else 500)
            seen.add(ch)
            continue
        # y 翻转（字体坐标 y 向上 → SVG y 向下），保留 1000 单位、基线在 0
        d = contours_to_path(cs, scale=1.0, oy=0.0)
        table[ch] = (d, adv[gid] if gid < len(adv) else 500)
        seen.add(ch)

    buf = io.StringIO()
    buf.write('# -*- coding: utf-8 -*-\n')
    buf.write('"""自动生成，勿手改：霞鹜文楷（OFL）单字轮廓 + 字宽，1000 单位 em，基线 y=0（y 轴已翻转）。\n\n')
    buf.write('生成脚本：pipeline/glyphs/build_wenkai_glyphs.py。\n"""\n\n')
    buf.write('from __future__ import annotations\n\n')
    buf.write('GLYPHS = {\n')
    for ch in sorted(table):
        d, a = table[ch]
        buf.write('    %r: (%r, %d),\n' % (ch, d, a))
    buf.write('}\n')
    text = buf.getvalue()
    io.open(OUT, 'w', encoding='utf-8', newline='\n').write(text)
    print('wrote', OUT, len(text), 'chars', len(table))


if __name__ == '__main__':
    main()
