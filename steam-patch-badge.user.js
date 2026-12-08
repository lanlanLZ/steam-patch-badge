// ==UserScript==
// @name         Steam 汉化补丁角标
// @downloadURL  https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/main/steam-patch-badge.user.js
// @updateURL    https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/main/steam-patch-badge.user.js
// @namespace    steam-patch-badge
// @version      2.2.2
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
    + 'ViQa6uprlC4NzB7QD5W/KN0wZT0tuSFQ02IqtWYmDWB6oAt3oYnZqMH/9LQ0MjsOcOzbsklVaTL1DkmRoOKdf04vmaJq1vPnsKzS'
    + 'm8JRRhEtwGgfgL5dqQPJUXWnKmumKbND5lsPYgsoUk0p5PKNM39mHbykdvIC/LTPj8kyHi/nYBDGl17PF7P+h/gPSqMha6HQJs7q'
    + 'xSrOa3MHjnyxf9vr4fOJw7mUB3UEFAv7/Utn/9C1AOC/GCfnN3lgLmiZnHqWLDzP6feeobfRL6lCzZEpc3VpULw4u2wxqN3kPgf8'
    + 'nL14dtWaGQMTDYgACPFuY3XNrZp4a021TIE+H//KStyqNAyuIm1nMkCxZPLQOruSusb4+a/Vkt2gXMIJrkIabDW68Cw98ebAGQ4Y'
    + 'Ve3Gkw7TyKba0wpTHw3TG1AQYvwx9EuxL2Ny8hbojaCIpmHexblr+8W2PX+OVub5NJg9zE1T8hV+X4yLhdw0cofLVXJ0RK5OyAYc'
    + 'hGfW6po0N7+P8fREK7WqHyZx5u5Afu6tKFys4K5OX4K5gkz48NTqe870F5ez+kB+sC+oyj4Ak98wk+3SUFF/+P/O1+eXH4oJiYMv'
    + 'ZKQhHV5/jLOowukeHHE7/xYtkaVlWChh+yrVPSmQzD0ya/MFfFwufs0aPOkJvbgxUg1nOiXLdl/Azx0r5GLL+bRYyHM3DVn09GPo'
    + 'xL10X7+lXHpLiCs9NV2SS0du56fa7r8AHdVaOoD3WCsHzsyVPXImvS3GmWIcmXVL820wGrPtRoepSrsQ9HEiA2kMfwoXq87BsTcG'
    + '10V+0kwdhJHi9H4GlkBebCnk2a79EgTqLDmbsUdy0oB+PjtuiltzW0CT8BMdTXNb9tB8cWPCW7dgkB+GFlClehQwcBqNjNwsLOT+'
    + '1cLZIOp81xdyM7d3yfgAjP/7xbPC6TBowK5R6OMGXNNjZLZmu/RoKMDJ73yanC5brw6ARmrVdi1dQhjBCB+BXK2h5XTyroTCgxG+'
    + '7Y237yp17ZIW7eMesISRBLozgTHVaqahUZOdngT0EChoSLqvinLFlJqjWgeo6di5MttVVmlI3YQTHVbCmluxjvrBIlfqquItdxNy'
    + 'L660tGppkB3AMNqkuYXKuapsnZ5auUlqNC2AzWC9mgUFD/S9Qn5HKb64sia2nOtFMvYK1ubnu2W368qaav+kVGe1pNJggOqO+ifM'
    + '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'
    + 'YrbmAQA=';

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
