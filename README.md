# Steam 汉化补丁角标

在 Steam 商店页右下角加一个小角标：这款游戏有没有汉化补丁、去哪下载，点开就能看到。数据来自 [SteamPatchLibrary](https://github.com/wknet1988/SteamPatchLibrary) 的补丁索引，已打包进脚本，**不联网、不读本地文件、不需要装任何程序**。

![界面预览](docs/screenshot.png)

## 功能

- 打开任意 Steam 商店页（`store.steampowered.com/app/<appid>/`），右下角出现角标：
  - 绿点 `汉化补丁 3` —— 有 3 条汉化补丁
  - 琥珀 `仅 R18 补丁 1` —— 只有成人向补丁，默认折叠
  - 灰点 `汉化 · 未收录` —— 补丁库里没有这款，面板里给出补丁汇总帖和库内搜索
- 点角标展开面板：每条补丁显示来源（其乐帖子 / 百度网盘 / 夸克 / 城通 / 鲲 / Kagura 等）、压缩包还是安装包、版本、是否收录作者实测过。
- 按钮：`打开下载页`（直达网盘或帖子）、`复制链接`、`说明`（展开补丁说明原文）。
- 底栏 `基于 SteamPatchLibrary v1.2.2 · 2026-11-30`：说明数据对应哪一版补丁库；悬停可看打包时间与数据校验码。
- 页面内首次遇到有汉化的游戏会自动展开一次，之后只留角标，不打扰。

## 安装

1. 浏览器装 [Tampermonkey](https://www.tampermonkey.net/)（Chrome / Edge 均可）。
2. 打开脚本地址，Tampermonkey 会弹出安装页，点「安装」：

   ```
   https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/main/steam-patch-badge.user.js
   ```

   也可以把仓库里的 `steam-patch-badge.user.js` 拖进浏览器窗口安装。
3. 打开任意 Steam 商店页即可看到角标。

> 首次安装后如果角标没出现，刷新一下页面；仍不出现就看 Tampermonkey 面板里脚本是否是启用状态。

**国内直连 raw.githubusercontent.com 打不开时**，用 jsDelivr 镜像安装（内容一致，新版本可能晚几小时）：

```
https://fastly.jsdelivr.net/gh/lanlanLZ/steam-patch-badge@main/steam-patch-badge.user.js
```

备用镜像：`https://gcore.jsdelivr.net/gh/lanlanLZ/steam-patch-badge@main/steam-patch-badge.user.js`

## 更新

- 装了之后，脚本会按 `@downloadURL` / `@updateURL` 自动检查更新（仓库地址确定后写入）。
- 手动更新：重新打开上面的安装地址，Tampermonkey 会显示新版本并让你点「更新」。

## 数据来源与说明

- 补丁索引数据来自 **SteamPatchLibrary**（作者 gamediso / Grandisoft，感谢作者认可并支持本项目），本项目只是把它的索引打包成只读快照，方便在浏览器里直接看。
- 脚本**不包含任何补丁文件本体**，只展示下载地址；所有下载都跳到原发布页/网盘。
- 「未实测」表示补丁库作者只收录了下载地址、没有亲自下载验证；能不能用请自行判断。
- 如果补丁库作者或相关发布者不希望被这样索引，告知后会立即下架。
- 本项目与 Valve / Steam 无关。
- 使用问题、补丁链接失效、游戏没被收录，欢迎到 [Issues](https://github.com/lanlanLZ/steam-patch-badge/issues) 反馈。

## 文件

| 文件 | 说明 |
| --- | --- |
| `steam-patch-badge.user.js` | 用户脚本本体（含打包数据） |
| `docs/screenshot.png` | 界面截图 |

## 许可

脚本代码 MIT。补丁索引数据版权归 SteamPatchLibrary 作者所有。
