# 统计图字形工具（缺字时手动跑）

两张统计图（`docs/statistics/data-stats.svg`、`test-records-summary.svg`）里的文字**不是字体渲染**，
而是从霞鹜文楷（LXGW WenKai，OFL）中提取的轮廓路径，存放在 `pipeline/wenkai_glyphs.py`。
好处是各平台显示完全一致；代价是**出现新字需要手动补充**。

## 什么时候需要运行

`python pipeline/check_docs.py` 报错如下：

```
docs/statistics/xxx.svg 里还有 <text> 回退，字形子集缺字（会显示成另一种字重）
```

说明某个游戏名或补丁名包含子集中没有的字，图中那一行会退回系统楷体，字重不一致。

## 补充方法

```bash
:: 字体（工作区里一般已有；没有就从 LXGW WenKai release 下 Regular）
set WENKAI_TTF=D:\DeepSeekWork\游戏汉化\02_工具与依赖\字体\04_楷体\LXGWWenKai-Regular.ttf

python pipeline\glyphs\extend_glyphs.py
```

脚本会循环：找 `<text>` 里的缺字 → 将字加进 `build_wenkai_glyphs.py` 的 `CJK` →
重建 `pipeline/wenkai_glyphs.py` → 重新生成两张图，直到回退数为 0。

运行完成后将以下文件一并提交：

- `pipeline/wenkai_glyphs.py`
- `pipeline/glyphs/build_wenkai_glyphs.py`（CJK 字符串变了）
- `docs/statistics/*.svg`

## 文件

| 文件 | 作用 |
| --- | --- |
| `extract_glyph.py` | 最小 TTF 解析：取 cmap / glyf / hmtx，把轮廓转成 SVG path |
| `build_wenkai_glyphs.py` | 按字符表提取字形，生成 `pipeline/wenkai_glyphs.py` |
| `compact_glyphs.py` | 坐标取整、路径压缩，体积减半 |
| `extend_glyphs.py` | 编排：扫缺字 → 补字符表 → 重建 → 重生成图 |

字体只在生成阶段需要，不进入仓库；OFL 协议允许再分发，但没必要把 26 MB 的文件放进 git。
