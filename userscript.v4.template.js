// ==UserScript==
// @name         Steam 汉化补丁角标
// @namespace    steam-patch-badge
// @version      4.0.0
// @description  在 Steam 商店页显示这款游戏有没有汉化补丁、去哪下载；索引内嵌，补丁详情在线读取（可缓存、可手动刷新），数据来自 SteamPatchLibrary
// @description:en  Show whether a Steam game has a Chinese translation patch, with download links. Compact index bundled; patch details fetched online with cache.
// @author       L.Z.
// @homepageURL  https://github.com/lanlanLZ/steam-patch-badge
// @supportURL   https://github.com/lanlanLZ/steam-patch-badge/issues
// @license      MIT
// @icon         https://raw.githubusercontent.com/lanlanLZ/steam-patch-badge/main/docs/logo/icon-128.png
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
  const INDEX_B64 = '__SPB_DATA__';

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
    // 右栏不可用时只会临时显示角标；样式偏好仍是 side，允许再次点击重试
    if (next === S.style && S.ui && S.ui.mode === next) return;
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
    // 侧栏不可用只在本页临时退回角标，不改写用户保存的样式偏好
    if (S.style === 'side' && buildSide()) return;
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
      const t = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80);
      if (RIGHT_ANCHOR_RE.test(t)) return el;
    }
    return null;
  }

  function isShown(el) {
    if (!el || !el.getBoundingClientRect) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  // 原声音轨等页面没有语言块和在线人数块，退到右栏里可见的游戏信息块
  function findMetaAnchor() {
    const cols = Array.from(document.querySelectorAll('.rightcol'));
    const preferred = cols.filter((c) => c.classList.contains('game_meta_data'));
    const rest = cols.filter((c) => !c.classList.contains('game_meta_data'));
    for (const col of preferred.concat(rest)) {
      if (!isShown(col)) continue;
      for (const el of Array.from(col.querySelectorAll('.block'))) {
        if (el.closest('#spb-root') || el.querySelector('#spb-root')) continue;
        if (isShown(el) && (el.textContent || '').trim()) return el;
      }
    }
    return null;
  }

  function buildSide() {
    const lang = findLanguageAnchor();
    let anchor = lang;
    if (!anchor) {
      for (const rc of Array.from(document.querySelectorAll('.rightcol'))) {
        if (!isShown(rc)) continue;
        anchor = findRightColumnAnchor(rc);
        if (anchor) break;
      }
    }
    if (!anchor) anchor = findMetaAnchor();
    if (!anchor) {
      try { console.warn('[SPB] 当前页面没有可用的右侧信息栏，侧栏样式暂以角标显示'); } catch (e) { /* ignore */ }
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
      setStyle(b.dataset.style);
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
