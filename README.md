# Steam 汉化补丁角标

<p>
  <a href="https://lanlanLZ.github.io/steam-patch-badge/"><img alt="安装" src="https://img.shields.io/badge/%E5%AE%89%E8%A3%85-%E5%9C%A8%E7%BA%BF%E9%A1%B5-2a6f97?style=for-the-badge"></a>
  <a href="../../issues/new?template=%E5%AE%9E%E6%B5%8B%E5%8F%8D%E9%A6%88.yml"><img alt="实测反馈" src="https://img.shields.io/badge/%E5%8F%8D%E9%A6%88-%E5%AE%9E%E6%B5%8B-4ade80?style=for-the-badge&logo=github"></a>
  <a href="../../issues/new?template=%E8%A1%A5%E4%B8%81%E6%8F%90%E4%BA%A4.yml"><img alt="补丁提交" src="https://img.shields.io/badge/%E6%8F%90%E4%BA%A4-%E8%A1%A5%E4%B8%81-66c0f4?style=for-the-badge&logo=github"></a>
  <a href="CHANGELOG.md"><img alt="更新日志" src="https://img.shields.io/badge/%E6%9B%B4%E6%96%B0-%E6%97%A5%E5%BF%97-6b7280?style=for-the-badge"></a>
  <a href="../../issues"><img alt="issues" src="https://img.shields.io/github/issues/lanlanLZ/steam-patch-badge?style=for-the-badge&label=issues"></a>
</p>

<p align="center">
  <img src="docs/statistics/data-stats.svg" alt="补丁数据概况：2792 款游戏、4459 条补丁、9 条作者实测、1 条社区实测" width="100%">
</p>

装个油猴脚本，Steam 商店页右下角会多一个小角标：这款游戏在补丁库里有没有汉化、点开能去哪下载。

脚本只做索引。补丁文件不在仓库里，也不经这个项目转发——它告诉你去哪个帖子、哪个网盘，剩下的和手动找补丁一样。

## 🔍 装上之后

打开任意商店页，比如 `store.steampowered.com/app/19900/`，右下角浮出一个小角标：

- 绿点 `补丁 5`：库里有 5 条。数字是补丁条数，不是「有 5 个汉化」。
- 琥珀色 `仅 R18 补丁 1`：只有成人向补丁时这样显示。
- 灰点 `补丁 · 未收录`：库里没有这款，面板里会给补丁汇总帖和库内搜索。

汉化和 R18 都有的游戏，角标还是绿的，数字相加，旁边标一个 `R18`，几条 R18 收在面板里，点开才显示。

点开是列表，每条写着：

- 来源：其乐帖子、百度网盘、夸克、城通、鲲、Kagura 之类
- 类型：压缩包还是安装包
- 版本号，以及补丁库作者有没有实测过
- 三个按钮：打开下载页、复制链接、说明

「说明」是补丁作者的原话，安装注意事项多半在里面。

底栏那行 `数据 1.2.6 · r5 · Pages` 用来说明三件事：数据是哪一版补丁库、第几次修订、这次从哪个源读到的。鼠标停上去能看到打包时间和校验码。

第一次装上后，碰到的第一个有补丁的游戏，面板会自动弹一次。之后就只留角标。

## 🎨 两种样式

默认是角标，挂在右下角，不挡商店页内容：

![角标样式](docs/screenshot-pill.png)

另一种是侧栏，放在右栏「语言」信息块下面，默认只占一行，点「展开」才出列表：

![侧栏样式](docs/screenshot-side.png)

切换的地方：

1. 角标样式：展开面板，底栏右下角「侧栏样式」
2. 侧栏样式：底栏右下角「角标样式」
3. 或者点浏览器工具栏的 Tampermonkey 图标，在脚本「Steam 汉化补丁角标」下面点「切换显示样式（角标 / 侧栏）」

两种样式的切换按钮都在面板底栏的右下角，字随当前样式变：角标里写「侧栏样式」，侧栏里写「角标样式」。

选过的样式存在本地，刷新、换页都还在。

侧栏的位置是靠「语言」那张表定的。Steam 改版、右栏调顺序，它跟着表走；实在找不到表，会退回角标，并在控制台输出一行提示。

## 📦 安装

1. 浏览器装 [Tampermonkey](https://www.tampermonkey.net/)。Chrome、Edge 都行。
2. 打开安装页 <https://lanlanLZ.github.io/steam-patch-badge/>，点「安装脚本」。Tampermonkey 会弹确认页，点「安装」。
3. 打开任意 Steam 商店页，看右下角。

不想走安装页的话，把仓库里的 `steam-patch-badge.user.js` 拖进浏览器窗口，效果一样。

- 装完没出现：先刷新一次，再去 Tampermonkey 面板确认脚本是开着的
- 地址要对：`store.steampowered.com/app/...`，社区页和主页不加载
- Steam 客户端内置的浏览器不跑油猴，得在 Chrome 或 Edge 里开商店页

## 📡 数据从哪来

补丁索引来自 [SteamPatchLibrary](https://gitlab.com/wknet1988/steampatchlibrary)，作者 Grandisoft。这个管理器负责装补丁、维护索引，脚本只把索引搬到商店页。

脚本里只带一份精简索引（appid 对应补丁条数）。点开某个游戏时，才联网取这一款的详情。数据从三个地方取，一个不通就换下一个：

1. GitHub Pages
2. raw.githubusercontent
3. jsDelivr

哪个通用哪个。所以补丁库更新以后，不用等脚本更新——你下次打开商店页就会读到新数据，面板底栏的 `数据 1.2.6 · r5` 会跟着变。

读到的是本地缓存时，底栏会写「缓存」，后台同时在拉新的，拉到就换掉。索引缓存一天、详情缓存七天。想立刻强制刷新：菜单里的「刷新补丁数据」，或者面板底栏的刷新图标。

统计图由 GitHub Actions 自动重算：`data/` 或统计脚本一推送就跑一次，另外每天 03:17 UTC 兜底一次，有变化才提交回仓库。

## 🐞 报错、纠错、补漏

数据改动只走 Issue。`data/` 是脚本生成的，不接受直接改生成物的 PR。

| 想做什么 | 去哪 |
| --- | --- |
| 某个下载页打不开、失效了 | [提交实测](https://github.com/lanlanLZ/steam-patch-badge/issues/new?template=%E5%AE%9E%E6%B5%8B%E5%8F%8D%E9%A6%88.yml)，或者用网页表单 <https://lanlanLZ.github.io/steam-patch-badge/community.html> |
| 补一条新补丁、名字或链接写错了 | [提交补丁](https://github.com/lanlanLZ/steam-patch-badge/issues/new?template=%E8%A1%A5%E4%B8%81%E6%8F%90%E4%BA%A4.yml) |
| 只是自己想知道能不能打开 | 面板每条补丁后面的「实测?」，点一下记在本地，不联网 |

脚本里标的实测只存在你自己的浏览器里。想让别人也看到，用菜单「复制我的实测结果」，或者在提交实测的页面如实填那几个字段，提交后由维护者审核：维护者加上 `已审核` 标签，才会自动生成一条数据改动 PR，合并后对所有人生效。**关闭 issue 本身不会改动数据**；加错过的数据可以再加 `撤销入库` 标签撤回。

补丁本身也可以直接提到 [SteamPatchLibrary](https://gitlab.com/wknet1988/steampatchlibrary)。那边合并后会进下一次数据更新，两个项目都能用上。

## 🧰 想要补丁本体

脚本不下补丁。要装补丁，用补丁库的管理器：

- 下载：[GitLab Releases](https://gitlab.com/wknet1988/steampatchlibrary/-/releases)
- 说明：[其乐发布帖](https://keylol.com/t1055169-1-1)

管理器和你装不装这个脚本没有关系。只用脚本也能看到下载地址，只是下载、解压、覆盖文件得自己来。

## 🕰️ 旧版本

2.0 把数据挪到了线上，体积小了很多。3.x 是最后一代把全量数据塞进脚本的版本，留着给需要离线的人装。旧版本不会自动升到 4.0，要手动装。

| 版本 | 日期 | 说明 | 安装 |
| --- | --- | --- | --- |
| 当前 4.0.0 | 2026-12-09 | 版本号并到 4.x，数据跟进补丁管理器 1.2.6 | [安装](https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/main/steam-patch-badge.user.js) |
| 2.2.2 | 2026-12-09 | 社区标「打不开」的补丁不再显示成「未实测」 | [安装](https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/a9a1627f/steam-patch-badge.user.js) |
| 2.2.1 | 2026-12-08 | 修掉站内跳转后角标消失 | [安装](https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/dde0d7cf9a/steam-patch-badge.user.js) |
| 2.2.0 | 2026-12-08 | 作者实测 / 社区实测分开显示 | [安装](https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/734fdd2a77/steam-patch-badge.user.js) |
| 2.1.0 | 2026-12-08 | 提交实测入口、社区页、样式切换 | [安装](https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/31aa3db970/steam-patch-badge.user.js) |
| 2.0.1 | 2026-12-08 | 修掉缓存源显示成 `cache` 的问题 | [安装](https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/9f8ee6a529/steam-patch-badge.user.js) |
| 2.0.0 | 2026-12-08 | 精简索引内嵌，详情在线拉取 | [安装](https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/2b04a272d3/steam-patch-badge.user.js) |
| 3.3.0 | 2026-12-01 | 内嵌全量数据，不联网也能看 | [安装](https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/4d64113441/steam-patch-badge.user.js) |

仓库还没打标签，上面按提交号取文件；要其它历史版本，去 [提交记录](../../commits/main/steam-patch-badge.user.js) 找对应那一版。

## ❓ 常见问题

- **角标一直不出来？** 刷新；看 Tampermonkey 面板里脚本是否启用；确认地址是 `store.steampowered.com/app/...`。
- **只有条数，点开没有详情？** 详情是联网拉的。断网、三个源都不通，或者游戏太新、对应的数据文件还没生成，都会这样。底栏刷新按钮可以重试。
- **底栏写着「缓存」？** 读的是本地缓存（索引一天、详情七天），后台正在拉新的，等几秒或手动刷新。
- **有汉化却显示「仅 R18」？** 补丁库里 R18 和普通补丁分开统计，只有 R18 时才单独标出来。
- **数据多久更新？** 跟补丁库走。库更新后维护者重建数据推到 Pages，用户这边不用动。
- **会不会记录我看了哪些游戏？** 不会。只有你手动点的「实测?」标记存在本地，没有上报、账号、Cookie。

## 🗂️ 仓库里有什么

```
steam-patch-badge.user.js    构建产物，Tampermonkey 装的就是它
userscript.v4.template.js    4.x 脚本模板，逻辑都在这里
生成脚本.py                  把精简索引塞进模板，产出 user.js
pipeline/build_data.py       从补丁库生成本仓库要用的 data/
pipeline/data_to_config.py   反向：把 data/ 还原成补丁库格式的配置目录（CI 用）
pipeline/apply_feedback.py   把实测记录合进 overrides.json（按 issue 号可追溯）
pipeline/issue_feedback.py   把一条实测反馈 issue 转成实测记录，也负责撤销
pipeline/generate_stats.py   生成 README 的统计图
pipeline/community/          社区浮层数据（实测标记、别名）
data/                        生成的数据，Pages 直接托管
docs/                        样式截图、统计图
index.html / community.html  安装页、社区提交页
.github/workflows/           stats.yml（统计图）、feedback.yml（实测入库/撤销）
```

本地工作区里另有几个不进仓库的工具：`一键更新.py`、`一键更新.bat`、`生成脚本.bat`、`update_state.json`。

重建有两条路，都放在仓库根目录跑：

```bash
# 有补丁库（本机装了 SteamPatchLibrary）
python pipeline/build_data.py --config <补丁库>/config
python 生成脚本.py --slim --slim-version 4.0.0 --config <补丁库>/config

# 只有这个仓库（CI 同款，不需要补丁库）
python pipeline/data_to_config.py --data data --out .tmp-cfg
python 生成脚本.py --slim --slim-version 4.0.0 --config .tmp-cfg
```

`--slim-version auto` 沿用现有脚本里的 4.x 版本号；`--manager-version` 不写时默认 1.2.6。

## ⚖️ 许可与免责

- 脚本代码 MIT
- 补丁索引的数据来自 SteamPatchLibrary，版权归原作者
- 补丁文件、汉化文本归各自的作者和发行商

这个项目只提供索引和跳转，不存储、不托管、不分发任何补丁文件。链接失效、网盘限速、补丁与游戏版本不匹配等问题与本项目无关。
