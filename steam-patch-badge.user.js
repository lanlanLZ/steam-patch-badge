// ==UserScript==
// @name         Steam 汉化补丁角标
// @downloadURL  https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/main/steam-patch-badge.user.js
// @updateURL    https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/main/steam-patch-badge.user.js
// @namespace    steam-patch-badge
// @version      4.1.4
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
        const t0 = Date.now();
        const tick = setInterval(() => {
          const el = document.getElementById('spb-toast');
          if (el) el.textContent = '正在联网核对哪些已经入库…（' + Math.round((Date.now() - t0) / 1000) + ' 秒）';
        }, 1000);
        const stopTick = () => clearInterval(tick);
        const show = (msg, ms) => { stopTick(); toast(msg, { ms: ms || 3600 }); };

        try {
          // 必须强制刷新：缓存里可能是入库前的旧细节，没有 m 字段，会导致重复导出
          // 20 秒上限：网络卡住时不至于让弹窗一直挂着
          const items = await Promise.race([
            Promise.all(apps.map((id) => ensureDetail(id, true)
              .then((r) => ({ id, rows: (r && r.rows) || null, fresh: !!(r && r.source !== 'cache') }))
              .catch(() => ({ id, rows: null, fresh: false })))),
            new Promise((_, rej) => setTimeout(() => rej(new Error('deadline')), 20000)),
          ]);
          const stale = items.filter((x) => !x.fresh).map((x) => x.id);
          if (stale.length) {
            show('联网核对失败（' + stale.length + ' 个游戏没刷新到最新数据），这次不导出。换个网络再试，或去社区页手动填。', 4200);
            return;
          }
          const rowsBy = {};
          items.forEach((x) => { rowsBy[x.id] = x.rows; });
          let pruned = 0;
          apps.forEach((id) => { pruned += pruneIngestedMarks(rowsBy[id], id); });

          const picked = {};
          let skipped = 0;
          let orphan = 0;
          Object.keys(ovAll()).forEach((k) => {
            const id = k.slice(0, k.indexOf('|'));
            const url = k.slice(id.length + 1);
            const mine = all[k] || {};
            // 库里没有这款游戏：提交了也入不了库，先不导出，提示用户走「提交补丁」
            if (Object.keys(S.slim).length && !S.slim[id] && !rowsBy[id]) {
              orphan++;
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
            if (pruned) show('已清理 ' + pruned + ' 条已入库的本地标记，没有需要再提交的');
            else if (orphan) show('这 ' + orphan + ' 条的游戏补丁库还没收录，没法作为实测入库；想补游戏请走「提交补丁」', 4200);
            else show(skipped ? '本地 ' + skipped + ' 条标记都已经入库，不用再提交' : '没有可提交的实测结果');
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
            show(ok
              ? ('已复制 ' + n + ' 条' + (skipped ? '，跳过已入库 ' + skipped + ' 条' : '') + extra + orphanTip + '，粘贴到社区页即可')
              : '复制失败：浏览器拦了剪贴板，请改用社区页手动填写', 3600);
          });
        } catch (e) {
          show(e && e.message === 'deadline'
            ? '联网核对超时（20 秒没有结果），这次没导出；网络恢复后再点一次'
            : ('核对失败：' + (e && e.message || e)), 4200);
        } finally {
          stopTick();
        }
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
