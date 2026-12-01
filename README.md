# Steam 汉化补丁角标

在 Steam 商店页加一个「补丁信息」小卡片：这款游戏有哪些补丁（汉化、字体、行距、R18 等）、去哪下载，点开就能看到。数据来自 [SteamPatchLibrary](https://github.com/wknet1988/SteamPatchLibrary) 的补丁索引，已打包进脚本，**不联网、不读本地文件、不需要装任何程序**。

![补丁信息（侧栏样式）](docs/screenshot.png)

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

## 国内加速说明

- **只 clone / push 仓库时**（开发者视角）：可以走 GitHub 加速代理，例如

  ```bash
  git clone https://ghproxy.net/https://github.com/lanlanLZ/steam-patch-badge.git
  # 或者用 SSH：git@github.com:lanlanLZ/steam-patch-badge.git
  ```

  这类加速只影响你自己的 git 操作，**对终端用户没有帮助**。
- **终端用户**只在两个时刻访问 GitHub：首次安装、篡改猴每天检查更新。脚本运行本身不联网，所以商店页不受影响。
- 因此建议：GitHub 保持为唯一更新源，镜像/deliver 地址只作为安装入口；不要把它写进 `@updateURL`，否则镜像一挂，所有人都会断更。

## 两种样式

| 样式 | 位置 | 适合 |
| --- | --- | --- |
| 角标（默认） | 页面右下角浮动小胶囊 | 不想改动页面布局，瞥一眼就知道有没有补丁 |
| 侧栏 | 右栏**最底部**一个「汉化信息」卡片，默认只占一行，点「展开」看列表 | 更贴近 Steam 原生排版，不挤占封面视频和购买区 |

切换方式：展开面板 → 底栏右下角点「侧栏样式」；右侧样式里点「角标」切回来。也可以点 Tampermonkey 图标 →「切换显示样式（角标 / 侧栏）」。选择记在 localStorage，换样式不会丢。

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

