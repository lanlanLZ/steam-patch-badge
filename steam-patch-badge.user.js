// ==UserScript==
// @name         Steam 汉化补丁角标
// @downloadURL  https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/main/steam-patch-badge.user.js
// @updateURL    https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/main/steam-patch-badge.user.js
// @namespace    steam-patch-badge
// @version      4.0.9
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
 * 精简版：索引内嵌在本脚本里（gzip+base64），补丁详情在线读取 data/ 并缓存。
 * 数据每天更新，脚本本身不用跟着补丁库发版。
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
      pruneIngestedMarks(res.rows, id);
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
    if (m && m.dl === 'bak') {
      return reason ? '社区实测：主链接打不开，备用链接可用（' + reason + '）' : '社区实测：主链接打不开，备用链接可用';
    }
    if (m && m.dl === 'alt') {
      return reason ? '社区实测：原帖里另有可用链接（' + reason + '）' : '社区实测：原帖里另有可用链接';
    }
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
    .mark.mk-alt { color: #7dd3fc; }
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
      const cm = newEl('span', { class: 'ok', text: ' · ✓ 社区实测', title: markTitle(p.mark) });
      cm.appendChild(editMarkBtn(S.appid, p));
      const mm = myMismatch(S.appid, p);
      if (mm) cm.appendChild(mm);
      meta.appendChild(cm);
    } else if (p.mark) {
      const cm = newEl('span', {
        class: 'warn',
        text: ' · ' + ((p.mark.dl === 'alt' || p.mark.dl === 'bak') ? '↗ ' : '✗ ') + markText(p.mark),
        title: markTitle(p.mark)
      });
      cm.appendChild(editMarkBtn(S.appid, p));
      const mm = myMismatch(S.appid, p);
      if (mm) cm.appendChild(mm);
      meta.appendChild(cm);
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
      const pruned = pruneIngestedMarks(res.rows, id);
      if (pruned && id === S.appid) toast('已自动清理 ' + pruned + ' 条已入库的本地标记');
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
  // 本地标记三种：ok 可打开 / dead 打不开 / alt 打不开但原帖里有别的能用的链接
  function markKind(m) { return m ? (m.bak ? 'bak' : (m.alt ? 'alt' : (m.ok ? 'ok' : 'dead'))) : ''; }
  function cmKind(cm) { return cm && cm.dl === 'bak' ? 'bak' : (cm && cm.dl === 'alt' ? 'alt' : (cm && cm.dl === 'ok' ? 'ok' : 'dead')); }
  const SUB_KEY = 'spb:ov-sub';
  function subAll() { return gmGet(SUB_KEY, {}) || {}; }
  function subDrop(k) {
    const subs = subAll();
    if (subs[k]) { delete subs[k]; gmSet(SUB_KEY, subs); }
  }
  function ovSet(k, v) {
    const all = ovAll();
    if (v) all[k] = v; else delete all[k];
    gmSet(OV_KEY, all);
    if (!v) subDrop(k);
  }

  // 导出本地实测时，判断某条链接是否已经作为社区实测入库（data 行里的 m）
  function normUrl(u) {
    return String(u || '').trim().replace(/[?#].*$/, '').replace(/\/+$/, '').toLowerCase();
  }
  function communityMark(rows, url) {
    const n = normUrl(url);
    const list = (rows && rows.p) || [];
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (!p) continue;
      if (normUrl(p.url) === n) return p.m || null;
      const alts = p.alts || [];
      for (let j = 0; j < alts.length; j++) {
        if (normUrl(alts[j] && alts[j].u) === n) return p.m || null;
      }
    }
    return null;
  }

  // 已入库的本地标记自动清理：数据里的社区结论与本机一致时，删掉本地那条，免得以后重复提交
  function pruneIngestedMarks(rows, id) {
    const all = ovAll();
    const subs = subAll();
    let n = 0;
    Object.keys(all).forEach((k) => {
      const kId = k.slice(0, k.indexOf('|'));
      if (kId !== String(id)) return;
      const mine = all[k] || {};
      const cm = communityMark(rows, k.slice(kId.length + 1));
      if (!cm) return;
      const same = cmKind(cm) === markKind(mine);
      // 提交过纠错：数据在提交之后重新核对过，就以社区数据为准，本地标记可以清
      const sub = subs[k];
      const subAt = sub && String(sub.at || '').slice(0, 10);
      const rechecked = !!(subAt && cm.checked_at && String(cm.checked_at) >= subAt);
      if (!same && !rechecked) return;
      delete all[k];
      if (subs[k]) delete subs[k];
      n++;
    });
    if (n) { gmSet(OV_KEY, all); gmSet(SUB_KEY, subs); }
    return n;
  }

  // 「实测?」一个链接循环：未标 → 可打开 → 打不开 → 原帖里有另链 → 未标
  const CHIP = {
    ok: { cls: 'mk-ok', text: '✓ 可打开', name: '可打开' },
    dead: { cls: 'mk-bad', text: '✗ 打不开', name: '打不开' },
    bak: { cls: 'mk-alt', text: '↗ 备用可用', name: '主链接打不开，备用能打开' },
    alt: { cls: 'mk-alt', text: '↗ 原帖有另链', name: '原帖里有别的能用的链接' },
  };
  function markChip(id, p) {
    const key = ovKey(id, p);
    const mark = ovGet(key);
    const kind = markKind(mark);
    const c = CHIP[kind];
    const el = newEl('span', {
      class: 'mark ' + (c ? c.cls : 'mk-none'),
      text: c ? c.text : '实测?',
      title: c
        ? '你的标记：' + c.name + '（' + new Date(mark.ts).toLocaleDateString() + '）· 点一下切换'
        : '试过这个下载页？点一下「可打开」，再点「打不开」，有备用链接能打开的再点一下；再点「原帖里有另链」',
    });
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const cur = markKind(ovGet(key));
      const next = !cur ? { ok: 1, ts: Date.now() }
        : cur === 'ok' ? { ok: 0, ts: Date.now() }
        : cur === 'dead' ? { bak: 1, ts: Date.now() }
        : cur === 'bak' ? { alt: 1, ts: Date.now() }
        : null;
      ovSet(key, next);
      const fresh = markChip(id, p);
      el.replaceWith(fresh);
    });
    return el;
  }

  // 社区实测后面挂一个「？」：点了按相反结论重建本地标记，方便纠错
  function editMarkBtn(id, p) {
    const q = newEl('span', {
      class: 'qedit',
      text: '？',
      title: '不一致？点击修改',
      style: 'cursor:pointer;font-weight:700;margin-left:1px;color:#ffcb3d',
    });
    q.addEventListener('click', (e) => {
      e.stopPropagation();
      const m = p && p.mark;
      const wantOk = !(m && (m.dl === 'ok' || m.dl === 'bak'));
      ovSet(ovKey(id, p), { ok: wantOk ? 1 : 0, ts: Date.now() });
      const chip = markChip(id, p);
      q.replaceWith(chip);
      toast('已记下你的结论：' + (wantOk ? '可打开' : '打不开') + '（点一下可切换）。提交纠错用菜单「复制我的实测结果」');
    });
    return q;
  }

  // 本机结论和社区不一致时，在标记旁边标出来，提醒可以用「复制我的实测结果」提交纠错
  function myMismatch(id, p) {
    const mine = ovGet(ovKey(id, p));
    const cm = p && p.mark;
    if (!mine || !cm) return null;
    if (markKind(mine) === cmKind(cm)) return null;
    return newEl('span', {
      class: 'warn',
      text: '（你的结论：' + CHIP[markKind(mine)].name + '）',
      title: '和社区实测不一致。提交纠错用菜单「复制我的实测结果」',
    });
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
      const cm = newEl('span', { class: 'ok', text: '✓ 社区实测', title: markTitle(p.mark) });
      cm.appendChild(editMarkBtn(S.appid, p));
      const mm = myMismatch(S.appid, p);
      if (mm) cm.appendChild(mm);
      meta.appendChild(cm);
    } else if (p.mark) {
      meta.appendChild(newEl('span', { class: 'sep', text: '·' }));
      const cm = newEl('span', {
        class: 'warn',
        text: ((p.mark.dl === 'alt' || p.mark.dl === 'bak') ? '↗ ' : '✗ ') + markText(p.mark),
        title: markTitle(p.mark),
      });
      cm.appendChild(editMarkBtn(S.appid, p));
      const mm = myMismatch(S.appid, p);
      if (mm) cm.appendChild(mm);
      meta.appendChild(cm);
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
        const all = ovAll();
        const keys = Object.keys(all);
        if (!keys.length) { toast('本地还没有实测记录：先在面板里点「实测?」标记'); return; }
        const byApp = {};
        keys.forEach((k) => {
          const id = k.slice(0, k.indexOf('|'));
          (byApp[id] = byApp[id] || []).push(k);
        });
        const apps = Object.keys(byApp);
        toast('正在联网核对哪些已经入库…');
        // 必须强制刷新：缓存里可能是入库前的旧细节，没有 m 字段，会导致重复导出
        Promise.all(apps.map((id) => ensureDetail(id, true)
          .then((r) => [id, (r && r.rows) || null])
          .catch(() => [id, null])))
          .then((pairs) => {
            const rowsBy = {};
            pairs.forEach((x) => { rowsBy[x[0]] = x[1]; });
            let pruned = 0;
            apps.forEach((id) => { pruned += pruneIngestedMarks(rowsBy[id], id); });
            const picked = {};
            let skipped = 0;
            Object.keys(ovAll()).forEach((k) => {
              const id = k.slice(0, k.indexOf('|'));
              const url = k.slice(id.length + 1);
              const mine = all[k] || {};
              const cm = communityMark(rowsBy[id], url);
              // 已经作为社区实测入库、且结论一致：不再导出
              if (cm && cmKind(cm) === markKind(mine)) { skipped++; return; }
              picked[k] = {
                dl: markKind(mine),
                checked_at: new Date(mine.ts || Date.now()).toISOString().slice(0, 10),
              };
            });
            const extra = pruned ? ('，顺手清理 ' + pruned + ' 条已入库的') : '';
            const n = Object.keys(picked).length;
            if (!n) {
              if (pruned) toast('已清理 ' + pruned + ' 条已入库的本地标记，没有需要再提交的');
              else toast(skipped ? '本地 ' + skipped + ' 条标记都已经入库，不用再提交' : '没有可提交的实测结果');
              return;
            }
            const txt = JSON.stringify({ v: 1, at: new Date().toISOString(), marks: picked }, null, 1);
            copyText(txt).then((ok) => {
              if (ok) {
                const subs = subAll();
                const at = new Date().toISOString();
                Object.keys(picked).forEach((k) => { subs[k] = { at: at, dl: picked[k].dl }; });
                gmSet(SUB_KEY, subs);
              }
              toast(ok
                ? ('已复制 ' + n + ' 条' + (skipped ? '，跳过已入库 ' + skipped + ' 条' : '') + extra + '，粘贴到社区页即可')
                : '复制失败：浏览器拦了剪贴板，请改用社区页手动填写');
            });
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
