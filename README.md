# Steam 汉化补丁角标

在 Steam 商店页加一个「补丁信息」小卡片：这款游戏有哪些补丁（汉化、字体、行距、R18 等）、去哪下载，点开就能看到。数据来自 [SteamPatchLibrary](https://github.com/wknet1988/SteamPatchLibrary) 的补丁索引，已打包进脚本，**不联网、不读本地文件、不需要装任何程序**。

## 功能

- 打开任意 Steam 商店页（`store.steampowered.com/app/<appid>/`），右下角出现角标：
  - 绿点 `补丁 3` —— 有 3 条补丁
  - 琥珀 `仅 R18 补丁 1` —— 只有成人向补丁，默认折叠
  - 灰点 `补丁 · 未收录` —— 补丁库里没有这款，面板里给出补丁汇总帖和库内搜索
- 点角标展开面板：每条补丁显示来源（其乐帖子 / 百度网盘 / 夸克 / 城通 / 鲲 / Kagura 等）、压缩包还是安装包、版本、是否收录作者实测过。
- 按钮：`打开下载页`（直达网盘或帖子）、`复制链接`、`说明`（展开补丁说明原文）。
- 底栏 `基于 SteamPatchLibrary v1.2.5 · 2026-12-01`：说明数据对应哪一版补丁库；悬停可看打包时间与数据校验码。
- 两种显示样式，随时切换（面板底栏或 Tampermonkey 菜单里都能切，选择会记住）。
- 页面内首次遇到有汉化的游戏会自动展开一次，之后只留角标，不打扰。

## 两种样式

### 一、角标（默认）

![角标样式](docs/screenshot-pill.png)

页面右下角一个浮动小胶囊，绿 / 黄 / 灰三色亮灯表示有没有补丁。点开是完整列表，可以打开下载页、复制链接、看说明；不想占地方就点「×」收起。

### 二、侧栏

![侧栏样式](docs/screenshot-side.png)

挂在 Steam「语言」信息块下面的一个「补丁信息」卡片，默认只占一行（`SP 补丁信息 5 条补丁 展开`），点「展开」才出现列表。因为锚在语言表上，不管商店页怎么改版、右边栏怎么排，它都跟着语言块走。

切换方式：展开角标面板 → 底栏右下角「侧栏样式」；侧栏里点右上角「角标」切回来。也可以点 Tampermonkey 图标 →「切换显示样式（角标 / 侧栏）」。选择记在 localStorage，刷新和换页都不会丢。

## 安装

1. 浏览器装 [Tampermonkey](https://www.tampermonkey.net/)（Chrome / Edge 均可）。
2. 打开脚本地址，Tampermonkey 会弹出安装页，点「安装」：

   ```
   https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/main/steam-patch-badge.user.js
   ```

   也可以把仓库里的 `steam-patch-badge.user.js` 拖进浏览器窗口安装。
3. 打开任意 Steam 商店页即可看到角标。

### 数据口径

补丁库里除了汉化补丁，还有字体 MOD、行间距 MOD、R18 补丁等，脚本统一叫「补丁」，条目名称仍沿用补丁库原文。

### 备用安装地址（GitHub 打不开时）

```
https://cdn.jsdelivr.net/gh/lanlanLZ/steam-patch-badge@main/steam-patch-badge.user.js
```

jsDelivr 走 CDN，国内通常比 `raw.githubusercontent.com` 稳。它只是**安装入口**，脚本头部记录的更新地址仍是 GitHub（`@updateURL`），所以装上之后照常自动更新，不会绑死在 CDN 上。

如果两个地址都打不开，可以直接下载仓库里的 `steam-patch-badge.user.js`，拖进浏览器窗口安装。

> 首次安装后如果角标没出现，刷新一下页面；仍不出现就看 Tampermonkey 面板里脚本是否是启用状态。

