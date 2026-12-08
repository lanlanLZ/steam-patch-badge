// ==UserScript==
// @name         Steam 汉化补丁角标
// @downloadURL  https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/main/steam-patch-badge.user.js
// @updateURL    https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/main/steam-patch-badge.user.js
// @namespace    steam-patch-badge
// @version      2.2.1
// @description  在 Steam 商店页显示这款游戏有没有汉化补丁、去哪下载；索引内嵌，补丁详情在线读取（可缓存、可手动刷新），数据来自 SteamPatchLibrary
// @description:en  Show whether a Steam game has a Chinese translation patch, with download links. Compact index bundled; patch details fetched online with cache.
// @author       L.Z.
// @license      MIT
// @match        https://store.steampowered.com/app/*
// @match        https://store.steampowered.com/*/app/*
// @match        https://steamcommunity.com/app/*
// @run-at       document-idle
// @grant        GM_setClipboard
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @connect      lanlanLZ.github.io
// @connect      raw.githubusercontent.com
// @connect      cdn.jsdelivr.net
// @connect      ghproxy.net
// @grant        GM_registerMenuCommand
// @noframes
// ==/UserScript==

/*
 * 数据直接打包在本脚本里（gzip+base64），不联网、不读本地文件、不需要任何本地服务。
 * 补丁库更新后，双击「生成脚本.bat」重新生成一份本脚本，把新内容粘回油猴即可。
 */
(function () {
  'use strict';

  /* =========================== 内嵌精简索引 ===========================
   * 只含「appid -> [游戏名, 补丁数, R18 数]」，由 生成脚本.py --v4 写入。
   * 补丁名、链接这些详情在线读取（GitHub Pages 优先），带本地缓存，断网时角标和数量仍然可用。
   */
  const INDEX_B64 = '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'
    + 'kLbmAQA=';

  // 数据源：按顺序尝试，第一个成功就用（单个源 6 秒超时）
  const DATA_SOURCES = [
    { name: 'Pages', base: 'https://lanlanLZ.github.io/steam-patch-badge/data/' },
    { name: 'raw', base: 'https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/main/data/' },
    { name: 'jsDelivr', base: 'https://cdn.jsdelivr.net/gh/lanlanLZ/steam-patch-badge@main/data/' }
  ];
  const CACHE_INDEX = 'spb:d:index';
  const CACHE_META = 'spb:d:meta';
  const DETAIL_TTL = 7 * 864e5;   // 详情缓存 7 天
  const INDEX_TTL = 864e5;        // 索引 1 天

  /* =========================== 常量 =========================== */
  const DIGEST = 'https://keylol.com/t675265-1-1';
  const SITE = 'https://lanlanLZ.github.io/steam-patch-badge/';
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
    slim: {}, src: null, loading: null,
    meta: null,
    games: {},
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

  function toast(msg) {
    try {
      let el = document.getElementById('spb-toast');
      if (!el) {
        el = document.createElement('div');
        el.id = 'spb-toast';
        el.style.cssText = 'position:fixed;left:50%;bottom:30px;transform:translateX(-50%);background:#16324e;color:#dbe6f3;border:1px solid #2b4a6b;border-radius:10px;padding:9px 14px;font:13px/1.5 "Microsoft YaHei",sans-serif;z-index:2147483647;box-shadow:0 8px 28px rgba(0,0,0,.45);transition:opacity .2s';
        document.body.appendChild(el);
      }
      el.textContent = msg;
      el.style.opacity = '1';
      clearTimeout(el._t);
      el._t = setTimeout(() => { el.style.opacity = '0'; }, 2400);
      S.toast = toast;
    } catch (e) { /* ignore */ }
  }

  function gmGet(k, def) {
    try { return typeof GM_getValue === 'function' ? GM_getValue(k, def) : JSON.parse(localStorage.getItem(k) || 'null') ?? def; }
    catch (e) { return def; }
  }
  function gmSet(k, v) {
    try { if (typeof GM_setValue === 'function') GM_setValue(k, v); else localStorage.setItem(k, JSON.stringify(v)); }
    catch (e) { /* 配额满了就放弃缓存 */ }
  }

  async function loadSlim() {
    if (!INDEX_B64 || INDEX_B64.length < 100) return { meta: {}, slim: {} };
    let text;
    const bytes = b64ToBytes(INDEX_B64);
    if (typeof DecompressionStream === 'function') {
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      text = await new Response(stream).text();
    } else {
      text = decodeURIComponent(escape(atob(INDEX_B64)));
    }
    const payload = JSON.parse(text);
    return { meta: payload.meta || {}, slim: payload.games || {} };
  }

  function httpGet(url, timeout) {
    return new Promise((resolve, reject) => {
      if (typeof GM_xmlhttpRequest === 'function') {
        GM_xmlhttpRequest({
          method: 'GET', url, timeout: timeout || 6000,
          headers: { 'Accept': 'application/json' },
          onload: (r) => (r.status >= 200 && r.status < 300 ? resolve(r.responseText) : reject(new Error('HTTP ' + r.status))),
          onerror: () => reject(new Error('network')),
          ontimeout: () => reject(new Error('timeout'))
        });
        return;
      }
      const ctl = typeof AbortController === 'function' ? new AbortController() : null;
      const timer = setTimeout(() => ctl && ctl.abort(), timeout || 6000);
      fetch(url, { signal: ctl ? ctl.signal : undefined })
        .then((r) => (r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status))))
        .then((t) => { clearTimeout(timer); resolve(t); })
        .catch((e) => { clearTimeout(timer); reject(e); });
    });
  }

  // 依次尝试各数据源，返回 { text, source }
  async function fetchAny(path) {
    let lastErr = null;
    for (const src of DATA_SOURCES) {
      try {
        const text = await httpGet(src.base + path);
        return { text, source: src.name };
      } catch (e) { lastErr = e; }
    }
    throw lastErr || new Error('no source');
  }

  // 拉索引（带 1 天缓存），失败返回 null，不阻塞首屏
  async function refreshIndex() {
    const cached = gmGet(CACHE_INDEX, null);
    if (cached && Date.now() - cached.ts < INDEX_TTL) return cached;
    try {
      const { text, source } = await fetchAny('index.json');
      const data = JSON.parse(text);
      const rec = { ts: Date.now(), source, data };
      gmSet(CACHE_INDEX, rec);
      return rec;
    } catch (e) { return cached || null; }
  }

  // 拉单游戏详情（按桶缓存 7 天）
  function bucketOf(appid) { return String(Number(appid) % 256); }

  async function ensureDetail(id, force) {
    const key = 'spb:d:b' + bucketOf(id);
    const cached = gmGet(key, null);
    if (!force && cached && cached.rows && cached.rows[id] && Date.now() - cached.ts < DETAIL_TTL) {
      bgRefreshDetail(id);
      return { rows: cached.rows[id], source: 'cache', ts: cached.ts };
    }
    try {
      const { text, source } = await fetchAny('g/' + bucketOf(id) + '.json');
      const data = JSON.parse(text);
      const merged = Object.assign({}, (cached && cached.rows) || {}, data);
      gmSet(key, { ts: Date.now(), rows: merged });
      return { rows: merged[id] || null, source, ts: Date.now() };
    } catch (e) {
      if (cached && cached.rows && cached.rows[id]) return { rows: cached.rows[id], source: 'cache', ts: cached.ts };
      throw e;
    }
  }

  // 命中缓存时，后台再拉一次同一桶，把「缓存」换成真实源
  function bgRefreshDetail(id) {
    S._bg = S._bg || {};
    const k = bucketOf(id);
    if (S._bg[k]) return;
    S._bg[k] = true;
    ensureDetail(id, true).then((res) => {
      if (!res || !res.rows) return;
      const name = (S.games[id] && S.games[id].n) || (S.slim[id] && S.slim[id][0]) || `APPID ${id}`;
      S.games[id] = { n: name, p: toRows(res.rows) };
      S.src = res.source;
      S.srcTs = res.ts;
      if (id === S.appid && S.ready) render();
    }).catch(() => {}).then(() => { S._bg[k] = false; });
  }

  function srcLabel(v) {
    const k = String(v || '').toLowerCase();
    if (k === 'pages') return 'Pages';
    if (k === 'jsdelivr') return 'jsDelivr';
    if (k === 'cache') return '缓存';
    return v || '';
  }

  // 在线数据行 -> 脚本内部的行格式（与离线版一致，渲染代码不用改）
  function toRows(detail) {
    if (!detail || !detail.p) return [];
    return detail.p.map((p) => [
      p.t || '汉化补丁',
      p.c || 'language',
      p.y || 'archive',
      p.u || '',
      p.v || '',
      (p.vf ? 1 : 0) | (p.m && p.m.dl === 'ok' ? 2 : 0) | (p.px ? 4 : 0),
      p.d || '',
      (p.alts || []).map((a) => a.u)
    ]);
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
      communityOk: !!(p[5] & 2),
      needsProxy: !!(p[5] & 4),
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
    .mark { cursor: pointer; border-bottom: 1px dashed currentColor; }
    .mark.mk-none { color: #e6a860; }
    .mark.mk-ok { color: #4ade80; }
    .mark.mk-bad { color: #f87171; }
    .ok { color: #4ade80; }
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
    if (p.verified) {
      meta.appendChild(newEl('span', { class: 'ok', text: ' · ✓ 作者实测' }));
    } else if (p.communityOk) {
      meta.appendChild(newEl('span', { class: 'ok', text: ' · ✓ 社区实测' }));
    } else {
      meta.appendChild(newEl('span', {
        class: 'warn',
        text: ' · 未实测',
        title: '作者和社区都还没实测过这条，链接能不能用要自己试'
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
    return `数据 ${m.upstream || m.manager || '—'}${m.rev ? ' · r' + m.rev : ''}${S.src ? ' · ' + srcLabel(S.src) : ''}`;
  }

  // 悬停才显示的详细版：多给一个校验码，方便对「是不是真更新了」
  function dataDetail() {
    const m = S.meta || {};
    const parts = [`数据 ${m.upstream || m.manager || '—'}`];
    if (m.rev) parts.push('r' + m.rev);
    if (S.src) parts.push(srcLabel(S.src));
    if (m.built) parts.push(String(m.built).slice(0, 10));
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
    const pageName = pageTitle();
    const slimEntry = S.slim[id];
    const entry = S.games[id];

    if (!entry && !slimEntry) {
      if (S.ui && S.ui.mode === 'side') { paintSide(pageName || `APPID ${id}`, [], []); return; }
      setPill('none', '补丁 · 未收录');
      setChip('未收录', 'none');
      toggleR18Tag(false);
      renderEmpty(id, pageName);
      return;
    }

    const name = (entry && entry.n) || (slimEntry && slimEntry[0]) || pageName || `APPID ${id}`;
    const total = slimEntry ? slimEntry[1] : (entry ? entry.p.length : 0);
    const hasR18 = slimEntry ? slimEntry[2] > 0 : false;

    if (!entry) {
      // 只有索引：先给数量和占位，详情异步补上
      if (S.ui && S.ui.mode === 'side') { paintLoading(name, total, hasR18, 'side'); }
      else if (!S.ui) { /* build 前不画 */ }
      else { paintLoading(name, total, hasR18, 'pill'); }
      ensureDetailFlow(id);
      return;
    }

    const list = normPatches(entry.p);
    const lang = list.filter((p) => p.cat !== 'r18');
    const r18 = list.filter((p) => p.cat === 'r18');

    if (S.ui && S.ui.mode === 'side') { paintSide(name, lang, r18); return; }
    if (!S.ui) return;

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
    renderFound(id, name, lang, r18);
  }

  // 详情未到时画占位
  function paintLoading(name, total, hasR18, mode) {
    if (mode === 'side') {
      const ui = S.ui;
      if (!ui || ui.mode !== 'side') return;
      ui.chip.textContent = `${total} 条补丁`;
      ui.chip.className = 'chip';
      toggleR18Tag(hasR18);
      clear(ui.body);
      ui.body.appendChild(newEl('div', { class: 'empty', text: `《${name}》共 ${total} 条补丁，正在读取详情…` }));
      clear(ui.foot);
      const r1 = newEl('div', { class: 'ft' });
      r1.appendChild(newEl('span', { class: 'src', text: dataLines(), title: dataDetail() }));
      r1.appendChild(newEl('span', { class: 'sp' }));
      const btn = newEl('button', { class: 'ftswitch', text: '刷新', title: '重新读取详情' });
      btn.addEventListener('click', (e) => { e.stopPropagation(); S.games[S.appid] = null; ensureDetailFlow(S.appid, true); });
      r1.appendChild(btn);
      ui.foot.appendChild(r1);
      applySideState();
      return;
    }
    setPill('ok', `补丁 ${total}`);
    setChip(`${total} 条补丁`);
    toggleR18Tag(hasR18);
    const ui = S.ui;
    clear(ui.body);
    ui.body.appendChild(newEl('div', { class: 'sub', text: `《${name}》共 ${total} 条补丁，正在读取详情…` }));
    renderFoot();
  }

  function ensureDetailFlow(id, force) {
    if (!id) return;
    if (S.loading && S.loading[id] && !force) return;
    S.loading = S.loading || {};
    S.loading[id] = true;
    ensureDetail(id).then((res) => {
      S.loading[id] = false;
      if (!res || !res.rows) {
        S.detailMiss = S.detailMiss || {}; S.detailMiss[id] = true;
        return;
      }
      const name = (S.games[id] && S.games[id].n) || (S.slim[id] && S.slim[id][0]) || pageTitle() || `APPID ${id}`;
      S.games[id] = { n: name, p: toRows(res.rows) };
      S.src = res.source;
      S.srcTs = res.ts;
      if (id === S.appid && S.ready) render();
    }).catch((e) => {
      S.loading[id] = false;
      S.games[id] = { n: ((S.slim[id] && S.slim[id][0]) || pageTitle() || ('APPID ' + id)), p: [], _err: String(e) };
      if (id === S.appid && S.ready) render();
    });
  }


  const OV_KEY = 'spb:ov';
  function ovAll() { return gmGet(OV_KEY, {}) || {}; }
  function ovKey(appid, p) { return String(appid || '') + '|' + String(p.url || ''); }
  function ovGet(k) { return ovAll()[k] || null; }
  function ovSet(k, v) {
    const all = ovAll();
    if (v) all[k] = v; else delete all[k];
    gmSet(OV_KEY, all);
  }

  // 「实测?」一个链接循环：未标 → 可打开 → 打不开 → 未标
  function markChip(id, p) {
    const key = ovKey(id, p);
    const mark = ovGet(key);
    const el = newEl('span', {
      class: 'mark ' + (mark ? (mark.ok ? 'mk-ok' : 'mk-bad') : 'mk-none'),
      text: mark ? (mark.ok ? '✓ 可打开' : '✗ 打不开') : '实测?',
      title: mark
        ? '你的标记：' + (mark.ok ? '可打开' : '打不开') + '（' + new Date(mark.ts).toLocaleDateString() + '）· 点一下切换'
        : '试过这个下载页？点一下标记「可打开」，再点一下标「打不开」',
    });
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const cur = ovGet(key);
      const next = !cur ? { ok: 1, ts: Date.now() } : (cur.ok ? { ok: 0, ts: Date.now() } : null);
      ovSet(key, next);
      const fresh = markChip(id, p);
      el.replaceWith(fresh);
    });
    return el;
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
    if (p.verified) {
      meta.appendChild(newEl('span', { class: 'sep', text: '·' }));
      meta.appendChild(newEl('span', { class: 'ok', text: '✓ 作者实测' }));
    } else if (p.communityOk) {
      meta.appendChild(newEl('span', { class: 'sep', text: '·' }));
      meta.appendChild(newEl('span', { class: 'ok', text: '✓ 社区实测' }));
    } else {
      meta.appendChild(newEl('span', { class: 'sep', text: '·' }));
      meta.appendChild(markChip(S.appid, p));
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
      for (const key in S.slim) {
        const g = S.slim[key] || [];
        if (String(g[0] || '').toLowerCase().includes(q)) {
          found.push({ id: key, name: g[0] || key, count: Number(g[1]) || 0 });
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
    const rf = newEl('button', { class: 'ftswitch', text: '刷新', title: '重新读取补丁详情' });
    rf.addEventListener('click', (e) => { e.stopPropagation(); S.games[S.appid] = null; ensureDetailFlow(S.appid, true); });
    row.appendChild(rf);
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

    let payload = { meta: {}, slim: {} };
    try {
      payload = await loadSlim();
    } catch (e) {
      console.warn('[汉化角标] 索引解析失败', e);
    }
    S.meta = payload.meta || {};
    S.slim = payload.slim || {};
    if (!Object.keys(S.slim).length) return; // 没有索引就不打扰

    S.ready = true;
    build();
    render();

    // 后台更新一次 meta（不阻塞首屏）
    refreshIndex().then((rec) => {
      if (rec && rec.data && rec.data.meta) { S.meta = Object.assign({}, S.meta, rec.data.meta); S.src = rec.source; if (S.ready) render(); }
    }).catch(() => {});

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
      GM_registerMenuCommand('提交实测反馈（打开社区页）', () => window.open(SITE + 'community.html', '_blank'));
      GM_registerMenuCommand('复制我的实测结果', () => {
        const all = ovAll(); const n = Object.keys(all).length;
        const txt = JSON.stringify({ v: 1, at: new Date().toISOString(), marks: all }, null, 1);
        const done = () => toast('已复制 ' + n + ' 条实测结果，粘贴到社区页即可');
        try { navigator.clipboard.writeText(txt).then(done, done); } catch (e) { done(); }
      });
      GM_registerMenuCommand('打开其乐汉化汇总帖', () => window.open(DIGEST, '_blank'));
      GM_registerMenuCommand('重新渲染角标', () => { detach(); S.appid = null; boot(); });
      GM_registerMenuCommand('切换显示样式（角标 / 侧栏）', () => {
        setStyle((localStorage.getItem(STYLE_KEY) === 'side') ? 'pill' : 'side');
      });
      GM_registerMenuCommand('刷新补丁数据', () => {
        try { gmSet(CACHE_INDEX, null); } catch (e) {}
        S.games = {}; S.src = null;
        refreshIndex().then((rec) => { if (rec && rec.data && rec.data.meta) S.meta = Object.assign({}, S.meta, rec.data.meta); render(); });
        if (S.appid) ensureDetailFlow(S.appid, true);
      });
      GM_registerMenuCommand('清除数据缓存', () => {
        try {
          for (let i = 0; i < 256; i++) gmSet('spb:d:b' + i, null);
          gmSet(CACHE_INDEX, null); gmSet(CACHE_META, null);
        } catch (e) {}
        S.games = {}; S.src = null; render();
      });
    }
  } catch (e) { /* ignore */ }

  boot();
  watch();
})();
