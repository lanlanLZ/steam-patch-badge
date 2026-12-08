// ==UserScript==
// @name         Steam 汉化补丁角标
// @namespace    steam-patch-badge
// @version      3.0.0
// @description  在 Steam 商店页显示这款游戏有哪些补丁（汉化 / 字体 / 行距 / R18 等）以及下载地址；数据来自 SteamPatchLibrary，已打包进脚本
// @description:en  Show whether a Steam game has a Chinese translation patch, with download links. Data from SteamPatchLibrary, bundled in the script.
// @author       L.Z.
// @license      MIT
// @match        https://store.steampowered.com/app/*
// @match        https://store.steampowered.com/*/app/*
// @match        https://steamcommunity.com/app/*
// @run-at       document-idle
// @grant        GM_setClipboard
// @grant        GM_registerMenuCommand
// @noframes
// ==/UserScript==

/*
 * 数据直接打包在本脚本里（gzip+base64），不联网、不读本地文件、不需要任何本地服务。
 * 补丁库更新后，双击「生成脚本.bat」重新生成一份本脚本，把新内容粘回油猴即可。
 */
(function () {
  'use strict';

  /* =========================== 内嵌数据（由生成脚本.py 写入） ===========================
   * 下面这一大串是补丁索引数据本体（JSON 经 gzip 压缩后转 base64），不是代码混淆：
   * 生成脚本.py 读取 SteamPatchLibrary 的 config 目录，压成这一串写进来，运行时解压成 JS 对象。
   * 数据里只有游戏名、补丁名、下载地址这些索引信息，没有补丁文件本身。
   */
  const DATA_B64 = '__SPB_DATA__';

  /* =========================== 常量 =========================== */
  const DIGEST = 'https://keylol.com/t675265-1-1';
  const FORUM = 'https://keylol.com/f257-1';
  const MAX_CARDS = 8;
  const STYLE_KEY = 'spb:style';

  const SOURCE_LABEL = [
    [/keylol\.com/i, '其乐帖子'],
    [/pan\.baidu\.com/i, '百度网盘'],
    [/pan\.quark\.cn/i, '夸克网盘'],
    [/ctfile\.com/i, '城通网盘'],
    [/t\.cn/i, 't.cn 跳转'],
    [/moyu\.moe/i, '鲲·moyu'],
    [/patch\.moe/i, '官方补丁站'],
    [/kagura/i, 'Kagura'],
    [/saikey/i, 'Saikey'],
    [/ventacorius/i, 'Ventacorius'],
    [/dropbox/i, 'Dropbox'],
    [/google/i, 'Google Drive'],
    [/nekonyan/i, 'NekoNyan'],
    [/mega\.nz/i, 'MEGA'],
    [/lanzou/i, '蓝奏云'],
    [/aliyundrive|alipan/i, '阿里云盘'],
    [/123pan/i, '123 云盘']
  ];

  /* =========================== 状态 =========================== */
  const S = {
    meta: null,
    games: null,
    appid: null,
    open: false,
    ui: null,
    ready: false,
    style: 'pill'
  };
  S.style = loadStyle();
  S.sideOpen = loadSideOpen();

  // 显示样式：pill = 右下角角标；side = Steam 右栏信息块。切换后记住，下次打开沿用。
  function loadStyle() {
    try { return localStorage.getItem(STYLE_KEY) === 'side' ? 'side' : 'pill'; } catch (e) { return 'pill'; }
  }
  function saveStyle(v) {
    try { localStorage.setItem(STYLE_KEY, v); } catch (e) { /* ignore */ }
  }
  function loadSideOpen() {
    try { return localStorage.getItem('spb:sideopen') === '1'; } catch (e) { return false; }
  }

  function setStyle(next) {
    next = next === 'side' ? 'side' : 'pill';
    if (next === S.style) return;
    S.style = next;
    saveStyle(next);
    detach();
    S.appid = null;
    S.ready = false;
    boot();
  }

  /* =========================== 工具 =========================== */
  function b64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function loadData() {
    if (!DATA_B64 || DATA_B64.length < 100) return { meta: {}, games: {} };
    let text;
    if (typeof DecompressionStream === 'function') {
      const stream = new Blob([b64ToBytes(DATA_B64)]).stream().pipeThrough(new DecompressionStream('gzip'));
      text = await new Response(stream).text();
    } else {
      text = decodeURIComponent(escape(atob(DATA_B64))); // 老浏览器兜底（未压缩时可用）
    }
    const payload = JSON.parse(text);
    return payload;
  }

  function appid() {
    const m = location.pathname.match(/\/app\/(\d+)/i);
    return m ? m[1] : null;
  }

  function pageTitle() {
    const el = document.querySelector('#appHubAppName, .apphub_AppName');
    if (el && el.textContent.trim()) return el.textContent.trim();
    return (document.title || '').replace(/\s*(on|on)\s+Steam.*$/i, '').replace(/\s*[-–]\s*Steam.*$/i, '').trim();
  }

  function hostOf(url) {
    try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return ''; }
  }

  function sourceLabel(url) {
    const host = hostOf(url);
    for (const [re, label] of SOURCE_LABEL) if (re.test(host)) return label;
    return host || '链接';
  }

  function normPatches(list) {
    return (list || []).map((p) => ({
      name: p[0] || '汉化补丁',
      cat: p[1] || 'language',
      type: p[2] || 'archive',
      url: p[3] || '',
      version: p[4] || '',
      verified: !!(p[5] & 1),
      needsProxy: !!(p[5] & 2),
      desc: p[6] || '',
      alt: (p[7] || []).filter((u) => /^https?:\/\//i.test(u))
    }));
  }

  function newEl(tag, props, kids) {
    const el = document.createElement(tag);
    if (props) {
      for (const k in props) {
        if (k === 'text') el.textContent = props[k];
        else if (k === 'class') el.className = props[k];
        else el.setAttribute(k, props[k]);
      }
    }
    (Array.isArray(kids) ? kids : kids ? [kids] : []).forEach((k) => k && el.appendChild(k));
    return el;
  }

  function fmtDate(iso) {
    if (!iso) return '';
    return String(iso).slice(0, 10);
  }

  function daysSince(iso) {
    const t = Date.parse(iso);
    if (isNaN(t)) return 0;
    return Math.floor((Date.now() - t) / 86400000);
  }

  function copyText(text) {
    try {
      if (typeof GM_setClipboard === 'function') { GM_setClipboard(text, 'text'); return true; }
    } catch (e) { /* ignore */ }
    try { navigator.clipboard.writeText(text); return true; } catch (e) { return false; }
  }

  /* =========================== 样式 =========================== */
  const CSS = `
    :host { all: initial; }
    .wrap {
      position: fixed; right: 16px; bottom: 18px; z-index: 2147483000;
      font: 13px/1.55 "Microsoft YaHei", -apple-system, "Segoe UI", sans-serif;
      color: #d5dbe3; display: flex; flex-direction: column; align-items: flex-end; gap: 10px;
    }
    .pill {
      display: inline-flex; align-items: center; gap: 7px; padding: 8px 13px;
      border-radius: 999px; cursor: pointer; user-select: none; white-space: nowrap;
      background: rgba(18, 25, 34, .92); border: 1px solid rgba(255, 255, 255, .12);
      box-shadow: 0 6px 22px rgba(0, 0, 0, .45); backdrop-filter: blur(8px);
      font-size: 13px; font-weight: 600; color: #e6ecf5; transition: transform .12s ease, border-color .12s ease;
    }
    .pill:hover { transform: translateY(-1px); border-color: rgba(255, 255, 255, .28); }
    .dot {
      width: 10px; height: 10px; border-radius: 50%; flex: none; position: relative;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .35);
    }
    .dot::after {
      content: ''; position: absolute; inset: -5px; border-radius: 50%; pointer-events: none;
    }
    .pill.ok .dot {
      background: radial-gradient(circle at 35% 30%, #fff 0 18%, #3df58b 45%, #0c8f45 100%);
      box-shadow: 0 0 5px 1px rgba(61, 245, 139, .95), 0 0 16px 5px rgba(61, 245, 139, .55), inset 0 0 0 1px rgba(255, 255, 255, .45);
    }
    .pill.ok .dot::after { box-shadow: 0 0 0 2px rgba(61, 245, 139, .18); }
    .pill.r18 .dot {
      background: radial-gradient(circle at 35% 30%, #fff 0 18%, #ffcb3d 45%, #d88900 100%);
      box-shadow: 0 0 5px 1px rgba(255, 203, 61, .95), 0 0 16px 5px rgba(255, 203, 61, .5), inset 0 0 0 1px rgba(255, 255, 255, .45);
    }
    .pill.r18 .dot::after { box-shadow: 0 0 0 2px rgba(255, 203, 61, .18); }
    .pill.none .dot {
      background: radial-gradient(circle at 35% 30%, #fff 0 18%, #e9f0f7 45%, #8fa3b8 100%);
      box-shadow: 0 0 5px 1px rgba(233, 240, 247, .8), 0 0 14px 4px rgba(233, 240, 247, .38), inset 0 0 0 1px rgba(255, 255, 255, .5);
    }
    .pill.none .dot::after { box-shadow: 0 0 0 2px rgba(233, 240, 247, .14); }
    .pill.off .dot {
      background: radial-gradient(circle at 35% 30%, #fff 0 18%, #ff8a80 45%, #c62828 100%);
      box-shadow: 0 0 5px 1px rgba(255, 138, 128, .9), 0 0 14px 4px rgba(255, 138, 128, .45), inset 0 0 0 1px rgba(255, 255, 255, .4);
    }
    .caret { font-size: 9px; opacity: .65; margin-left: 1px; }
    .panel {
      width: 340px; max-height: 74vh; display: none; flex-direction: column;
      background: rgba(16, 22, 30, .97); border: 1px solid rgba(255, 255, 255, .13);
      border-radius: 12px; box-shadow: 0 18px 48px rgba(0, 0, 0, .55);
      backdrop-filter: blur(10px); overflow: hidden;
    }
    .panel.open { display: flex; }
    .head {
      display: flex; align-items: center; gap: 8px; padding: 11px 12px;
      border-bottom: 1px solid rgba(255, 255, 255, .08); flex: none;
    }
    .head .title { font-size: 13px; font-weight: 700; color: #eef3fa; }
    .brand {
      width: 15px; height: 15px; border-radius: 4px; flex: none;
      display: inline-flex; align-items: center; justify-content: center;
      font-size: 8px; font-weight: 800; letter-spacing: .3px; color: #dcecff;
      background: linear-gradient(135deg, #2a7fd4, #12497f);
      box-shadow: 0 0 7px rgba(74, 158, 255, .55), inset 0 0 0 1px rgba(255, 255, 255, .18);
    }
    .side .brand { width: 16px; height: 16px; font-size: 8.5px; }
    .chip {
      font-size: 11px; padding: 1px 7px; border-radius: 999px; flex: none;
      background: rgba(74, 222, 128, .16); color: #86efac; border: 1px solid rgba(74, 222, 128, .28);
    }
    .chip.r18 { background: rgba(251, 191, 36, .15); color: #fcd34d; border-color: rgba(251, 191, 36, .3); }
    .chip.tag { font-size: 9.5px; padding: 1px 5px; letter-spacing: .3px; }
    .chip.none { background: rgba(148, 163, 184, .14); color: #cbd5e1; border-color: rgba(148, 163, 184, .26); }
    .head .spacer { flex: 1; }
    .iconbtn {
      width: 24px; height: 24px; border-radius: 6px; border: 0; cursor: pointer; flex: none;
      background: transparent; color: #93a3b8; font-size: 13px; line-height: 1;
      display: inline-flex; align-items: center; justify-content: center;
    }
    .iconbtn:hover { background: rgba(255, 255, 255, .09); color: #e6ecf5; }
    .body { padding: 11px 12px 4px; overflow: auto; }
    .sub { color: #93a3b8; font-size: 12px; margin-bottom: 9px; word-break: break-all; }
    .patch {
      border: 1px solid rgba(255, 255, 255, .085); background: rgba(255, 255, 255, .032);
      border-radius: 9px; padding: 9px 10px; margin-bottom: 8px;
    }
    .patch .name { font-size: 12.5px; font-weight: 600; color: #eef3fa; margin-bottom: 3px; word-break: break-word; }
    .patch .meta { color: #93a3b8; font-size: 11.5px; line-height: 1.5; }
    .patch .meta .warn { color: #fca5a5; }
    .patch .meta .dim { color: #fbbf24; }
    .patch .meta .sep { margin: 0 5px; opacity: .5; }
    .btns { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    .btn {
      font: inherit; font-size: 11.5px; padding: 4px 9px; border-radius: 6px; cursor: pointer;
      border: 1px solid rgba(255, 255, 255, .16); background: rgba(255, 255, 255, .06); color: #d5dbe3;
    }
    .btn:hover { background: rgba(255, 255, 255, .11); }
    .btn.primary { background: rgba(45, 111, 184, .9); border-color: rgba(45, 111, 184, .9); color: #fff; font-weight: 600; }
    .btn.primary:hover { background: rgba(55, 126, 205, 1); }
    .desc {
      margin-top: 8px; padding: 8px 9px; border-radius: 6px; display: none;
      background: rgba(0, 0, 0, .32); border: 1px dashed rgba(255, 255, 255, .13);
      color: #b9c4d2; font-size: 11.5px; white-space: pre-wrap; word-break: break-word;
    }
    .desc.open { display: block; }
    .alt { margin-top: 5px; font-size: 11px; word-break: break-all; }
    .alt a { color: #7db6f5; text-decoration: none; margin-right: 8px; }
    .alt a:hover { text-decoration: underline; }
    .empty { padding: 6px 2px 12px; color: #b9c4d2; font-size: 12px; line-height: 1.7; }
    .empty a { color: #7db6f5; text-decoration: none; }
    .empty a:hover { text-decoration: underline; }
    .searchbox { display: flex; gap: 6px; margin: 8px 0 6px; }
    .searchbox input {
      flex: 1; min-width: 0; padding: 5px 8px; border-radius: 6px; font: inherit; font-size: 12px;
      border: 1px solid rgba(255, 255, 255, .16); background: rgba(0, 0, 0, .3); color: #e6ecf5;
    }
    .searchbox input:focus { outline: none; border-color: rgba(125, 182, 245, .6); }
    .hits { max-height: 168px; overflow: auto; }
    .hit { display: flex; gap: 6px; padding: 4px 6px; border-radius: 5px; cursor: pointer; font-size: 12px; }
    .hit:hover { background: rgba(255, 255, 255, .07); }
    .hit .nm { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .hit .cnt { color: #86efac; flex: none; }
    .foot {
      display: flex; align-items: center; gap: 8px; padding: 9px 12px; flex: none;
      border-top: 1px solid rgba(255, 255, 255, .08); color: #8194ab; font-size: 11px;
    }
    .foot .spacer { flex: 1; }
    .foot { flex-direction: column; align-items: stretch; gap: 3px; }
    .foot .row { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .foot .footcol { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
    .foot .src { color: #6c7f94; font-size: 10px; white-space: nowrap; overflow: hidden;
      text-overflow: ellipsis; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    .foot a { color: #7db6f5; text-decoration: none; white-space: nowrap; flex: none; }
    .foot a:hover { text-decoration: underline; }

    /* ---- 侧栏样式：仿 Steam 右栏信息块 ---- */
    .side { font: 13px/1.55 "Microsoft YaHei", -apple-system, "Segoe UI", sans-serif; color: #c7d5e0; }
    .side .card {
      background: rgba(0, 0, 0, .2); border: 1px solid rgba(255, 255, 255, .06);
      border-radius: 3px; padding: 12px; margin: 0 0 12px;
    }
    .side .hd { display: flex; align-items: center; gap: 8px; margin-bottom: 0; cursor: pointer; }
    .side:not(.collapsed) .hd { margin-bottom: 8px; }
    .side.collapsed .side-body, .side.collapsed .ft { display: none; }
    .side .toggle { flex: none; }
    .side .t { font-size: 14px; font-weight: 700; color: #e6edf3; }
    .side .sp { flex: 1; }
    .side .mini {
      font: inherit; font-size: 11px; padding: 2px 8px; border-radius: 3px; cursor: pointer;
      border: 1px solid rgba(255, 255, 255, .16); background: rgba(255, 255, 255, .06); color: #c7d5e0;
    }
    .side .mini:hover { background: rgba(255, 255, 255, .13); }
    .side .item {
      display: block; padding: 6px 8px; border-radius: 3px; text-decoration: none;
      color: inherit; margin: 0 -4px;
    }
    .side .item:hover { background: rgba(255, 255, 255, .07); text-decoration: none; }
    .side .nm { display: block; font-size: 13px; color: #66c0f4; line-height: 1.45; word-break: break-word; }
    .side .item:hover .nm { text-decoration: underline; }
    .side .meta { display: block; font-size: 11px; color: #8f98a0; margin-top: 2px; }
    .side .warn { color: #e6a860; }
    .side .empty { font-size: 12px; color: #a4b1bd; line-height: 1.75; }
    .side .empty a { color: #66c0f4; text-decoration: none; }
    .side .empty a:hover { text-decoration: underline; }
    .side details.r18box { margin-top: 6px; }
    .side details.r18box > summary {
      cursor: pointer; font-size: 12px; color: #e6a860; outline: none; padding: 4px 0;
    }
    .side .ft { font-size: 11px; color: #6e7880; margin-top: 8px; display: flex; align-items: center; gap: 8px; }
    .side .ft a { color: #66c0f4; text-decoration: none; }
    .side .ft a:hover { text-decoration: underline; }
    .side .chip {
      font-size: 11px; padding: 1px 7px; border-radius: 999px; flex: none;
      background: rgba(74, 222, 128, .16); color: #86efac; border: 1px solid rgba(74, 222, 128, .28);
    }
    .side .chip.r18 { background: rgba(255, 190, 61, .16); color: #ffd479; border-color: rgba(255, 190, 61, .32); }
    .side .chip.none { background: rgba(203, 213, 225, .13); color: #d5dee8; border-color: rgba(203, 213, 225, .25); }
    .ftswitch {
      font: inherit; font-size: 10.5px; padding: 0; border: 0; background: transparent;
      color: #7db6f5; cursor: pointer; flex: none;
    }
    .ftswitch:hover { text-decoration: underline; }
    .stale { color: #fbbf24; }
  `;

  /* =========================== UI =========================== */
  function build() {
    if (S.style === 'side') {
      if (buildSide()) return;
      S.style = 'pill';
      saveStyle('pill');
    }
    const host = document.createElement('div');
    host.id = 'spb-root';
    const sr = host.attachShadow({ mode: 'open' });
    sr.appendChild(newEl('style', { text: CSS }));

    const wrap = newEl('div', { class: 'wrap' });
    const panel = newEl('div', { class: 'panel' });
    const pill = newEl('div', { class: 'pill' });

    const head = newEl('div', { class: 'head' });
    const brand = newEl('span', { class: 'brand', text: 'SP', title: 'Steam Patch Badge' });
    const title = newEl('div', { class: 'title', text: '补丁信息' });
    const chip = newEl('span', { class: 'chip' });
    const spacer = newEl('div', { class: 'spacer' });
    const reload = newEl('button', { class: 'iconbtn', title: '重新读取数据', text: '↻' });
    const close = newEl('button', { class: 'iconbtn', title: '收起（Esc）', text: '×' });
    head.append(brand, title, chip, spacer, reload, close);

    const body = newEl('div', { class: 'body' });
    const foot = newEl('div', { class: 'foot' });
    panel.append(head, body, foot);

    const dot = newEl('span', { class: 'dot' });
    const label = newEl('span');
    const caret = newEl('span', { class: 'caret', text: '▴' });
    pill.append(dot, label, caret);
    pill.title = 'Steam Patch Badge · 补丁信息';

    wrap.append(panel, pill);
    sr.appendChild(wrap);
    document.documentElement.appendChild(host);

    const ui = { host, sr, wrap, pill, panel, head, chip, body, foot, dot, label, caret, reload, close };
    ui.mode = 'pill';
    S.ui = ui;

    pill.addEventListener('click', () => toggle(true));
    close.addEventListener('click', () => toggle(false));
    reload.addEventListener('click', (e) => { e.stopPropagation(); render(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggle(false); }, true);
    return ui;
  }


  /* =========================== 侧栏样式 =========================== */

  // 右栏里「当前玩家 / 在线人数 / 社区统计」这类块的标题，用来判断插入点
  const RIGHT_ANCHOR_RE = /当前玩家|在线人数|实时在线|玩家统计|SteamDB 记录/;

  function textOf(el) {
    return (el.textContent || '').replace(/\s+/g, '');
  }

  // 找到「语言」信息块最外层的那个块（界面/字幕/音频都在里面才算）
  function findLanguageAnchor() {
    // 1) Steam 稳定结构：Languages 块（含 #LanguagesHeader / #languageTable）
    const lt = document.querySelector('#languageTable') || document.querySelector('#LanguagesHeader');
    if (lt) {
      const box = lt.closest('.block') || lt.parentElement || lt;
      if (box && !box.querySelector('#spb-root')) return box;
    }
    // 2) 兜底：全文档按文本找（“语言” + 界面/字幕/音频 至少两个）
    let best = null;
    let bestLen = 1e9;
    const nodes = document.querySelectorAll('div, section, table');
    for (const el of nodes) {
      if (el.closest('#spb-root')) continue;
      if (el.children.length > 60) continue;
      const t = (el.textContent || '').replace(/\s+/g, '');
      if (t.length < 4 || t.length > 800) continue;
      if (!t.includes('语言')) continue;
      let hits = 0;
      if (t.includes('界面')) hits++;
      if (t.includes('字幕')) hits++;
      if (t.includes('音频')) hits++;
      if (hits < 2) continue;
      if (t.length < bestLen) { best = el; bestLen = t.length; }
    }
    if (!best) return null;
    return best.closest('.block') || best.parentElement || best;
  }

  function findRightColumnAnchor(col) {
    const blocks = Array.from(col.children);
    for (const el of blocks) {
      if (el.id === 'spb-root') continue;
      const t = (el.textContent || '').slice(0, 80);
      if (RIGHT_ANCHOR_RE.test(t)) return el;
    }
    return null;
  }

  function buildSide() {
    const lang = findLanguageAnchor();
    let anchor = lang;
    if (!anchor) {
      const rc = document.querySelector('.rightcol');
      if (rc) anchor = findRightColumnAnchor(rc) || null;
    }
    if (!anchor) {
      try { console.warn('[SPB] 未找到语言信息块，侧栏样式退回角标'); } catch (e) { /* ignore */ }
      return false;
    }

    const host = document.createElement('div');
    host.id = 'spb-root';
    host.style.display = 'block';
    host.style.margin = '12px 0 0';

    // 位置：语言信息块下面（Steam 每个游戏页都有，且不受改版影响）；找不到再退回统计块前 / 右栏末尾
    anchor.insertAdjacentElement('afterend', host);

    const sr = host.attachShadow({ mode: 'open' });
    sr.appendChild(newEl('style', { text: CSS }));

    const side = newEl('div', { class: 'side' });
    const box = newEl('div', { class: 'card' });
    const hd = newEl('div', { class: 'hd' });
    const brand = newEl('span', { class: 'brand', text: 'SP', title: 'Steam Patch Badge' });
    const title = newEl('div', { class: 't', text: '补丁信息' });
    const chip = newEl('span', { class: 'chip' });
    const spacer = newEl('div', { class: 'sp' });
    const tg = newEl('button', { class: 'mini toggle', text: '展开', title: '展开 / 收起补丁信息' });
    hd.append(brand, title, chip, spacer, tg);

    const body = newEl('div', { class: 'side-body' });
    const foot = newEl('div', { class: 'ft' });
    box.append(hd, body, foot);
    side.appendChild(box);
    sr.appendChild(side);

    tg.addEventListener('click', (e) => { e.stopPropagation(); applySideState(!S.sideOpen); });
    hd.addEventListener('click', (e) => {
      if (e.target === tg || tg.contains(e.target)) return;
      applySideState(!S.sideOpen);
    });

    S.ui = { mode: 'side', host, sr, side, chip, body, foot, toggle: tg };
    applySideState();
    return S.ui;
  }

  function toggleR18Tag(show) {
    const chip = S.ui && S.ui.chip;
    const host = chip && chip.parentElement;
    if (!host) return;
    let tag = host.querySelector('.chip.r18.tag');
    if (show && !tag) {
      tag = newEl('span', { class: 'chip r18 tag', text: 'R18', title: '这款游戏还有 R18 / 去码补丁' });
      chip.after(tag);
    } else if (!show && tag) {
      tag.remove();
    }
  }

  function applySideState(open) {
    if (!S.ui || S.ui.mode !== 'side') return;
    if (typeof open === 'boolean') {
      S.sideOpen = open;
      try { localStorage.setItem('spb:sideopen', open ? '1' : '0'); } catch (e) { /* ignore */ }
    }
    S.ui.side.classList.toggle('collapsed', !S.sideOpen);
    S.ui.toggle.textContent = S.sideOpen ? '收起' : '展开';
  }

  function sideRow(p) {
    const a = newEl('a', { class: 'item', href: p.url, target: '_blank', rel: 'noopener noreferrer' });
    a.appendChild(newEl('span', { class: 'nm', text: p.name }));
    const meta = newEl('span', { class: 'meta' });
    meta.appendChild(newEl('span', { text: sourceLabel(p.url) }));
    meta.appendChild(newEl('span', { text: ' · ' + (p.type === 'installer' ? '安装包' : '压缩包') }));
    if (p.version) meta.appendChild(newEl('span', { text: ' · ' + p.version }));
    if (!p.verified) {
      meta.appendChild(newEl('span', {
        class: 'warn',
        text: ' · 未实测',
        title: '补丁库作者没有下载实测过这条，链接能不能用要自己试'
      }));
    }
    if (p.needsProxy) meta.appendChild(newEl('span', { text: ' · 可能需代理' }));
    a.appendChild(meta);
    return a;
  }

  function paintSide(name, lang, r18) {
    const ui = S.ui;
    if (!ui || ui.mode !== 'side') return;

    ui.chip.textContent = lang.length ? `${lang.length + r18.length} 条补丁` : (r18.length ? `${r18.length} 条 R18` : '未收录');
    ui.chip.className = 'chip' + (lang.length ? '' : (r18.length ? ' r18' : ' none'));
    toggleR18Tag(!!(lang.length && r18.length));

    clear(ui.body);
    const mk = (href, text) => newEl('a', { href, target: '_blank', rel: 'noopener noreferrer', text });

    if (!lang.length && !r18.length) {
      ui.body.appendChild(newEl('div', { class: 'empty', text: `补丁库里暂时没有《${name}》的补丁。` }));
      const tip = newEl('div', { class: 'empty' });
      tip.append(mk(DIGEST, '补丁汇总帖'), newEl('span', { text: '　·　' }), mk(FORUM, '其乐汉化版块'));
      ui.body.appendChild(tip);
    } else {
      lang.slice(0, MAX_CARDS).forEach((p) => ui.body.appendChild(sideRow(p)));
      const shownSide = Math.min(lang.length, MAX_CARDS) + (r18.length ? Math.min(r18.length, MAX_CARDS) : 0);
      const restSide = lang.length + r18.length - shownSide;
      if (restSide > 0) {
        ui.body.appendChild(newEl('div', { class: 'empty', text: `还有 ${restSide} 条未显示` }));
      }
      if (r18.length) {
        const det = newEl('details', { class: 'r18box' });
        det.appendChild(newEl('summary', { text: `R18 / 去码补丁（${r18.length} 条）` }));
        r18.slice(0, MAX_CARDS).forEach((p) => det.appendChild(sideRow(p)));
        ui.body.appendChild(det);
      }
    }

    clear(ui.foot);
    const r1 = newEl('div', { class: 'ft' });
    r1.appendChild(newEl('span', { class: 'src', text: dataLines(), title: dataDetail() }));
    r1.appendChild(newEl('span', { class: 'sp' }));
    r1.appendChild(mk(DIGEST, '汇总帖'));
    const r2 = newEl('div', { class: 'ft' });
    const sw = newEl('button', { class: 'ftswitch', text: '角标样式', title: '切回右下角角标' });
    sw.addEventListener('click', (e) => { e.stopPropagation(); setStyle('pill'); });
    r2.appendChild(newEl('span', { class: 'sp' }));
    r2.appendChild(sw);
    ui.foot.append(r1, r2);
    applySideState();
  }

  function toggle(open) {
    if (!S.ui || S.ui.mode !== 'pill') return;
    S.open = open;
    S.ui.panel.classList.toggle('open', open);
    S.ui.caret.textContent = open ? '▾' : '▴';
    if (open) {
      try { sessionStorage.setItem('spb:seen', '1'); } catch (e) { /* ignore */ }
    }
  }

  function sourceName() {
    const m = S.meta || {};
    return m.manager ? `SteamPatchLibrary v${m.manager}` : 'SteamPatchLibrary（版本未标注）';
  }

  // 底栏那行：只写「基于谁、哪天的数据」，不写时分，也不写校验码
  function dataLines() {
    const m = S.meta || {};
    const day = m.built ? String(m.built).slice(0, 10) : '';
    return `基于 ${sourceName()}${day ? ' · ' + day : ''}`;
  }

  // 悬停才显示的详细版：多给一个校验码，方便对「是不是真更新了」
  function dataDetail() {
    const m = S.meta || {};
    const day = m.built ? String(m.built).slice(0, 10) : '';
    const parts = [`基于 ${sourceName()}`];
    if (day) parts.push(day);
    if (m.hash) parts.push(`校验 ${m.hash}`);
    return parts.join(' · ');
  }

  function setPill(kind, text) {
    S.ui.pill.className = 'pill ' + kind;
    S.ui.label.textContent = text;
    S.ui.pill.title = dataDetail();
  }

  function setChip(text, kind) {
    S.ui.chip.textContent = text;
    S.ui.chip.className = 'chip' + (kind ? ' ' + kind : '');
  }

  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); }

  /* =========================== 渲染 =========================== */
  function render() {
    if (!S.ready) return;
    const id = S.appid;
    if (!id) return;
    const entry = S.games[id];
    const pageName = pageTitle();

    if (!entry) {
      if (S.ui && S.ui.mode === 'side') { paintSide(pageName || `APPID ${id}`, [], []); return; }
      setPill('none', '补丁 · 未收录');
      setChip('未收录', 'none');
      toggleR18Tag(false);
      renderEmpty(id, pageName);
      return;
    }

    const list = normPatches(entry.p);
    const lang = list.filter((p) => p.cat !== 'r18');
    const r18 = list.filter((p) => p.cat === 'r18');

    if (S.ui && S.ui.mode === 'side') {
      paintSide(entry.n || pageName || `APPID ${id}`, lang, r18);
      return;
    }

    if (lang.length) {
      setPill('ok', `补丁 ${lang.length + r18.length}`);
      setChip(`${lang.length + r18.length} 条补丁`);
      toggleR18Tag(r18.length > 0);
    } else if (r18.length) {
      toggleR18Tag(false);
      setPill('r18', `仅 R18 补丁 ${r18.length}`);
      setChip(`${r18.length} 条 R18`, 'r18');
    } else {
      setPill('none', '汉化 · 无可用条目');
      setChip('无可用条目', 'none');
    }
    renderFound(id, entry.n || pageName || `APPID ${id}`, lang, r18);
  }

  function card(p) {
    const box = newEl('div', { class: 'patch' });
    box.appendChild(newEl('div', { class: 'name', text: p.name }));

    const meta = newEl('div', { class: 'meta' });
    meta.appendChild(newEl('span', { text: sourceLabel(p.url) }));
    meta.appendChild(newEl('span', { class: 'sep', text: '·' }));
    meta.appendChild(newEl('span', { text: p.type === 'installer' ? '安装包' : '压缩包' }));
    if (p.version) {
      meta.appendChild(newEl('span', { class: 'sep', text: '·' }));
      meta.appendChild(newEl('span', { text: p.version }));
    }
    if (!p.verified) {
      meta.appendChild(newEl('span', { class: 'sep', text: '·' }));
      meta.appendChild(newEl('span', {
        class: 'warn',
        text: '未实测',
        title: '补丁库作者没有下载实测过这条，链接能不能用要自己试',
      }));
    }
    if (p.needsProxy) {
      meta.appendChild(newEl('span', { class: 'sep', text: '·' }));
      meta.appendChild(newEl('span', { class: 'dim', text: '可能需代理' }));
    }
    box.appendChild(meta);

    const btns = newEl('div', { class: 'btns' });
    const open = newEl('button', { class: 'btn primary', text: /keylol\.com/i.test(hostOf(p.url)) ? '打开帖子' : '打开下载页' });
    open.addEventListener('click', () => window.open(p.url, '_blank', 'noopener'));
    btns.appendChild(open);

    const copy = newEl('button', { class: 'btn', text: '复制链接' });
    copy.addEventListener('click', () => {
      const ok = copyText(p.url);
      copy.textContent = ok ? '已复制' : '复制失败';
      setTimeout(() => { copy.textContent = '复制链接'; }, 1400);
    });
    btns.appendChild(copy);

    if (p.desc) {
      const more = newEl('button', { class: 'btn', text: '说明' });
      const desc = newEl('div', { class: 'desc', text: p.desc });
      more.addEventListener('click', () => {
        desc.classList.toggle('open');
        more.textContent = desc.classList.contains('open') ? '收起说明' : '说明';
      });
      btns.appendChild(more);
      box.appendChild(btns);
      box.appendChild(desc);
    } else {
      box.appendChild(btns);
    }

    if (p.alt.length) {
      const alt = newEl('div', { class: 'alt' });
      alt.appendChild(newEl('span', { text: '备用：' }));
      p.alt.forEach((u, i) => {
        const a = newEl('a', { href: u, target: '_blank', rel: 'noopener noreferrer', text: hostOf(u) || `备用${i + 1}` });
        alt.appendChild(a);
      });
      box.appendChild(alt);
    }
    return box;
  }

  function renderFound(id, name, lang, r18) {
    const ui = S.ui;
    clear(ui.body);


    if (!lang.length && !r18.length) {
      ui.body.appendChild(newEl('div', { class: 'empty', text: '这条记录里没有可用链接。' }));
    }

    lang.slice(0, MAX_CARDS).forEach((p) => ui.body.appendChild(card(p)));
    const shownPill = Math.min(lang.length, MAX_CARDS) + (r18.length ? Math.min(r18.length, MAX_CARDS) : 0);
    const restPill = lang.length + r18.length - shownPill;
    if (restPill > 0) {
      ui.body.appendChild(newEl('div', { class: 'sub', text: `还有 ${restPill} 条补丁未显示` }));
    }

    if (r18.length) {
      const det = newEl('details', { class: 'r18box' });
      det.open = true;
      const sum = newEl('summary', { text: `R18 / 去码补丁（${r18.length} 条）` });
      det.appendChild(sum);
      r18.slice(0, MAX_CARDS).forEach((p) => det.appendChild(card(p)));
      ui.body.appendChild(det);
    }
    renderFoot();
  }

  function renderEmpty(id, pageName) {
    const ui = S.ui;
    clear(ui.body);
    ui.body.appendChild(newEl('div', { class: 'sub', text: '补丁库里暂时没有这款游戏。' }));
    if (pageName) ui.body.appendChild(newEl('div', { class: 'sub', text: pageName }));

    const tip = newEl('div', { class: 'empty' });
    tip.appendChild(newEl('div', { text: '可以先去这两个地方找：' }));
    const mk = (href, text) => {
      const a = newEl('a', { href, target: '_blank', rel: 'noopener noreferrer', text });
      return a;
    };
    tip.appendChild(newEl('div', {}, [mk(DIGEST, '补丁汇总帖'), newEl('span', { text: '　·　' }), mk(FORUM, '其乐汉化版块')]));
    ui.body.appendChild(tip);

    // 库内同名搜索
    const box = newEl('div', { class: 'searchbox' });
    const input = newEl('input', { type: 'text', placeholder: '在库里搜游戏名，例如 巫师' });
    box.appendChild(input);
    ui.body.appendChild(box);

    const hits = newEl('div', { class: 'hits' });
    ui.body.appendChild(hits);

    const run = () => {
      clear(hits);
      const q = input.value.trim().toLowerCase();
      if (q.length < 2) return;
      const found = [];
      for (const key in S.games) {
        const g = S.games[key];
        if ((g.n || '').toLowerCase().includes(q)) {
          found.push({ id: key, name: g.n || key, count: (g.p || []).length });
          if (found.length >= 25) break;
        }
      }
      if (!found.length) {
        hits.appendChild(newEl('div', { class: 'sub', text: '库里也没有同名游戏。' }));
        return;
      }
      found.forEach((f) => {
        const row = newEl('div', { class: 'hit', title: `APPID ${f.id}` });
        row.appendChild(newEl('span', { class: 'nm', text: `${f.name}（${f.id}）` }));
        row.appendChild(newEl('span', { class: 'cnt', text: `${f.count} 条` }));
        row.addEventListener('click', () => window.open(`https://store.steampowered.com/app/${f.id}/`, '_blank', 'noopener'));
        hits.appendChild(row);
      });
    };
    input.addEventListener('input', run);
    renderFoot();
  }

  function renderFoot() {
    const ui = S.ui;
    clear(ui.foot);
    const row = newEl('div', { class: 'row' });
    row.appendChild(newEl('div', { class: 'src', title: dataDetail(), text: dataLines() }));
    row.appendChild(newEl('div', { class: 'spacer' }));
    const sw = newEl('button', { class: 'ftswitch', text: '侧栏样式', title: '切换成 Steam 右栏信息块样式' });
    sw.addEventListener('click', () => setStyle('side'));
    row.appendChild(sw);
    ui.foot.appendChild(row);
  }

  /* =========================== 生命周期 =========================== */
  function detach() {
    const old = document.getElementById('spb-root');
    if (old) old.remove();
    S.ui = null;
  }

  async function boot() {
    const id = appid();
    if (!id) return;
    if (S.ready && id === S.appid && S.ui && S.ui.host && S.ui.host.isConnected) {
      render();
      return;
    }
    S.appid = id;
    S.ready = false;
    detach();

    let payload = { meta: {}, games: {} };
    try {
      payload = await loadData();
    } catch (e) {
      console.warn('[汉化角标] 数据解析失败', e);
      payload = { meta: {}, games: {} };
    }
    S.meta = payload.meta || {};
    S.games = payload.games || {};
    if (!Object.keys(S.games).length) return; // 没有数据就不打扰

    S.ready = true;
    build();
    render();

    let seen = false;
    try { seen = sessionStorage.getItem('spb:seen') === '1'; } catch (e) { /* ignore */ }
    if (!seen && S.ui && S.ui.pill && S.ui.pill.classList.contains('ok')) toggle(true);
  }

  // Steam 是单页应用：地址变化时重建
  let lastHref = location.href;
  function watch() {
    setInterval(() => {
      if (location.href === lastHref) return;
      lastHref = location.href;
      if (appid()) setTimeout(boot, 300);
      else detach();
    }, 800);
  }

  try {
    if (typeof GM_registerMenuCommand === 'function') {
      GM_registerMenuCommand('打开其乐汉化汇总帖', () => window.open(DIGEST, '_blank'));
      GM_registerMenuCommand('重新渲染角标', () => { detach(); S.appid = null; boot(); });
      GM_registerMenuCommand('切换显示样式（角标 / 侧栏）', () => {
        setStyle((localStorage.getItem(STYLE_KEY) === 'side') ? 'pill' : 'side');
      });
    }
  } catch (e) { /* ignore */ }

  boot();
  watch();
})();
