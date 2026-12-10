// ==UserScript==
// @name         Steam 汉化补丁角标
// @downloadURL  https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/main/steam-patch-badge.user.js
// @updateURL    https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/main/steam-patch-badge.user.js
// @namespace    steam-patch-badge
// @version      4.1.2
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

  // 弹窗：琥珀色；opts.sticky 表示一直挂着（长任务用），opts.ms 自定义停留时长
  function toast(msg, opts) {
    opts = opts || {};
    try {
      if (!document.getElementById('spb-toast-style')) {
        const st = document.createElement('style');
        st.id = 'spb-toast-style';
        st.textContent = '@keyframes spb-busy{0%,100%{opacity:1}50%{opacity:.82}}';
        document.documentElement.appendChild(st);
      }
      let el = document.getElementById('spb-toast');
      if (!el) {
        el = document.createElement('div');
        el.id = 'spb-toast';
        el.style.cssText = 'position:fixed;left:50%;bottom:30px;transform:translateX(-50%);background:#2a1c07;color:#ffd27a;border:1px solid #a9741f;border-radius:10px;padding:9px 14px;font:13px/1.5 "Microsoft YaHei",sans-serif;z-index:2147483647;box-shadow:0 8px 28px rgba(0,0,0,.45),0 0 0 1px rgba(255,210,122,.08);transition:opacity .2s';
        document.body.appendChild(el);
      }
      el.textContent = msg;
      el.style.opacity = '1';
      clearTimeout(el._t);
      if (opts.sticky) {
        el.style.animation = 'spb-busy 1.4s ease-in-out infinite';
        return;
      }
      el.style.animation = 'none';
      el._t = setTimeout(() => { el.style.opacity = '0'; }, opts.ms || 2800);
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

    // 未收录：直接把游戏名和 APPID 带进反馈页，省得用户再填一遍
    const qs = '?game=' + encodeURIComponent(pageName || '') + '&appid=' + encodeURIComponent(String(id)) + '&mode=one';
    const ask = newEl('div', { class: 'empty' });
    ask.appendChild(newEl('div', { text: '这款游戏其实有汉化？' }));
    ask.appendChild(newEl('div', {}, [
      newEl('a', { href: SITE + 'community.html' + qs, target: '_blank', rel: 'noopener noreferrer', text: '提交实测反馈（已带上游戏名和 APPID）' }),
      newEl('span', { text: '　·　' }),
      newEl('a', {
        href: 'https://github.com/lanlanLZ/steam-patch-badge/issues/new?template=' + encodeURIComponent('补丁提交.yml')
          + '&title=' + encodeURIComponent('补丁：' + (pageName || id)),
        target: '_blank', rel: 'noopener noreferrer', text: '提交补丁（GitHub 模板）',
      }),
    ]));
    ui.body.appendChild(ask);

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
      GM_registerMenuCommand('复制我的实测结果', async () => {
        const all = ovAll();
        const keys = Object.keys(all);
        if (!keys.length) { toast('本地还没有实测记录：先在面板里点「实测?」标记'); return; }
        // 面板没初始化时（比如在非游戏页点菜单），先把索引读进来，才能判断哪些游戏库里根本没有
        if (!Object.keys(S.slim).length) {
          try {
            const payload = await loadSlim();
            S.meta = payload.meta || S.meta;
            S.slim = payload.slim || {};
          } catch (e) { /* 索引读不到就不做「库里有没有」判断 */ }
        }
        const byApp = {};
        keys.forEach((k) => {
          const id = k.slice(0, k.indexOf('|'));
          (byApp[id] = byApp[id] || []).push(k);
        });
        const apps = Object.keys(byApp);
        toast('正在联网核对哪些已经入库…', { sticky: true });
        // 必须强制刷新：缓存里可能是入库前的旧细节，没有 m 字段，会导致重复导出
        const items = await Promise.all(apps.map((id) => ensureDetail(id, true)
          .then((r) => ({ id, rows: (r && r.rows) || null, fresh: !!(r && r.source !== 'cache') }))
          .catch(() => ({ id, rows: null, fresh: false }))));
        const stale = items.filter((x) => !x.fresh).map((x) => x.id);
        if (stale.length) {
          toast('联网核对失败（' + stale.length + ' 个游戏没刷新到最新数据），这次不导出。换个网络再试，或去社区页手动填。', { ms: 4200 });
          return;
        }
        const rowsBy = {};
        items.forEach((x) => { rowsBy[x.id] = x.rows; });
        let pruned = 0;
        apps.forEach((id) => { pruned += pruneIngestedMarks(rowsBy[id], id); });

        const picked = {};
        let skipped = 0;
        let orphan = 0;
        const orphans = [];
        Object.keys(ovAll()).forEach((k) => {
          const id = k.slice(0, k.indexOf('|'));
          const url = k.slice(id.length + 1);
          const mine = all[k] || {};
          // 库里没有这款游戏：提交了也入不了库，先不导出，提示用户走「提交补丁」
          if (Object.keys(S.slim).length && !S.slim[id] && !rowsBy[id]) {
            orphan++;
            orphans.push(id);
            return;
          }
          const cm = communityMark(rowsBy[id], url);
          // 已经作为社区实测入库、且结论一致：不再导出
          if (cm && cmKind(cm) === markKind(mine)) { skipped++; return; }
          picked[k] = {
            dl: markKind(mine),
            checked_at: new Date(mine.ts || Date.now()).toISOString().slice(0, 10),
          };
        });
        const extra = pruned ? ('，顺手清理 ' + pruned + ' 条已入库的') : '';
        const orphanTip = orphan ? ('，跳过 ' + orphan + ' 条（游戏没收录，先去「提交补丁」）') : '';
        const n = Object.keys(picked).length;
        if (!n) {
          if (pruned) toast('已清理 ' + pruned + ' 条已入库的本地标记，没有需要再提交的', { ms: 3600 });
          else if (orphan) toast('这 ' + orphan + ' 条的游戏补丁库还没收录，没法作为实测入库；想补游戏请走「提交补丁」', { ms: 4200 });
          else toast(skipped ? '本地 ' + skipped + ' 条标记都已经入库，不用再提交' : '没有可提交的实测结果', { ms: 3600 });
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
            ? ('已复制 ' + n + ' 条' + (skipped ? '，跳过已入库 ' + skipped + ' 条' : '') + extra + orphanTip + '，粘贴到社区页即可')
            : '复制失败：浏览器拦了剪贴板，请改用社区页手动填写', { ms: 3600 });
        });
      });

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
