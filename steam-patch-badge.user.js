// ==UserScript==
// @name         Steam 汉化补丁角标
// @downloadURL  https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/main/steam-patch-badge.user.js
// @updateURL    https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/main/steam-patch-badge.user.js
// @namespace    steam-patch-badge
// @version      4.0.8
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
        text: ' · ' + (p.mark.dl === 'alt' ? '↗ ' : '✗ ') + markText(p.mark),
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
  function markKind(m) { return m ? (m.alt ? 'alt' : (m.ok ? 'ok' : 'dead')) : ''; }
  function cmKind(cm) { return cm && cm.dl === 'alt' ? 'alt' : (cm && cm.dl === 'ok' ? 'ok' : 'dead'); }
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
        : '试过这个下载页？点一下「可打开」，再点「打不开」，再点「原帖里有另链」',
    });
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const cur = markKind(ovGet(key));
      const next = !cur ? { ok: 1, ts: Date.now() }
        : cur === 'ok' ? { ok: 0, ts: Date.now() }
        : cur === 'dead' ? { alt: 1, ts: Date.now() }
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
      const wantOk = !(m && m.dl === 'ok');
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
        text: (p.mark.dl === 'alt' ? '↗ ' : '✗ ') + markText(p.mark),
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
