# Steam 汉化补丁角标

<p>
  <a href="../../issues/new?template=%E5%AE%9E%E6%B5%8B%E5%8F%8D%E9%A6%88.yml"><img alt="提交实测" src="https://img.shields.io/badge/%E6%8F%90%E4%BA%A4-%E5%AE%9E%E6%B5%8B-4ade80?style=flat-square&logo=github"></a>
  <a href="../../issues/new?template=%E8%A1%A5%E4%B8%81%E6%8F%90%E4%BA%A4.yml"><img alt="提交补丁" src="https://img.shields.io/badge/%E6%8F%90%E4%BA%A4-%E8%A1%A5%E4%B8%81-66c0f4?style=flat-square&logo=github"></a>
  <a href="https://lanlanLZ.github.io/steam-patch-badge/"><img alt="在线安装页" src="https://img.shields.io/badge/%E5%AE%89%E8%A3%85%E9%A1%B5-GitHub%20Pages-2a6f97?style=flat-square"></a>
  <a href="../../issues"><img alt="issues" src="https://img.shields.io/github/issues/lanlanLZ/steam-patch-badge?style=flat-square&label=issues"></a>
</p>

> 在线安装页：<https://lanlanLZ.github.io/steam-patch-badge/> · 提交实测：<https://lanlanLZ.github.io/steam-patch-badge/community.html>


装个油猴脚本，在 Steam 商店页就能看到这款游戏有没有汉化补丁、该去哪下。

数据来自 [SteamPatchLibrary](https://gitlab.com/wknet1988/steampatchlibrary) 的补丁索引。2.0 起脚本只内嵌精简索引，点开面板才按游戏在线拉详情（GitHub Pages / raw / jsDelivr 自动回退），数据更新不用等脚本发版。

## 能看到什么

打开任意商店页（`store.steampowered.com/app/<appid>/`），右下角会浮出一个小胶囊：

- 绿点 `补丁 3`：库里有 3 条补丁
- 琥珀 `仅 R18 补丁 1`：只有成人向补丁时才这么显示。汉化和 R18 都有的游戏，胶囊还是绿的，数字是两者相加（1 条汉化加 1 条 R18 就是 `补丁 2`），旁边多一个 `R18` 小标，那几条折叠在面板里
- 灰点 `补丁 · 未收录`：库里没有这一款，面板里会给补丁汇总帖和库内搜索的入口

点开胶囊是完整列表。每一条写着来源（其乐帖子、百度网盘、夸克、城通、鲲、Kagura 之类）、是压缩包还是安装包、版本号，以及补丁库作者有没有实测过。三个按钮：打开下载页、复制链接、说明。「说明」是补丁原文，常见的安装注意事项都在里面。

面板底栏那行 `基于 SteamPatchLibrary v1.2.5 · 2026-12-01` 可以对账：数据是哪一版库的、哪天打的包。鼠标停上去能看时分和校验码。

第一次装上后，碰到第一个有补丁的游戏，面板会自动弹一次；之后只留胶囊，不再自己冒出来。

## 提交入口

> 数据改动只走 Issue：`data/` 与 `overrides.json` 由维护者用管线生成，不接受直接改生成物的 PR。

都在 GitHub 上，点开就是带模板的表单：

| 想做什么 | 入口 |
| --- | --- |
| 报某个下载页能不能打开 | [提交实测](https://github.com/lanlanLZ/steam-patch-badge/issues/new?template=%E5%AE%9E%E6%B5%8B%E5%8F%8D%E9%A6%88.yml)（或[网页表单](https://lanlanLZ.github.io/steam-patch-badge/community.html)） |
| 补一条新补丁 / 纠错 | [提交补丁](https://github.com/lanlanLZ/steam-patch-badge/issues/new?template=%E8%A1%A5%E4%B8%81%E6%8F%90%E4%BA%A4.yml) |
| 脚本里直接标 | 面板每条补丁的「实测?」，本地记录，菜单可「复制我的实测结果」 |

也可以直接把补丁提到 [SteamPatchLibrary](https://gitlab.com/wknet1988/steampatchlibrary)：它合并后会进下一次数据更新，两个项目都能看到。

## 两种样式

### 角标（默认）

![角标样式](docs/screenshot-pill.png)

右下角一个浮动胶囊，绿黄灰三色亮灯。点开是列表，点「×」收起。

### 侧栏

![侧栏样式](docs/screenshot-side.png)

挂在「语言」信息块下面的卡片，默认只占一行：`SP 补丁信息 5 条补丁 展开`。点「展开」才出列表。位置跟着语言表走，商店页改版、右栏换顺序，它还在那一块下面。

切换：展开角标面板，底栏右下角有「侧栏样式」；在侧栏里点右上角「角标」切回来。也可以点 Tampermonkey 图标里的「切换显示样式（角标 / 侧栏）」。选过的样式记在本地，刷新和换页都不会丢。

## 安装

1. 浏览器装 [Tampermonkey](https://www.tampermonkey.net/)（Chrome、Edge 都行）。
2. 打开下面这个地址，Tampermonkey 会弹出安装页，点「安装」：

   ```
   https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/main/steam-patch-badge.user.js
   ```

   懒得复制链接的话，把仓库里的 `steam-patch-badge.user.js` 拖进浏览器窗口也行。
3. 打开任意 Steam 商店页，看右下角。

装完没出现就刷新一次。还没有的话，去 Tampermonkey 面板看一眼脚本是不是开着的。

## 数据口径

补丁库里不光有汉化，还有字体 MOD、行距 MOD、R18 补丁这类，脚本里统一叫「补丁」，但条目名保留库里原本的叫法。

按现在的数据：2198 款只有普通补丁，538 款只有 R18，52 款两类都有。最后这一类，胶囊显示的是合计，旁边带 `R18` 标，面板里两类都在。

## 版本号

`@version` 长这样：`3.3.0`。次版本跟着补丁库版本走——库从 1.2.2 更到 1.2.5，中间跨了 3 个版本，次版本就 +3；修订号是同一份数据下改界面、修 bug 的次数。
