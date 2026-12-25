// ==UserScript==
// @name         Steam 汉化补丁角标
// @downloadURL  https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/main/steam-patch-badge.user.js
// @updateURL    https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/main/steam-patch-badge.user.js
// @namespace    steam-patch-badge
// @version      4.5.0
// @description  在 Steam 商店页显示这款游戏有没有汉化补丁、去哪下载；索引内嵌，补丁详情在线读取（可缓存、可手动刷新），数据来自 SteamPatchLibrary
// @description:en  Show whether a Steam game has a Chinese translation patch, with download links. Compact index bundled; patch details fetched online with cache.
// @author       L.Z.
// @homepageURL  https://github.com/lanlanLZ/steam-patch-badge
// @supportURL   https://github.com/lanlanLZ/steam-patch-badge/issues
// @license      MIT
// @icon         https://lanlanLZ.github.io/steam-patch-badge/docs/logo/icon-128.png
// @match        https://store.steampowered.com/*
// @match        https://steamcommunity.com/app/*
// @run-at       document-idle
// @grant        GM_setClipboard
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @connect      lanlanLZ.github.io
// @connect      raw.githubusercontent.com
// @connect      cdn.jsdelivr.net
// @grant        GM_registerMenuCommand
// @noframes
// ==/UserScript==

/*
 * 精简版：索引内嵌在本脚本里（gzip+base64），补丁详情在线读取 data/ 并缓存。
 * 数据每天更新，脚本本身不用跟着补丁库发版。
 */
(function () {
  const LOGO_B64 = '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';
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
  const STYLE_KEY = 'spb:style';
  const MARK_KEY = 'spb:markStyle';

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
  S.markStyle = loadMarkStyle();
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

  // 把线上 index.json（顶层 rev/counts，games 为 {n,c,r} 对象）和
  // 内嵌 slim（meta + games 为 [n,c,r,other] 数组）统一成内部形状。
  // 线上索引没有 other 分类计数，占位为 0；详情加载后会按实际补丁列表重算。
  function normalizeIndexData(data) {
    const d = (data && typeof data === 'object') ? data : {};
    const meta = Object.assign({}, (d.meta && typeof d.meta === 'object') ? d.meta : {});
    ['upstream', 'built', 'rev', 'schema'].forEach((k) => {
      if (d[k] !== undefined) meta[k] = d[k];
    });
    const counts = (d.counts && typeof d.counts === 'object') ? d.counts : null;
    if (counts) {
      if (counts.games !== undefined) meta.games = counts.games;
      if (counts.patches !== undefined) meta.patches = counts.patches;
    }
    const slim = {};
    const games = (d.games && typeof d.games === 'object') ? d.games : {};
    Object.keys(games).forEach((k) => {
      const v = games[k];
      if (Array.isArray(v)) {
        if (v.length >= 2) slim[k] = [String(v[0] || ''), Number(v[1]) || 0, Number(v[2]) || 0, Number(v[3]) || 0];
      } else if (v && typeof v === 'object') {
        slim[k] = [String(v.n || ''), Number(v.c) || 0, Number(v.r) || 0, Number(v.o) || 0];
      }
    });
    return { meta, slim };
  }

  async function loadSlim() {
    if (!INDEX_B64 || INDEX_B64.length < 100) return { meta: {}, slim: {} };
    let text;
    const bytes = b64ToBytes(INDEX_B64);
    if (typeof DecompressionStream === 'function') {
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      text = await new Response(stream).text();
    } else {
      // 旧浏览器没有 DecompressionStream：不能解压 gzip 内嵌索引，改为读取在线 index.json
      const rec = await refreshIndex(false);
      return normalizeIndexData(rec && rec.data);
    }
    const payload = JSON.parse(text);
    return normalizeIndexData(payload);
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
      } catch (e) {
        lastErr = e;
        console.info('[汉化角标] 数据源 %s 读取失败：%s（%s）', src.name, (e && e.message) || e, path);
      }
    }
    throw lastErr || new Error('no source');
  }

  // 拉索引（带 1 天缓存），失败返回 null，不阻塞首屏；force=true 时跳过缓存强拉
  async function refreshIndex(force) {
    const cached = gmGet(CACHE_INDEX, null);
    if (!force && cached && Date.now() - cached.ts < INDEX_TTL) return cached;
    try {
      const { text, source } = await fetchAny('index.json' + (force ? '?t=' + Date.now() : ''));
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
      const { text, source } = await fetchAny('g/' + bucketOf(id) + '.json' + (force ? '?t=' + Date.now() : ''));
      const data = JSON.parse(text);
      // 桶文件是该桶的完整快照，直接替换缓存，避免已从库里删除的补丁残留在旧缓存中
      const merged = (data && typeof data === 'object') ? data : {};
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

  // 补丁链接只允许 http(s)，异常数据里的 javascript: / data: 等协议不进入 href 或 window.open
  // 返回校验通过的原始地址（仅去首尾空白）：ovKey 用它做本地记录键，不能改成 URL 归一化后的 href，
  // 否则含中文/日文的旧链接会换键，本地修正记录失配，复制出来的链接也会被百分号编码。
  function safeHttpUrl(raw) {
    const s = String(raw == null ? '' : raw).trim();
    if (!s || /[\u0000-\u001f\u007f]/.test(s)) return '';
    try {
      const u = new URL(s);
      return (u.protocol === 'http:' || u.protocol === 'https:') ? s : '';
    } catch (e) { return ''; }
  }

  // 在线数据行 -> 脚本内部的行格式（与离线版一致，渲染代码不用改）
  function toRows(detail) {
    if (!detail || !Array.isArray(detail.p)) return [];
    return detail.p.map((p) => [
      p.t || '汉化补丁',
      p.c || 'language',
      p.y || 'archive',
      safeHttpUrl(p.u),
      p.v || '',
      (p.vf ? 1 : 0) | (p.m && p.m.dl === 'ok' ? 2 : 0) | (p.px ? 4 : 0),
      p.d || '',
      (Array.isArray(p.alts) ? p.alts : []).map((a) => safeHttpUrl(a && a.u)).filter(Boolean),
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
    return (document.title || '').replace(/\s+on\s+Steam.*$/i, '').replace(/\s*[-–]\s*Steam.*$/i, '').trim();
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
    return (Array.isArray(list) ? list : []).map((p) => ({
      name: p[0] || '汉化补丁',
      cat: p[1] || 'language',
      type: p[2] || 'archive',
      url: safeHttpUrl(p[3]),
      version: p[4] || '',
      verified: !!(p[5] & 1),
      communityOk: !!(p[5] & 2),
      needsProxy: !!(p[5] & 4),
      desc: p[6] || '',
      alt: (Array.isArray(p[7]) ? p[7] : []).map(safeHttpUrl).filter(Boolean),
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
    if (m && m.dl === 'broken') {
      return reason ? '社区实测：能下载，但补丁已失效（' + reason + '）' : '社区实测：能下载，但补丁已失效';
    }
    const why = reason.replace(/^(打不开|装不上)[：:]\s*/, '');
    return why ? '社区实测：打不开（' + why + '）' : '社区实测：打不开';
  }

  // 社区实测的显示色与符号：备用/另链是「换个链接还能下」，补丁失效是「下到了但用不了」
  function markClass(dl) {
    return dl === 'bak' ? 'mk-bak' : dl === 'alt' ? 'mk-alt' : dl === 'broken' ? 'mk-broken' : 'mk-bad';
  }
  function markPrefix(dl) {
    return (dl === 'alt' || dl === 'bak') ? '↗ ' : dl === 'broken' ? '⊗ ' : '✗ ';
  }

  function markTitle(m) {
    const parts = [];
    if (m && m.reason) parts.push(m.reason);
    if (m && m.checked_at) parts.push('实测于 ' + m.checked_at);
    parts.push('来自 GitHub issue 的社区反馈，不是作者实测');
    return parts.join(' · ');
  }

  // 实测打不开 / 补丁失效 / 已过时：默认折叠，免得一整屏都是死链
  function isDeadPatch(p) {
    const m = p && p.mark;
    return !!m && (m.dl === 'dead' || m.dl === 'broken' || !!m.stale);
  }
  function deadFoldText(dead) {
    let nDead = 0, nBroken = 0, nStale = 0;
    dead.forEach((p) => {
      const m = p.mark || {};
      if (m.dl === 'dead') nDead++;
      else if (m.dl === 'broken') nBroken++;
      else if (m.stale) nStale++;
    });
    const bits = [];
    if (nDead) bits.push('打不开 ' + nDead + ' 条');
    if (nBroken) bits.push('补丁失效 ' + nBroken + ' 条');
    if (nStale) bits.push('过时 ' + nStale + ' 条');
    return ((nDead || nBroken) ? '已实测' : '') + bits.join('、') + '（点击展开）';
  }
  function appendPatchList(container, list, rowFn) {
    const live = [], dead = [];
    (list || []).forEach((p) => (isDeadPatch(p) ? dead : live).push(p));
    live.forEach((p) => container.appendChild(rowFn(p)));
    if (dead.length) {
      const det = newEl('details', { class: 'deadbox' });
      det.appendChild(newEl('summary', { text: deadFoldText(dead) }));
      dead.forEach((p) => det.appendChild(rowFn(p)));
      container.appendChild(det);
    }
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
      width: 17px; height: 17px; border-radius: 4px; flex: none;
      object-fit: contain; box-shadow: 0 0 7px rgba(74, 158, 255, .4);
    }
    .side .brand { width: 18px; height: 18px; }
    .chip {
      font-size: 11px; padding: 1px 7px; border-radius: 999px; flex: none;
      background: rgba(74, 222, 128, .16); color: #86efac; border: 1px solid rgba(74, 222, 128, .28);
    }
    .mark { cursor: pointer; border-bottom: 1px dashed currentColor; }
    .mark.mk-none { color: #e6a860; }
    .mark.mk-ok { color: #4ade80; }
    .mark.mk-bad { color: #f87171; }
    .mark.mk-bak { color: #fbbf24; }
    .mark.mk-alt { color: #60a5fa; }
    .mark.mk-broken { color: #c084fc; }
    .ok { color: #4ade80; }
    .chip.r18 { background: rgba(251, 191, 36, .15); color: #fcd34d; border-color: rgba(251, 191, 36, .3); }
    .chip.other { background: rgba(147, 197, 253, .14); color: #93c5fd; border-color: rgba(147, 197, 253, .3); }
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
    .patch .name-row { display: flex; align-items: flex-start; gap: 4px; }
    .patch .name-row .name { flex: 1; min-width: 0; }
    .patch .title-q { flex: none; font-size: 11px; line-height: 15px; cursor: pointer; color: #ffcb3d;
      border: 1px solid #4a4633; border-radius: 7px; padding: 0 4px; }
    .patch .title-q:hover { border-color: #ffcb3d; }
    .patch .cfix { font-size: 11.5px; color: #ffcb3d; margin: -1px 0 4px; line-height: 1.55; word-break: break-word; }
    .tedit { display: flex; gap: 4px; margin: 2px 0 6px; }
    .tedit-in { flex: 1; min-width: 0; background: #101823; border: 1px solid #2a394b; color: #eaf1fb;
      border-radius: 7px; padding: 3px 7px; font: inherit; font-size: 11.5px; }
    .tedit-ok, .tedit-no { flex: none; cursor: pointer; border-radius: 7px; border: 1px solid #2a394b;
      background: #16202d; color: #eef3fa; font-size: 11.5px; padding: 1px 7px; }
    .tedit-ok { color: #3df58b; border-color: #2f5c45; }
    .tedit-no { color: #ff7b72; border-color: #5c3333; }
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
    details.deadbox { margin: 2px 0 8px; border: 1px solid rgba(255, 255, 255, .07); border-radius: 9px; background: rgba(255, 255, 255, .02); }
    details.deadbox > summary { cursor: pointer; font-size: 12px; color: #b08a8a; padding: 7px 10px; outline: none; }
    details.deadbox > summary:hover { color: #e6a3a3; }
    details.deadbox[open] > summary { border-bottom: 1px solid rgba(255, 255, 255, .07); }
    details.deadbox > .patch { margin: 8px 8px 0; }
    details.deadbox > .patch:last-child { margin-bottom: 8px; }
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
    .side .item[href]:hover { background: rgba(255, 255, 255, .07); text-decoration: none; }
    .side .nm { display: block; font-size: 13px; color: #66c0f4; line-height: 1.45; word-break: break-word; }
    .side .item-row { margin-bottom: 2px; }
    .side .nm-fix { display: block; font-size: 11px; color: #ffcb3d; margin-top: 1px; line-height: 1.45; word-break: break-word; }
    .side .nm-q { cursor: pointer; color: #ffcb3d; margin-left: 4px; font-weight: 700; }
    .side .tedit { margin: 3px 0 7px; }
    .side .acts { display: flex; gap: 5px; flex-wrap: wrap; margin: 3px 0 4px; }
    .side .act { cursor: pointer; border-radius: 6px; border: 1px solid #2a394b; background: #16202d;
      color: #c7d5e0; font-size: 11px; padding: 2px 8px; line-height: 1.5; }
    .side .act:hover { border-color: #3b5370; color: #e6edf3; }
    .side .act.p { background: #2b65b7; border-color: #2b65b7; color: #fff; }
    .side .act.p:hover { background: #3576cf; }
    .side .desc { display: none; font-size: 11px; color: #a4b1bd; line-height: 1.6;
      margin: 0 0 6px; white-space: pre-wrap; word-break: break-word; }
    .side .desc.open { display: block; }
    .side .alt { font-size: 11px; color: #8f98a0; margin: 0 0 6px; word-break: break-all; }
    .side .alt a { color: #66c0f4; text-decoration: none; margin-right: 6px; }
    .side .alt a:hover { text-decoration: underline; }
    .side .item[href]:hover .nm { text-decoration: underline; }
    .side .meta { display: block; font-size: 11px; color: #8f98a0; margin-top: 2px; }
    .side .warn { color: #e6a860; }
    .side .empty { font-size: 12px; color: #a4b1bd; line-height: 1.75; }
    .side .empty a { color: #66c0f4; text-decoration: none; }
    .side .empty a:hover { text-decoration: underline; }
    .side details.r18box, .side details.otherbox { margin-top: 6px; }
    .side details.r18box > summary, .side details.otherbox > summary {
      cursor: pointer; font-size: 12px; color: #e6a860; outline: none; padding: 4px 0;
    }
    .side details.otherbox > summary { color: #93c5fd; }
    .side details.deadbox { margin-top: 6px; }
    .side details.deadbox > summary { cursor: pointer; font-size: 12px; color: #b08a8a; outline: none; padding: 4px 0; }
    .side details.deadbox > summary:hover { color: #e6a3a3; }
    .side .ft { font-size: 11px; color: #6e7880; margin-top: 8px; display: flex; align-items: center; gap: 8px; }
    .side .ft a { color: #66c0f4; text-decoration: none; }
    .side .ft a:hover { text-decoration: underline; }
    .side .chip {
      font-size: 11px; padding: 1px 7px; border-radius: 999px; flex: none;
      background: rgba(74, 222, 128, .16); color: #86efac; border: 1px solid rgba(74, 222, 128, .28);
    }
    .side .chip.r18 { background: rgba(255, 190, 61, .16); color: #ffd479; border-color: rgba(255, 190, 61, .32); }
    .side .chip.other { background: rgba(147, 197, 253, .16); color: #93c5fd; border-color: rgba(147, 197, 253, .32); }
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
    const brand = newEl('img', { class: 'brand', src: 'data:image/png;base64,' + LOGO_B64, alt: '', title: 'Steam Patch Badge' });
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

    const onKeyClose = (e) => { if (e.key === 'Escape') toggle(false); };
    const ui = { host, sr, wrap, pill, panel, head, chip, body, foot, dot, label, caret, reload, close, _onKeyClose: onKeyClose };
    ui.mode = 'pill';
    S.ui = ui;

    pill.addEventListener('click', () => toggle(!(S.ui && S.ui.panel.classList.contains('open'))));
    close.addEventListener('click', () => toggle(false));
    reload.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!S.appid) return;
      if (S.games[S.appid] || S.slim[S.appid]) refreshDetail(S.appid);
      else indexLookup(S.appid, true);
    });
    document.addEventListener('keydown', onKeyClose, true);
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
    const brand = newEl('img', { class: 'brand', src: 'data:image/png;base64,' + LOGO_B64, alt: '', title: 'Steam Patch Badge' });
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

  function toggleOtherTag(show) {
    const chip = S.ui && S.ui.chip;
    const host = chip && chip.parentElement;
    if (!host) return;
    let tag = host.querySelector('.chip.other.tag');
    if (show && !tag) {
      tag = newEl('span', { class: 'chip other tag', text: '其他', title: '这款游戏还有非汉化、非 R18 的其他补丁' });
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
    const row = newEl('div', { class: 'item-row' });
    const key = ovKey(S.appid, p);
    const cmTitle = String((p.mark && p.mark.title) || '').trim();
    const href = safeHttpUrl(p.url);
    const a = newEl('a', href ? { class: 'item', href: href, target: '_blank', rel: 'noopener noreferrer' } : { class: 'item' });
    const nm = newEl('span', { class: 'nm', text: p.name });
    a.appendChild(nm);
    const fix = newEl('span', { class: 'nm-fix' });
    const paintFix = () => {
      const mine = String((ovGet(key) || {}).t || '').trim();
      const parts = [];
      if (cmTitle) parts.push('（社区修正：' + cmTitle + '）');
      if (mine && mine !== cmTitle) parts.push('（修正：' + mine + '）');
      fix.textContent = parts.join(' ');
      fix.style.display = parts.length ? '' : 'none';
      fix.title = '对这条补丁名字的修正，原题不改';
    };
    paintFix();
    a.appendChild(fix);
    const q = newEl('span', { class: 'nm-q', text: '？', title: '补丁名不对？点这里改（原题不改，单独显示一行「修正」）' });
    nm.appendChild(q);
    const editor = newEl('div', { class: 'tedit' });
    editor.style.display = 'none';
    const tIn = newEl('input', { type: 'text', class: 'tedit-in', maxlength: '120' });
    tIn.placeholder = '这条补丁正确的名字';
    const tOk = newEl('button', { class: 'tedit-ok', text: '✔', title: '保存修正（只存本机）' });
    const tNo = newEl('button', { class: 'tedit-no', text: '×', title: '放弃修改' });
    editor.appendChild(tIn); editor.appendChild(tOk); editor.appendChild(tNo);
    q.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      if (editor.style.display === 'none') {
        tIn.value = String((ovGet(key) || {}).t || '').trim() || cmTitle || p.name;
        editor.style.display = ''; tIn.focus(); tIn.select();
      } else {
        editor.style.display = 'none';
      }
    });
    tNo.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); editor.style.display = 'none'; });
    tOk.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      const t = tIn.value.replace(/\s+/g, ' ').trim().slice(0, 120);
      if (!t || t === p.name) {
        ovMerge(key, { t: '' }); paintFix(); editor.style.display = 'none'; toast('已清除这条修正'); return;
      }
      ovMerge(key, { t: t }); paintFix(); editor.style.display = 'none';
      toast('已记下修正，原题不改；提交纠错用菜单「复制我的实测结果」');
    });
    const meta = newEl('span', { class: 'meta' });
    meta.appendChild(newEl('span', { text: sourceLabel(p.url) }));
    meta.appendChild(newEl('span', { text: ' · ' + (p.type === 'installer' ? '安装包' : '压缩包') }));
    if (p.version) meta.appendChild(newEl('span', { text: ' · ' + p.version }));
    if (p.verified) {
      meta.appendChild(newEl('span', { class: 'ok', text: ' · ✓ 作者实测' }));
    } else if (p.communityOk) {
      const cm = newEl('span', { class: 'ok', text: ' · ✓ 社区实测' + (p.mark.stale ? '（已过时）' : ''), title: markTitle(p.mark) });
      cm.appendChild(editMarkBtn(S.appid, p));
      const mm = myMismatch(S.appid, p);
      if (mm) cm.appendChild(mm);
      meta.appendChild(cm);
    } else if (p.mark && (p.mark.dl || p.mark.post)) {
      const cm = newEl('span', {
        class: 'mark ' + markClass(p.mark.dl),
        text: ' · ' + markPrefix(p.mark.dl) + markText(p.mark),
        title: markTitle(p.mark)
      });
      cm.appendChild(editMarkBtn(S.appid, p));
      const mm = myMismatch(S.appid, p);
      if (mm) cm.appendChild(mm);
      meta.appendChild(cm);
    } else {
      // 没有作者/社区实测：直接显示本地标记（未标记时为「实测?」），已有标记时不再叠加「未实测」
      meta.appendChild(newEl('span', { text: ' · ' }));
      meta.appendChild(markChip(S.appid, p));
    }
    if (p.needsProxy) meta.appendChild(newEl('span', { text: ' · 可能需代理' }));
    a.appendChild(meta);

    const acts = newEl('div', { class: 'acts' });
    const openBtn = newEl('button', { class: 'act p', text: href ? (/keylol\.com/i.test(hostOf(href)) ? '打开帖子' : '打开下载页') : '链接无效' });
    if (href) openBtn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); window.open(href, '_blank', 'noopener'); });
    else openBtn.disabled = true;
    acts.appendChild(openBtn);

    const copyBtn = newEl('button', { class: 'act', text: '复制链接' });
    if (href) {
      copyBtn.addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation();
        copyText(href).then((ok) => {
          copyBtn.textContent = ok ? '已复制' : '复制失败';
          setTimeout(() => { copyBtn.textContent = '复制链接'; }, 1400);
        });
      });
    } else copyBtn.disabled = true;
    acts.appendChild(copyBtn);

    let descBox = null;
    if (p.desc) {
      descBox = newEl('div', { class: 'desc', text: p.desc });
      const moreBtn = newEl('button', { class: 'act', text: '说明' });
      moreBtn.addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation();
        descBox.classList.toggle('open');
        moreBtn.textContent = descBox.classList.contains('open') ? '收起说明' : '说明';
      });
      acts.appendChild(moreBtn);
    }

    row.appendChild(a);
    row.appendChild(acts);
    if (descBox) row.appendChild(descBox);

    const altLinks = (p.alt || []).map(safeHttpUrl).filter(Boolean);
    if (altLinks.length) {
      const alt = newEl('div', { class: 'alt' });
      alt.appendChild(newEl('span', { text: '备用：' }));
      altLinks.forEach((u, i) => {
        alt.appendChild(newEl('a', { href: u, target: '_blank', rel: 'noopener noreferrer', text: hostOf(u) || ('备用' + (i + 1)) }));
      });
      row.appendChild(alt);
    }
    row.appendChild(editor);
    return row;
  }

  function paintSide(name, lang, r18, other) {
    const ui = S.ui;
    if (!ui || ui.mode !== 'side') return;
    lang = lang || []; r18 = r18 || []; other = other || [];

    const total = lang.length + r18.length + other.length;
    const hasMain = lang.length > 0 || other.length > 0;
    ui.chip.textContent = hasMain ? `${total} 条补丁` : (r18.length ? `${r18.length} 条 R18` : '未收录');
    ui.chip.className = 'chip' + (hasMain ? '' : (r18.length ? ' r18' : ' none'));
    toggleR18Tag(!!(hasMain && r18.length));
    toggleOtherTag(other.length > 0);

    clear(ui.body);
    const mk = (href, text) => newEl('a', { href, target: '_blank', rel: 'noopener noreferrer', text });

    if (!total) {
      ui.body.appendChild(newEl('div', { class: 'empty', text: `补丁库里暂时没有《${name}》的补丁。` }));
      const tip = newEl('div', { class: 'empty' });
      tip.append(mk(DIGEST, '补丁汇总帖'), newEl('span', { text: '　·　' }), mk(FORUM, '其乐汉化版块'));
      ui.body.appendChild(tip);
    } else {
      appendPatchList(ui.body, lang, sideRow);
      if (r18.length) {
        const det = newEl('details', { class: 'r18box' });
        det.appendChild(newEl('summary', { text: `R18 / 去码补丁（${r18.length} 条）` }));
        appendPatchList(det, r18, sideRow);
        ui.body.appendChild(det);
      }
      if (other.length) {
        const det = newEl('details', { class: 'otherbox' });
        det.appendChild(newEl('summary', { text: `其他补丁（${other.length} 条）` }));
        appendPatchList(det, other, sideRow);
        ui.body.appendChild(det);
      }
    }

    clear(ui.foot);
    const r1 = newEl('div', { class: 'ft' });
    r1.appendChild(newEl('span', { class: 'src', text: dataLines(), title: dataDetail() }));
    r1.appendChild(newEl('span', { class: 'sp' }));
    const rf = newEl('button', { class: 'ftswitch', text: '刷新', title: '重新读取补丁数据' });
    rf.addEventListener('click', (e) => { e.stopPropagation(); refreshDetail(S.appid); });
    r1.appendChild(rf);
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
      gmSet('spb:seen', true);
      try { sessionStorage.setItem('spb:seen', '1'); } catch (e) { /* ignore */ }
    }
  }

  function sourceName() {
    const m = S.meta || {};
    return m.manager ? `SteamPatchLibrary v${m.manager}` : 'SteamPatchLibrary（版本未标注）';
  }

  // 底栏那行：只写「基于谁、哪天的数据」，不写时分
  function dataLines() {
    const m = S.meta || {};
    return `数据 ${m.upstream || m.manager || '—'}${m.rev ? ' · r' + m.rev : ''}${S.src ? ' · ' + srcLabel(S.src) : ''}`;
  }

  // 悬停才显示的详细版：补上构建日期，方便对「是不是真更新了」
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
      // 内置索引可能比线上旧：先问一次在线索引，再决定是不是真的没收录
      indexLookup(id);
      if (S.ui && S.ui.mode === 'side') { paintSide(pageName || `APPID ${id}`, [], [], []); return; }
      setPill('none', '补丁 · 未收录');
      setChip('未收录', 'none');
      toggleR18Tag(false);
      renderEmpty(id, pageName);
      return;
    }

    const name = (entry && entry.n) || (slimEntry && slimEntry[0]) || pageName || `APPID ${id}`;
    const total = slimEntry ? slimEntry[1] : (entry ? entry.p.length : 0);
    const hasR18 = slimEntry ? slimEntry[2] > 0 : false;
    const hasOther = slimEntry ? Number(slimEntry[3]) > 0 : false;

    if (!entry) {
      // 只有索引：先给数量和占位，详情异步补上
      if (S.ui && S.ui.mode === 'side') { paintLoading(name, total, hasR18, hasOther, 'side'); }
      else if (!S.ui) { /* build 前不画 */ }
      else { paintLoading(name, total, hasR18, hasOther, 'pill'); }
      ensureDetailFlow(id);
      return;
    }

    const list = normPatches(entry.p);
    const lang = list.filter((p) => p.cat === 'language');
    const r18 = list.filter((p) => p.cat === 'r18');
    const other = list.filter((p) => p.cat !== 'language' && p.cat !== 'r18');
    const countAll = lang.length + r18.length + other.length;

    if (entry._err || entry._miss) {
      const why = entry._err ? '网络或数据源暂时不通' : '数据源里还没有这条记录';
      if (S.ui && S.ui.mode === 'side') { paintSideError(name, why, !!entry._miss); return; }
      if (!S.ui) return;
      toggleR18Tag(false);
      toggleOtherTag(false);
      if (entry._err) {
        setPill('none', '补丁 · 读取失败');
        setChip('读取失败', 'none');
      } else {
        setPill('none', '补丁 · 数据未同步');
        setChip('未同步', 'none');
      }
      renderError(id, name, why);
      return;
    }

    if (S.ui && S.ui.mode === 'side') { paintSide(name, lang, r18, other); return; }
    if (!S.ui) return;

    if (lang.length || other.length) {
      setPill('ok', `补丁 ${countAll}`);
      setChip(`${countAll} 条补丁`);
      toggleR18Tag(r18.length > 0);
      toggleOtherTag(other.length > 0);
    } else if (r18.length) {
      toggleR18Tag(false);
      toggleOtherTag(false);
      setPill('r18', `仅 R18 补丁 ${r18.length}`);
      setChip(`${r18.length} 条 R18`, 'r18');
    } else {
      toggleR18Tag(false);
      toggleOtherTag(false);
      setPill('none', '汉化 · 无可用条目');
      setChip('无可用条目', 'none');
    }
    renderFound(id, name, lang, r18, other);
  }

  // 详情未到时画占位
  function paintLoading(name, total, hasR18, hasOther, mode) {
    if (mode === 'side') {
      const ui = S.ui;
      if (!ui || ui.mode !== 'side') return;
      ui.chip.textContent = `${total} 条补丁`;
      ui.chip.className = 'chip';
      toggleR18Tag(hasR18);
      toggleOtherTag(hasOther);
      clear(ui.body);
      ui.body.appendChild(newEl('div', { class: 'empty', text: `《${name}》共 ${total} 条补丁，正在读取详情…` }));
      clear(ui.foot);
      const r1 = newEl('div', { class: 'ft' });
      r1.appendChild(newEl('span', { class: 'src', text: dataLines(), title: dataDetail() }));
      r1.appendChild(newEl('span', { class: 'sp' }));
      const btn = newEl('button', { class: 'ftswitch', text: '刷新', title: '重新读取详情' });
      btn.addEventListener('click', (e) => { e.stopPropagation(); refreshDetail(S.appid); });
      r1.appendChild(btn);
      ui.foot.appendChild(r1);
      applySideState();
      return;
    }
    setPill('ok', `补丁 ${total}`);
    setChip(`${total} 条补丁`);
    toggleR18Tag(hasR18);
    toggleOtherTag(hasOther);
    const ui = S.ui;
    clear(ui.body);
    ui.body.appendChild(newEl('div', { class: 'sub', text: `《${name}》共 ${total} 条补丁，正在读取详情…` }));
    renderFoot();
  }

  function paintSideError(name, why, isMiss) {
    const ui = S.ui;
    if (!ui || ui.mode !== 'side') return;
    ui.chip.textContent = isMiss ? '未同步' : '读取失败';
    ui.chip.className = 'chip none';
    toggleR18Tag(false);
    toggleOtherTag(false);
    clear(ui.body);
    ui.body.appendChild(newEl('div', { class: 'empty', text: `《${name}》的补丁详情暂时读不到：${why}。` }));
    const row = newEl('div', { class: 'empty' });
    const btn = newEl('button', { class: 'ftswitch', text: '重试' });
    btn.addEventListener('click', (e) => { e.stopPropagation(); refreshDetail(S.appid); });
    row.appendChild(btn);
    ui.body.appendChild(row);
    clear(ui.foot);
    const r1 = newEl('div', { class: 'ft' });
    r1.appendChild(newEl('span', { class: 'src', text: dataLines(), title: dataDetail() }));
    r1.appendChild(newEl('span', { class: 'sp' }));
    r1.appendChild(newEl('a', { href: DIGEST, target: '_blank', rel: 'noopener noreferrer', text: '汇总帖' }));
    const r2 = newEl('div', { class: 'ft' });
    const sw = newEl('button', { class: 'ftswitch', text: '角标样式', title: '切回右下角角标' });
    sw.addEventListener('click', (e) => { e.stopPropagation(); setStyle('pill'); });
    r2.appendChild(newEl('span', { class: 'sp' }));
    r2.appendChild(sw);
    ui.foot.append(r1, r2);
    applySideState();
  }

  function refreshDetail(id) {
    if (!id) return;
    S.retry = S.retry || {};
    S.retry[id] = 0;
    if (S.retryTimers && S.retryTimers[id]) {
      clearTimeout(S.retryTimers[id]);
      delete S.retryTimers[id];
    }
    if (S.slim && S.slim[id]) {
      delete S.games[id];
      ensureDetailFlow(id, true);
      if (id === S.appid && S.ready) render();
    } else {
      indexLookup(id, true);
    }
  }

  function ensureDetailFlow(id, force) {
    if (!id) return;
    if (S.loading && S.loading[id] && !force) return;
    S.loading = S.loading || {};
    S.loading[id] = true;
    ensureDetail(id, !!force).then((res) => {
      S.loading[id] = false;
      if (!res || !res.rows) {
        // 数据源可能还没同步（CDN 旧桶）：先自动重试，仍没有再明说「未同步」
        S.detailMiss = S.detailMiss || {}; S.detailMiss[id] = true;
        if (id === S.appid && S.ready) {
          if (retryDetail(id)) return;
          noteDetailMiss(id);
        }
        return;
      }
      S.retry = S.retry || {}; S.retry[id] = 0;
      if (S.retryTimers && S.retryTimers[id]) { clearTimeout(S.retryTimers[id]); delete S.retryTimers[id]; }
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
      if (id === S.appid && S.ready) { render(); retryDetail(id); }
    });
  }

  // 详情读取失败/没同步时自动重试两次（3s、9s）；界面先显示可重试的失败态
  function retryDetail(id) {
    S.retry = S.retry || {};
    const n = S.retry[id] || 0;
    if (n >= 2) return false;
    S.retry[id] = n + 1;
    S.retryTimers = S.retryTimers || {};
    if (S.retryTimers[id]) clearTimeout(S.retryTimers[id]);
    S.retryTimers[id] = setTimeout(() => {
      delete S.retryTimers[id];
      if (id !== S.appid || !S.ready) return;
      delete S.games[id];
      render();
    }, n === 0 ? 3000 : 9000);
    return true;
  }

  function noteDetailMiss(id) {
    const name = (S.games[id] && S.games[id].n) || (S.slim[id] && S.slim[id][0]) || pageTitle() || ('APPID ' + id);
    S.games[id] = { n: name, p: [], _miss: true };
    if (id === S.appid && S.ready) render();
  }

  let indexLookupPromise = null;
  const INDEX_LOOKUP_AT = 'spb:d:idxLookupAt';
  const INDEX_LOOKUP_TTL = 10 * 60 * 1000;

  function mergeIndexSlim(rec) {
    const idx = normalizeIndexData(rec && rec.data);
    const keys = Object.keys(idx.slim);
    if (!keys.length) return false;
    keys.forEach((k) => { S.slim[k] = idx.slim[k]; });
    S.meta = Object.assign({}, S.meta, idx.meta);
    marksIndexEpoch++;
    return true;
  }

  // 内置索引里没有这款游戏：拉在线索引再试（新入库的游戏不必等脚本更新）。
  // 同一时间只发一个请求；非手动刷新时 10 分钟内不重复强制拉取。
  function indexLookup(id, force) {
    if (!id) return;
    const now = Date.now();
    if (!indexLookupPromise) {
      const last = Number(gmGet(INDEX_LOOKUP_AT, 0)) || 0;
      if (!force && last && now - last < INDEX_LOOKUP_TTL) return;
      const startedAt = now;
      const req = refreshIndex(true);
      indexLookupPromise = req;
      req.then((rec) => {
        if (mergeIndexSlim(rec) && rec.ts >= startedAt) {
          try { gmSet(INDEX_LOOKUP_AT, Date.now()); } catch (e) {}
        }
      }).catch(() => {}).finally(() => {
        if (indexLookupPromise === req) indexLookupPromise = null;
      });
    }
    indexLookupPromise.then((rec) => {
      mergeIndexSlim(rec);
      if (id === S.appid && S.ready && (S.games[id] || S.slim[id])) render();
    }).catch(() => {});
  }


  const OV_KEY = 'spb:ov';
  function ovAll() { return gmGet(OV_KEY, {}) || {}; }
  function ovKey(appid, p) { return String(appid || '') + '|' + String(p.url || ''); }
  function ovGet(k) { return ovAll()[k] || null; }
  // 本地标记：ok 可打开 / dead 打不开 / bak 备用可用 / alt 原帖有另链 / broken 能下载但补丁失效
  function markKind(m) {
    if (!m) return '';
    if (m.broken || m.dl === 'broken') return 'broken';
    if (m.bak) return 'bak';
    if (m.alt) return 'alt';
    if (m.ok) return 'ok';
    if (m.dead || m.ok === 0 || m.dl) return 'dead';
    return '';   // 只存了标题修正，没有「能不能打开」的结论
  }
  function cmKind(cm) {
    if (!cm || !cm.dl) return '';
    return ['broken', 'bak', 'alt', 'ok', 'dead'].includes(cm.dl) ? cm.dl : '';
  }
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
  // 只改一部分字段（比如加一条标题修正），已有的结论保留
  function ovMerge(k, patch) {
    const all = ovAll();
    const next = Object.assign({}, all[k] || {}, patch);
    Object.keys(next).forEach((f) => { if (next[f] === '' || next[f] == null) delete next[f]; });
    if (Object.keys(next).length) all[k] = next; else delete all[k];
    gmSet(OV_KEY, all);
    return next;
  }

  // 导出本地实测时，判断某条链接是否已经作为社区实测入库（data 行里的 m）
  function normUrl(u) {
    return String(u || '').trim().replace(/[?#].*$/, '').replace(/\/+$/, '').toLowerCase();
  }
  function communityMark(rows, url) {
    const n = normUrl(url);
    const list = (rows && rows.p) || [];
    // rows.p 既可能是 data/ 里的原始补丁对象（u / m / alts），也可能是 toRows() 出来的数组行
    const pickUrl = (p) => (Array.isArray(p) ? p[3] : (p && p.u)) || '';
    const pickMark = (p) => (Array.isArray(p) ? p[8] : (p && p.m)) || null;
    const pickAlts = (p) => (Array.isArray(p) ? (p[7] || []) : ((p && p.alts) || []));
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (!p) continue;
      if (normUrl(pickUrl(p)) === n) return pickMark(p);
      const alts = pickAlts(p);
      for (let j = 0; j < alts.length; j++) {
        const a = alts[j];
        if (normUrl(Array.isArray(a) ? a : (a && a.u)) === n) return pickMark(p);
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
      // 本地带标题修正时，只有社区标题也一样才清，避免把没提交的修正清掉
      if (mine.t && String((cm && cm.title) || '') !== String(mine.t)) return;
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

  // 「实测?」一个链接循环：未标 → 可打开 → 打不开 → 备用可用 → 原帖有另链 → 补丁失效 → 未标
  const CHIP = {
    ok: { cls: 'mk-ok', text: '✓ 可打开', name: '可打开' },
    dead: { cls: 'mk-bad', text: '✗ 打不开', name: '打不开' },
    bak: { cls: 'mk-bak', text: '↗ 备用可用', name: '主链接打不开，备用能打开' },
    alt: { cls: 'mk-alt', text: '↗ 原帖有另链', name: '原帖里有别的能用的链接' },
    broken: { cls: 'mk-broken', text: '⊗ 补丁失效', name: '能下载，但补丁已失效' },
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
        : '试过这个下载页？点一下「可打开」，再点「打不开」；有备用链接能打开的点「备用可用」，原帖里另有链接的点「原帖有另链」，下载正常但补丁装了没用的点「补丁失效」',
    });
    el.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const cur = markKind(ovGet(key));
      const keep = (ovGet(key) || {}).t ? { t: (ovGet(key) || {}).t } : {};
      const next = !cur ? Object.assign({ ok: 1, ts: Date.now() }, keep)
        : cur === 'ok' ? Object.assign({ ok: 0, ts: Date.now() }, keep)
        : cur === 'dead' ? Object.assign({ bak: 1, ts: Date.now() }, keep)
        : cur === 'bak' ? Object.assign({ alt: 1, ts: Date.now() }, keep)
        : cur === 'alt' ? Object.assign({ broken: 1, ts: Date.now() }, keep)
        : (keep.t ? keep : null);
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
      e.preventDefault();
      e.stopPropagation();
      const m = p && p.mark;
      const wantOk = !(m && (m.dl === 'ok' || m.dl === 'bak'));
      const prev = ovGet(ovKey(id, p)) || {};
      const next = { ok: wantOk ? 1 : 0, ts: Date.now() };
      if (prev.t) next.t = prev.t;
      ovSet(ovKey(id, p), next);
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
    const mk = markKind(mine);
    const ck = cmKind(cm);
    if (!mk || !ck || mk === ck || !CHIP[mk]) return null;
    return newEl('span', {
      class: 'warn',
      text: '（你的结论：' + CHIP[mk].name + '）',
      title: '和社区实测不一致。提交纠错用菜单「复制我的实测结果」',
    });
  }

  function card(p) {
    const box = newEl('div', { class: 'patch' });
    const key = ovKey(S.appid, p);
    const cmTitle = String((p.mark && p.mark.title) || '').trim();
    const href = safeHttpUrl(p.url);
    const fixLine = newEl('div', { class: 'cfix' });
    const paintFix = () => {
      const mine = String((ovGet(key) || {}).t || '').trim();
      const parts = [];
      if (cmTitle) parts.push('（社区修正：' + cmTitle + '）');
      if (mine && mine !== cmTitle) parts.push('（修正：' + mine + '）');
      fixLine.textContent = parts.join(' ');
      fixLine.style.display = parts.length ? '' : 'none';
      fixLine.title = '对这条补丁名字的修正，原题不改';
    };
    const nameRow = newEl('div', { class: 'name-row' });
    nameRow.appendChild(newEl('div', { class: 'name', text: p.name }));
    const qTitle = newEl('span', { class: 'title-q', text: '？', title: '补丁名不对？点这里改（原题不改，单独显示一行「修正」）' });
    nameRow.appendChild(qTitle);
    box.appendChild(nameRow);
    box.appendChild(fixLine);

    const editor = newEl('div', { class: 'tedit' });
    editor.style.display = 'none';
    const tIn = newEl('input', { type: 'text', class: 'tedit-in', maxlength: '120' });
    tIn.placeholder = '这条补丁正确的名字';
    const tOk = newEl('button', { class: 'tedit-ok', text: '✔', title: '保存修正（只存本机）' });
    const tNo = newEl('button', { class: 'tedit-no', text: '×', title: '放弃修改' });
    editor.appendChild(tIn); editor.appendChild(tOk); editor.appendChild(tNo);
    box.appendChild(editor);
    paintFix();
    qTitle.addEventListener('click', (e) => {
      e.stopPropagation();
      if (editor.style.display === 'none') {
        tIn.value = String((ovGet(key) || {}).t || '').trim() || cmTitle || p.name;
        editor.style.display = '';
        tIn.focus(); tIn.select();
      } else {
        editor.style.display = 'none';
      }
    });
    tNo.addEventListener('click', (e) => { e.stopPropagation(); editor.style.display = 'none'; });
    tOk.addEventListener('click', (e) => {
      e.stopPropagation();
      const t = tIn.value.replace(/\s+/g, ' ').trim().slice(0, 120);
      if (!t || t === p.name) {
        ovMerge(key, { t: '' });
        paintFix(); editor.style.display = 'none';
        toast('已清除这条修正');
        return;
      }
      ovMerge(key, { t: t });
      paintFix(); editor.style.display = 'none';
      toast('已记下修正，原题不改；提交纠错用菜单「复制我的实测结果」');
    });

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
      const cm = newEl('span', { class: 'ok', text: '✓ 社区实测' + (p.mark.stale ? '（已过时）' : ''), title: markTitle(p.mark) });
      cm.appendChild(editMarkBtn(S.appid, p));
      const mm = myMismatch(S.appid, p);
      if (mm) cm.appendChild(mm);
      meta.appendChild(cm);
    } else if (p.mark && (p.mark.dl || p.mark.post)) {
      meta.appendChild(newEl('span', { class: 'sep', text: '·' }));
      const cm = newEl('span', {
        class: 'mark ' + markClass(p.mark.dl),
        text: markPrefix(p.mark.dl) + markText(p.mark),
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
    const open = newEl('button', { class: 'btn primary', text: href ? (/keylol\.com/i.test(hostOf(href)) ? '打开帖子' : '打开下载页') : '链接无效' });
    if (href) open.addEventListener('click', () => window.open(href, '_blank', 'noopener'));
    else open.disabled = true;
    btns.appendChild(open);

    const copy = newEl('button', { class: 'btn', text: '复制链接' });
    if (href) {
      copy.addEventListener('click', () => {
        copyText(href).then((ok) => {
          copy.textContent = ok ? '已复制' : '复制失败';
          setTimeout(() => { copy.textContent = '复制链接'; }, 1400);
        });
      });
    } else copy.disabled = true;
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

    const altLinks = (p.alt || []).map(safeHttpUrl).filter(Boolean);
    if (altLinks.length) {
      const alt = newEl('div', { class: 'alt' });
      alt.appendChild(newEl('span', { text: '备用：' }));
      altLinks.forEach((u, i) => {
        const a = newEl('a', { href: u, target: '_blank', rel: 'noopener noreferrer', text: hostOf(u) || `备用${i + 1}` });
        alt.appendChild(a);
      });
      box.appendChild(alt);
    }
    return box;
  }

  function renderFound(id, name, lang, r18, other) {
    const ui = S.ui;
    clear(ui.body);


    if (!lang.length && !r18.length && !other.length) {
      ui.body.appendChild(newEl('div', { class: 'empty', text: '这条记录里没有可用链接。' }));
    }

    appendPatchList(ui.body, lang, card);

    if (r18.length) {
      const det = newEl('details', { class: 'r18box' });
      const sum = newEl('summary', { text: `R18 / 去码补丁（${r18.length} 条）` });
      det.appendChild(sum);
      appendPatchList(det, r18, card);
      ui.body.appendChild(det);
    }
    if (other.length) {
      const det = newEl('details', { class: 'otherbox' });
      const sum = newEl('summary', { text: `其他补丁（${other.length} 条）` });
      det.appendChild(sum);
      appendPatchList(det, other, card);
      ui.body.appendChild(det);
    }
    renderFoot();
  }

  // 详情读取失败 / 数据未同步：不再画成「无补丁」，给一个能重试的失败态
  function renderError(id, name, why) {
    const ui = S.ui;
    clear(ui.body);
    ui.body.appendChild(newEl('div', { class: 'empty', text: `《${name}》的补丁详情暂时读不到：${why}。` }));
    const row = newEl('div', { class: 'empty' });
    const btn = newEl('button', { class: 'ftswitch', text: '重试' });
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      refreshDetail(id);
    });
    row.appendChild(btn);
    ui.body.appendChild(row);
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
    rf.addEventListener('click', (e) => { e.stopPropagation(); refreshDetail(S.appid); });
    row.appendChild(rf);
    const sw = newEl('button', { class: 'ftswitch', text: '侧栏样式', title: '切换成 Steam 右栏信息块样式' });
    sw.addEventListener('click', () => setStyle('side'));
    row.appendChild(sw);
    ui.foot.appendChild(row);
  }


  /* ===================== 列表页封面标记 ===================== */
  // 三种样式：chip = 右下小标（默认）；bar = 底部条；ribbon = 右上丝带。off = 关闭。
  function loadMarkStyle() {
    try {
      const v = localStorage.getItem(MARK_KEY);
      return (v === 'off' || v === 'bar' || v === 'ribbon' || v === 'chip') ? v : 'chip';
    } catch (e) { return 'chip'; }
  }
  function saveMarkStyle(v) { try { localStorage.setItem(MARK_KEY, v); } catch (e) { /* ignore */ } }

  const MARK_CSS = `
  /* ===== 列表页封面标记（纸片风） ===== */
  .spb-mark{position:absolute;z-index:6;display:inline-flex;align-items:center;gap:4px;
    background:#FBF6EA !important;color:#26221C !important;border:1px solid #26221C;border-radius:7px 5px 8px 4px / 5px 8px 4px 7px;
    padding:2px 6px 2px 5px;font-size:11px;line-height:14px;font-family:KaiTi,STKaiti,"LXGW WenKai",serif;
    box-shadow:1px 2px 0 rgba(0,0,0,.35);cursor:pointer;text-decoration:none;pointer-events:auto;
    transform:rotate(-.6deg)}
  .spb-mark .dot{width:7px;height:7px;border-radius:50%;flex:none;box-shadow:inset 0 0 0 1px rgba(0,0,0,.35)}
  .spb-mark.ok .dot{background:#9BD7A8}
  .spb-mark.r18 .dot{background:#F5C46B}
  .spb-mark.other .dot{background:#93C5FD}
  .spb-mark .g{width:12px;height:12px;flex:none;background:#26221C;
    -webkit-mask:url("data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHZpZXdCb3g9JzAgMCAxMDAwIDEwMDAnPjxwYXRoIGQ9J00gODAuOTMgOTIxLjg0IFEgNDguNzggOTE4LjUxIDI0LjM5IDg5NC4xMiBRIDE2LjYzIDg4Ny40NyAxNi42MyA4ODEuOTMgUSAxNi42MyA4NzYuMzkgMzIuNzEgODY4LjA3IFEgNDguNzggODU5Ljc2IDY3LjYzIDgzNS4zNyBRIDE5NC4wMSA2NzEuMjkgMjY4LjI5IDU0My43OSBRIDI4Ny4xNCA1MTMuODYgMjk5LjMzIDUxMy44NiBRIDMwOC4yMCA1MTMuODYgMzA4LjIwIDUzMS4wNCBRIDMwOC4yMCA1NDguMjMgMjU2LjY1IDY1NC4xMCBRIDIwNS4xMCA3NTkuOTggMTMxLjkzIDg3Ni4zOSBRIDExNy41MiA4OTcuNDUgMTA4LjY1IDkwOS42NSBRIDk5Ljc4IDkyMS44NCA4Ni40NyA5MjEuODQgWiBNIDE1Ny40MyA0NjAuNjQgUSA4OC42OSAzOTYuMzQgMTQuNDEgMzQ1LjM0IFEgMC4wMCAzMzUuMzcgMC4wMCAzMjguMTYgUSAwLjAwIDMyMC45NSA4LjMxIDMwNC4zMiBRIDE2LjYzIDI4Ny42OSAyNS41MCAyODcuNjkgUSAzNC4zNyAyODcuNjkgNTQuMzIgMjk5Ljg5IFEgMTA3LjU0IDMyOC43MSAxNjIuOTcgMzcxLjk1IFEgMjE4LjQwIDQxNS4xOSAyMTguNDAgNDI5LjYwIFEgMjE4LjQwIDQ0NC4wMSAyMDMuOTkgNDU4Ljk4IFEgMTg5LjU4IDQ3My45NSAxODEuMjYgNDczLjk1IFEgMTcyLjk1IDQ3My45NSAxNTcuNDMgNDYwLjY0IFogTSAyNTQuOTkgMjQxLjEzIFEgMjA4LjQzIDE4NC41OSAxMjQuMTcgMTA1Ljg4IFEgMTA5Ljc2IDkyLjU3IDExMC44NiA4My4xNSBRIDExMS45NyA3My43MyAxMjIuNTEgNjEuNTMgUSAxMzMuMDQgNDkuMzMgMTQzLjAyIDUwLjQ0IFEgMTUyLjk5IDUxLjU1IDE3NS4xNyA2Ny42MyBRIDE5Ny4zNCA4My43MCAzMDQuODggMTkyLjM1IFEgMzE4LjE4IDIwNi43NiAzMTcuNjMgMjEzLjQxIFEgMzE3LjA3IDIyMC4wNyAzMTAuOTggMjMwLjA0IFEgMzA0Ljg4IDI0MC4wMiAyOTQuOTAgMjQ4Ljg5IFEgMjg0LjkyIDI1Ny43NiAyNzcuMTYgMjU2LjY1IFEgMjY5LjQwIDI1NS41NCAyNTQuOTkgMjQxLjEzIFogTSA3OTQuOTAgMTA0Ljc3IEwgODEwLjQyIDEwMy42NiBRIDgzOC4xNCAxMDMuNjYgODUwLjMzIDEyOS4xNiBRIDg1NS44OCAxMzkuMTQgODU1Ljg4IDE0NS43OSBRIDg1NS44OCAxNTIuNDQgODUwLjMzIDE1OS4wOSBRIDg0NC43OSAxNjUuNzQgODQzLjY4IDE3MC4xOCBRIDc4MS42MCAzNzguNjAgNjU3LjQzIDU2MC40MiBRIDgwMS41NSA3NTIuMjIgOTg3LjgwIDg4NC4xNSBRIDEwMDAuMDAgODkxLjkxIDEwMDAuMDAgOTAwLjIyIFEgMTAwMC4wMCA5MDguNTQgOTc4LjM4IDkyNi4yNyBRIDk1Ni43NiA5NDQuMDEgOTQyLjM1IDk0NC4wMSBRIDkyNy45NCA5NDQuMDEgOTIxLjI5IDkzNy4zNiBRIDc1My44OCA3OTUuNDUgNjE3LjUyIDYxNi45NiBRIDQ5NS41NyA3NzkuOTMgMzY2Ljk2IDg3Ni4zOSBRIDMxNC44NiA5MTUuMTkgMjgxLjYwIDkzMi45MyBRIDI0OC4zNCA5NTAuNjcgMjQzLjM1IDk1MC42NyBRIDIzOC4zNiA5NTAuNjcgMjM4LjM2IDkzOS4wMiBRIDIzOC4zNiA5MjcuMzggMjYzLjg2IDkwNi4zMiBRIDQ0NS42OCA3NTcuNzYgNTc3LjYxIDU2Mi42NCBRIDQ3My4zOSA0MDkuNjUgNDI0LjYxIDI5My4yNCBRIDQwNS43NiAyNDcuNzggNDA1Ljc2IDIzNy44MCBRIDQwNS43NiAyMjcuODMgNDIxLjg0IDIyMS43MyBRIDQzNy45MiAyMTUuNjMgNDQ5LjU2IDIxNS42MyBRIDQ2MS4yMCAyMTUuNjMgNDY4Ljk2IDIzMy4zNyBRIDU0Mi4xMyAzOTEuOTEgNjE2LjQxIDUwMy44OCBRIDcyNy4yNyAzMjIuMDYgNzY2LjA4IDE2Ny45NiBMIDQ0MS4yNCAxODcuOTIgUSA0MzAuMTYgMTg5LjAyIDQyMC4xOCAxODkuMDIgTCA0MDQuNjYgMTg5LjAyIFEgMzg1LjgxIDE4OS4wMiAzNzUuMjggMTc5LjA1IFEgMzY0Ljc1IDE2OS4wNyAzNTQuMjEgMTUxLjMzIFEgMzQzLjY4IDEzMy41OSAzNDMuNjggMTI2Ljk0IFEgMzQzLjY4IDEyMC4yOSAzNDkuMjIgMTIwLjI5IEwgMzU0Ljc3IDEyMC4yOSBRIDQwMy41NSAxMjQuNzIgNDA0LjY2IDEyNC43MiBMIDQxNS43NCAxMjQuNzIgWicgZmlsbD0nIzAwMCcvPjwvc3ZnPg==") center/contain no-repeat;mask:url("data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHZpZXdCb3g9JzAgMCAxMDAwIDEwMDAnPjxwYXRoIGQ9J00gODAuOTMgOTIxLjg0IFEgNDguNzggOTE4LjUxIDI0LjM5IDg5NC4xMiBRIDE2LjYzIDg4Ny40NyAxNi42MyA4ODEuOTMgUSAxNi42MyA4NzYuMzkgMzIuNzEgODY4LjA3IFEgNDguNzggODU5Ljc2IDY3LjYzIDgzNS4zNyBRIDE5NC4wMSA2NzEuMjkgMjY4LjI5IDU0My43OSBRIDI4Ny4xNCA1MTMuODYgMjk5LjMzIDUxMy44NiBRIDMwOC4yMCA1MTMuODYgMzA4LjIwIDUzMS4wNCBRIDMwOC4yMCA1NDguMjMgMjU2LjY1IDY1NC4xMCBRIDIwNS4xMCA3NTkuOTggMTMxLjkzIDg3Ni4zOSBRIDExNy41MiA4OTcuNDUgMTA4LjY1IDkwOS42NSBRIDk5Ljc4IDkyMS44NCA4Ni40NyA5MjEuODQgWiBNIDE1Ny40MyA0NjAuNjQgUSA4OC42OSAzOTYuMzQgMTQuNDEgMzQ1LjM0IFEgMC4wMCAzMzUuMzcgMC4wMCAzMjguMTYgUSAwLjAwIDMyMC45NSA4LjMxIDMwNC4zMiBRIDE2LjYzIDI4Ny42OSAyNS41MCAyODcuNjkgUSAzNC4zNyAyODcuNjkgNTQuMzIgMjk5Ljg5IFEgMTA3LjU0IDMyOC43MSAxNjIuOTcgMzcxLjk1IFEgMjE4LjQwIDQxNS4xOSAyMTguNDAgNDI5LjYwIFEgMjE4LjQwIDQ0NC4wMSAyMDMuOTkgNDU4Ljk4IFEgMTg5LjU4IDQ3My45NSAxODEuMjYgNDczLjk1IFEgMTcyLjk1IDQ3My45NSAxNTcuNDMgNDYwLjY0IFogTSAyNTQuOTkgMjQxLjEzIFEgMjA4LjQzIDE4NC41OSAxMjQuMTcgMTA1Ljg4IFEgMTA5Ljc2IDkyLjU3IDExMC44NiA4My4xNSBRIDExMS45NyA3My43MyAxMjIuNTEgNjEuNTMgUSAxMzMuMDQgNDkuMzMgMTQzLjAyIDUwLjQ0IFEgMTUyLjk5IDUxLjU1IDE3NS4xNyA2Ny42MyBRIDE5Ny4zNCA4My43MCAzMDQuODggMTkyLjM1IFEgMzE4LjE4IDIwNi43NiAzMTcuNjMgMjEzLjQxIFEgMzE3LjA3IDIyMC4wNyAzMTAuOTggMjMwLjA0IFEgMzA0Ljg4IDI0MC4wMiAyOTQuOTAgMjQ4Ljg5IFEgMjg0LjkyIDI1Ny43NiAyNzcuMTYgMjU2LjY1IFEgMjY5LjQwIDI1NS41NCAyNTQuOTkgMjQxLjEzIFogTSA3OTQuOTAgMTA0Ljc3IEwgODEwLjQyIDEwMy42NiBRIDgzOC4xNCAxMDMuNjYgODUwLjMzIDEyOS4xNiBRIDg1NS44OCAxMzkuMTQgODU1Ljg4IDE0NS43OSBRIDg1NS44OCAxNTIuNDQgODUwLjMzIDE1OS4wOSBRIDg0NC43OSAxNjUuNzQgODQzLjY4IDE3MC4xOCBRIDc4MS42MCAzNzguNjAgNjU3LjQzIDU2MC40MiBRIDgwMS41NSA3NTIuMjIgOTg3LjgwIDg4NC4xNSBRIDEwMDAuMDAgODkxLjkxIDEwMDAuMDAgOTAwLjIyIFEgMTAwMC4wMCA5MDguNTQgOTc4LjM4IDkyNi4yNyBRIDk1Ni43NiA5NDQuMDEgOTQyLjM1IDk0NC4wMSBRIDkyNy45NCA5NDQuMDEgOTIxLjI5IDkzNy4zNiBRIDc1My44OCA3OTUuNDUgNjE3LjUyIDYxNi45NiBRIDQ5NS41NyA3NzkuOTMgMzY2Ljk2IDg3Ni4zOSBRIDMxNC44NiA5MTUuMTkgMjgxLjYwIDkzMi45MyBRIDI0OC4zNCA5NTAuNjcgMjQzLjM1IDk1MC42NyBRIDIzOC4zNiA5NTAuNjcgMjM4LjM2IDkzOS4wMiBRIDIzOC4zNiA5MjcuMzggMjYzLjg2IDkwNi4zMiBRIDQ0NS42OCA3NTcuNzYgNTc3LjYxIDU2Mi42NCBRIDQ3My4zOSA0MDkuNjUgNDI0LjYxIDI5My4yNCBRIDQwNS43NiAyNDcuNzggNDA1Ljc2IDIzNy44MCBRIDQwNS43NiAyMjcuODMgNDIxLjg0IDIyMS43MyBRIDQzNy45MiAyMTUuNjMgNDQ5LjU2IDIxNS42MyBRIDQ2MS4yMCAyMTUuNjMgNDY4Ljk2IDIzMy4zNyBRIDU0Mi4xMyAzOTEuOTEgNjE2LjQxIDUwMy44OCBRIDcyNy4yNyAzMjIuMDYgNzY2LjA4IDE2Ny45NiBMIDQ0MS4yNCAxODcuOTIgUSA0MzAuMTYgMTg5LjAyIDQyMC4xOCAxODkuMDIgTCA0MDQuNjYgMTg5LjAyIFEgMzg1LjgxIDE4OS4wMiAzNzUuMjggMTc5LjA1IFEgMzY0Ljc1IDE2OS4wNyAzNTQuMjEgMTUxLjMzIFEgMzQzLjY4IDEzMy41OSAzNDMuNjggMTI2Ljk0IFEgMzQzLjY4IDEyMC4yOSAzNDkuMjIgMTIwLjI5IEwgMzU0Ljc3IDEyMC4yOSBRIDQwMy41NSAxMjQuNzIgNDA0LjY2IDEyNC43MiBMIDQxNS43NCAxMjQuNzIgWicgZmlsbD0nIzAwMCcvPjwvc3ZnPg==") center/contain no-repeat}
  .spb-mark .num{font-size:10px;opacity:.85;margin-left:1px;color:#26221C !important}
  .spb-mark:hover,.spb-mark:focus{background:#FBF6EA !important;color:#26221C !important;text-decoration:none !important}
  .spb-mark-box{position:absolute;overflow:hidden;pointer-events:none;z-index:5;border-radius:2px}
  .spb-mark.chip{right:6px;bottom:6px}
  .spb-mark.bar{left:0;right:0;bottom:0;border-radius:0;border-left:0;border-right:0;border-bottom:0;
    transform:none;box-shadow:0 -1px 0 rgba(0,0,0,.3);padding:3px 8px;justify-content:center}
  .spb-mark.ribbon{border-radius:2px;box-shadow:0 1px 0 rgba(0,0,0,.3);font-size:10px;white-space:nowrap;overflow:hidden}
  .spb-mark.ribbon.big{font-size:11px}
  .spb-mark.ribbon .num{font-size:12px;font-weight:700;opacity:1}
  .spb-mark .spb-inner{display:flex;align-items:center;justify-content:center;gap:4px;width:100%}
  .spb-mark.ribbon .spb-inner{transform:translateY(var(--spb-shift,0px))}
  .spb-mark.ribbon.tiny{font-size:10px;gap:2px}
  .spb-mark.ribbon.tiny .num{display:inline;font-size:10px;font-weight:700}
  .spb-mark.ribbon.compact .g{display:none}
`;
  function ensureMarkCss() {
    if (document.getElementById('spb-mark-css')) return;
    const st = document.createElement('style');
    st.id = 'spb-mark-css';
    st.textContent = MARK_CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  let markBusy = false, markPending = false;
  function markEntry(id) { return S.slim && S.slim[id]; }

  let marksIndexCheckedAt = 0, marksIndexRefreshing = null, marksIndexRetryAt = 0, marksIndexEpoch = 0;
  // 列表页首次装饰后异步刷新线上索引；10 分钟节流，避免 markScan 每 2.5 秒重复请求；有新数据才清标重绘
  function refreshIndexForMarks() {
    const now = Date.now();
    if (marksIndexRefreshing || now < marksIndexRetryAt || now - marksIndexCheckedAt < 10 * 60 * 1000) {
      return marksIndexRefreshing || Promise.resolve(false);
    }
    marksIndexCheckedAt = now;
    const epoch = marksIndexEpoch;
    marksIndexRefreshing = refreshIndex(false).then((rec) => {
      if (!rec || !rec.data) {
        marksIndexCheckedAt = 0;
        marksIndexRetryAt = Date.now() + 60 * 1000;
        return false;
      }
      if (epoch !== marksIndexEpoch) return false; // 等待期间已有更新索引写入，丢弃旧响应
      const idx = normalizeIndexData(rec.data);
      if (!Object.keys(idx.slim).length) {
        marksIndexCheckedAt = 0;
        marksIndexRetryAt = Date.now() + 60 * 1000;
        return false;
      }
      const changed = JSON.stringify(idx.slim) !== JSON.stringify(S.slim);
      S.slim = idx.slim;
      S.meta = Object.assign({}, S.meta, idx.meta);
      S.src = rec.source;
      marksIndexEpoch++;
      if (changed) remarkAllMarks();
      return true;
    }).catch(() => {
      marksIndexCheckedAt = 0; // 清掉成功节流，使下面的 1 分钟失败重试窗口真正生效
      marksIndexRetryAt = Date.now() + 60 * 1000; // 失败 1 分钟后允许重试，不空等 10 分钟
      return false;
    }).then((v) => { marksIndexRefreshing = null; return v; });
    return marksIndexRefreshing;
  }

  async function ensureIndexForMarks() {
    if (!Object.keys(S.slim).length) {
      try {
        const cached = gmGet(CACHE_INDEX, null);
        if (cached && cached.data) {
          const idx = normalizeIndexData(cached.data);
          if (Object.keys(idx.slim).length) {
            S.meta = idx.meta || S.meta;
            S.slim = idx.slim;
            S.src = cached.source || S.src;
          }
        }
      } catch (e) { /* 缓存损坏时继续尝试内嵌/在线索引 */ }
    }
    if (!Object.keys(S.slim).length) {
      try {
        const p = await loadSlim();
        if (p && !Object.keys(S.slim).length) {
          S.meta = p.meta || S.meta;
          S.slim = p.slim || {};
        }
      } catch (e) { /* ignore */ }
    }
    if (!Object.keys(S.slim).length) return false;
    refreshIndexForMarks();
    return true;
  }

  function markTarget(anchor) {
    let el = anchor;
    for (let i = 0; i < 8 && el; i++) {
      if (el.getAttribute && el.getAttribute('data-ds-appid')) return el;
      if (el.classList && (el.classList.contains('capsule') || el.classList.contains('search_result_row') ||
          el.classList.contains('salepreview') || el.classList.contains('wishlist_row') ||
          el.classList.contains('recommendation_card') || el.classList.contains('store_capsule'))) return el;
      el = el.parentElement;
    }
    const p = anchor.closest && anchor.closest('div');
    return p || anchor.parentElement;
  }

  function decorateCapsule(anchor) {
    ensureMarkCss();
    const m = /\/app\/(\d+)/.exec(anchor.getAttribute('href') || anchor.href || '');
    if (!m) return;
    const id = m[1];
    const entry = markEntry(id);
    if (!entry) return;
    // 促销活动页的横向条目（StoreSaleWidgetOuterContainer）：图片、标题、评测各是一条 /app/ 链接，
    // 只有图片那条该挂丝带；标题行那条不再画（否则同一条目会出现两条丝带）。
    const saleWidget = anchor.closest && anchor.closest('.StoreSaleWidgetOuterContainer');
    if (saleWidget && !anchor.querySelector('img')) return;
    let box = markTarget(anchor);
    // Steam 首页「因为您最近玩过… / 由您的好友推荐」这类推荐卡：一张大图 + 4 张小图，
    // 整张卡里有多条 /app/ 链接（按钮栏的「访问产品页面」、大图、原因游戏…）。
    // 丝带只挂在大图（a.capsule_image_ctn）右上角：别挂按钮栏，也别挂整行（会落到小图角上）。
    const recCard = anchor.closest && anchor.closest('.home_content.single');
    if (recCard) {
      const big = recCard.querySelector('a.capsule_image_ctn');
      if (big && (big.getAttribute('href') || '').indexOf('/app/' + id + '/') >= 0) box = big;
    }
    if (!box || box.querySelector('.spb-mark') || box.closest('#spb-root')) return;
    let probe = null;
    // 只在「宽扁整行」布局下把标记挪到左侧封面小图；大图卡片保持整卡，避免挂到 hover 时会被替换的图层上
    const rowCap = anchor.querySelector('.search_capsule');
    if (rowCap) {
      box = rowCap;
    } else {
      const br0 = box.getBoundingClientRect();
      // 卡片里可能被别的扩展叠了小图：Augmented Steam 的「抢先体验」角标（120×120 的 span.es_overlay）
      // 会插在封面图之前。取面积最大、且不是扩展自带的图当封面，别拿第一张 img 当 probe。
      let probeArea = 0;
      anchor.querySelectorAll('img').forEach(function (im) {
        const src = im.currentSrc || im.src || '';
        if (/^(chrome|moz|safari-web)-extension:/.test(src)) return;
        const rr = im.getBoundingClientRect();
        const ar = rr.width * rr.height;
        if (ar > probeArea) { probeArea = ar; probe = im; }
      });
      if (probe && br0.height > 0) {
        const ir0 = probe.getBoundingClientRect();
        const wide = br0.width > br0.height * 1.6;
        if (wide && ir0.width > 40 && ir0.width < br0.width * 0.55) {
          const cap = probe.parentElement;
          if (cap && !cap.closest('#spb-root')) box = cap;
        }
      }
    }
    if (box.hasAttribute('data-spb-done') || box.querySelector('.spb-mark')) return;
    const boxRect0 = box.getBoundingClientRect();
    if (boxRect0.width < 40 || boxRect0.height < 40) return;
    if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
    const total = Number(entry[1]) || 0;
    const r18 = Number(entry[2]) || 0;
    const other = Number(entry[3]) || 0;
    const cn = Math.max(0, total - r18 - other);
    if (!total) return;
    const kind = cn ? 'ok' : (r18 ? 'r18' : 'other');
    const label = cn ? `${total}` : (r18 ? `${r18}` : `${other}`);
    const titleParts = [];
    if (cn) titleParts.push(`汉化补丁 ${cn} 条`);
    if (r18) titleParts.push(`R18 补丁 ${r18} 条`);
    if (other) titleParts.push(`其他补丁 ${other} 条`);
    const a = newEl('a', {
      class: 'spb-mark ' + S.markStyle + ' ' + kind,
      href: '/app/' + id + '/',
      title: `${entry[0] || id}：` + titleParts.join('，') + '（点击进入商店页）',
      'data-spb-mark': id
    });
    // 内联定位：站点样式里有 a{position:relative!important} 之类，类选择器压不住
    a.style.setProperty('position', 'absolute', 'important');
    a.style.setProperty('z-index', '6', 'important');
    const _st = S.markStyle;
    if (_st === 'ribbon') {
      const W = box.getBoundingClientRect().width;
      const H = box.getBoundingClientRect().height;
      const m = Math.min(W, H);
      if (m < 130) {
        // 小图：还是折角丝带，但只放「汉」（条数在悬浮提示里）
        a.classList.add('tiny');
        if (m < 60) a.classList.add('compact');
        const T2 = Math.max(22, Math.min(26, Math.round(m * 0.34)));
        const p2 = Math.max(30, Math.min(46, Math.round(m * 0.55)));
        const L2 = Math.max(72, Math.round(p2 * 1.6 + T2 * 2));
        a.style.setProperty('display', 'inline-flex', 'important');
        a.style.setProperty('align-items', 'center', 'important');
        a.style.setProperty('justify-content', 'center', 'important');
        a.style.setProperty('box-sizing', 'border-box', 'important');
        a.style.setProperty('width', L2 + 'px', 'important');
        a.style.setProperty('height', T2 + 'px', 'important');
        a.style.setProperty('padding', '0', 'important');
        a.style.setProperty('right', Math.round(p2 / 2 - L2 / 2) + 'px', 'important');
        a.style.setProperty('top', Math.round(p2 / 2 - T2 / 2) + 'px', 'important');
        a.style.setProperty('left', 'auto', 'important');
        a.style.setProperty('bottom', 'auto', 'important');
        a.style.setProperty('transform', 'rotate(45deg)', 'important');
        a.style.setProperty('--spb-shift', '0px');
      } else {
        // 折角丝带：45° 斜跨右上角，切点/厚度/长度按卡片大小算
        const T = Math.max(20, Math.min(28, Math.round(m * 0.10)));
        const p = Math.max(40, Math.min(64, Math.round(m * 0.13)));
        const L = Math.max(86, Math.round(p * 1.6 + T * 2));
        a.classList.toggle('big', m >= 420);
        a.style.setProperty('width', L + 'px', 'important');
        a.style.setProperty('box-sizing', 'border-box', 'important');
        a.style.setProperty('justify-content', 'center', 'important');
        a.style.setProperty('padding', '0', 'important');
        a.style.setProperty('height', T + 'px', 'important');
        a.style.setProperty('line-height', T + 'px', 'important');
        a.style.setProperty('top', (Math.round(p / 2) - Math.round(T / 2)) + 'px', 'important');
        a.style.setProperty('right', (Math.round(p / 2) - Math.round(L / 2)) + 'px', 'important');
        a.style.setProperty('left', 'auto', 'important');
        a.style.setProperty('bottom', 'auto', 'important');
        a.style.setProperty('transform', 'rotate(45deg)', 'important');
        a.style.setProperty('--spb-shift', '0px');
      }
    } else if (_st === 'bar') {
      a.style.setProperty('left', '0', 'important');
      a.style.setProperty('right', '0', 'important');
      a.style.setProperty('bottom', '0', 'important');
      a.style.setProperty('top', 'auto', 'important');
      a.style.setProperty('transform', 'none', 'important');
    } else {
      a.style.setProperty('right', '6px', 'important');
      a.style.setProperty('bottom', '6px', 'important');
      a.style.setProperty('top', 'auto', 'important');
      a.style.setProperty('left', 'auto', 'important');
      a.style.setProperty('transform', 'rotate(-.6deg)', 'important');
    }
    const inner = newEl('span', { class: 'spb-inner' });
    inner.appendChild(newEl('span', { class: 'dot' }));
    inner.appendChild(newEl('span', { class: 'g' }));
    if (S.markStyle !== 'bar') inner.appendChild(newEl('span', { class: 'num', text: label }));
    else inner.appendChild(newEl('span', { class: 'num', text: (cn ? `有汉化 · ${total} 条补丁` : (r18 ? `仅 R18 · ${r18} 条` : `其他 · ${other} 条`)) }));
    a.appendChild(inner);
    try { box.setAttribute('data-spb-done', id); } catch (e) {}
    if (!a.style) { /* noop */ }
    const cs = window.getComputedStyle(box);
    if (cs.position === 'static') box.style.position = 'relative';
    a.addEventListener('click', (ev) => { ev.stopPropagation(); });
    // 用一层裁剪盒贴住整张卡片；卡片用 image 且足够大时贴住图片
    const img = probe || anchor.querySelector('img') || box.querySelector('img');
    const br = box.getBoundingClientRect();
    let left = 0, top = 0, w = br.width, h = br.height;
    if (img && S.markStyle !== 'ribbon') {
      const ir = img.getBoundingClientRect();
      if (ir.width * ir.height > br.width * br.height * 0.4) {
        left = ir.left - br.left; top = ir.top - br.top; w = ir.width; h = ir.height;
      }
    }
    const holder = newEl('div', { class: 'spb-mark-box' });
    holder.style.left = Math.round(left) + 'px';
    holder.style.top = Math.round(top) + 'px';
    holder.style.width = Math.round(w) + 'px';
    holder.style.height = Math.round(h) + 'px';
    box.appendChild(holder);
    holder.appendChild(a);
  }

  function markScan() {
    if (S.markStyle === 'off') return;
    if (!/store\.steampowered\.com$/.test(location.hostname)) return;
    if (appid()) return; // 游戏页交给面板
    const anchors = document.querySelectorAll('a[href*="/app/"]');
    if (!anchors.length) return;
    if (markBusy) { markPending = true; return; }
    markBusy = true;
    markPending = false;
    ensureIndexForMarks().then((ok) => {
      markBusy = false;
      if (!ok) { markPending = false; return; }
      if (markPending) { markPending = false; clearMarks(); markScan(); return; } // 期间有新 DOM 或清标重绘请求：清标后重新收集节点
      let n = 0;
      anchors.forEach((a) => { try { decorateCapsule(a); n++; } catch (e) { /* ignore */ } });
      if (n && !markObserver) {
        markObserver = new MutationObserver(() => { if (!markTimer) markTimer = setTimeout(() => { markTimer = 0; markScan(); }, 600); });
        markObserver.observe(document.body, { childList: true, subtree: true });
      }
    }).catch(() => { markBusy = false; markPending = false; });
  }
  let markObserver = null, markTimer = 0;

  /* 窗口缩放后封面尺寸变了：之前按旧尺寸算好的 holder/丝带 top、right 不会自己变 → 清掉重挂一遍 */
  function clearMarks() {
    document.querySelectorAll('.spb-mark-box').forEach((el) => { try { el.remove(); } catch (e) {} });
    document.querySelectorAll('.spb-mark').forEach((el) => { try { el.remove(); } catch (e) {} });
    document.querySelectorAll('[data-spb-done]').forEach((el) => { try { el.removeAttribute('data-spb-done'); } catch (e) {} });
  }
  function remarkAllMarks() {
    if (S.markStyle === 'off') return;
    if (markBusy) { markPending = true; return; } // 扫描中只登记，结束后由 markScan 清标重扫
    clearMarks();
    markScan();
  }
  let markResizeTimer = 0;
  try {
    window.addEventListener('resize', () => {
      if (S.markStyle === 'off') return;
      clearTimeout(markResizeTimer);
      markResizeTimer = setTimeout(remarkAllMarks, 250);
    }, { passive: true });
  } catch (e) {}

  /* =========================== 设置面板 =========================== */
  let stUi = null;
  const SET_CSS = `
    :host{all:initial}
    .veil{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:2147483001}
    .box{position:fixed;z-index:2147483002;left:50%;top:22%;transform:translateX(-50%);
      width:340px;max-width:calc(100vw - 32px);background:#1b2735;color:#c7d5e0;
      border:1px solid #33465c;border-radius:10px;box-shadow:0 18px 48px rgba(0,0,0,.5);
      font:13px/1.5 "Microsoft YaHei",system-ui,sans-serif;padding:14px 16px 12px}
    .hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
    .hd b{font-size:14px;color:#eaf1fb}
    .x{background:none;border:0;color:#8fa6bd;font-size:18px;line-height:1;cursor:pointer;padding:2px 4px}
    .x:hover{color:#eaf1fb}
    .lbl{font-size:12px;color:#8fa6bd;margin:10px 0 6px}
    .opt{display:block;width:100%;text-align:left;margin:0 0 6px;padding:7px 10px;cursor:pointer;
      background:#16212e;border:1px solid #2a3a4d;border-radius:7px;color:#c7d5e0;
      font:13px/1.4 inherit;position:relative}
    .opt .d{display:block;font-size:11.5px;color:#7f95ab;margin-top:1px}
    .opt:hover{border-color:#3d5570}
    .opt.on{border-color:#ffcb3d;background:#22303f;color:#fff}
    .opt.on::after{content:"✓";position:absolute;right:10px;top:7px;color:#ffcb3d;font-weight:700}
    .ft{display:flex;align-items:center;justify-content:space-between;margin-top:12px;border-top:1px solid #263546;padding-top:10px}
    .hint{font-size:11.5px;color:#7f95ab}
    .ok{background:#2a6f97;border:1px solid #3d8ab5;color:#fff;border-radius:6px;padding:5px 14px;cursor:pointer;font:13px inherit}
    .ok:hover{background:#3280ad}
  `;
  function openSettings() {
    if (stUi && stUi.host.isConnected) { stUi.refresh(); return; }
    const host = document.createElement('div');
    host.id = 'spb-settings';
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>' + SET_CSS + '</style>'
      + '<div class="veil"></div>'
      + '<div class="box" role="dialog" aria-label="角标设置">'
      + '  <div class="hd"><b>角标设置</b><button class="x" title="关闭">×</button></div>'
      + '  <div class="lbl">页面显示样式</div>'
      + '  <button class="opt" data-style="pill">角标<span class="d">右下角浮一小条，点开看补丁</span></button>'
      + '  <button class="opt" data-style="side">侧栏<span class="d">嵌进 Steam 右栏，不挡内容</span></button>'
      + '  <div class="lbl">列表页封面标记</div>'
      + '  <button class="opt" data-mark="chip">右下小标<span class="d">默认</span></button>'
      + '  <button class="opt" data-mark="bar">底部条</button>'
      + '  <button class="opt" data-mark="ribbon">右上丝带</button>'
      + '  <button class="opt" data-mark="off">关闭</button>'
      + '  <div class="ft"><span class="hint">改完立即生效，自动记住</span><button class="ok">完成</button></div>'
      + '</div>';
    document.documentElement.appendChild(host);

    const onKeyClose = (e) => { if (e.key === 'Escape') close(); };
    const close = () => {
      try { document.removeEventListener('keydown', onKeyClose, true); } catch (e) {}
      try { host.remove(); } catch (e) {}
      stUi = null;
    };
    const refresh = () => {
      root.querySelectorAll('[data-style]').forEach((b) => b.classList.toggle('on', b.dataset.style === S.style));
      root.querySelectorAll('[data-mark]').forEach((b) => b.classList.toggle('on', b.dataset.mark === (S.markStyle || 'chip')));
    };
    root.querySelector('.veil').addEventListener('click', close);
    root.querySelector('.x').addEventListener('click', close);
    root.querySelector('.ok').addEventListener('click', close);
    document.addEventListener('keydown', onKeyClose, true);
    root.querySelectorAll('[data-style]').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.style !== S.style) setStyle(b.dataset.style);
      refresh();
    }));
    root.querySelectorAll('[data-mark]').forEach((b) => b.addEventListener('click', () => {
      const v = b.dataset.mark;
      if (v !== S.markStyle) applyMarkStyle(v);
      refresh();
    }));
    refresh();
    stUi = { host, refresh };
  }
  function applyMarkStyle(v) {
    v = (v === 'bar' || v === 'ribbon' || v === 'off') ? v : 'chip';
    S.markStyle = v;
    saveMarkStyle(v);
    clearMarks();
    if (v !== 'off') markScan();
  }
  try { window.__spbSettings = openSettings; } catch (e) {}

  function cycleMarkStyle() {
    const order = ['chip', 'bar', 'ribbon', 'off'];
    const next = order[(order.indexOf(S.markStyle) + 1) % order.length];
    applyMarkStyle(next);
    return ({ chip: '右下小标', bar: '底部条', ribbon: '右上丝带', off: '关闭' })[next];
  }

  /* =========================== 生命周期 =========================== */
  function detach() {
    if (S.ui && S.ui._onKeyClose) {
      try { document.removeEventListener('keydown', S.ui._onKeyClose, true); } catch (e) {}
    }
    const old = document.getElementById('spb-root');
    if (old) old.remove();
    S.ui = null;
  }

  async function boot() {
    const id = appid();
    if (!id) { markScan(); return; }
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
    if (appid() !== id) return;
    S.meta = payload.meta || {};
    S.slim = payload.slim || {};
    if (!Object.keys(S.slim).length) return; // 没有索引就不打扰

    S.ready = true;
    build();
    render();

    // 后台拉一次线上索引：补上内置索引之后新入库的游戏（不阻塞首屏）
    refreshIndex().then((rec) => {
      if (!rec || !rec.data) return;
      if (S.appid !== id || !S.ready) return;
      const idx = normalizeIndexData(rec.data);
      Object.keys(idx.slim).forEach((k) => { S.slim[k] = idx.slim[k]; });
      S.meta = Object.assign({}, S.meta, idx.meta);
      S.src = rec.source;
      marksIndexEpoch++;
      if (S.ready) render();
    }).catch(() => {});

    let seen = !!gmGet('spb:seen', false);
    if (!seen) {
      try { seen = sessionStorage.getItem('spb:seen') === '1'; } catch (e) { /* ignore */ }
      if (seen) gmSet('spb:seen', true);
    }
    if (!seen && S.ui && S.ui.pill && S.ui.pill.classList.contains('ok')) toggle(true);
  }


  // Steam 是单页应用：地址变化时重建
  let lastPage = location.pathname + location.search;
  function watch() {
    setInterval(() => {
      const page = location.pathname + location.search;
      if (page === lastPage) return;
      lastPage = page;
      if (appid()) setTimeout(boot, 300);
      else { detach(); markScan(); }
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
          // 索引已加载时，库里没有的 appid 其 404/读取失败属于 orphan，应跳过而不是中断整次导出
          const hasIndex = Object.keys(S.slim).length > 0;
          const stale = items.filter((x) => !x.fresh && !(hasIndex && !S.slim[x.id])).map((x) => x.id);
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
            const mt = String(mine.t || '').trim();
            const cmT = String((cm && cm.title) || '').trim();
            // 已经作为社区实测入库、结论一致、标题修正也一致：不再导出
            if (cm && cmKind(cm) === markKind(mine) && (!mt || mt === cmT)) { skipped++; return; }
            const kind = markKind(mine);
            const rec = { checked_at: new Date(mine.ts || Date.now()).toISOString().slice(0, 10) };
            if (kind) rec.dl = kind;
            if (mt) rec.title = mt;
            picked[k] = rec;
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
      GM_registerMenuCommand('设置（显示样式 / 封面标记）', () => openSettings());
      GM_registerMenuCommand('刷新补丁数据', needPage(() => {
        try { gmSet(CACHE_INDEX, null); } catch (e) {}
        S.games = {}; S.src = null;
        refreshIndex().then((rec) => {
          if (rec && rec.data) {
            const idx = normalizeIndexData(rec.data);
            Object.keys(idx.slim).forEach((k) => { S.slim[k] = idx.slim[k]; });
            S.meta = Object.assign({}, S.meta, idx.meta);
            S.src = rec.source;
            marksIndexEpoch++;
          }
          render(); toast('已刷新补丁数据');
        }).catch(() => toast('刷新失败：网络或数据源不可用'));
        if (S.appid && S.slim && S.slim[S.appid]) ensureDetailFlow(S.appid, true);
      }));
      GM_registerMenuCommand('清除数据缓存', needPage(() => {
        try {
          for (let i = 0; i < 256; i++) gmSet('spb:d:b' + i, null);
          gmSet(CACHE_INDEX, null); gmSet(CACHE_META, null);
          gmSet('spb:d:idxLookupAt', null);
        } catch (e) {}
        S.games = {}; S.src = null; render();
        toast('已清除缓存，下拉详情会重新读取');
      }));
    }
  } catch (e) { /* ignore */ }

  boot();
  watch();
  setInterval(markScan, 2500);
  markScan();
})();
