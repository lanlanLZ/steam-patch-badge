# 统计图字形工具（缺字时手动跑）

两张统计图（`docs/statistics/data-stats.svg`、`test-records-summary.svg`）里的文字**不是字体渲染**，
而是从霞鹜文楷（LXGW WenKai，OFL）抠出来的轮廓路径，存在 `pipeline/wenkai_glyphs.py`。
好处是各平台完全一致；代价是**出现新字要手动补**。

## 什么时候要跑

`python pipeline/check_docs.py` 报：

```
docs/statistics/xxx.svg 里还有 <text> 回退，字形子集缺字（会显示成另一种字重）
```

说明某个游戏名/补丁名带了子集里没有的字，图里那一行会退回系统楷体、字重不一致。

## 怎么补

```bash
:: 字体（工作区里一般已有；没有就从 LXGW WenKai release 下 Regular）
set WENKAI_TTF=D:\DeepSeekWork\游戏汉化\02_工具与依赖\字体\04_楷体\LXGWWenKai-Regular.ttf

python pipeline\glyphs\extend_glyphs.py
```

脚本会循环：找 `<text>` 里的缺字 → 把字加进 `build_wenkai_glyphs.py` 的 `CJK` →
重建 `pipeline/wenkai_glyphs.py` → 重新生成两张图，直到回退数为 0。

跑完把这几样一起提交：

- `pipeline/wenkai_glyphs.py`
- `pipeline/glyphs/build_wenkai_glyphs.py`（CJK 字符串变了）
- `docs/statistics/*.svg`

## 文件

| 文件 | 作用 |
| --- | --- |
| `extract_glyph.py` | 最小 TTF 解析：取 cmap / glyf / hmtx，把轮廓转成 SVG path |
| `build_wenkai_glyphs.py` | 按字符表抠字形，生成 `pipeline/wenkai_glyphs.py` |
| `compact_glyphs.py` | 坐标取整、路径压缩，体积减半 |
| `extend_glyphs.py` | 编排：扫缺字 → 补字符表 → 重建 → 重生成图 |

字体只在生成阶段需要，不进仓库；OFL 协议允许再分发，但 26 MB 没必要塞进 git。
