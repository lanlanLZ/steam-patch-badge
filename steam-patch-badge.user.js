// ==UserScript==
// @name         Steam 汉化补丁角标
// @downloadURL  https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/main/steam-patch-badge.user.js
// @updateURL    https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/main/steam-patch-badge.user.js
// @namespace    steam-patch-badge
// @version      4.0.2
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
   * 只含「appid -> [游戏名, 补丁数, R18 数]」，由 生成脚本.py --slim 写入。
   * 补丁名、链接这些详情在线读取（GitHub Pages 优先），带本地缓存，断网时角标和数量仍然可用。
   */
  const INDEX_B64 = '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';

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

  // 复制到剪贴板：篡改猴菜单回调里没有页面焦点，navigator.clipboard 常被拒，
  // 所以优先用 GM_setClipboard，再退到 execCommand，并如实返回成败
  function copyText(txt) {
    return new Promise((resolve) => {
      try {
        if (typeof GM_setClipboard === 'function') { GM_setClipboard(txt, 'text'); resolve(true); return; }
      } catch (e) { /* 继续后退 */ }
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(() => resolve(true), () => resolve(execCopy(txt)));
          return;
        }
      } catch (e) { /* 继续后退 */ }
      resolve(execCopy(txt));
    });
  }
  function execCopy(txt) {
    try {
      const ta = document.createElement('textarea');
      ta.value = txt;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;';
      document.body.appendChild(ta);
      ta.select(); ta.setSelectionRange(0, ta.value.length);
      const ok = document.execCommand('copy');
      ta.remove();
      return !!ok;
    } catch (e) { return false; }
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
      (p.alts || []).map((a) => a.u),
      p.m || null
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
      alt: (p[7] || []).filter((u) => /^https?:\/\//i.test(u)),
      mark: p[8] || null
    }));
  }

  // 社区实测标记（data 里的 m 字段）。压缩成「能打开」一个 bit 会把「打不开」丢掉，
  // 所以原始标记随行带下来，下面两处渲染分别用社区结论和作者实测。
  function markText(m) {
    const reason = String((m && m.reason) || '').trim();
    const why = reason.replace(/^(打不开|装不上)[：:]\s*/, '');
    return why ? '社区实测：打不开（' + why + '）' : '社区实测：打不开';
  }

  function markTitle(m) {
    const parts = [];
    if (m && m.reason) parts.push(m.reason);
    if (m && m.checked_at) parts.push('实测于 ' + m.checked_at);
    parts.push('来自 GitHub issue 的社区反馈，不是作者实测');
    return parts.join(' · ');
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
    } else if (p.mark) {
      meta.appendChild(newEl('span', {
        class: 'warn',
        text: ' · ✗ ' + markText(p.mark),
        title: markTitle(p.mark)
      }));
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
    } else if (p.mark) {
      meta.appendChild(newEl('span', { class: 'sep', text: '·' }));
      meta.appendChild(newEl('span', {
        class: 'warn',
        text: '✗ ' + markText(p.mark),
        title: markTitle(p.mark),
      }));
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
      const needPage = (fn) => () => {
        if (!appid()) { toast('先打开一个 Steam 游戏页再用这个功能'); return; }
        try { fn(); } catch (e) { toast('操作失败：' + (e && e.message || e)); }
      };

      GM_registerMenuCommand('提交实测反馈（打开社区页）', () => window.open(SITE + 'community.html', '_blank'));
      GM_registerMenuCommand('复制我的实测结果', () => {
        const all = ovAll(); const n = Object.keys(all).length;
        if (!n) { toast('本地还没有实测记录：先在面板里点「实测?」标记'); return; }
        const exportMarks = {};
        Object.keys(all).forEach((k) => {
          const m = all[k] || {};
          exportMarks[k] = {
            dl: m.ok ? 'ok' : 'dead',
            checked_at: new Date(m.ts || Date.now()).toISOString().slice(0, 10),
          };
        });
        const txt = JSON.stringify({ v: 1, at: new Date().toISOString(), marks: exportMarks }, null, 1);
        copyText(txt).then((ok) => {
          toast(ok ? ('已复制 ' + n + ' 条实测结果，粘贴到社区页即可') : '复制失败：浏览器拦了剪贴板，请改用社区页手动填写');
        });
      });
      GM_registerMenuCommand('打开其乐汉化汇总帖', () => window.open(DIGEST, '_blank'));
      GM_registerMenuCommand('重新渲染角标', needPage(() => {
        detach(); S.appid = null; boot(); toast('已重新渲染');
      }));
      GM_registerMenuCommand('切换显示样式（角标 / 侧栏）', needPage(() => {
        const next = (S.style === 'side') ? 'pill' : 'side';
        setStyle(next); toast(next === 'side' ? '已切换到侧栏样式' : '已切换到角标样式');
      }));
      GM_registerMenuCommand('刷新补丁数据', needPage(() => {
        try { gmSet(CACHE_INDEX, null); } catch (e) {}
        S.games = {}; S.src = null;
        refreshIndex().then((rec) => {
          if (rec && rec.data && rec.data.meta) S.meta = Object.assign({}, S.meta, rec.data.meta);
          render(); toast('已刷新补丁数据');
        }).catch(() => toast('刷新失败：网络或数据源不可用'));
        if (S.appid) ensureDetailFlow(S.appid, true);
      }));
      GM_registerMenuCommand('清除数据缓存', needPage(() => {
        try {
          for (let i = 0; i < 256; i++) gmSet('spb:d:b' + i, null);
          gmSet(CACHE_INDEX, null); gmSet(CACHE_META, null);
        } catch (e) {}
        S.games = {}; S.src = null; render();
        toast('已清除缓存，下拉详情会重新读取');
      }));
    }
  } catch (e) { /* ignore */ }

  boot();
  watch();
})();
