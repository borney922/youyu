// 有余 v3：本子（封面 + 名字）→ 目录 → 一页一页的模板。省电、省空间版。
import { ART } from './art.js';
import { db } from './db.js';

const VERSION = '3.0.0';
const SCHEMA = 3;

/* =====================================================================
   小工具
   ===================================================================== */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const N = s => `<span class="n">${esc(s)}</span>`;
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');
const ds = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pd = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const today = () => ds(new Date());
const addDays = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ds(d); };
const WK = '日一二三四五六';
const WKM = '一二三四五六日';
const md = s => { const d = pd(s); return `${d.getMonth() + 1}.${d.getDate()}`; };
const ymOf = s => s.slice(0, 7);
const ymAdd = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const monthInfo = ym => { const [y, m] = ym.split('-').map(Number); const first = new Date(y, m - 1, 1); return { y, m, lead: (first.getDay() + 6) % 7, n: new Date(y, m, 0).getDate() }; };
const mondayOf = s => { const d = pd(s); return addDays(s, -((d.getDay() + 6) % 7)); };
const fmt1 = v => (Math.round(v * 10) / 10).toFixed(1);
const fmt2 = v => (Math.round(v * 100) / 100).toFixed(2);
const numv = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };

/* 图案里的编号：同一个画面每次画出来编号都一样，这样只更新变动的部分时，没变的图案不会重画 */
const ids = { r: 0, s: 0 }; let idp = 's';
function inst(svg) {
  const map = {}; const n = ++ids[idp];
  return svg.replace(/__I(\d+)__/g, (m, k) => (map[k] ||= `${idp}${n}_${k}`));
}

/* ---------- 图标 ---------- */
const IC = {
  back: '<path d="m15 5-7 7 7 7"/>', next: '<path d="m9 5 7 7-7 7"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  more: '<circle cx="5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="19" cy="12" r="1.4" fill="currentColor"/>',
  check: '<path d="m6 12.5 4 4 8-9"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/>',
  image: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4.5 3.5 3 3-2.5 4.5 4"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  cover: '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8 3.5v17"/>', download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  up: '<path d="m6 15 6-6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>', paste: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4V3h6v1"/>',
};
const ic = (n, size = 20, sw = 2) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none;display:block">${IC[n]}</svg>`;

/* ---------- 小余 / 朋友 / 贴纸 / 印章 ---------- */
const sizeSvg = (svg, w, ratio) => svg.replace(/^<svg width="\d+" height="\d+"/, `<svg width="${w}" height="${Math.round(w * ratio)}"`);
const yu = (pose = 'calm', size = 80, diecut = true) => sizeSvg(inst((diecut ? ART.yu : ART.yuPlain)[pose] || ART.yu.calm), size, 110 / 124);
const friendSvg = (k, size = 80) => sizeSvg(inst(ART.friends[k]), size, k.startsWith('gugu') ? 1 : 1);
const stk = (k, size = 48) => {
  if (k.startsWith('yu:')) return yu(k.slice(3), size * 1.1);
  if (k.startsWith('fr:')) return friendSvg(k.slice(3), size);
  return sizeSvg(inst(ART.stickers[k] || ART.stickers.star), size, 1);
};
const stkName = k => k.startsWith('yu:') || k.startsWith('fr:') ? '小余和朋友' : (ART.stkNames[k] || '贴纸');

const MINIFISH = 'M2 10C5 3 15 1 22 7l6-5c-1 4-1 12 0 16l-6-5C15 19 5 17 2 10z';
function stamp(text, ci, size = 46, rot = -8) {
  const c = ci ? `var(--a${ci})` : '#8c7f88', soft = ci ? `var(--s${ci})` : '#f2eef0';
  const t = String(text || '').slice(0, 3);
  const fs = t.length <= 2 ? 20 : 15;
  return `<svg width="${size}" height="${size}" viewBox="0 0 80 80" role="img" aria-label="${esc(t)}" style="display:block;flex:none;transform:rotate(${rot}deg)"><g><circle cx="40" cy="40" r="35" stroke-width="3.4" style="fill:${soft};stroke:${c}"/><circle cx="40" cy="40" r="28.5" fill="none" stroke-width="1.4" stroke-dasharray="3 3" style="stroke:${c}"/><path d="${MINIFISH}" transform="translate(26 9) scale(.95)" style="fill:${c}"/><text x="40" y="${t.length <= 2 ? 50 : 48}" text-anchor="middle" font-size="${fs}" style="fill:${c};font-family:var(--xw)">${esc(t)}</text><circle cx="16" cy="56" r="1.6" style="fill:${c}"/><circle cx="64" cy="56" r="1.6" style="fill:${c}"/></g></svg>`;
}
function mini(ci, state, size = 28) {
  if (state === 'done') return `<svg width="${size}" height="${size}" viewBox="0 0 30 30" aria-label="完成" role="img" style="display:block;flex:none"><circle cx="15" cy="15" r="13" style="fill:var(--a${ci})"/><circle cx="15" cy="15" r="10.5" fill="none" stroke="#fff" stroke-width="1" stroke-dasharray="2 2" opacity=".8"/><path d="${MINIFISH}" transform="translate(5.5 9) scale(.66)" fill="#fff"/></svg>`;
  if (state === 'skip') return `<svg width="${size}" height="${size}" viewBox="0 0 30 30" aria-label="没做到" role="img" style="display:block;flex:none"><circle cx="15" cy="15" r="13" fill="#c9bfc5"/><path d="M10.5 10.5l9 9M19.5 10.5l-9 9" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 30 30" aria-hidden="true" style="display:block;flex:none;opacity:${state === 'future' ? .45 : 1}"><circle cx="15" cy="15" r="12" fill="none" stroke-width="1.6" stroke-dasharray="3 3" style="stroke:var(--mute)" opacity=".5"/></svg>`;
}
function scaleSvg(val, delta) {
  const box = '<rect x="1.5" y="1.5" width="41" height="51" rx="9" fill="#fff" stroke-width="1.5" style="stroke:var(--ink)"/>';
  if (val == null) return `<svg width="44" height="54" viewBox="0 0 44 54" aria-hidden="true">${box}<path d="M11 13q11-8 22 0M22 9v4" fill="none" stroke-width="1.5" style="stroke:var(--ink)" opacity=".6"/></svg>`;
  const up = delta != null && delta > 0;
  const tri = delta == null || delta === 0 ? '' : (up ? '<path d="M18 33h8l-4-6z" fill="#c0503f"/>' : '<path d="M18 27h8l-4 6z" fill="#3f8a63"/>');
  const dt = delta == null ? '' : `<text x="22" y="45" text-anchor="middle" font-size="7.2" style="fill:var(--mute);font-family:var(--xw)">${delta === 0 ? '±0' : Math.abs(delta).toFixed(2)}kg</text>`;
  return `<svg width="44" height="54" viewBox="0 0 44 54" role="img" aria-label="${val} 公斤">${box}<rect x="5" y="6" width="34" height="17" rx="4" fill="#fff" stroke-width="1.3" style="stroke:var(--ink)"/><text x="22" y="19" text-anchor="middle" font-size="11" style="fill:var(--ink);font-family:var(--xw)">${fmt2(val)}</text>${tri}${dt}</svg>`;
}

/* ---------- 封面 ---------- */
function titleTag(t) {
  return `<div style="position:absolute;left:50%;top:22px;transform:translateX(-50%);min-width:104px;max-width:132px;padding:7px 12px 6px;background:#fffdf8;border-radius:8px;box-shadow:0 2px 0 rgba(0,0,0,.06);text-align:center"><div style="border:1.2px dashed #d9c6bf;border-radius:5px;padding:4px 6px;font-family:var(--xw);font-size:17px;line-height:1.2;color:#4a3340"><span class="cvt">${esc(t)}</span></div></div>`;
}
function coverHTML(book) {
  const t = book.coverTitle || book.name || '';
  if (book.coverId === 'photo' && book.photoKey) {
    const src = S.img[book.photoKey] || '';
    return `<div class="cv-photo" style="background-image:url('${src}')">${titleTag(t)}</div>`;
  }
  const c = ART.covers.find(c => c.id === book.coverId) || ART.covers[0];
  return inst(c.html).replace('⟦T⟧', `<span class="cvt">${esc(t)}</span>`);
}
const coverBox = (book, w) => `<div class="cv" style="width:${w}px;height:${Math.round(w * 230 / 170)}px"><div class="cv-in" style="transform:scale(${w / 170})">${coverHTML(book)}</div></div>`;

/* =====================================================================
   模板
   ===================================================================== */
const TPL = [
  { k: 'habit', n: '习惯打卡', cat: '打卡', w: 'cal', on: true },
  { k: 'drink', n: '饮品记录', cat: '打卡', w: 'cal', on: true },
  { k: 'weight', n: '体重记录', cat: '打卡', w: 'weight', on: true },
  { k: 'month', n: '月计划', cat: '计划', w: 'cal', on: true }, { k: 'week', n: '周计划', cat: '计划', w: 'list', on: true }, { k: 'day', n: '日计划', cat: '计划', w: 'time', on: true },
  { k: 'todo', n: 'Todo List', cat: '计划', w: 'list', on: true }, { k: 'list', n: '清单', cat: '计划', w: 'list', on: true },
  { k: 'money', n: '收支记录', cat: '记账', w: 'table', on: true }, { k: 's30', n: '30 天存钱', cat: '记账', w: 'coins', on: true }, { k: 's100', n: '100 天存钱', cat: '记账', w: 'coins', on: true },
  { k: 'read', n: '阅读记录', cat: '档案', w: 'card', on: true }, { k: 'movie', n: '观影记录', cat: '档案', w: 'card', on: true }, { k: 'travel', n: '旅行记录', cat: '档案', w: 'travel', on: true },
  { k: 'recipe', n: '食谱', cat: '档案', w: 'card', on: true }, { k: 'meals', n: '每日食谱', cat: '档案', w: 'table', on: true },
];
const tplOf = k => TPL.find(t => t.k === k);
const BLANK = {
  habit: () => ({ habits: [], log: {} }), drink: () => ({ days: {} }), weight: () => ({ entries: {}, target: null, height: null }),
  month: () => ({ days: {}, goals: {}, notes: {} }), week: () => ({ items: {}, focus: {}, stk: {} }), day: () => ({ blocks: {}, extra: {} }),
  todo: () => ({ items: [] }), list: () => ({ groups: [] }), money: () => ({ items: [] }), s30: () => ({ cells: {}, goal: null }), s100: () => ({ done: {} }),
  read: () => ({ books: [] }), movie: () => ({ items: [] }), travel: () => ({ trips: [] }), recipe: () => ({ items: [] }), meals: () => ({ days: {} }),
};

const THEMES = [
  { k: 'milk', n: '奶茶暖色', d: '温柔、有手帐感（默认）' }, { k: 'morandi', n: '莫兰迪', d: '灰一点、安静、成熟' }, { k: 'sakura', n: '樱花晚霞', d: '粉紫梦幻，和水彩封面最搭' },
  { k: 'mist', n: '雾蓝星空', d: '安静的蓝紫，像夜里的天空' }, { k: 'matcha', n: '奶油抹茶', d: '清爽的绿 + 奶油色' },
];

/* =====================================================================
   状态与存储（v3：本子 → 目录 → 页面）
   ===================================================================== */
const S = { meta: null, books: [], data: {}, img: {}, need: new Set(), uploads: [], pickUploads: [], ym: {}, tplTab: '全部', route: '', sheetSubmit: null, sheetCtx: null, filter: {}, tab: {}, rcheck: {}, todoAll: null, todoDue: null, arrange: null, backup: null };

async function load() {
  await db.ready();
  let meta = await db.get('meta');
  if (meta && (meta.schema || 1) < SCHEMA) { await db.clear(); meta = null; }  // 旧版结构：按约定清空，从新结构开始
  S.meta = meta || { schema: SCHEMA, theme: 'milk', lastBackup: null, created: Date.now(), isz: {} };
  S.meta.schema = SCHEMA; S.meta.isz ||= {};
  if (!meta) await saveMeta();
  S.books = (await db.get('books')) || [];
  for (const b of S.books) b.pages ||= [];
  applyTheme();
}
const saveMeta = () => db.set('meta', S.meta);
const saveBooks = () => db.set('books', S.books);
function findPage(pid) { for (const bk of S.books) { const pg = bk.pages.find(x => x.id === pid); if (pg) return { pg, bk }; } return { pg: null, bk: null }; }
const allPages = () => S.books.flatMap(bk => bk.pages.map(pg => ({ pg, bk })));
async function getData(id) {
  if (!S.data[id]) {
    const { pg } = findPage(id);
    const got = await db.get('p:' + id);
    S.data[id] = pg && BLANK[pg.tpl] ? Object.assign(BLANK[pg.tpl](), got || {}) : (got || {});
  }
  return S.data[id];
}
async function saveData(id) {
  await db.set('p:' + id, S.data[id]);
  const { pg, bk } = findPage(id);
  if (pg) { pg.updated = bk.updated = Date.now(); await saveBooks(); }
  askPersist();
}
let persistAsked = false;
async function askPersist() {
  if (persistAsked) return; persistAsked = true;
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) { }
}
function applyTheme() { document.documentElement.dataset.theme = S.meta.theme || 'milk'; }

/* ---------- 照片：直接存图片本身（不转成文字），只读当前页要用的 ---------- */
const blobToDataURL = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
function dataURLtoParts(u) {
  const m = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(u || ''); if (!m) return null;
  const bin = m[2] ? atob(m[3]) : decodeURIComponent(m[3]);
  const buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  return { type: m[1] || 'image/jpeg', buf: buf.buffer };
}
const toURL = v => !v ? '' : typeof v === 'string' ? v : v.buf ? URL.createObjectURL(new Blob([v.buf], { type: v.type || 'image/jpeg' })) : (v instanceof Blob ? URL.createObjectURL(v) : '');
async function putImage(blob) {
  const key = 'img:' + newId();
  if (db.usingFallback) { const u = await blobToDataURL(blob); await db.set(key, u); S.img[key] = u; }
  else { await db.set(key, { type: blob.type, buf: await blob.arrayBuffer() }); S.img[key] = URL.createObjectURL(blob); }
  S.meta.isz[key] = blob.size; await saveMeta();
  S.need.add(key); S.uploads.push(key);
  return key;
}
async function loadImages(keys) {
  for (const k of keys) {
    if (!k) continue; S.need.add(k);
    if (S.img[k] === undefined) S.img[k] = toURL(await db.get(k));
  }
}
function openFormKeys() {
  const out = [...S.uploads, ...S.pickUploads];
  if (S.pick && S.pick.photoKey) out.push(S.pick.photoKey);
  document.querySelectorAll('#sf input[type=hidden]').forEach(i => { if (i.value.startsWith('img:')) out.push(i.value); });
  return out;
}
function releaseImages() {
  const keep = new Set([...S.need, ...openFormKeys()]);
  for (const k of Object.keys(S.img)) if (!keep.has(k)) { const u = S.img[k]; if (u && u.startsWith('blob:')) URL.revokeObjectURL(u); delete S.img[k]; }
}
async function dropImage(k) {
  await db.del(k); const u = S.img[k]; if (u && u.startsWith('blob:')) URL.revokeObjectURL(u);
  delete S.img[k]; delete S.meta.isz[k];
}
/* 清理没有被任何记录用到的照片；candidates 有值时只检查这几张 */
async function gcImages(candidates) {
  const ref = new Set();
  for (const bk of S.books) {
    if (bk.photoKey) ref.add(bk.photoKey);
    for (const pg of bk.pages) imagesOf(pg, await getData(pg.id)).forEach(k => ref.add(k));
  }
  const open = $('#sheet-root').innerHTML ? openFormKeys() : (S.pick && S.pick.photoKey ? [S.pick.photoKey] : []);
  open.forEach(k => ref.add(k));
  const list = candidates || (await db.keys()).filter(k => String(k).startsWith('img:'));
  let n = 0, bytes = 0;
  for (const k of list) if (!ref.has(k)) { bytes += S.meta.isz[k] || 0; await dropImage(k); n++; }
  S.meta.lastGc = Date.now(); await saveMeta();
  return { n, bytes };
}

/* 照片压缩：长边最多 1080（手机上看清楚就好）。有透明背景的抠图保留透明。 */
function compressImage(file, max = 1080) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * s)), h = Math.max(1, Math.round(img.naturalHeight * s));
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      cv.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      const alpha = /png|webp|gif/.test(file.type);
      const done = b => { cv.width = cv.height = 0; b ? resolve(b) : reject(new Error('图片读不出来')); };
      if (!alpha) return cv.toBlob(done, 'image/jpeg', .72);
      cv.toBlob(b => { if (b && b.type === 'image/webp') done(b); else cv.toBlob(done, 'image/png'); }, 'image/webp', .8);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('图片读不出来')); };
    img.src = url;
  });
}

/* =====================================================================
   界面外壳：路由、弹出面板、提示、只更新变动的部分
   ===================================================================== */
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 1800); }

function openSheet(title, body, onSubmit = null, ctx = null) {
  S.sheetSubmit = onSubmit; S.sheetCtx = ctx; S.uploads = [];
  $('#sheet-root').innerHTML = `<div class="scrim" data-a="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="grab"></div><h3>${esc(title)}</h3><form id="sf" autocomplete="off">${body}</form></div></div>`;
  document.body.style.overflow = 'hidden';
}
function refreshSheet(body) { const f = $('#sf'); if (f) f.innerHTML = body; }
function closeSheet() {
  const wasOpen = !!$('#sheet-root').innerHTML;
  const cand = [...S.uploads, ...S.replaced || []];
  $('#sheet-root').innerHTML = ''; document.body.style.overflow = ''; S.sheetSubmit = null; S.sheetCtx = null; S.uploads = []; S.replaced = [];
  if (wasOpen && cand.length) setTimeout(() => gcImages(cand).then(releaseImages), 0);
}

function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
function back() { if (history.length > 1 && S.cameFromApp) history.back(); else go('#/'); }
function parseRoute() {
  const h = location.hash.replace(/^#/, '') || '/';
  const p = h.split('/').filter(Boolean);
  return { h, p };
}

/* 把新画面和旧画面比较，只改有变化的地方（没变的封面、贴纸不会重画） */
function patch(root, html) { const t = document.createElement('template'); t.innerHTML = html; morphKids(root, t.content); }
function sameNode(a, b) { return a.nodeType === b.nodeType && a.nodeName === b.nodeName && (a.nodeType !== 1 || a.getAttribute('data-key') === b.getAttribute('data-key')); }
function morphKids(a, b) {
  const an = [...a.childNodes], bn = [...b.childNodes];
  bn.forEach((y, i) => { const x = an[i]; if (!x) a.appendChild(y); else if (sameNode(x, y)) morph(x, y); else a.replaceChild(y, x); });
  for (let i = bn.length; i < an.length; i++) an[i].remove();
}
function morph(x, y) {
  if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; return; }
  for (const { name } of [...x.attributes]) if (!y.hasAttribute(name) && !(name === 'open' && x.nodeName === 'DETAILS')) x.removeAttribute(name);
  for (const { name, value } of [...y.attributes]) if (x.getAttribute(name) !== value) x.setAttribute(name, value);
  const tag = x.nodeName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    if (x !== document.activeElement) { const v = tag === 'TEXTAREA' ? y.textContent : (y.getAttribute('value') ?? ''); if (x.type !== 'file' && x.value !== v) x.value = v; }
    if (tag === 'TEXTAREA') return;
  }
  morphKids(x, y);
}

let renderSeq = 0;
async function render() {
  const tok = ++renderSeq;  // 连续点很快时，只显示最后一次的画面
  const { h, p } = parseRoute();
  const sameRoute = S.route === h;
  S.need = new Set(); ids.r = 0; idp = 'r';
  let html = '';
  try {
    if (!p.length) html = await viewHome();
    else if (p[0] === 'new') html = await viewCoverPick({});
    else if (p[0] === 'edit') html = await viewCoverPick({ edit: p[1] });
    else if (p[0] === 'settings') html = await viewSettings();
    else if (p[0] === 'b') {
      const bk = S.books.find(x => x.id === p[1]);
      if (!bk) { idp = 's'; go('#/'); return; }
      html = p[2] === 'add' ? viewAddPage(bk) : await viewDirectory(bk);
    } else if (p[0] === 'p') {
      const { pg } = findPage(p[1]);
      if (!pg) { idp = 's'; go('#/'); return; }
      const d = await getData(pg.id);
      await loadImages(pageImages(pg, d, p));
      const V = {
        habit: () => p[2] === 'h' ? viewHabitDetail(pg, d, p[3]) : viewHabits(pg, d), drink: () => viewDrinks(pg, d), weight: () => viewWeight(pg, d),
        month: () => viewMonth(pg, d), week: () => viewWeek(pg, d), day: () => viewDay(pg, d), todo: () => viewTodo(pg, d), list: () => viewList(pg, d),
        money: () => viewMoney(pg, d), s30: () => viewS30(pg, d), s100: () => viewS100(pg, d), read: () => viewRead(pg, d), movie: () => viewMovie(pg, d),
        travel: () => p[2] === 't' ? viewTrip(pg, d, p[3]) : viewTravel(pg, d), recipe: () => p[2] === 'r' ? viewRecipe(pg, d, p[3]) : viewRecipes(pg, d), meals: () => viewMeals(pg, d),
      };
      html = await V[pg.tpl]();
    } else { idp = 's'; go('#/'); return; }
  } finally { idp = 's'; }
  if (tok !== renderSeq) return;
  const app = $('#app');
  if (sameRoute && S.route === h) patch(app, html); else { app.innerHTML = html; window.scrollTo(0, 0); S.route = h; }
  releaseImages();
}
/* 每一页只读它现在要显示的照片 */
function pageImages(pg, d, p) {
  if (pg.tpl === 'drink') return [];  // 饮品页自己只读当月的
  if (pg.tpl === 'meals') { const sel = S.ym[pg.id + ':d'] || today(); return imagesOf(pg, (d.days || {})[sel] || {}); }
  if (pg.tpl === 'travel') { const tr = p[2] === 't' && d.trips.find(x => x.id === p[3]); return tr ? imagesOf(pg, tr) : []; }
  return imagesOf(pg, d);
}

/* =====================================================================
   首页：我的本子
   ===================================================================== */
function relTime(t) {
  if (!t) return '';
  const d = new Date(t), now = new Date();
  if (ds(d) === ds(now)) return `今天 ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (ds(d) === addDays(ds(now), -1)) return '昨天';
  return `${d.getMonth() + 1}.${d.getDate()}`;
}
function backupBanner() {
  if (!S.books.some(b => b.pages.length)) return '';
  const last = S.meta.lastBackup, now = Date.now();
  const days = last ? Math.floor((now - last) / 864e5) : Math.floor((now - (S.meta.created || now)) / 864e5);
  if (last ? days < 14 : days < 7) return '';
  return `<div class="banner">${yu('surprise', 40, false)}<span style="flex:1">${last ? `已经 ${N(days)} 天没备份了` : '还没有备份过记录'}，存一份到"文件"更安心。</span><button class="btn" data-a="go" data-to="#/settings">去备份</button></div>`;
}
async function viewHome() {
  const now = new Date();
  const W = Math.min(window.innerWidth, 480);
  const cw = Math.floor((W - 40 - 16) / 2);
  const books = [...S.books].sort((a, b) => (b.updated || 0) - (a.updated || 0));
  await loadImages(books.map(b => b.photoKey).filter(Boolean));
  const list = books.map(bk => `<div class="book" data-key="${bk.id}"><button class="cvbtn" data-a="go" data-to="#/b/${bk.id}" aria-label="打开 ${esc(bk.name)}">${coverBox(bk, cw)}</button><div class="bk-meta"><div><b>${esc(bk.name)}</b><small>${N(bk.pages.length)} 页 · ${N(relTime(bk.updated))}</small></div><button class="more" data-a="bookmenu" data-id="${bk.id}" aria-label="${esc(bk.name)} 的选项">${ic('more')}</button></div></div>`).join('');
  const empty = `<div class="card empty" style="margin:14px 20px 0"><div class="yu">${yu('bubble', 120)}</div><p style="margin:0 0 4px;font:400 20px var(--xw)">还没有本子</p><p class="muted small" style="margin:0 0 14px">先选一个封面、取个名字（例如 ${now.getFullYear()}），再一页一页加模板。</p><button class="btn" data-a="go" data-to="#/new">${ic('plus')}新建第一本</button></div>`;
  return `<header class="top"><div><div class="sub muted small">有余 · ${now.getMonth() + 1}月${now.getDate()}日 星期${WK[now.getDay()]}</div><h1 style="margin:2px 0 0;font:400 34px/1.15 var(--xw)"><span class="hl">我的本子</span></h1></div>
<div class="row"><span class="avatar">${yu(books.length ? 'happy' : 'calm', 46, false)}</span><button class="ib" data-a="go" data-to="#/settings" aria-label="设置">${ic('gear')}</button></div></header>
${backupBanner()}
${books.length ? `<div class="grid2">${list}</div>` : empty}
<button class="fab" data-a="go" data-to="#/new">${ic('plus', 22, 2.5)}新本子</button>`;
}
function bookMenu(id) {
  const bk = S.books.find(x => x.id === id); if (!bk) return;
  openSheet(bk.name, `<div class="menu"><button type="button" data-a="go" data-to="#/edit/${bk.id}">${ic('cover')}改名字和封面</button><button type="button" class="del" data-a="arm" data-do="delbook" data-id="${bk.id}">${ic('trash')}<span>删除这本本子</span></button></div><p class="muted small" style="margin:10px 4px 0">删除后，里面 ${N(bk.pages.length)} 页的记录和照片会一起删掉，空间也会释放，没办法恢复。</p>`);
}

/* =====================================================================
   新本子：先选封面，再取名字
   ===================================================================== */
async function viewCoverPick({ edit }) {
  let bk;
  if (edit) { bk = S.books.find(x => x.id === edit); if (!bk) return viewHome(); }
  const key = edit || 'new';
  const y = String(new Date().getFullYear());
  const st = S.pick && S.pick.key === key ? S.pick : (S.pick = { key, name: edit ? bk.name : y, title: edit ? (bk.coverTitle || bk.name) : y, coverId: edit ? bk.coverId : ART.covers[0].id, photoKey: edit ? bk.photoKey : null, titleTouched: !!edit });
  if (st.photoKey) await loadImages([st.photoKey]);
  const fake = { name: st.name, coverTitle: st.title };
  const W = Math.min(window.innerWidth, 480);
  const cw = Math.min(110, Math.floor((W - 48 - 20) / 3));
  const opts = [...(st.photoKey ? [{ id: 'photo' }] : []), ...ART.covers];
  const grid = opts.map(c => `<button type="button" class="pick ${c.id === st.coverId ? 'on' : ''}" data-key="${c.id}" data-a="pickcover" data-id="${c.id}" aria-label="${c.id === 'photo' ? '我的照片封面' : esc(c.name)}" aria-pressed="${c.id === st.coverId}"><span class="ok">${ic('check', 16, 2.8)}</span>${coverBox({ ...fake, coverId: c.id, photoKey: st.photoKey }, cw)}</button>`).join('');
  return `<div class="bar"><button class="ib" data-a="back" aria-label="返回">${ic('back', 22)}</button><span class="ttl2">${edit ? '改名字和封面' : '新本子'}</span></div>
<div style="padding:18px 24px 0">
<div class="row" style="justify-content:space-between;margin:0 0 14px"><span class="step"><i>1</i>选一个封面</span><label class="btn ghost" style="min-height:40px;font-size:14px;padding:0 14px;border-radius:20px;font-family:var(--sans)">${ic('image', 16)}用照片<input type="file" accept="image/*" id="f-photo" hidden></label></div>
<div class="covers">${grid}</div>
<div class="step" style="margin:26px 0 10px"><i>2</i>取名字</div>
<label class="field"><span>本子名字</span><input class="uline" id="f-name" value="${esc(st.name)}" maxlength="20" placeholder="例如：${y}"><span class="hint">显示在首页列表</span></label>
<label class="field"><span>封面书名</span><input class="uline" id="f-title" value="${esc(st.title)}" maxlength="12"><span class="hint">写在封面上的字，可以和本子名字不一样，以后也能改</span></label>
<button class="btn block" style="margin:22px 0 30px" data-a="savebook" data-edit="${edit || ''}">${edit ? '保存' : '完成，打开本子'}</button></div>`;
}
async function saveBook(edit) {
  const st = S.pick;
  const name = (st.name || '').trim() || String(new Date().getFullYear());
  const title = (st.title || '').trim() || name;
  const cand = [...S.pickUploads];
  let to;
  if (edit) {
    const bk = S.books.find(x => x.id === edit);
    if (bk.photoKey) cand.push(bk.photoKey);
    Object.assign(bk, { name, coverTitle: title, coverId: st.coverId, photoKey: st.coverId === 'photo' ? st.photoKey : null, updated: Date.now() });
    to = '#/b/' + bk.id; toast('已保存');
  } else {
    const bk = { id: newId(), name, coverTitle: title, coverId: st.coverId, photoKey: st.coverId === 'photo' ? st.photoKey : null, pages: [], created: Date.now(), updated: Date.now() };
    S.books.push(bk); to = '#/b/' + bk.id;
  }
  await saveBooks(); askPersist();
  S.pick = null; S.pickUploads = [];
  if (cand.length) await gcImages(cand);
  location.replace(to);
}
async function deleteBook(id) {
  const bk = S.books.find(x => x.id === id); if (!bk) return;
  for (const pg of bk.pages) { await db.del('p:' + pg.id); delete S.data[pg.id]; }
  S.books = S.books.filter(x => x.id !== id); await saveBooks();
  closeSheet(); await gcImages(); toast('已删除'); go('#/');
}

/* =====================================================================
   本子里面：目录
   ===================================================================== */
const TICON = { habit: 'star', drink: 'milktea', weight: 'dumbbell', month: 'calendar', week: 'clipboard', day: 'clock', todo: 'memo', list: 'pin', money: 'wallet', s30: 'piggy', s100: 'coin', read: 'openbook', movie: 'popcorn', travel: 'suitcase', recipe: 'egg', meals: 'friedrice' };
async function viewDirectory(bk) {
  const arr = S.arrange === bk.id;
  if (bk.photoKey) await loadImages([bk.photoKey]);
  const rows = bk.pages.map((pg, i) => arr
    ? `<div class="pgrow arr" data-key="${pg.id}"><span class="pgt"><b>${esc(pg.name)}</b><small>${tplOf(pg.tpl).n}</small></span><span class="pgops"><button class="ib sm" data-a="pgmove" data-id="${pg.id}" data-v="-1" ${i ? '' : 'disabled'} aria-label="往上移">${ic('up', 18)}</button><button class="ib sm" data-a="pgmove" data-id="${pg.id}" data-v="1" ${i < bk.pages.length - 1 ? '' : 'disabled'} aria-label="往下移">${ic('down', 18)}</button><button class="ib sm" data-a="pgrename" data-id="${pg.id}" aria-label="改页名">${ic('pen', 16)}</button><button class="ib sm del" data-a="arm" data-do="delpage" data-id="${pg.id}" aria-label="删除这一页">${ic('trash', 16)}</button></span></div>`
    : `<button class="pgrow" data-key="${pg.id}" data-a="go" data-to="#/p/${pg.id}"><span class="pgno n">${i + 1}</span><span class="pgic">${stk(TICON[pg.tpl], 34)}</span><span class="pgt"><b>${esc(pg.name)}</b><small>${tplOf(pg.tpl).n}${pg.updated ? ' · ' + relTime(pg.updated) : ''}</small></span>${ic('next', 18)}</button>`).join('');
  return `<header class="top"><button class="ib" data-a="go" data-to="#/" aria-label="回到首页">${ic('back')}</button><button class="ib" data-a="bookmenu" data-id="${bk.id}" aria-label="本子选项">${ic('more')}</button></header>
<div class="dirhead">${coverBox(bk, 78)}<div><div class="sub muted small">目录 · ${N(bk.pages.length)} 页</div><h1><span class="hl">${esc(bk.name)}</span></h1></div></div>
<div class="wrap">${bk.pages.length ? `<div class="row" style="justify-content:flex-end;margin:0 2px 8px"><button class="linkbtn" data-a="arrange" data-id="${bk.id}">${arr ? '完成' : '整理目录'}</button></div><div class="card pglist">${rows}</div>${arr ? '<p class="muted small" style="margin:10px 4px 0">用上下箭头调整顺序；删除要点两次确认，那一页的记录和照片会一起删掉。</p>' : ''}`
      : `<div class="card empty"><div class="yu">${yu('plan', 110)}</div><p style="margin:0 0 4px;font:400 19px var(--xw)">这本还没有页面</p><p class="muted small" style="margin:0">点下面的「加一页」，选一个模板放进来。<br>同一个模板可以加很多页，例如每个月一页月计划。</p></div>`}
${arr ? '' : `<button class="dashed" style="margin-top:12px" data-a="go" data-to="#/b/${bk.id}/add">${ic('plus')}加一页</button>`}</div>`;
}
function viewAddPage(bk) {
  const cats = ['全部', '打卡', '计划', '记账', '档案'];
  const list = TPL.filter(t => S.tplTab === '全部' || t.cat === S.tplTab);
  return `<div class="bar"><button class="ib" data-a="go" data-to="#/b/${bk.id}" aria-label="回到目录">${ic('back', 22)}</button><span class="ttl2">加一页到「${esc(bk.name)}」</span></div>
<div class="pad" style="padding-top:12px"><div class="tabs" role="tablist">${cats.map(c => `<button role="tab" aria-selected="${c === S.tplTab}" class="${c === S.tplTab ? 'on' : ''}" data-a="tpltab" data-v="${c}">${c}</button>`).join('')}</div>
<div class="grid3">${list.map(t => `<button class="tpl" data-key="${t.k}" data-k="${t.k}" data-a="addpage" data-bid="${bk.id}" aria-label="${t.n}"><span class="pv">${ART.wires[t.w]}</span><span class="nm">${t.n}</span></button>`).join('')}</div>
<p class="muted small" style="margin:20px 0">点一个模板 → 取页名 → 放进这本本子的目录最后。</p></div>`;
}
function addPageSheet(bk, tpl) {
  const t = tplOf(tpl);
  const habitSrc = tpl === 'habit' ? allPages().filter(o => o.pg.tpl === 'habit') : [];
  const src = [];
  for (const o of habitSrc) src.push(o);
  openSheet(`加一页 · ${t.n}`, `${fIn('name', '页名', t.n, 'maxlength="20" required')}${src.length ? `<label class="field"><span>沿用习惯（打卡记录从零开始）</span><select class="in" name="from"><option value="">不沿用，从空白开始</option>${src.map(o => `<option value="${o.pg.id}">${esc(o.bk.name)} · ${esc(o.pg.name)}</option>`).join('')}</select></label>` : ''}<div class="acts"><button type="button" class="btn ghost" data-a="close">取消</button><button class="btn">加进去</button></div>`,
    async f => {
      const name = String(f.get('name') || '').trim() || t.n;
      const pg = { id: newId(), tpl, name, created: Date.now(), updated: Date.now() };
      const d = BLANK[tpl]();
      const from = f.get('from');
      if (from) { const sd = await getData(from); d.habits = sd.habits.map(h => ({ ...h, created: Date.now(), createdDay: today() })); }
      bk.pages.push(pg); bk.updated = Date.now(); S.data[pg.id] = d;
      await db.set('p:' + pg.id, d); await saveBooks(); askPersist();
      closeSheet(); location.replace('#/p/' + pg.id); return false;
    });
}
function pageMenu(pid, extra = '') {
  const { pg, bk } = findPage(pid); if (!pg) return;
  openSheet(pg.name, `<div class="menu">${extra}${pg.tpl === 'habit' ? `<button type="button" data-a="hmanage">${ic('pen')}管理习惯（编辑 / 删除）</button>` : ''}<button type="button" data-a="pgrename" data-id="${pg.id}">${ic('pen')}改页名</button><button type="button" data-a="go" data-to="#/b/${bk.id}">${ic('cover')}回到「${esc(bk.name)}」目录</button><button type="button" class="del" data-a="arm" data-do="delpage" data-id="${pg.id}">${ic('trash')}<span>删除这一页</span></button></div><p class="muted small" style="margin:10px 4px 0">删除这一页，里面的记录和照片会一起删掉，空间也会释放。</p>`);
}
async function deletePage(pid) {
  const { pg, bk } = findPage(pid); if (!pg) return;
  bk.pages = bk.pages.filter(x => x.id !== pid); bk.updated = Date.now();
  await db.del('p:' + pid); delete S.data[pid]; await saveBooks();
  closeSheet(); await gcImages(); toast('已删除这一页');
  if (location.hash === '#/b/' + bk.id) render(); else go('#/b/' + bk.id);
}

/* =====================================================================
   设置：主题、备份、空间、清除缓存
   ===================================================================== */
const MB = n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(0, Math.round(n / 1024)) + ' KB';
async function recordBytes() {
  let n = 0;
  for (const k of await db.keys()) {
    if (String(k).startsWith('img:')) { n += S.meta.isz[k] || 0; continue; }
    const v = await db.get(k); n += new Blob([JSON.stringify(v ?? null)]).size;
  }
  return n;
}
async function cacheBytes() {
  let n = 0;
  try {
    if (!('caches' in window)) return 0;
    for (const name of await caches.keys()) { const c = await caches.open(name); for (const req of await c.keys()) { const r = await c.match(req); if (r) { const len = +r.headers.get('content-length'); n += len || (await r.clone().blob()).size; } } }
  } catch (e) { }
  return n;
}
async function viewSettings() {
  let persisted = '—';
  try { if (navigator.storage && navigator.storage.persisted) persisted = (await navigator.storage.persisted()) ? '已开启' : '未开启（加到主屏幕后会更稳）'; } catch (e) { }
  const [rec, app] = await Promise.all([recordBytes(), cacheBytes()]);
  const last = S.meta.lastBackup;
  const themes = THEMES.map(t => `<button class="theme ${S.meta.theme === t.k ? 'on' : ''}" data-key="${t.k}" data-theme="${t.k}" data-a="theme" data-v="${t.k}" aria-pressed="${S.meta.theme === t.k}"><span style="background:var(--bg);border-radius:14px;padding:2px">${yu('happy', 58, false)}</span><span style="flex:1"><b style="font:400 19px var(--xw)">${t.n}</b><br><span class="small muted">${t.d}</span><span class="sw5">${[1, 2, 3, 4, 5].map(i => `<i style="background:var(--a${i})"></i>`).join('')}</span></span>${S.meta.theme === t.k ? `<span style="color:var(--a1d)">${ic('check', 22, 2.6)}</span>` : ''}</button>`).join('');
  const pages = S.books.reduce((s, b) => s + b.pages.length, 0);
  return `<div class="bar"><button class="ib" data-a="back" aria-label="返回">${ic('back', 22)}</button><span class="ttl2">设置</span></div>
<div class="wrap" style="padding-top:8px">
<div class="h2">主题色</div><div style="display:flex;flex-direction:column;gap:10px">${themes}</div>
<div class="h2">备份与恢复</div>
<div class="card"><div class="row" style="align-items:flex-start;gap:12px">${yu('money', 64, false)}<p style="margin:0;font-size:14px;line-height:1.7">记录只存在这台手机里。<b>${last ? `上次备份：${N(new Date(last).getMonth() + 1 + '.' + new Date(last).getDate())}（${N(Math.floor((Date.now() - last) / 864e5))} 天前）` : '还没有备份过'}</b><br>建议每 1–2 周备份一次，存到"文件"App 或 iCloud Drive。旧的备份文件可以删掉，只留最新一两份。</p></div>
<div style="display:flex;flex-direction:column;gap:10px;margin-top:14px">${S.backup ? `<button class="btn block" data-a="export">${ic('download')}分享 / 存到"文件"（${MB(S.backup.blob.size)}）</button>` : `<button class="btn block" data-a="prepbackup">${ic('download')}导出备份文件</button>`}<label class="btn ghost block">${ic('upload')}从备份文件恢复<input type="file" accept=".json,application/json" id="f-restore" hidden></label></div></div>
<div class="h2">空间</div>
<div class="card" style="padding:4px 14px"><div class="kv"><span>我的记录和照片</span><span>${N(MB(rec))}</span></div><div class="kv"><span>App 和字体</span><span>${N(MB(app))}</span></div><div class="kv"><span>本子 / 页数</span><span>${N(S.books.length)} 本 · ${N(pages)} 页</span></div><div class="kv"><span>持久保存</span><span class="small">${persisted}</span></div></div>
<button class="btn ghost block" style="margin-top:12px" data-a="arm" data-do="clearcache">${ic('trash', 18)}清除缓存</button>
<p class="muted small" style="margin:8px 4px 0;line-height:1.7">会清掉：没有被任何记录用到的照片、App 文件和字体的缓存（下次联网打开时会重新下载，所以清完后第一次打开要有网络）。<b>你的本子、记录和正在用的照片不会动。</b><br>iPhone 会在稍后才真正回收空间，可以在「设置 → 通用 → iPhone 储存空间 → Safari → 网站数据」查看。</p>
<div class="h2">使用小提醒</div>
<div class="card"><ul class="tips"><li>一直从主屏幕的小余图标打开</li><li>不要删除主屏幕图标，也不要清除网站数据（会连记录一起删掉）</li><li>手机空间别塞满，定期备份</li><li>没网也能打开和记录</li></ul></div>
<p class="muted small" style="text-align:center;margin:20px 0">有余 · 版本 ${N(VERSION)}${db.usingFallback ? ' · 简易存储模式' : ''}</p></div>`;
}
async function clearCache() {
  const app = await cacheBytes();
  const g = await gcImages();
  try { if ('caches' in window) for (const k of await caches.keys()) await caches.delete(k); } catch (e) { }
  S.backup = null;
  toast(`清掉了 ${MB(app + g.bytes)}${g.n ? `（含 ${g.n} 张没用到的照片）` : ''}`);
  render();
}
async function buildBackup() {
  const all = await db.all();
  for (const [k, v] of Object.entries(all)) if (String(k).startsWith('img:') && v && v.buf) all[k] = await blobToDataURL(new Blob([v.buf], { type: v.type }));
  const payload = { app: 'youyu', v: SCHEMA, exported: new Date().toISOString(), data: all };
  const name = `youyu-backup-${today()}.json`;
  S.backup = { name, blob: new Blob([JSON.stringify(payload)], { type: 'application/json' }) };
}
async function exportBackup() {
  if (!S.backup) await buildBackup();
  const { name, blob } = S.backup;
  let done = false;
  try {
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: '有余备份' }); done = true; }
  } catch (e) { if (e && e.name === 'AbortError') { toast('已取消'); return; } }
  if (!done) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  S.backup = null;  // 导出完就放掉，不占内存
  S.meta.lastBackup = Date.now(); await saveMeta();
  toast('备份文件已导出'); render();
}
async function readRestore(file) {
  let o;
  try { o = JSON.parse(await file.text()); } catch (e) { toast('这个文件不是有余的备份'); return; }
  if (!o || o.app !== 'youyu' || !o.data || typeof o.data !== 'object') { toast('这个文件不是有余的备份'); return; }
  if ((o.v || 1) < SCHEMA) { toast('这是旧版本的备份，新版的本子结构不同，没办法恢复'); return; }
  const bks = o.data.books || [];
  S.pendingRestore = o;
  openSheet('从备份恢复', `<p style="margin:0 0 6px">备份时间：${N(String(o.exported || '').slice(0, 10))}，里面有 ${N(bks.length)} 本本子、${N(bks.reduce((s, b) => s + (b.pages || []).length, 0))} 页。</p><p class="muted small" style="margin:0">恢复会用备份<b>替换</b>现在手机里的全部记录。</p><div class="acts"><button type="button" class="btn ghost" data-a="close">取消</button><button type="button" class="btn danger" data-a="arm" data-do="restore">替换并恢复</button></div>`);
}
async function doRestore() {
  const o = S.pendingRestore; if (!o) return;
  await db.clear();
  const isz = {};
  for (const [k, v] of Object.entries(o.data)) {
    if (String(k).startsWith('img:') && typeof v === 'string') {
      const parts = dataURLtoParts(v);
      if (!parts) continue;
      isz[k] = parts.buf.byteLength;
      await db.set(k, db.usingFallback ? v : parts);
    } else if (k !== 'meta') await db.set(k, v);
  }
  const meta = { ...(o.data.meta || {}), schema: SCHEMA, isz };
  await db.set('meta', meta);
  for (const u of Object.values(S.img)) if (u && u.startsWith('blob:')) URL.revokeObjectURL(u);
  S.pendingRestore = null; S.data = {}; S.img = {};
  await load();
  closeSheet(); toast('已从备份恢复'); go('#/');
}

/* =====================================================================
   习惯打卡
   ===================================================================== */
const hLog = (d, hid) => (d.log[hid] ||= {});
const isDone = (h, v) => h.type === 'count' ? (v || 0) >= (h.target || 1) : v > 0;
const isMiss = (h, v) => h.type !== 'count' && v === -1;
function streakOf(d, h) {
  const L = d.log[h.id] || {};
  let day = today(); if (!isDone(h, L[day])) day = addDays(day, -1);
  let n = 0; while (isDone(h, L[day])) { n++; day = addDays(day, -1); }
  return n;
}
function longestOf(d, h) {
  const L = d.log[h.id] || {};
  const days = Object.keys(L).filter(k => isDone(h, L[k])).sort();
  let best = 0, cur = 0, prev = null;
  for (const k of days) { cur = prev && addDays(prev, 1) === k ? cur + 1 : 1; best = Math.max(best, cur); prev = k; }
  return best;
}
const monthCount = (d, h, ym) => Object.entries(d.log[h.id] || {}).filter(([k, v]) => k.startsWith(ym) && isDone(h, v)).length;
const dirOf = pg => '#/b/' + (findPage(pg.id).bk || {}).id;
const bookHead = (b, sub, right = 'bookmore') => `<header class="top"><button class="ib" data-a="go" data-to="${dirOf(b)}" aria-label="回到目录">${ic('back')}</button><button class="ib" data-a="${right}" data-id="${b.id}" aria-label="更多">${ic('more')}</button></header><div class="ttl"><div class="sub">${sub}</div><h1><span class="hl">${esc(b.name)}</span></h1></div>`;

function viewHabits(b, d) {
  const t = today(), now = new Date();
  const H = d.habits;
  const done = H.filter(h => isDone(h, (d.log[h.id] || {})[t])).length;
  const left = H.length - done;
  const pose = !H.length ? 'calm' : left === 0 ? 'happy' : done === 0 ? 'calm' : 'cheer';
  const msg = !H.length ? '先加一个小习惯吧' : left === 0 ? '全部完成，小余吃饱啦！' : done === 0 ? '今天还没开始，先打一个卡吧' : `再打 ${left} 个卡，小余就吃饱啦`;
  const mon = mondayOf(t);
  const rows = H.map(h => {
    const L = d.log[h.id] || {}; const v = L[t] || 0; const c = h.color || 1;
    if (h.type === 'count') {
      const tg = h.target || 1;
      const segs = tg <= 12 ? Array.from({ length: tg }, (_, i) => `<span style="background:${i < v ? `var(--a${c})` : `var(--s${c})`}"></span>`).join('') : `<span style="background:linear-gradient(90deg,var(--a${c}) ${Math.min(100, v / tg * 100)}%,var(--s${c}) 0)"></span>`;
      return `<div class="hrow"><span class="cnt" style="background:var(--s${c})">${N(`${v}/${tg}`)}</span><div class="mid"><button class="nm" data-a="go" data-to="#/p/${b.id}/h/${h.id}"><b>${esc(h.name)}</b><small>${v >= tg ? '今天达标啦' : `还差 ${N(tg - v)} ${esc(h.unit || '次')}`}</small></button><div class="segbar">${segs}</div></div><button class="plus" style="background:var(--a${c})" data-a="hplus" data-id="${h.id}" aria-label="${esc(h.name)} 加一">${ic('plus', 20, 2.6)}</button></div>`;
    }
    const wk = Array.from({ length: 7 }, (_, i) => { const day = addDays(mon, i); const st = isDone(h, L[day]) ? 'done' : isMiss(h, L[day]) && h.missText ? 'skip' : day > t ? 'future' : 'miss'; return `<span class="${day === t ? 'today' : ''}"><i>${WKM[i]}</i>${mini(c, st, 28)}</span>`; }).join('');
    const on = isDone(h, v);
    const s = streakOf(d, h);
    return `<div class="hrow"><button class="chk" style="${on ? `background:var(--a${c})` : `box-shadow:inset 0 0 0 2.5px var(--a${c})`}" data-a="htoggle" data-id="${h.id}" data-d="${t}" aria-label="${on ? '取消' : ''}打卡：${esc(h.name)}" aria-pressed="${on}"><span style="color:#fff;opacity:${on ? 1 : 0}">${ic('check', 22, 3)}</span></button><div class="mid"><button class="nm" data-a="go" data-to="#/p/${b.id}/h/${h.id}"><b>${esc(h.name)}</b><small>${s ? `连续 ${N(s)} 天` : (h.goal ? `每周 ${N(h.goal)} 天` : '今天还没打卡')}</small></button><div class="week">${wk}</div></div><button class="ib" style="box-shadow:none;background:none;width:32px" data-a="go" data-to="#/p/${b.id}/h/${h.id}" aria-label="${esc(h.name)} 详情">${ic('next', 18)}</button></div>`;
  }).join('');
  const presets = [['早睡早起', 'check'], ['喝水 8 杯', 'count', 8, '杯'], ['运动 30 分钟', 'check'], ['阅读 20 分钟', 'check'], ['护肤', 'check'], ['背单词', 'check']];
  const quick = presets.filter(p => !H.some(h => h.name === p[0]));
  const empty = `<div class="card empty"><div class="yu">${yu('cheer', 110)}</div><p style="margin:0 0 4px;font:400 19px var(--xw)">还没有习惯，从一个小目标开始吧</p><p class="muted small" style="margin:0 0 12px">点一下就能加入：</p><div class="chips" style="justify-content:center">${presets.map(p => `<button class="chip" data-a="hpreset" data-p='${esc(JSON.stringify(p))}'>＋ ${esc(p[0])}</button>`).join('')}</div></div>`;
  return bookHead(b, `${now.getMonth() + 1}月${now.getDate()}日 · 星期${WK[now.getDay()]}`) + `<div class="wrap" style="display:flex;flex-direction:column;gap:10px">
${H.length ? `<div class="card sum" style="padding:10px 14px">${yu(pose, 96)}<div><div class="small muted">今天完成</div><div class="big">${N(`${done} / ${H.length}`)}</div><div class="small muted">${msg}</div></div></div>` : ''}
${H.length ? `<div class="h2" style="margin:8px 4px 0">本周</div>${rows}` : empty}
<button class="dashed" data-a="hedit">${ic('plus')}新习惯</button>
${H.length && quick.length ? `<div class="chips" style="margin-top:2px"><span class="small muted" style="align-self:center">常用：</span>${quick.map(p => `<button class="chip" data-a="hpreset" data-p='${esc(JSON.stringify(p))}'>＋ ${esc(p[0])}</button>`).join('')}</div>` : ''}
${H.length ? '<p class="muted small" style="margin:2px 4px">点习惯名字可以看整个月的印章，也能补打以前的卡。</p>' : ''}</div>`;
}

function viewHabitDetail(b, d, hid) {
  const h = d.habits.find(x => x.id === hid);
  if (!h) return viewHabits(b, d);
  const t = today(); const c = h.color || 1;
  const ym = S.ym[b.id + ':' + hid] || ymOf(t);
  const { lead, n, y, m } = monthInfo(ym);
  const L = d.log[h.id] || {};
  const mc = monthCount(d, h, ym), s = streakOf(d, h), best = longestOf(d, h);
  let cells = '';
  for (let i = 0; i < lead; i++) cells += '<div></div>';
  for (let k = 1; k <= n; k++) {
    const day = `${ym}-${pad(k)}`; const v = L[day]; const fut = day > t;
    let art = '';
    if (h.type === 'count') {
      const tg = h.target || 1, val = v || 0;
      art = val >= tg ? stamp(h.doneText || '完成', c, 44, (k * 13) % 16 - 8) : (val > 0 ? `<span style="width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font:400 13px var(--xw);background:conic-gradient(var(--a${c}) ${val / tg * 360}deg,var(--s${c}) 0)"><span style="width:30px;height:30px;border-radius:50%;background:var(--paper);display:grid;place-items:center">${val}/${tg}</span></span>` : (fut ? '' : `<span style="width:40px;height:40px"></span>`));
    } else if (isDone(h, v)) art = stamp(h.doneText || '完成', c, 44, (k * 13) % 16 - 8);
    else if (isMiss(h, v) && h.missText) art = stamp(h.missText, 0, 44, (k * 7) % 14 - 4);
    cells += `<button class="dcell ${day === t ? 'today' : ''}" data-a="hday" data-id="${h.id}" data-d="${day}" ${fut ? 'disabled' : ''} aria-label="${m}月${k}日"><i>${N(k)}</i>${art}</button>`;
  }
  const tabs = d.habits.map(x => `<a href="#/p/${b.id}/h/${x.id}" class="${x.id === hid ? 'on' : ''}" ${x.id === hid ? 'aria-current="page"' : ''}>${esc(x.name)}</a>`).join('') + `<button data-a="hedit" aria-label="新习惯">＋</button>`;
  const pose = s >= 7 ? 'love' : s >= 1 ? 'happy' : 'sleep';
  return `<header class="top"><button class="ib" data-a="go" data-to="#/p/${b.id}" aria-label="回到习惯总览">${ic('back')}</button><button class="ib" data-a="hedit" data-id="${h.id}" aria-label="编辑习惯">${ic('pen')}</button></header>
<div class="ttl"><div class="sub">习惯详情 · ${y}年${m}月</div><h1><span class="hl">${esc(h.name)}</span></h1></div>
<nav class="htabs">${tabs}</nav>
<div class="wrap"><div class="card row" style="gap:8px">${yu(pose, 74)}<div class="stats"><div><b>${s} 天</b><small>连续</small></div><div><b>${mc} 天</b><small>本月</small></div><div><b>${best} 天</b><small>最长</small></div></div></div>
<div class="mnav"><button class="ib" data-a="ym" data-k="${b.id}:${hid}" data-v="${ymAdd(ym, -1)}" aria-label="上个月">${ic('back', 18)}</button><span class="m">${m} 月</span><button class="ib" data-a="ym" data-k="${b.id}:${hid}" data-v="${ymAdd(ym, 1)}" aria-label="下个月">${ic('next', 18)}</button></div>
<div class="wkh">${[...WKM].map(w => `<span>${w}</span>`).join('')}</div><div class="mgrid">${cells}</div>
<div class="card legend" style="margin-top:14px"><span>${stamp(h.doneText || '完成', c, 34)}完成 ${N(mc)} 天</span>${h.missText ? `<span>${stamp(h.missText, 0, 34, 6)}没做到 ${N(Object.entries(L).filter(([k2, v2]) => k2.startsWith(ym) && isMiss(h, v2)).length)} 天</span>` : ''}<span>${h.type === 'count' ? '点日期可以改那天的次数' : h.missText ? `点日期轮流切换：空白 → ${esc(h.doneText || '完成')} → ${esc(h.missText)} → 空白` : '点日期可以补打或取消'}</span></div>
<div class="row" style="gap:10px;margin-top:14px"><button class="btn ghost" style="flex:1" data-a="hedit" data-id="${h.id}">${ic('pen', 18)}编辑这个习惯</button><button class="btn danger" style="flex:1" data-a="arm" data-do="delhabit" data-id="${h.id}">${ic('trash', 18)}删除这个习惯</button></div>
<p class="muted small" style="margin:8px 4px 0">删除后，这个习惯的打卡记录也会一起删掉。</p></div>`;
}

function habitForm(b, d, hid) {
  const h = d.habits.find(x => x.id === hid) || { name: '', type: 'check', target: 8, unit: '杯', doneText: '', missText: '', color: (d.habits.length % 5) + 1 };
  const isCount = h.type === 'count';
  openSheet(hid ? '编辑习惯' : '新习惯', `
<label class="field"><span>习惯名字</span><input class="in" name="name" value="${esc(h.name)}" maxlength="16" required placeholder="例如：早睡、喝水 8 杯"></label>
<div class="field"><span>类型</span><input type="hidden" name="type" value="${h.type}"><div class="seg"><button type="button" class="${!isCount ? 'on' : ''}" data-a="seg" data-v="check">打勾型</button><button type="button" class="${isCount ? 'on' : ''}" data-a="seg" data-v="count">次数型</button></div></div>
<div class="row2" id="cnt-fields" style="${isCount ? '' : 'display:none'}"><label class="field"><span>每天目标次数</span><input class="in" name="target" type="number" min="1" max="99" inputmode="numeric" value="${h.target || 8}"></label><label class="field"><span>单位</span><input class="in" name="unit" value="${esc(h.unit || '次')}" maxlength="3"></label></div>
<div class="row2"><label class="field"><span>完成印章的字</span><input class="in" name="doneText" value="${esc(h.doneText)}" maxlength="3" placeholder="例如：早睡"></label><label class="field"><span>没完成印章（可不填）</span><input class="in" name="missText" value="${esc(h.missText)}" maxlength="3" placeholder="例如：熬夜"></label></div>
<div class="field"><span>颜色</span><input type="hidden" name="color" value="${h.color}"><div class="sw">${[1, 2, 3, 4, 5].map(i => `<button type="button" style="background:var(--a${i});color:var(--a${i})" class="${i === h.color ? 'on' : ''}" data-a="color" data-v="${i}" aria-label="颜色 ${i}"></button>`).join('')}</div></div>
<div class="acts">${hid ? `<button type="button" class="btn danger" data-a="arm" data-do="delhabit" data-id="${hid}">删除</button>` : ''}<button class="btn">保存</button></div>`,
    async f => {
      const name = String(f.get('name') || '').trim(); if (!name) { toast('请写习惯名字'); return false; }
      const type = f.get('type');
      const o = { name, type, target: Math.max(1, Math.min(99, parseInt(f.get('target')) || 1)), unit: String(f.get('unit') || '次').trim() || '次', doneText: String(f.get('doneText') || '').trim() || defaultStamp(name), missText: String(f.get('missText') || '').trim(), color: parseInt(f.get('color')) || 1 };
      if (hid) Object.assign(d.habits.find(x => x.id === hid), o);
      else d.habits.push({ id: newId(), created: Date.now(), createdDay: today(), ...o });
      await saveData(b.id); toast('已保存');
    });
}
const defaultStamp = name => (name.replace(/[\s\d０-９]+.*$/, '').slice(0, 2) || '完成');
function countSheet(b, d, h, day) {
  const L = hLog(d, h.id); const v = L[day] || 0;
  const body = val => `<p class="muted small" style="margin:0 0 4px;text-align:center">${esc(h.name)} · 目标 ${N(h.target)} ${esc(h.unit || '次')}</p><div class="stepper"><button type="button" data-a="cstep" data-v="-1" aria-label="减一">−</button><b>${val}</b><button type="button" data-a="cstep" data-v="1" aria-label="加一">＋</button></div><div class="acts"><button class="btn block">好了</button></div>`;
  openSheet(`${md(day)} 的次数`, body(v), async () => { await saveData(b.id); }, { b, d, h, day, body });
}

/* =====================================================================
   饮品记录
   ===================================================================== */
async function viewDrinks(b, d) {
  const t = today();
  const ym = S.ym[b.id] || ymOf(t);
  const { lead, n, m, y } = monthInfo(ym);
  const imgs = [];
  for (const [k, arr] of Object.entries(d.days)) if (k.startsWith(ym)) for (const it of arr) if (it.img) imgs.push(it.img);
  await loadImages(imgs);
  let cells = '';
  for (let i = 0; i < lead; i++) cells += '<div></div>';
  const tally = {}; let total = 0;
  for (let k = 1; k <= n; k++) {
    const day = `${ym}-${pad(k)}`; const arr = d.days[day] || []; const fut = day > t;
    for (const it of arr) { const key = it.t === 'p' ? 'photo' : (it.k.startsWith('yu:') || it.k.startsWith('fr:') ? 'yu' : it.k); tally[key] = (tally[key] || 0) + 1; total++; }
    const last = arr[arr.length - 1];
    const art = !last ? '' : last.t === 'p' ? `<img src="${S.img[last.img] || ''}" alt="照片">` : stk(last.k, 36);
    cells += `<button class="dday ${day === t ? 'today' : ''}" data-a="dday" data-d="${day}" ${fut ? 'disabled' : ''} aria-label="${m}月${k}日，${arr.length} 个记录"><i>${N(k)}</i>${art}${arr.length > 1 ? `<span class="badge">${arr.length}</span>` : ''}</button>`;
  }
  const top = Object.entries(tally).sort((a, b2) => b2[1] - a[1]).slice(0, 5);
  const tl = top.map(([k, v]) => `<div>${k === 'photo' ? `<span style="width:32px;height:32px;border-radius:9px;background:var(--s2);display:grid;place-items:center;color:var(--a2)">${ic('image', 18)}</span>` : k === 'yu' ? yu('happy', 36) : stk(k, 32)}<small>${k === 'photo' ? '照片' : k === 'yu' ? '小余' : esc(ART.stkNames[k] || '')}</small><b>${v}</b></div>`).join('');
  return bookHead(b, `${y}年${m}月 · 点日期贴贴纸或照片`) + `<div class="wrap">
<div class="mnav" style="padding-top:0"><button class="ib" data-a="ym" data-k="${b.id}" data-v="${ymAdd(ym, -1)}" aria-label="上个月">${ic('back', 18)}</button><span class="m">${m} 月</span><button class="ib" data-a="ym" data-k="${b.id}" data-v="${ymAdd(ym, 1)}" aria-label="下个月">${ic('next', 18)}</button></div>
<div class="wkh">${[...WKM].map(w => `<span>${w}</span>`).join('')}</div><div class="dgrid">${cells}</div>
<div class="card" style="margin-top:14px">${total ? `<div class="small muted" style="margin-bottom:8px">这个月一共 ${N(total)} 杯（个）</div><div class="tally">${tl}</div>` : `<div class="row">${yu('water', 70)}<p class="muted small" style="margin:0">点任意一天，贴上今天喝的饮料吧～也可以上传照片，或者粘贴 iPhone 抠好的图。</p></div>`}</div></div>`;
}
const DCATS = [['饮品', ART.stkCats.find(c => c[0] === '饮品')[1]]];
function daySheetBody(b, d, day, cat) {
  const arr = d.days[day] || [];
  const items = arr.map((it, i) => `<span class="it">${it.t === 'p' ? `<img src="${S.img[it.img] || ''}" alt="照片">` : stk(it.k, 48)}<button type="button" class="x" data-a="ddel" data-i="${i}" aria-label="移除">${ic('x', 12, 3)}</button></span>`).join('');
  const list = (DCATS.find(c => c[0] === cat) || DCATS[0])[1];
  return `<div class="small muted" style="margin-bottom:6px">这一天贴了 ${N(arr.length)} 个</div><div class="items">${items || '<span class="muted small">还没有，点下面的贴纸加上去</span>'}</div>
${DCATS.length > 1 ? `<div class="tabs" style="margin-top:10px">${DCATS.map(c => `<button type="button" class="${c[0] === cat ? 'on' : ''}" data-a="dcat" data-v="${c[0]}">${c[0]}</button>`).join('')}</div>` : '<div class="small muted" style="margin-top:14px">选一杯今天喝的：</div>'}
<div class="stkgrid" style="margin-top:12px">${list.map(k => `<button type="button" data-a="dadd" data-k="${k}" aria-label="${esc(stkName(k))}">${stk(k, 44)}</button>`).join('')}</div>
<div class="row" style="margin-top:14px;gap:10px;align-items:stretch"><label class="btn ghost" style="flex:none;font-size:15px;font-family:var(--sans)">${ic('image', 18)}上传照片<input type="file" accept="image/*" id="f-dphoto" hidden></label><div class="paste" contenteditable="true" data-paste="1" role="textbox" aria-label="粘贴图片">长按这里 → 粘贴抠好的图</div></div>
<div class="acts"><button class="btn block">好了</button></div>`;
}
function openDay(b, d, day) {
  const ctx = { b, d, day, cat: '饮品' };
  openSheet(`${md(day)} · 贴一个`, daySheetBody(b, d, day, ctx.cat), null, ctx);
}
async function dayAdd(item) {
  const { b, d, day } = S.sheetCtx;
  (d.days[day] ||= []).push(item);
  await saveData(b.id);
  refreshSheet(daySheetBody(b, d, day, S.sheetCtx.cat));
  render();
}

/* =====================================================================
   体重记录
   ===================================================================== */
function viewWeight(b, d) {
  const t = today();
  const ym = S.ym[b.id] || ymOf(t);
  const { lead, n, m, y } = monthInfo(ym);
  const all = Object.entries(d.entries).filter(([, e]) => e && numv(e.kg) != null).sort((a, b2) => a[0].localeCompare(b2[0]));
  const idx = Object.fromEntries(all.map(([k], i) => [k, i]));
  const last = all[all.length - 1], prev = all[all.length - 2], first = all[0];
  const inMonth = all.filter(([k]) => k.startsWith(ym));
  const tg = numv(d.target), ht = numv(d.height);
  const sign = v => v > 0 ? `<b class="up">▲${fmt2(v)}</b>` : v < 0 ? `<b class="down">▼${fmt2(-v)}</b>` : '<b>±0</b>';
  let hero;
  if (last) {
    const lk = last[1].kg;
    const mch = inMonth.length > 1 ? inMonth[inMonth.length - 1][1].kg - inMonth[0][1].kg : null;
    const facts = [prev ? `比上次 ${sign(lk - prev[1].kg)}` : '', mch != null ? `这个月 ${sign(mch)}` : '', tg != null ? `目标 <b class="n">${fmt2(tg)}</b> kg · 还差 <b class="n">${fmt2(Math.abs(lk - tg))}</b> kg` : '', ht ? `BMI <b class="n">${fmt1(lk / ((ht / 100) ** 2))}</b>` : '', `初始 <b class="n">${fmt2(first[1].kg)}</b> kg（${md(first[0])}）`].filter(Boolean).join('<br>');
    hero = `<div class="row" style="align-items:flex-end;gap:16px;flex-wrap:wrap"><div class="wnum">${fmt2(lk)}<small>kg</small></div><div class="wfacts">${facts}</div></div>${chart(inMonth, tg, ym)}`;
  } else hero = `<div class="row">${yu('cheer', 84)}<p class="muted small" style="margin:0">记下第一次体重吧！记两次以上就会出现曲线。目标和身高可以在右上角「⋯」里设置。</p></div>`;
  let cells = '';
  for (let i = 0; i < lead; i++) cells += '<div></div>';
  for (let k = 1; k <= n; k++) {
    const day = `${ym}-${pad(k)}`; const e = d.entries[day]; const fut = day > t;
    let delta = null;
    if (e && idx[day] > 0) delta = Math.round((e.kg - all[idx[day] - 1][1].kg) * 100) / 100;
    cells += `<button class="scell" data-a="wday" data-d="${day}" ${fut ? 'disabled' : ''} aria-label="${m}月${k}日${e ? '，' + fmt2(e.kg) + ' 公斤' : ''}">${scaleSvg(e ? e.kg : null, delta)}<i>${N(k)}</i></button>`;
  }
  return bookHead(b, tg != null ? `目标 ${fmt2(tg)} kg` : '每天一格体重秤', 'wmore') + `<div class="wrap">
<div class="card">${hero}</div>
<div class="mnav"><button class="ib" data-a="ym" data-k="${b.id}" data-v="${ymAdd(ym, -1)}" aria-label="上个月">${ic('back', 18)}</button><span class="m">${y === new Date().getFullYear() ? '' : y + ' 年 '}${m} 月</span><button class="ib" data-a="ym" data-k="${b.id}" data-v="${ymAdd(ym, 1)}" aria-label="下个月">${ic('next', 18)}</button></div>
<div class="wkh">${[...WKM].map(w => `<span>${w}</span>`).join('')}</div><div class="sgrid">${cells}</div>
<p class="muted small" style="margin:10px 4px 0">空的体重秤 = 那天没记录。点任意一天可以补记或修改。</p>
<button class="btn block" style="margin-top:14px;background:var(--a4d)" data-a="wday" data-d="${t}">${ic('plus', 20, 2.5)}记录今天的体重</button></div>`;
}
function chart(pts, tg, ym) {
  const W = 330, H = 130;
  if (pts.length < 2) return `<p class="muted small" style="margin:12px 0 0">这个月记两次以上就会出现曲线。</p>`;
  const vs = pts.map(p => p[1].kg);
  let lo = Math.min(...vs), hi = Math.max(...vs);
  if (tg != null && Math.abs(tg - lo) < 8) { lo = Math.min(lo, tg); hi = Math.max(hi, tg); }
  const pv = Math.max(.5, (hi - lo) * .2); lo -= pv; hi += pv;
  const d0 = parseInt(pts[0][0].slice(8)), d1 = parseInt(pts[pts.length - 1][0].slice(8));
  const X = k => 14 + (d1 === d0 ? .5 : (parseInt(k.slice(8)) - d0) / (d1 - d0)) * (W - 28);
  const Y = v => 12 + (hi - v) / (hi - lo) * (H - 34);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)},${Y(p[1].kg).toFixed(1)}`).join('');
  const area = `${line}L${X(pts[pts.length - 1][0]).toFixed(1)},${H - 22}L${X(pts[0][0]).toFixed(1)},${H - 22}Z`;
  const tl = tg != null && tg > lo && tg < hi ? `<path d="M14 ${Y(tg).toFixed(1)}H${W - 14}" stroke-width="1.5" stroke-dasharray="5 5" style="stroke:var(--a1)"/><text x="${W - 14}" y="${(Y(tg) - 5).toFixed(1)}" text-anchor="end" font-size="11" style="fill:var(--mute);font-family:var(--xw)">目标 ${fmt2(tg)}</text>` : '';
  const dots = pts.length <= 31 ? pts.map(p => `<circle cx="${X(p[0]).toFixed(1)}" cy="${Y(p[1].kg).toFixed(1)}" r="3" fill="#fff" stroke-width="2" style="stroke:var(--a4)"/>`).join('') : '';
  return `<svg width="100%" viewBox="0 0 ${W} ${H}" role="img" aria-label="这个月的体重曲线" style="margin-top:10px;display:block"><path d="${area}" style="fill:var(--s4)"/>${tl}<path d="${line}" fill="none" stroke-width="2.5" stroke-linejoin="round" style="stroke:var(--a4)"/>${dots}<text x="14" y="${H - 4}" font-size="11" style="fill:var(--mute);font-family:var(--xw)">${md(pts[0][0])}</text><text x="${W - 14}" y="${H - 4}" text-anchor="end" font-size="11" style="fill:var(--mute);font-family:var(--xw)">${md(pts[pts.length - 1][0])}</text></svg>`;
}
function weightSheet(b, d, day) {
  const e = d.entries[day];
  const all = Object.entries(d.entries).filter(([k, v]) => v && k < day).sort((a, b2) => a[0].localeCompare(b2[0]));
  const ph = all.length ? fmt2(all[all.length - 1][1].kg) : '';
  openSheet(`${md(day)} 的体重`, `<div class="row2"><label class="field"><span>日期</span><input class="in" type="date" name="date" value="${day}" max="${today()}"></label><label class="field"><span>体重 kg</span><input class="in" name="kg" type="number" step="0.01" min="20" max="300" inputmode="decimal" value="${e ? fmt2(e.kg) : ''}" placeholder="${ph}" required></label></div>
<label class="field"><span>备注（可不填）</span><input class="in" name="note" maxlength="30" value="${esc(e ? e.note || '' : '')}" placeholder="例如：早上空腹"></label>
<div class="acts">${e ? `<button type="button" class="btn danger" data-a="arm" data-do="delw" data-d="${day}">删除</button>` : ''}<button class="btn">保存</button></div>`,
    async f => {
      const kg = numv(f.get('kg')); if (kg == null || kg < 20 || kg > 300) { toast('请输入正确的体重'); return false; }
      const date = f.get('date') || day;
      if (date !== day && e) delete d.entries[day];
      d.entries[date] = { kg: Math.round(kg * 100) / 100, note: String(f.get('note') || '').trim() };
      await saveData(b.id); toast(e ? '已更新' : '已记录');
    });
}
function weightSettings(b, d) {
  openSheet('目标与身高', `<p class="muted small" style="margin:0 0 12px">都可以不填。填了身高会顺便算出 BMI。</p><div class="row2"><label class="field"><span>目标体重 kg</span><input class="in" name="target" type="number" step="0.01" inputmode="decimal" value="${d.target ?? ''}"></label><label class="field"><span>身高 cm</span><input class="in" name="height" type="number" step="0.1" inputmode="decimal" value="${d.height ?? ''}"></label></div><div class="acts"><button class="btn block">保存</button></div>`,
    async f => { d.target = numv(f.get('target')); d.height = numv(f.get('height')); await saveData(b.id); toast('已保存'); });
}

/* =====================================================================
   事件
   ===================================================================== */
async function curBook() { const { p } = parseRoute(); const { pg } = p[0] === 'p' ? findPage(p[1]) : {}; return pg ? [pg, await getData(pg.id)] : [null, null]; }

const ACT = {
  go: el => { S.cameFromApp = true; closeSheet(); go(el.dataset.to); },
  back: () => back(),
  close: () => closeSheet(),
  scrim: (el, e) => { if (e.target === el) closeSheet(); },
  bookmenu: el => bookMenu(el.dataset.id),
  bookmore: el => pageMenu(el.dataset.id),
  tpltab: el => { S.tplTab = el.dataset.v; render(); },
  pickcover: el => { S.pick.coverId = el.dataset.id; document.querySelectorAll('.covers .pick').forEach(x => { const on = x === el; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); },
  savebook: el => saveBook(el.dataset.edit),
  theme: async el => { S.meta.theme = el.dataset.v; applyTheme(); await saveMeta(); render(); },
  export: () => exportBackup(),
  arm: async el => {
    if (!el.classList.contains('arm')) {
      el.classList.add('arm'); el.dataset.old = el.innerHTML; el.textContent = '再点一次确认';
      setTimeout(() => { if (el.isConnected) { el.classList.remove('arm'); el.innerHTML = el.dataset.old; } }, 3500);
      return;
    }
    const what = el.dataset.do;
    if (what === 'delbook') return deleteBook(el.dataset.id);
    if (what === 'delpage') return deletePage(el.dataset.id);
    if (what === 'restore') return doRestore();
    if (what === 'clearcache') return clearCache();
    const [b, d] = await curBook(); if (!b) return;
    if (what === 'delhabit') { d.habits = d.habits.filter(h => h.id !== el.dataset.id); delete d.log[el.dataset.id]; await saveData(b.id); closeSheet(); toast('已删除'); go('#/p/' + b.id); }
    if (what === 'delw') { delete d.entries[el.dataset.d]; await saveData(b.id); closeSheet(); toast('已删除'); render(); }
    if (ARM_MORE[what]) { const r = await ARM_MORE[what](el, b, d); await saveData(b.id); closeSheet(); toast('已删除'); if (r) go(r); else render(); }
  },
  ym: el => { S.ym[el.dataset.k] = el.dataset.v; render(); },
  // 习惯
  htoggle: async el => { const [b, d] = await curBook(); const L = hLog(d, el.dataset.id); const k = el.dataset.d; if (L[k] > 0) delete L[k]; else L[k] = 1; await saveData(b.id); render(); },
  hplus: async el => { const [b, d] = await curBook(); const L = hLog(d, el.dataset.id); const k = today(); L[k] = Math.min(99, (L[k] || 0) + 1); const h = d.habits.find(x => x.id === el.dataset.id); await saveData(b.id); if (L[k] === h.target) toast(`${h.name} 达标啦！`); render(); },
  hday: async el => {
    const [b, d] = await curBook(); const h = d.habits.find(x => x.id === el.dataset.id); if (!h) return;
    if (h.type === 'count') return countSheet(b, d, h, el.dataset.d);
    const L = hLog(d, h.id); const k = el.dataset.d; const v = L[k];
    if (!v) L[k] = 1; else if (v > 0 && h.missText) L[k] = -1; else delete L[k];
    await saveData(b.id); render();
  },
  cstep: async el => { const c = S.sheetCtx; const L = hLog(c.d, c.h.id); const v = Math.max(0, Math.min(99, (L[c.day] || 0) + parseInt(el.dataset.v))); if (v) L[c.day] = v; else delete L[c.day]; refreshSheet(c.body(v)); await saveData(c.b.id); render(); },
  hedit: async el => { const [b, d] = await curBook(); habitForm(b, d, el.dataset.id); },
  hmanage: async () => {
    const [b, d] = await curBook(); if (!b) return;
    const rows = d.habits.map(h => `<div class="row" style="gap:8px;min-height:56px;border-top:1px solid var(--line)"><span style="width:14px;height:14px;border-radius:50%;background:var(--a${h.color || 1});flex:none"></span><b style="flex:1;font-weight:500">${esc(h.name)}</b><button type="button" class="btn ghost" style="min-height:40px;padding:0 12px;font-size:14px" data-a="hedit" data-id="${h.id}">编辑</button><button type="button" class="btn danger" style="min-height:40px;padding:0 12px;font-size:14px" data-a="arm" data-do="delhabit" data-id="${h.id}">删除</button></div>`).join('');
    openSheet('管理习惯', rows ? `${rows}<p class="muted small" style="margin:10px 2px 0">删除要点两次确认；删除后这个习惯的打卡记录也会一起删掉。</p>` : '<p class="muted">还没有习惯。</p>');
  },
  hpreset: async el => { const [b, d] = await curBook(); const [name, type, target, unit] = JSON.parse(el.dataset.p); d.habits.push({ id: newId(), name, type, target: target || 1, unit: unit || '次', doneText: defaultStamp(name), missText: '', color: (d.habits.length % 5) + 1, created: Date.now(), createdDay: today() }); await saveData(b.id); toast('已加入'); render(); },
  seg: el => { const f = el.form; f.type.value = el.dataset.v; el.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === el)); const cf = f.querySelector('#cnt-fields'); if (cf) cf.style.display = el.dataset.v === 'count' ? '' : 'none'; },
  color: el => { el.form.color.value = el.dataset.v; el.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === el)); },
  // 饮品
  dday: async el => { const [b, d] = await curBook(); openDay(b, d, el.dataset.d); },
  dcat: el => { const c = S.sheetCtx; c.cat = el.dataset.v; refreshSheet(daySheetBody(c.b, c.d, c.day, c.cat)); },
  dadd: el => dayAdd({ t: 's', k: el.dataset.k }),
  ddel: async el => { const c = S.sheetCtx; const arr = c.d.days[c.day] || []; const [it] = arr.splice(+el.dataset.i, 1); if (!arr.length) delete c.d.days[c.day]; if (it && it.img) await dropImage(it.img); await saveData(c.b.id); refreshSheet(daySheetBody(c.b, c.d, c.day, c.cat)); render(); },
  // 体重
  wday: async el => { const [b, d] = await curBook(); weightSheet(b, d, el.dataset.d); },
  wmore: async el => { const [b] = await curBook(); pageMenu(b.id, `<button type="button" data-a="wset">${ic('target')}目标体重与身高</button>`); },
  wset: async () => { const [b, d] = await curBook(); weightSettings(b, d); },
  // 目录
  arrange: el => { S.arrange = S.arrange === el.dataset.id ? null : el.dataset.id; render(); },
  pgmove: async el => { const { bk } = findPage(el.dataset.id); const i = bk.pages.findIndex(x => x.id === el.dataset.id), j = i + +el.dataset.v; if (j < 0 || j >= bk.pages.length) return; [bk.pages[i], bk.pages[j]] = [bk.pages[j], bk.pages[i]]; await saveBooks(); render(); },
  pgrename: el => { const { pg } = findPage(el.dataset.id); if (!pg) return; openSheet('改页名', `${fIn('name', '页名', pg.name, 'maxlength="20" required')}<div class="acts"><button class="btn block">保存</button></div>`, async f => { const v = String(f.get('name') || '').trim(); if (!v) return false; pg.name = v; await saveBooks(); toast('已改名'); }); },
  addpage: el => { const bk = S.books.find(x => x.id === el.dataset.bid); if (bk) addPageSheet(bk, el.dataset.k); },
  prepbackup: async el => { el.disabled = true; el.textContent = '正在准备…'; try { await buildBackup(); } catch (e) { toast('准备备份失败，再试一次'); } render(); },
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const fn = ACT[el.dataset.a]; if (!fn) return;
  if (el.tagName === 'BUTTON' && el.type !== 'submit') e.preventDefault();
  fn(el, e);
});
document.addEventListener('submit', async e => {
  e.preventDefault();
  if (e.target.id !== 'sf') return;
  const fn = S.sheetSubmit;
  if (!fn) { closeSheet(); return; }
  const r = await fn(new FormData(e.target));
  if (r !== false) { closeSheet(); render(); }
});
document.addEventListener('input', e => {
  if (!S.pick) return;
  if (e.target.id === 'f-name') { S.pick.name = e.target.value; if (!S.pick.titleTouched) { S.pick.title = e.target.value; const ti = $('#f-title'); if (ti) ti.value = e.target.value; document.querySelectorAll('.cvt').forEach(x => x.textContent = e.target.value); } }
  if (e.target.id === 'f-title') { S.pick.title = e.target.value; S.pick.titleTouched = true; document.querySelectorAll('.cvt').forEach(x => x.textContent = e.target.value); }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.type !== 'file') { if (t.dataset && t.dataset.save && SAVERS[t.dataset.save]) { await SAVERS[t.dataset.save](t); } return; }
  try {
    if (t.dataset.photoFor && t.files[0]) {
      const f = t.form || t.closest('form'); const old = f[t.dataset.photoFor].value; const key = await putImage(await compressImage(t.files[0], 1080));
      if (old) (S.replaced ||= []).push(old);
      f[t.dataset.photoFor].value = key; const pv = f.querySelector(`[data-prev="${t.dataset.photoFor}"]`); if (pv) { pv.src = S.img[key]; pv.style.display = ''; }
      toast('照片已放上'); t.value = ''; return;
    }
    if (t.id === 'f-photo' && t.files[0]) { const key = await putImage(await compressImage(t.files[0], 720)); S.uploads = []; S.pickUploads.push(key); S.pick.photoKey = key; S.pick.coverId = 'photo'; render(); }
    if (t.id === 'f-restore' && t.files[0]) await readRestore(t.files[0]);
    if (t.id === 'f-dphoto' && t.files[0]) { const key = await putImage(await compressImage(t.files[0], 480)); await dayAdd({ t: 'p', img: key }); toast('照片已贴上'); }
  } catch (err) { toast(err.message || '出了点问题，再试一次'); }
  t.value = '';
});
document.addEventListener('paste', async e => {
  const box = e.target.closest && e.target.closest('[data-paste]');
  if (!box || !S.sheetCtx) return;
  e.preventDefault();
  const items = [...(e.clipboardData ? e.clipboardData.items : [])];
  const it = items.find(i => i.type && i.type.startsWith('image/'));
  const file = it ? it.getAsFile() : (e.clipboardData && e.clipboardData.files[0]);
  if (!file) { toast('剪贴板里没有图片'); return; }
  try { const key = await putImage(await compressImage(file, 480)); await dayAdd({ t: 'p', img: key }); toast('图片已贴上'); } catch (err) { toast('图片读不出来'); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#sheet-root').innerHTML) closeSheet();
  if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('addin') && !e.isComposing) { e.preventDefault(); e.target.blur(); }
});
window.addEventListener('hashchange', () => {
  closeSheet();
  if (S.pickUploads.length && !/^#\/(new|edit)/.test(location.hash)) { const c = S.pickUploads; S.pickUploads = []; S.pick = null; gcImages(c); }
  if (!/^#\/(new|edit)/.test(location.hash)) S.pick = null;
  render();
});
let rw = window.innerWidth;
window.addEventListener('resize', () => { if (Math.abs(window.innerWidth - rw) > 40) { rw = window.innerWidth; render(); } });

/* =====================================================================
   v2：其余 13 个模板（计划、存钱记账、生活档案）
   ===================================================================== */

/* ---------- 通用小部件 ---------- */
const CATK = n => (ART.stkCats.find(c => c[0] === n) || [0, []])[1];
const hearts = (n, size = 14) => `<span class="hearts" aria-label="${n} 颗心">${[0, 1, 2, 3, 4].map(i => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" style="fill:${i < n ? 'var(--a1)' : 'var(--line)'}"/></svg>`).join('')}</span>`;
const fIn = (name, label, value = '', attrs = '') => `<label class="field"><span>${label}</span><input class="in" name="${name}" value="${esc(value ?? '')}" ${attrs}></label>`;
const fTa = (name, label, value = '', attrs = '') => `<label class="field"><span>${label}</span><textarea class="in" name="${name}" ${attrs}>${esc(value ?? '')}</textarea></label>`;
const fSeg = (name, label, opts, value) => `<div class="field"><span>${label}</span><input type="hidden" name="${name}" value="${esc(value)}"><div class="seg">${opts.map(([v, t]) => `<button type="button" class="${String(v) === String(value) ? 'on' : ''}" data-a="segv" data-n="${name}" data-v="${esc(v)}">${t}</button>`).join('')}</div></div>`;
const fRate = (name, value = 0) => `<div class="field"><span>喜欢程度</span><input type="hidden" name="${name}" value="${value || 0}"><div class="rate">${[1, 2, 3, 4, 5].map(i => `<button type="button" class="${i <= value ? 'on' : ''}" data-a="rate" data-n="${name}" data-v="${i}" aria-label="${i} 颗心"><svg width="28" height="28" viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg></button>`).join('')}</div></div>`;
const fColor = (name, value = 1) => `<div class="field"><span>颜色</span><input type="hidden" name="${name}" value="${value}"><div class="sw">${[1, 2, 3, 4, 5].map(i => `<button type="button" style="background:var(--a${i});color:var(--a${i})" class="${i == value ? 'on' : ''}" data-a="segv" data-n="${name}" data-v="${i}" aria-label="颜色 ${i}"></button>`).join('')}</div></div>`;
function fStk(name, value = '', cats = ['标记', '计划']) {
  const ks = [...new Set(cats.flatMap(CATK))];
  return `<div class="field"><span>贴纸（可不选）</span><input type="hidden" name="${name}" value="${esc(value)}"><div class="stkrow"><button type="button" class="${!value ? 'on' : ''}" data-a="stkpick" data-n="${name}" data-v="">无</button>${ks.map(k => `<button type="button" class="${k === value ? 'on' : ''}" data-a="stkpick" data-n="${name}" data-v="${k}" aria-label="${esc(stkName(k))}">${stk(k, 36)}</button>`).join('')}</div></div>`;
}
function fPhoto(name, value = '', label = '照片（可不放）') {
  const src = value ? S.img[value] || '' : '';
  return `<div class="field"><span>${label}</span><input type="hidden" name="${name}" value="${esc(value)}"><div class="row" style="gap:10px;align-items:center"><img class="fprev" data-prev="${name}" src="${src}" alt="" style="${src ? '' : 'display:none'}"><label class="btn ghost" style="min-height:44px;font-size:15px;font-family:var(--sans)">${ic('image', 18)}${value ? '换一张' : '上传照片'}<input type="file" accept="image/*" data-photo-for="${name}" hidden></label>${value ? `<button type="button" class="btn ghost" style="min-height:44px;font-size:15px;font-family:var(--sans)" data-a="photoclear" data-n="${name}">移除</button>` : ''}</div></div>`;
}
const phBox = (w, h, ci = 1, label = '照片') => `<div class="ph" style="width:${w};height:${h};background:var(--s${ci});color:var(--a${ci})">${ic('image', 24)}<span>${label}</span></div>`;
const imgBox = (key, w, h, ci = 1, label = '照片') => key && S.img[key] ? `<img class="phimg" src="${S.img[key]}" alt="" style="width:${w};height:${h}">` : phBox(w, h, ci, label);
const fm = v => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const SPINES = ['#c98b8b', '#8fa9c9', '#a593c9', '#c9a76a', '#7fae9f', '#c98fae', '#8d9bb0', '#b5a07e'];
const spineColor = t => { let h = 0; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return SPINES[h % SPINES.length]; };
function isoWeek(s) { const d = pd(s); const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y0) / 864e5 + 1) / 7); }
const barHead = (b, right = 'bookmore') => `<div class="bar"><button class="ib" data-a="go" data-to="${dirOf(b)}" aria-label="回到目录">${ic('back', 22)}</button><span class="ttl2">${esc(b.name)}</span><button class="ib" data-a="${right}" data-id="${b.id}" aria-label="更多">${ic('more', 22)}</button></div>`;
const mnav = (key, ym, label) => `<div class="mnav"><button class="ib" data-a="ym" data-k="${key}" data-v="${ymAdd(ym, -1)}" aria-label="上个月">${ic('back', 18)}</button><span class="m">${label}</span><button class="ib" data-a="ym" data-k="${key}" data-v="${ymAdd(ym, 1)}" aria-label="下个月">${ic('next', 18)}</button></div>`;
function dayStrip(key, sel) {
  const mon = mondayOf(sel), t = today();
  const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  return `<div class="dstrip"><button class="ib sm" data-a="setd" data-k="${key}" data-v="${addDays(sel, -7)}" aria-label="上一周">${ic('back', 16)}</button>${days.map((d, i) => `<button class="dd ${d === sel ? 'on' : ''} ${d === t ? 'today' : ''}" data-a="setd" data-k="${key}" data-v="${d}"><i>${WKM[i]}</i><b class="n">${pd(d).getDate()}</b></button>`).join('')}<button class="ib sm" data-a="setd" data-k="${key}" data-v="${addDays(sel, 7)}" aria-label="下一周">${ic('next', 16)}</button></div>`;
}
const addRow = (save, ph, extra = '') => `<div class="addrow">${ic('plus', 18)}<input class="addin" data-save="${save}" ${extra} placeholder="${ph}" enterkeyhint="done" maxlength="40"></div>`;
const stampBtn = (on, ci, act, attrs, label = '完成') => `<button class="stampbtn" data-a="${act}" ${attrs} aria-pressed="${on}" aria-label="${on ? '取消' : ''}${label}">${on ? stamp(label, ci, 40, -10) : '<span class="dashc"></span>'}</button>`;

/* ---------- 一个通用的"选贴纸"面板 ---------- */
function pickSticker(title, cats, onPick, hasNone = true) {
  const body = cat => `${cats.length > 1 ? `<div class="tabs">${cats.map(c => `<button type="button" class="${c === cat ? 'on' : ''}" data-a="pkcat" data-v="${c}">${c}</button>`).join('')}</div>` : ''}<div class="stkgrid" style="margin-top:12px">${CATK(cat).map(k => `<button type="button" data-a="pkpick" data-k="${k}" aria-label="${esc(stkName(k))}">${stk(k, 44)}</button>`).join('')}</div><div class="acts">${hasNone ? '<button type="button" class="btn ghost" data-a="pkpick" data-k="">不贴了</button>' : ''}<button type="button" class="btn ghost" data-a="close">取消</button></div>`;
  openSheet(title, body(cats[0]), null, { pick: onPick, cats, body });
}

/* =====================================================================
   月计划
   ===================================================================== */
function viewMonth(b, d) {
  const t = today(); const ym = S.ym[b.id] || ymOf(t); const { lead, n, m, y } = monthInfo(ym);
  let cells = ''; for (let i = 0; i < lead; i++) cells += '<div></div>';
  for (let k = 1; k <= n; k++) {
    const day = `${ym}-${pad(k)}`; const e = d.days[day] || {};
    cells += `<button class="mday ${day === t ? 'today' : ''}" data-a="mday" data-d="${day}" aria-label="${m}月${k}日${e.text ? '：' + esc(e.text) : ''}"><i class="n">${k}</i>${e.text ? `<span class="tag" style="background:var(--s${e.c || 1})">${esc(e.text)}</span>` : ''}${e.stk ? stk(e.stk, e.text ? 22 : 30) : ''}</button>`;
  }
  const goals = d.goals[ym] || [];
  const gl = goals.map(g => `<div class="li"><button class="box ${g.done ? 'on' : ''}" data-a="mgoal" data-id="${g.id}" aria-pressed="${!!g.done}" aria-label="完成：${esc(g.t)}">${g.done ? ic('check', 16, 3) : ''}</button><span class="lt ${g.done ? 'done' : ''}">${esc(g.t)}</span><button class="x2" data-a="mgoaldel" data-id="${g.id}" aria-label="删除">${ic('x', 14, 2.4)}</button></div>`).join('');
  return bookHead(b, `${y}年${m}月 · 点日期写一句或贴一个贴纸`) + `<div class="wrap">${mnav(b.id, ym, `${y === new Date().getFullYear() ? '' : y + ' 年 '}${m} 月`)}
<div class="wkh">${[...WKM].map(w => `<span>${w}</span>`).join('')}</div><div class="mgrid2">${cells}</div>
<div class="h2">这个月的目标</div><div class="card" style="padding:6px 14px">${gl}${addRow('mgoal', '加一个目标', `data-k="${ym}"`)}</div>
<div class="h2">月末小结</div><div class="card"><textarea class="in plain" data-save="mnote" data-k="${ym}" placeholder="这个月的心情和收获……">${esc(d.notes[ym] || '')}</textarea></div></div>`;
}
function monthDaySheet(b, d, day) {
  const e = d.days[day] || {};
  openSheet(`${md(day)} 的计划`, `${fIn('text', '写一句（可不写，最多 8 个字）', e.text || '', 'maxlength="8" placeholder="例如：交报告"')}${fColor('c', e.c || 1)}${fStk('stk', e.stk || '', ['计划', '标记', '生活', '吃的'])}<div class="acts">${e.text || e.stk ? '<button type="button" class="btn danger" data-a="mdayclear">清空这天</button>' : ''}<button class="btn">保存</button></div>`,
    async f => { const text = String(f.get('text') || '').trim(), stkv = f.get('stk'); if (!text && !stkv) delete d.days[day]; else d.days[day] = { text, c: +f.get('c') || 1, stk: stkv }; await saveData(b.id); }, { day });
}

/* =====================================================================
   周计划（黑白版排版）
   ===================================================================== */
function viewWeek(b, d) {
  const t = today(); const ws = S.ym[b.id + ':w'] || mondayOf(t); const we = addDays(ws, 6);
  const blocks = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(ws, i); const items = d.items[day] || []; const st = d.stk[day];
    const li = items.map(it => `<div class="wli"><button class="box sm ${it.done ? 'on' : ''}" data-a="witem" data-d="${day}" data-id="${it.id}" aria-pressed="${!!it.done}" aria-label="完成：${esc(it.t)}">${it.done ? ic('check', 14, 3) : ''}</button><span class="lt ${it.done ? 'done' : ''}">${esc(it.t)}</span><button class="x2" data-a="witemdel" data-d="${day}" data-id="${it.id}" aria-label="删除">${ic('x', 12, 2.4)}</button></div>`).join('');
    return `<div class="wday ${day === t ? 'today' : ''}"><div class="wl"><b>周${WKM[i]}</b><span class="n">${md(day)}</span></div><div class="wm">${li}<input class="addin line" data-save="wadd" data-d="${day}" placeholder="＋ 加一件" enterkeyhint="done" maxlength="30"></div><button class="wst" data-a="wstk" data-d="${day}" aria-label="给周${WKM[i]}贴贴纸">${st ? stk(st, 38) : `<span class="dashc sm">${ic('plus', 14)}</span>`}</button></div>`;
  }).join('');
  return barHead(b) + `<div class="pad" style="padding-top:18px"><div class="row" style="justify-content:space-between"><div><div style="font:400 28px/1.2 var(--xw)">第 ${isoWeek(ws)} 周</div><div class="n muted" style="font-size:17px">${md(ws)} — ${md(we)}</div></div><div class="row"><button class="ib" data-a="setd" data-k="${b.id}:w" data-v="${addDays(ws, -7)}" aria-label="上一周">${ic('back', 18)}</button><button class="ib" data-a="setd" data-k="${b.id}:w" data-v="${addDays(ws, 7)}" aria-label="下一周">${ic('next', 18)}</button></div></div>
<div class="wfocus"><span class="small muted">本周重点</span><input class="addin hlin" data-save="wfocus" data-k="${ws}" value="${esc(d.focus[ws] || '')}" placeholder="写下这周最想完成的事" maxlength="24"></div>
${blocks}</div>`;
}

/* =====================================================================
   Todo List（黑白版排版）
   ===================================================================== */
const PRI = [['0', '普通'], ['1', '重要'], ['2', '紧急']];
function viewTodo(b, d) {
  const t = today(), we = addDays(mondayOf(t), 6);
  const open = d.items.filter(x => !x.done);
  const todayL = open.filter(x => x.due && x.due <= t).sort((a, c) => (c.pri || 0) - (a.pri || 0));
  const weekL = open.filter(x => x.due && x.due > t && x.due <= we).sort((a, c) => a.due.localeCompare(c.due));
  const laterL = open.filter(x => !x.due || x.due > we).sort((a, c) => (a.due || '9').localeCompare(c.due || '9'));
  const doneL = d.items.filter(x => x.done).sort((a, c) => (c.doneAt || 0) - (a.doneAt || 0));
  const showAll = S.todoAll === b.id;
  const row = x => `<div class="tli"><button class="box ${x.done ? 'on' : ''}" data-a="ttoggle" data-id="${x.id}" aria-pressed="${!!x.done}" aria-label="完成：${esc(x.t)}">${x.done ? ic('check', 16, 3) : ''}</button><button class="tt ${x.done ? 'done' : ''}" data-a="tedit" data-id="${x.id}">${x.pri > 0 && !x.done ? `<i class="pri p${x.pri}"></i>` : ''}${esc(x.t)}</button><span class="n small ${!x.done && x.due && x.due < t ? 'late' : 'muted'}">${x.due ? (x.due === t ? '今天' : x.due < t && !x.done ? '过期 ' + md(x.due) : md(x.due)) : ''}</span></div>`;
  const sec = (title, sub, list) => list.length ? `<div class="tsec"><b>${title}</b><span class="n muted">${sub}</span></div>${list.map(row).join('')}` : '';
  return barHead(b) + `<div class="pad" style="padding-top:12px">
<div class="addrow big">${ic('plus', 18)}<input class="addin" id="todo-in" data-save="tadd" placeholder="添加一件事" enterkeyhint="done" maxlength="40"><input type="date" class="dpick" id="todo-due" value="${S.todoDue || t}" aria-label="日期"></div>
${sec('今天', md(t), todayL)}${sec('这周', '', weekL)}${sec('以后', '', laterL)}
${!open.length ? `<div class="empty">${friendSvg('crab', 96)}<p class="muted" style="margin:6px 0 0">${d.items.length ? '全部完成啦！钳钳帮你夹住下一件事。' : '还没有待办。上面输入一件事试试。'}</p></div>` : ''}
${doneL.length ? `<div class="tsec"><b>已完成</b><span class="n muted">${doneL.length}</span></div>${(showAll ? doneL : doneL.slice(0, 5)).map(row).join('')}${doneL.length > 5 ? `<button class="linkbtn" data-a="todoall" data-id="${b.id}">${showAll ? '收起' : `显示全部 ${doneL.length} 件`}</button>` : ''}` : ''}
<div style="display:flex;justify-content:flex-end;margin-top:20px">${friendSvg('crab', 70)}</div></div>`;
}
function todoSheet(b, d, id) {
  const x = d.items.find(i => i.id === id); if (!x) return;
  openSheet('编辑待办', `${fIn('t', '内容', x.t, 'maxlength="40" required')}<div class="row2"><label class="field"><span>日期（可不填）</span><input class="in" type="date" name="due" value="${x.due || ''}"></label>${fSeg('pri', '优先级', PRI, String(x.pri || 0))}</div><div class="acts"><button type="button" class="btn danger" data-a="arm" data-do="tdel" data-id="${id}">删除</button><button class="btn">保存</button></div>`,
    async f => { const tt = String(f.get('t') || '').trim(); if (!tt) return false; Object.assign(x, { t: tt, due: f.get('due') || null, pri: +f.get('pri') || 0 }); await saveData(b.id); });
}

/* =====================================================================
   清单（暖色分组 + 完成印章）
   ===================================================================== */
function viewList(b, d) {
  const all = d.groups.flatMap(g => g.items), dn = all.filter(i => i.done).length;
  const groups = d.groups.map(g => `<div class="card" style="padding:10px 14px 6px"><div class="row" style="justify-content:space-between;padding-bottom:6px"><button class="gname" data-a="lgroup" data-id="${g.id}"><span class="hl" style="background:linear-gradient(transparent 58%,var(--s${g.c || 1}) 58%)">${esc(g.name)}</span></button><span class="row"><span class="n small muted">${g.items.filter(i => i.done).length}/${g.items.length}</span><button class="x2" data-a="lgroup" data-id="${g.id}" aria-label="分组选项">${ic('more', 18)}</button></span></div>
${g.items.map(i => `<div class="lli"><button class="lt2 ${i.done ? 'done' : ''}" data-a="litemedit" data-g="${g.id}" data-id="${i.id}">${esc(i.t)}</button>${stampBtn(!!i.done, g.c || 1, 'litem', `data-g="${g.id}" data-id="${i.id}"`)}</div>`).join('')}${addRow('ladd', '加一项', `data-g="${g.id}"`)}</div>`).join('');
  return bookHead(b, '点右边的圆圈就会盖上"完成"章') + `<div class="wrap" style="display:flex;flex-direction:column;gap:12px">
${all.length ? `<div class="card row" style="gap:12px">${yu(dn === all.length ? 'happy' : 'cheer', 64)}<div style="flex:1"><div class="row" style="justify-content:space-between;font-size:14px;margin-bottom:8px"><span>已经完成</span><b class="n">${dn} / ${all.length}</b></div><div class="pbar"><i style="width:${all.length ? dn / all.length * 100 : 0}%"></i></div></div></div>` : `<div class="card empty"><div class="yu">${yu('plan', 110)}</div><p style="margin:0 0 4px;font:400 19px var(--xw)">先建一个分组吧</p><p class="muted small" style="margin:0 0 12px">例如：证件、衣物、洗漱；或者"购物清单"、"心愿清单"</p><div class="chips" style="justify-content:center">${['证件', '衣物', '电子产品', '洗漱', '购物', '心愿'].map(n => `<button class="chip" data-a="lgquick" data-v="${n}">＋ ${n}</button>`).join('')}</div></div>`}
${groups}<button class="dashed" data-a="lgroup">${ic('plus')}新分组</button></div>`;
}
function groupSheet(b, d, gid) {
  const g = d.groups.find(x => x.id === gid) || { name: '', c: (d.groups.length % 5) + 1 };
  openSheet(gid ? '编辑分组' : '新分组', `${fIn('name', '分组名字', g.name, 'maxlength="12" required placeholder="例如：证件"')}${fColor('c', g.c)}<div class="acts">${gid ? `<button type="button" class="btn danger" data-a="arm" data-do="lgdel" data-id="${gid}">删除分组</button>` : ''}<button class="btn">保存</button></div>`,
    async f => { const name = String(f.get('name') || '').trim(); if (!name) return false; if (gid) Object.assign(g, { name, c: +f.get('c') }); else d.groups.push({ id: newId(), name, c: +f.get('c'), items: [] }); await saveData(b.id); });
}

/* =====================================================================
   日计划：关联所有习惯打卡、Todo 本子
   ===================================================================== */
async function linkedFor(date) {
  const hs = [], ts = [];
  for (const { pg: bk } of allPages()) {
    if (bk.tpl === 'habit') { const hd = await getData(bk.id); for (const h of hd.habits) hs.push({ bk, hd, h, v: (hd.log[h.id] || {})[date] }); }
    if (bk.tpl === 'todo') { const td = await getData(bk.id); for (const x of td.items) if (x.due === date || (!x.done && x.due && x.due < date && date === today())) ts.push({ bk, td, x }); }
  }
  return { hs, ts };
}
async function viewDay(b, d) {
  const t = today(); const sel = S.ym[b.id + ':d'] || t;
  const { hs, ts } = await linkedFor(sel);
  const ex = d.extra[sel] || [];
  const pend = [], done = [];
  for (const o of hs) {
    if (isDone(o.h, o.v)) { done.push(o.h.name); continue; }
    if (o.h.type === 'count') pend.push(`<div class="li"><span class="cnt sm" style="background:var(--s${o.h.color || 1})">${N(`${o.v || 0}/${o.h.target}`)}</span><span class="lt">${esc(o.h.name.replace(/\s*\d+.*$/, ''))}还差 ${N(o.h.target - (o.v || 0))} ${esc(o.h.unit || '次')}</span><span class="tagx">习惯</span><button class="plus sm" style="background:var(--a${o.h.color || 1})" data-a="dphc" data-bid="${o.bk.id}" data-hid="${o.h.id}" aria-label="加一">${ic('plus', 16, 2.6)}</button></div>`);
    else pend.push(`<div class="li"><button class="box" style="border-color:var(--a${o.h.color || 1})" data-a="dph" data-bid="${o.bk.id}" data-hid="${o.h.id}" aria-label="打卡：${esc(o.h.name)}"></button><span class="lt">${esc(o.h.name)}</span><span class="tagx">习惯</span></div>`);
  }
  for (const o of ts) {
    if (o.x.done) { done.push(o.x.t); continue; }
    pend.push(`<div class="li"><button class="box" style="border-color:var(--a3)" data-a="dpt" data-bid="${o.bk.id}" data-tid="${o.x.id}" aria-label="完成：${esc(o.x.t)}"></button><span class="lt">${esc(o.x.t)}</span><span class="tagx">${o.x.due < sel ? '过期' : 'Todo'}</span></div>`);
  }
  for (const x of ex) {
    if (x.done) { done.push(x.t); continue; }
    pend.push(`<div class="li"><button class="box" data-a="dpx" data-id="${x.id}" aria-label="完成：${esc(x.t)}"></button><span class="lt">${esc(x.t)}</span><button class="x2" data-a="dpxdel" data-id="${x.id}" aria-label="删除">${ic('x', 12, 2.4)}</button></div>`);
  }
  const doneEx = ex.filter(x => x.done);
  const card1 = `<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:2px"><span style="font:400 18px var(--xw)">${sel === t ? '今天' : md(sel)}还没完成 · ${N(pend.length)}</span>${yu(pend.length ? 'plan' : 'happy', 62)}</div>
${pend.join('') || '<p class="muted small" style="margin:4px 0 8px">都完成了，好棒！</p>'}${addRow('dpadd', '临时加一件事（只放在日计划里）', `data-k="${sel}"`)}
${done.length ? `<details class="donebox"><summary>${sel === t ? '今天' : '这天'}已完成 ${N(done.length)} 项</summary><div>${done.map(n => esc(n)).join('、')}</div>${doneEx.length ? `<div style="margin-top:6px">${doneEx.map(x => `<button class="chip" data-a="dpx" data-id="${x.id}">↺ ${esc(x.t)}</button>`).join(' ')}</div>` : ''}</details>` : ''}</div>`;
  const ROW = 44, H0 = 6;
  const blocks = (d.blocks[sel] || []).slice().sort((a, c) => a.s.localeCompare(c.s));
  const toH = s => { const [h, m] = s.split(':').map(Number); return h + m / 60; };
  const lines = Array.from({ length: 18 }, (_, i) => `<div class="tl" style="top:${i * ROW}px"><span class="n">${pad(H0 + i)}:00</span><i></i></div>`).join('');
  const bl = blocks.map(x => { const s = Math.max(H0, toH(x.s)), e = Math.max(s + .5, Math.min(24, toH(x.e || x.s) || s + 1)); return `<button class="tblock ${(e - s) < 1.2 ? 'short' : ''}" style="top:${(s - H0) * ROW + 2}px;height:${(e - s) * ROW - 4}px;background:var(--s${x.c || 1})" data-a="dblock" data-id="${x.id}"><span><b>${esc(x.t)}</b><small class="n">${x.s}${x.e ? ' – ' + x.e : ''}</small></span>${x.stk ? stk(x.stk, 30) : ''}</button>`; }).join('');
  const now = new Date(); const nowH = now.getHours() + now.getMinutes() / 60;
  const nowLine = sel === t && nowH >= H0 ? `<div class="nowl" style="top:${(nowH - H0) * ROW}px"></div>` : '';
  const dt = pd(sel);
  return bookHead(b, `${dt.getMonth() + 1}月${dt.getDate()}日 · 星期${WK[dt.getDay()]}`) + `<div class="wrap">${dayStrip(b.id + ':d', sel)}${card1}
<div class="row" style="justify-content:space-between;margin:18px 4px 8px"><span style="font:400 21px var(--xw)">时间轴</span><button class="btn" style="min-height:40px;font-size:15px;padding:0 14px" data-a="dblock">${ic('plus', 16)}加时间块</button></div>
<div class="tline" style="height:${18 * ROW}px">${lines}${bl}${nowLine}</div></div>`;
}
function blockSheet(b, d, sel, id) {
  const arr = d.blocks[sel] || (d.blocks[sel] = []);
  const x = arr.find(i => i.id === id) || { s: '09:00', e: '10:00', t: '', c: (arr.length % 5) + 1, stk: '' };
  openSheet(id ? '编辑时间块' : '加时间块', `${fIn('t', '做什么', x.t, 'maxlength="16" required placeholder="例如：上课"')}<div class="row2"><label class="field"><span>开始</span><input class="in" type="time" name="s" value="${x.s}" step="900" required></label><label class="field"><span>结束</span><input class="in" type="time" name="e" value="${x.e || ''}" step="900"></label></div>${fColor('c', x.c)}${fStk('stk', x.stk, ['计划', '生活', '吃的', '饮品'])}<div class="acts">${id ? `<button type="button" class="btn danger" data-a="arm" data-do="dbdel" data-id="${id}">删除</button>` : ''}<button class="btn">保存</button></div>`,
    async f => { const tt = String(f.get('t') || '').trim(); if (!tt) return false; let s = f.get('s'), e = f.get('e'); if (e && e <= s) e = ''; const o = { t: tt, s, e, c: +f.get('c'), stk: f.get('stk') }; if (id) Object.assign(x, o); else arr.push({ id: newId(), ...o }); await saveData(b.id); });
}

/* =====================================================================
   收支记录
   ===================================================================== */
const MCAT = { out: [['餐饮', 'friedrice'], ['饮品', 'milktea'], ['交通', 'bus'], ['购物', 'bag'], ['日用', 'cart'], ['娱乐', 'popcorn'], ['学习', 'books'], ['医疗', 'heart'], ['住房', 'house'], ['其他', 'memo']], in: [['工资', 'moneybag'], ['兼职', 'laptop'], ['奖学金', 'trophy'], ['红包', 'redpacket'], ['其他收入', 'cash']] };
const catInfo = c => { for (const ty of ['out', 'in']) { const f = MCAT[ty].find(x => x[0] === c); if (f) return { type: ty, k: f[1] }; } return { type: 'out', k: 'memo' }; };
function viewMoney(b, d) {
  const t = today(); const ym = S.ym[b.id] || ymOf(t); const { m, y } = monthInfo(ym);
  const L = d.items.filter(x => x.date.startsWith(ym));
  const out = L.filter(x => x.type === 'out').reduce((s, x) => s + x.amt, 0), inc = L.filter(x => x.type === 'in').reduce((s, x) => s + x.amt, 0);
  const byCat = {}; for (const x of L.filter(x => x.type === 'out')) byCat[x.cat] = (byCat[x.cat] || 0) + x.amt;
  const cats = Object.entries(byCat).sort((a, c) => c[1] - a[1]);
  const colOf = i => i < 5 ? `var(--a${i + 1})` : 'var(--line)';
  const bar = out ? cats.map(([c, v], i) => `<i style="width:${v / out * 100}%;background:${colOf(i)}"></i>`).join('') : '<i style="width:100%;background:var(--line)"></i>';
  const leg = cats.map(([c, v], i) => `<span><i style="background:${colOf(i)}"></i>${esc(c)} ${N(Math.round(v / out * 100) + '%')}</span>`).join('');
  const dates = [...new Set(L.map(x => x.date))].sort().reverse();
  const groups = dates.map(dd => { const dt = pd(dd); return `<div class="small muted" style="margin:14px 6px 6px">${dt.getMonth() + 1}月${dt.getDate()}日 星期${WK[dt.getDay()]}</div><div class="card" style="padding:2px 14px">${L.filter(x => x.date === dd).map(x => `<button class="mli" data-a="medit" data-id="${x.id}"><span class="mic">${stk(catInfo(x.cat).k, 34)}</span><span class="mt"><b>${esc(x.note || x.cat)}</b>${x.note ? `<small>${esc(x.cat)}</small>` : ''}</span><b class="n ${x.type === 'in' ? 'down' : ''}">${x.type === 'in' ? '+' : '−'}${fm(x.amt)}</b></button>`).join('')}</div>`; }).join('');
  return bookHead(b, `${y}年${m}月 · 单位 RM`) + `<div class="wrap">${mnav(b.id, ym, `${m} 月`)}
<div class="card"><div class="msum"><div><small>支出</small><b class="n">${fm(out)}</b></div><div><small>收入</small><b class="n down">${fm(inc)}</b></div><div><small>结余</small><b class="n ${inc - out < 0 ? 'up' : ''}">${fm(inc - out)}</b></div></div><div class="mbar">${bar}</div>${leg ? `<div class="mleg">${leg}</div>` : ''}</div>
${groups || `<div class="empty">${yu('calc', 110)}<p class="muted" style="margin:6px 0 0">这个月还没有记录。点右下角的 ＋ 记一笔。</p></div>`}</div>
<button class="fab round" data-a="medit" aria-label="记一笔">${ic('plus', 26, 2.6)}</button>`;
}
function moneySheet(b, d, id) {
  const x = d.items.find(i => i.id === id) || { amt: '', cat: '餐饮', note: '', date: today() };
  const chips = ty => MCAT[ty].map(([c, k]) => `<button type="button" class="catc ${x.cat === c ? 'on' : ''}" data-a="segv" data-n="cat" data-v="${c}">${stk(k, 28)}<span>${c}</span></button>`).join('');
  openSheet(id ? '修改这一笔' : '记一笔', `<label class="field"><span>金额 RM</span><input class="in big" name="amt" type="number" step="0.01" min="0" inputmode="decimal" value="${x.amt === '' ? '' : (+x.amt).toFixed(2)}" required placeholder="0.00"></label><input type="hidden" name="cat" value="${esc(x.cat)}"><div class="field"><span>支出</span><div class="catrow">${chips('out')}</div></div><div class="field"><span>收入</span><div class="catrow">${chips('in')}</div></div><div class="row2">${fIn('note', '备注（可不填）', x.note, 'maxlength="20" placeholder="例如：奶茶"')}<label class="field"><span>日期</span><input class="in" type="date" name="date" value="${x.date}"></label></div><div class="acts">${id ? `<button type="button" class="btn danger" data-a="arm" data-do="mdel" data-id="${id}">删除</button>` : ''}<button class="btn">保存</button></div>`,
    async f => { const amt = numv(f.get('amt')); if (amt == null || amt <= 0) { toast('请输入金额'); return false; } const cat = f.get('cat'); const o = { amt: Math.round(amt * 100) / 100, cat, type: catInfo(cat).type, note: String(f.get('note') || '').trim(), date: f.get('date') || today() }; if (id) Object.assign(x, o); else d.items.push({ id: newId(), ...o }); S.ym[b.id] = ymOf(o.date); await saveData(b.id); toast('已记下'); });
}

/* =====================================================================
   30 天 / 100 天存钱（黑白版排版）
   ===================================================================== */
function viewS30(b, d) {
  const vals = Object.values(d.cells); const total = vals.reduce((s, x) => s + (x.amt || 0), 0);
  const cells = Array.from({ length: 30 }, (_, i) => { const n = i + 1, c = d.cells[n]; return `<button class="s30c ${c ? 'on' : ''}" data-a="s30" data-n="${n}" aria-label="第 ${n} 格${c ? '，已存 ' + fm(c.amt) : ''}"><i class="n">${n}</i>${c ? `<b class="n">${fm(c.amt).replace(/\.00$/, '')}</b><span class="stp">${stamp('已存', 4, 30, -12 + (n * 5) % 20)}</span>` : (n === vals.length + 1 ? '<span class="pl">＋</span>' : '')}</button>`; }).join('');
  const g = numv(d.goal);
  return barHead(b, 's30more') + `<div class="pad" style="padding-top:18px"><div style="font:400 28px/1.2 var(--xw)">30 天存钱挑战</div>
<div class="row" style="gap:12px;margin:12px 0 16px">${yu('money', 84)}<div class="small muted" style="line-height:1.8">已存 <b class="n" style="font-size:24px;color:var(--ink)">RM ${fm(total)}</b><br>存了 ${N(vals.length)} 天${g ? ` · 目标 RM ${N(fm(g))} · 还差 ${N(fm(Math.max(0, g - total)))}` : ' · 目标可以在右上角 ⋯ 设定'}</div></div>
${g ? `<div class="pbar" style="margin-bottom:14px"><i style="width:${Math.min(100, total / g * 100)}%;background:var(--a4)"></i></div>` : ''}
<div class="s30g">${cells}</div><p class="muted small" style="margin:12px 0">存钱的那天点一个格子、填上金额，就会盖"已存"章；没存的日子空着就好。点已存的格子可以修改。</p></div>`;
}
function s30Sheet(b, d, n) {
  const c = d.cells[n];
  openSheet(`第 ${n} 格`, `<label class="field"><span>存了多少 RM</span><input class="in big" name="amt" type="number" step="0.01" min="0" inputmode="decimal" value="${c ? (+c.amt).toFixed(2) : ''}" required placeholder="0.00"></label><div class="acts">${c ? '<button type="button" class="btn danger" data-a="s30clear">清空这格</button>' : ''}<button class="btn">盖章</button></div>`,
    async f => { const amt = numv(f.get('amt')); if (amt == null || amt <= 0) { toast('请输入金额'); return false; } d.cells[n] = { amt: Math.round(amt * 100) / 100, date: c ? c.date : today() }; await saveData(b.id); toast('已存！'); }, { n });
}
function viewS100(b, d) {
  const ks = Object.keys(d.done).map(Number); const total = ks.reduce((s, n) => s + n, 0);
  const cells = Array.from({ length: 100 }, (_, i) => { const n = i + 1, on = !!d.done[n]; return `<button class="s100c ${on ? 'on' : ''}" data-a="s100" data-n="${n}" aria-pressed="${on}" aria-label="${n}${on ? '，已存' : ''}"><span class="n">${n}</span></button>`; }).join('');
  return barHead(b) + `<div class="pad" style="padding-top:18px"><div class="row" style="justify-content:space-between;align-items:baseline"><span style="font:400 28px/1.2 var(--xw)">100 天存钱</span><span class="n" style="font-size:18px">${ks.length} / 100 天</span></div>
<div class="row small muted" style="gap:18px;margin:10px 0 16px">已存 <b class="n" style="font-size:22px;color:var(--ink)">RM ${total.toLocaleString()}</b> 全部完成 <b class="n" style="font-size:22px;color:var(--ink)">RM 5,050</b></div>
<div class="s100g">${cells}</div><div class="row" style="gap:12px;margin-top:16px">${yu('money', 64)}<p class="muted small" style="margin:0">每天挑一个数字，存对应的金额，然后点它涂上颜色。没钱的日子挑小数字，发工资那天挑大数字～</p></div></div>`;
}

/* =====================================================================
   阅读记录
   ===================================================================== */
const RST = { reading: '在读', done: '读完', want: '想读' };
function viewRead(b, d) {
  const y = String(new Date().getFullYear());
  const F = S.filter[b.id] || 'all';
  const cnt = s => d.books.filter(x => x.status === s).length;
  const list = d.books.filter(x => F === 'all' || x.status === F).sort((a, c) => ({ reading: 0, want: 1, done: 2 }[a.status] - { reading: 0, want: 1, done: 2 }[c.status]) || (c.end || c.start || '').localeCompare(a.end || a.start || ''));
  const shelf = d.books.slice(0, 8).map((x, i) => `<span class="sp" style="background:${spineColor(x.title)};height:${70 + (i * 13) % 26}px">${esc([...x.title][0] || '书')}</span>`).join('');
  const cards = list.map(x => { const tp = numv(x.pages), cp = numv(x.cur) || 0, pct = tp ? Math.min(100, Math.round(cp / tp * 100)) : 0; return `<div class="card bk"><button class="bkhit" data-a="redit" data-id="${x.id}" aria-label="编辑 ${esc(x.title)}"></button>${x.img && S.img[x.img] ? `<img class="spine img" src="${S.img[x.img]}" alt="">` : `<span class="spine" style="background:${spineColor(x.title)}">${esc([...x.title][0] || '书')}</span>`}<div class="bi"><b>${esc(x.title)}</b><div class="row small muted" style="gap:8px;flex-wrap:wrap">${x.author ? `<span>${esc(x.author)}</span>` : ''}<span class="pill">${RST[x.status]}</span>${x.status === 'done' && x.rating ? hearts(x.rating) : ''}</div>${x.status === 'reading' && tp ? `<div class="pbar sm"><i style="width:${pct}%;background:var(--a3)"></i></div><div class="row small muted" style="gap:8px"><span style="flex:1">第 ${N(cp)} / ${N(tp)} 页 · ${N(pct + '%')}</span><button class="mini" data-a="rpg" data-id="${x.id}">＋10 页</button></div>` : ''}${x.status === 'done' && x.end ? `<div class="small muted">${N(md(x.end))} 读完</div>` : ''}${x.note ? `<p class="quote">${esc(x.note)}</p>` : ''}</div></div>`; }).join('');
  return bookHead(b, '我的书架') + `<div class="wrap" style="display:flex;flex-direction:column;gap:12px">
<div class="card"><div class="shelf">${shelf || '<span class="muted small" style="align-self:center">书架还空着</span>'}<span style="flex:1"></span>${yu('read', 78)}</div><div class="msum" style="margin-top:12px"><div><small>${y} 读完</small><b class="n">${d.books.filter(x => x.status === 'done' && (x.end || '').startsWith(y)).length}</b></div><div><small>正在读</small><b class="n">${cnt('reading')}</b></div><div><small>想读</small><b class="n">${cnt('want')}</b></div></div></div>
<div class="chips">${[['all', '全部'], ['reading', '在读'], ['done', '读完'], ['want', '想读']].map(([k, n]) => `<button class="chip ${F === k ? 'on' : ''}" data-a="filter" data-k="${b.id}" data-v="${k}">${n}</button>`).join('')}</div>
${cards || '<p class="muted" style="text-align:center">这一栏还没有书</p>'}<button class="dashed" data-a="redit">${ic('plus')}添加一本书</button></div>`;
}
function readSheet(b, d, id) {
  const x = d.books.find(i => i.id === id) || { title: '', author: '', status: 'reading', pages: '', cur: '', start: today(), end: '', rating: 0, note: '', img: '' };
  openSheet(id ? '编辑书' : '添加一本书', `${fIn('title', '书名', x.title, 'maxlength="40" required')}${fIn('author', '作者', x.author, 'maxlength="30"')}${fSeg('status', '状态', Object.entries(RST), x.status)}<div class="row2">${fIn('cur', '读到第几页', x.cur, 'type="number" min="0" inputmode="numeric"')}${fIn('pages', '总页数', x.pages, 'type="number" min="1" inputmode="numeric"')}</div><div class="row2"><label class="field"><span>开始日期</span><input class="in" type="date" name="start" value="${x.start || ''}"></label><label class="field"><span>读完日期</span><input class="in" type="date" name="end" value="${x.end || ''}"></label></div>${fRate('rating', x.rating)}${fTa('note', '摘抄 / 感想', x.note, 'maxlength="400"')}${fPhoto('img', x.img, '封面照片（可不放）')}<div class="acts">${id ? `<button type="button" class="btn danger" data-a="arm" data-do="rdel" data-id="${id}">删除</button>` : ''}<button class="btn">保存</button></div>`,
    async f => { const title = String(f.get('title') || '').trim(); if (!title) return false; const status = f.get('status'); let end = f.get('end'); if (status === 'done' && !end) end = today(); const o = { title, author: String(f.get('author') || '').trim(), status, pages: numv(f.get('pages')), cur: numv(f.get('cur')), start: f.get('start'), end, rating: +f.get('rating') || 0, note: String(f.get('note') || '').trim(), img: f.get('img') }; if (status === 'done' && o.pages) o.cur = o.pages; if (id) Object.assign(x, o); else d.books.push({ id: newId(), ...o }); await saveData(b.id); });
}

/* =====================================================================
   观影记录
   ===================================================================== */
const MST = { seen: '看过', watching: '在看', want: '想看' };
const MCOL = ['#8fb9d6', '#e7a77f', '#3f3346', '#9cc9a8', '#b7a3d8', '#d98fa6', '#c9a76a'];
function viewMovie(b, d) {
  const y = String(new Date().getFullYear()); const F = S.filter[b.id] || 'all';
  const seenY = d.items.filter(x => x.status === 'seen' && (x.date || '').startsWith(y));
  const list = d.items.filter(x => F === 'all' || (F === 'want' ? x.status === 'want' : x.kind === F)).sort((a, c) => (c.date || '').localeCompare(a.date || ''));
  const cards = list.map(x => `<button class="card mv" data-a="mvedit" data-id="${x.id}">${x.img && S.img[x.img] ? `<img class="poster" src="${S.img[x.img]}" alt="">` : `<span class="poster" style="background:${MCOL[[...x.title].reduce((s, ch) => s + ch.charCodeAt(0), 0) % MCOL.length]}">${esc(x.title)}</span>`}<span class="bi"><b>${esc(x.title)}</b><span class="small muted">${esc(x.kind)} · ${MST[x.status]}${x.date ? ' · ' + N(md(x.date)) : ''}</span>${x.status === 'seen' && x.rating ? hearts(x.rating) : ''}${x.status === 'watching' && x.progress ? `<span class="small muted">看到 ${esc(x.progress)}</span>` : ''}${x.review ? `<span class="rv">${esc(x.review)}</span>` : ''}</span></button>`).join('');
  return bookHead(b, '电影、剧集、综艺、动画') + `<div class="wrap" style="display:flex;flex-direction:column;gap:12px">
<div class="card row" style="gap:6px">${yu('popcorn', 80)}<div class="msum" style="flex:1"><div><small>${y} 看了</small><b class="n">${seenY.length}</b></div><div><small>电影</small><b class="n">${seenY.filter(x => x.kind === '电影').length}</b></div><div><small>剧集</small><b class="n">${seenY.filter(x => x.kind === '剧集').length}</b></div></div></div>
<div class="chips">${[['all', '全部'], ['电影', '电影'], ['剧集', '剧集'], ['综艺', '综艺'], ['want', '想看']].map(([k, n]) => `<button class="chip ${F === k ? 'on' : ''}" data-a="filter" data-k="${b.id}" data-v="${k}">${n}</button>`).join('')}</div>
${cards || '<p class="muted" style="text-align:center">这一栏还是空的</p>'}<button class="dashed" data-a="mvedit">${ic('plus')}记一部</button><p class="muted small" style="margin:0 4px">海报位置可以上传自己拍的截图或票根照片。</p></div>`;
}
function movieSheet(b, d, id) {
  const x = d.items.find(i => i.id === id) || { title: '', kind: '电影', status: 'seen', date: today(), rating: 0, review: '', progress: '', img: '' };
  openSheet(id ? '编辑' : '记一部', `${fIn('title', '名字', x.title, 'maxlength="30" required')}${fSeg('kind', '类型', [['电影', '电影'], ['剧集', '剧集'], ['综艺', '综艺'], ['动画', '动画']], x.kind)}${fSeg('status', '状态', Object.entries(MST), x.status)}<div class="row2"><label class="field"><span>日期</span><input class="in" type="date" name="date" value="${x.date || ''}"></label>${fIn('progress', '看到哪（在看时）', x.progress, 'maxlength="12" placeholder="例如：第 3 集"')}</div>${fRate('rating', x.rating)}${fTa('review', '一句话短评', x.review, 'maxlength="200"')}${fPhoto('img', x.img, '海报 / 票根照片（可不放）')}<div class="acts">${id ? `<button type="button" class="btn danger" data-a="arm" data-do="mvdel" data-id="${id}">删除</button>` : ''}<button class="btn">保存</button></div>`,
    async f => { const title = String(f.get('title') || '').trim(); if (!title) return false; const o = { title, kind: f.get('kind'), status: f.get('status'), date: f.get('date'), rating: +f.get('rating') || 0, review: String(f.get('review') || '').trim(), progress: String(f.get('progress') || '').trim(), img: f.get('img') }; if (id) Object.assign(x, o); else d.items.push({ id: newId(), ...o }); await saveData(b.id); });
}

/* =====================================================================
   旅行记录
   ===================================================================== */
const tripDays = tr => { if (!tr.start) return []; const end = tr.end && tr.end >= tr.start ? tr.end : tr.start; const out = []; let x = tr.start; while (x <= end && out.length < 31) { out.push(x); x = addDays(x, 1); } return out; };
const ticket = tr => { const s = tr.start ? pd(tr.start) : null, n = tripDays(tr).length; return `<span class="stub">${s ? `<b class="n">${s.getDate()}</b><small class="n">${s.getFullYear()}.${s.getMonth() + 1}</small>` : '<small>未定</small>'}</span><span class="tmain"><b>${esc(tr.place)}</b><span class="meta">${tr.start ? `<span class="n">${md(tr.start)}${tr.end && tr.end !== tr.start ? ' – ' + md(tr.end) : ''}</span>` : ''}${n ? `<span>${N(n)} 天</span>` : ''}${tr.who ? `<span>和 ${esc(tr.who)}</span>` : ''}${numv(tr.spend) != null ? `<span class="n">RM ${fm(tr.spend)}</span>` : ''}</span>${tr.rating ? hearts(tr.rating) : ''}</span>`; };
function viewTravel(b, d) {
  const T = [...d.trips].sort((a, c) => (c.start || '').localeCompare(a.start || ''));
  const spend = T.reduce((s, x) => s + (numv(x.spend) || 0), 0);
  return bookHead(b, '我的足迹') + `<div class="wrap" style="display:flex;flex-direction:column;gap:12px">
<div class="card row" style="gap:6px">${yu('travel', 82)}<div class="msum" style="flex:1"><div><small>次旅行</small><b class="n">${T.length}</b></div><div><small>目的地</small><b class="n">${new Set(T.map(x => x.place)).size}</b></div><div><small>总花费</small><b class="n" style="font-size:18px">${fm(spend).replace(/\.00$/, '')}</b></div></div></div>
${T.map(tr => `<button class="ticket" data-a="go" data-to="#/p/${b.id}/t/${tr.id}">${ticket(tr)}</button>`).join('')}
<button class="dashed" data-a="tredit">${ic('plus')}新旅行</button></div>`;
}
function viewTrip(b, d, tid) {
  const tr = d.trips.find(x => x.id === tid); if (!tr) return viewTravel(b, d);
  const tab = S.tab[tid] || 'plan';
  let body = '';
  if (tab === 'plan') {
    const days = tripDays(tr);
    body = days.length ? days.map((dd, i) => { const e = tr.days[dd] || {}; const col = (i % 5) + 1; return `<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:8px"><span style="font:400 19px var(--xw)"><span class="hl" style="background:linear-gradient(transparent 58%,var(--s${col}) 58%)">Day ${i + 1} · <span class="n">${md(dd)}</span></span></span><button class="linkbtn" data-a="tday" data-d="${dd}">${e.place ? esc(e.place) : '写地点 / 放照片'}</button></div><div class="row" style="gap:12px;align-items:flex-start"><button class="nob" data-a="tday" data-d="${dd}" aria-label="这天的照片">${imgBox(e.img, '104px', '104px', col)}</button><div style="flex:1">${(e.spots || []).map((sp, k) => `<div class="li sm">${ic('target', 14)}<span class="lt">${esc(sp)}</span><button class="x2" data-a="tspotdel" data-d="${dd}" data-i="${k}" aria-label="删除">${ic('x', 12, 2.4)}</button></div>`).join('')}${addRow('tspot', '加一个景点 / 美食', `data-d="${dd}"`)}</div></div></div>`; }).join('') : `<div class="card"><p class="muted" style="margin:0">先在右上角 ⋯ 里填出发和回来的日期，就会自动排出每一天。</p></div>`;
  } else if (tab === 'pack') {
    body = `<div class="card" style="padding:6px 14px">${tr.pack.map(p => `<div class="lli"><span class="lt2 ${p.done ? 'done' : ''}">${esc(p.t)}</span><button class="x2" data-a="tpackdel" data-id="${p.id}" aria-label="删除">${ic('x', 12, 2.4)}</button>${stampBtn(!!p.done, 2, 'tpack', `data-id="${p.id}"`, '带了')}</div>`).join('')}${addRow('tpack', '加一件行李', '')}</div>`;
  } else {
    body = `<div class="card"><textarea class="in plain" style="min-height:180px" data-save="tmemo" placeholder="吃了什么、看到什么、想记住的瞬间……">${esc(tr.memo || '')}</textarea></div>`;
  }
  const pk = tr.pack.filter(p => p.done).length;
  return `<header class="top"><button class="ib" data-a="go" data-to="#/p/${b.id}" aria-label="回到旅行列表">${ic('back')}</button><button class="ib" data-a="trmore" data-id="${tid}" aria-label="更多">${ic('more')}</button></header><div class="ttl"><div class="sub">旅行手记</div><h1><span class="hl">${esc(tr.place)}</span></h1></div>
<div class="wrap" style="display:flex;flex-direction:column;gap:12px"><div class="ticket static">${ticket(tr)}</div>
<div class="chips">${[['plan', '行程'], ['pack', `行李清单 ${pk}/${tr.pack.length}`], ['memo', '旅行回忆']].map(([k, n]) => `<button class="chip ${tab === k ? 'on' : ''}" data-a="ttab" data-id="${tid}" data-v="${k}">${n}</button>`).join('')}</div>${body}</div>`;
}
function tripSheet(b, d, tid) {
  const tr = d.trips.find(x => x.id === tid) || { place: '', start: today(), end: '', who: '', spend: '', rating: 0 };
  openSheet(tid ? '编辑旅行' : '新旅行', `${fIn('place', '目的地', tr.place, 'maxlength="20" required placeholder="例如：槟城"')}<div class="row2"><label class="field"><span>出发</span><input class="in" type="date" name="start" value="${tr.start || ''}"></label><label class="field"><span>回来</span><input class="in" type="date" name="end" value="${tr.end || ''}"></label></div><div class="row2">${fIn('who', '同行的人', tr.who, 'maxlength="20" placeholder="一个人也很好"')}${fIn('spend', '花费 RM', tr.spend ?? '', 'type="number" step="0.01" inputmode="decimal"')}</div>${fRate('rating', tr.rating)}<div class="acts">${tid ? `<button type="button" class="btn danger" data-a="arm" data-do="trdel" data-id="${tid}">删除这趟旅行</button>` : ''}<button class="btn">保存</button></div>`,
    async f => { const place = String(f.get('place') || '').trim(); if (!place) return false; const o = { place, start: f.get('start'), end: f.get('end'), who: String(f.get('who') || '').trim(), spend: numv(f.get('spend')), rating: +f.get('rating') || 0 }; if (tid) Object.assign(tr, o); else { const n = { id: newId(), days: {}, pack: [], memo: '', ...o }; d.trips.push(n); await saveData(b.id); closeSheet(); go(`#/p/${b.id}/t/${n.id}`); return false; } await saveData(b.id); });
}
function tripDaySheet(b, d, tr, dd) {
  const e = tr.days[dd] || {};
  openSheet(`${md(dd)} 这一天`, `${fIn('place', '地点', e.place || '', 'maxlength="12" placeholder="例如：乔治市"')}${fPhoto('img', e.img || '')}<div class="acts"><button class="btn block">保存</button></div>`,
    async f => { tr.days[dd] = { ...e, place: String(f.get('place') || '').trim(), img: f.get('img') }; await saveData(b.id); });
}

/* =====================================================================
   食谱
   ===================================================================== */
function viewRecipes(b, d) {
  const cards = d.items.map((r, i) => `<button class="card rc" data-a="go" data-to="#/p/${b.id}/r/${r.id}">${imgBox(r.img, '100%', '120px', (i % 5) + 1, '成品照片')}<b>${esc(r.title)}</b><span class="small muted">${[r.time, r.level].filter(Boolean).map(esc).join(' · ')}</span></button>`).join('');
  return bookHead(b, `我的食谱 · ${d.items.length} 道`) + `<div class="wrap">${d.items.length ? `<div class="rgrid">${cards}</div>` : `<div class="card empty"><div class="yu">${yu('happy', 100)}</div><p class="muted" style="margin:0">还没有食谱，记下第一道拿手菜吧。</p></div>`}<button class="dashed" style="margin-top:12px" data-a="rcedit">${ic('plus')}新食谱</button></div>`;
}
function viewRecipe(b, d, rid) {
  const r = d.items.find(x => x.id === rid); if (!r) return viewRecipes(b, d);
  const ck = S.rcheck[rid] || (S.rcheck[rid] = {});
  const tags = [r.time, r.serves, r.level].filter(Boolean).map(t => `<span class="tagw">${esc(t)}</span>`).join('');
  return `<header class="top"><button class="ib" data-a="go" data-to="#/p/${b.id}" aria-label="回到食谱列表">${ic('back')}</button><button class="ib" data-a="rcedit" data-id="${rid}" aria-label="编辑">${ic('pen')}</button></header><div class="ttl"><div class="sub">我的食谱</div><h1><span class="hl">${esc(r.title)}</span></h1></div>
<div class="wrap" style="display:flex;flex-direction:column;gap:12px">${imgBox(r.img, '100%', '200px', 1, '成品照片')}${tags ? `<div class="chips">${tags}</div>` : ''}
${r.ings.length ? `<div class="h2" style="margin:6px 4px 0">食材 <span class="small muted" style="font-family:var(--sans)">（做菜时点一下打勾）</span></div><div class="card" style="padding:4px 14px">${r.ings.map((g, i) => `<button class="li ing" data-a="rcheck" data-id="${rid}" data-i="${i}"><span class="box ${ck[i] ? 'on' : ''}">${ck[i] ? ic('check', 14, 3) : ''}</span><span class="lt ${ck[i] ? 'done' : ''}">${esc(g.t)}</span><span class="small muted">${esc(g.q || '')}</span></button>`).join('')}</div>` : ''}
${r.steps.length ? `<div class="h2" style="margin:6px 4px 0">步骤</div><div class="card" style="padding:6px 14px">${r.steps.map((s, i) => `<div class="step"><span class="n">${i + 1}</span><span>${esc(s)}</span></div>`).join('')}</div>` : ''}
${r.tip ? `<div class="card row" style="gap:10px">${stk('star', 34)}<p style="margin:0;font-size:14px;line-height:1.6">${esc(r.tip)}</p></div>` : ''}</div>`;
}
function recipeSheet(b, d, rid) {
  const r = d.items.find(x => x.id === rid) || { title: '', img: '', time: '', serves: '', level: '简单', ings: [], steps: [], tip: '' };
  openSheet(rid ? '编辑食谱' : '新食谱', `${fIn('title', '菜名', r.title, 'maxlength="20" required')}${fPhoto('img', r.img, '成品照片（可不放）')}<div class="row2">${fIn('time', '时间', r.time, 'maxlength="8" placeholder="20 分钟"')}${fIn('serves', '份量', r.serves, 'maxlength="8" placeholder="1 人份"')}</div>${fSeg('level', '难度', [['简单', '简单'], ['普通', '普通'], ['挑战', '挑战']], r.level)}${fTa('ings', '食材（一行一样，名字和份量用空格分开）', r.ings.map(g => (g.t + ' ' + (g.q || '')).trim()).join('\n'), 'placeholder="鸡蛋 2 个&#10;番茄 2 个"')}${fTa('steps', '步骤（一行一步）', r.steps.join('\n'), 'placeholder="番茄切块&#10;鸡蛋炒到刚凝固"')}${fIn('tip', '小贴士（可不填）', r.tip, 'maxlength="60"')}<div class="acts">${rid ? `<button type="button" class="btn danger" data-a="arm" data-do="rcdel" data-id="${rid}">删除</button>` : ''}<button class="btn">保存</button></div>`,
    async f => { const title = String(f.get('title') || '').trim(); if (!title) return false; const lines = k => String(f.get(k) || '').split('\n').map(s => s.trim()).filter(Boolean); const o = { title, img: f.get('img'), time: String(f.get('time') || '').trim(), serves: String(f.get('serves') || '').trim(), level: f.get('level'), ings: lines('ings').map(s => { const i = s.search(/\s/); return i > 0 ? { t: s.slice(0, i), q: s.slice(i + 1).trim() } : { t: s, q: '' }; }), steps: lines('steps'), tip: String(f.get('tip') || '').trim() }; if (rid) Object.assign(r, o); else { const n = { id: newId(), ...o }; d.items.push(n); await saveData(b.id); closeSheet(); go(`#/p/${b.id}/r/${n.id}`); return false; } await saveData(b.id); });
}

/* =====================================================================
   每日食谱
   ===================================================================== */
const MEALS = [['b', '早餐', 4], ['l', '午餐', 1], ['s', '加餐', 5], ['d', '晚餐', 3]];
function viewMeals(b, d) {
  const t = today(); const sel = S.ym[b.id + ':d'] || t; const day = d.days[sel] || {}; const ms = day.meals || {};
  const cards = MEALS.map(([k, n, c]) => { const m = ms[k] || {}; return `<button class="card meal" data-a="meal" data-k="${k}">${imgBox(m.img, '92px', '92px', c)}<span class="bi"><span class="row" style="justify-content:space-between"><span style="font:400 20px var(--xw)"><span class="hl" style="background:linear-gradient(transparent 58%,var(--s${c}) 58%)">${n}</span></span><span class="n small muted">${m.time || ''}</span></span>${(m.items || []).length ? `<ul>${m.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<span class="small muted">点一下记录</span>'}</span></button>`; }).join('');
  const w = day.water || 0;
  const cups = Array.from({ length: 8 }, (_, i) => `<button class="cup ${i < w ? 'on' : ''}" data-a="mwater" data-n="${i + 1 === w ? i : i + 1}" aria-label="喝了 ${i + 1} 杯">${stk('water', 30)}</button>`).join('');
  const dt = pd(sel);
  return bookHead(b, `${dt.getMonth() + 1}月${dt.getDate()}日 · 星期${WK[dt.getDay()]}`) + `<div class="wrap" style="display:flex;flex-direction:column;gap:10px">${dayStrip(b.id + ':d', sel)}${cards}
<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:6px"><span style="font-size:14px">今天喝水</span><b class="n">${w} / 8 杯</b></div><div class="cups">${cups}</div></div>
<div class="card"><div class="small muted">今天的小结</div><textarea class="in plain" data-save="mealnote" data-k="${sel}" placeholder="吃得开心吗？">${esc(day.note || '')}</textarea></div></div>`;
}
function mealSheet(b, d, k) {
  const sel = S.ym[b.id + ':d'] || today(); const day = d.days[sel] || (d.days[sel] = {}); const ms = day.meals || (day.meals = {}); const m = ms[k] || {};
  const name = MEALS.find(x => x[0] === k)[1];
  openSheet(`${md(sel)} · ${name}`, `<label class="field"><span>时间</span><input class="in" type="time" name="time" value="${m.time || ''}"></label>${fTa('items', '吃了什么（一行一样）', (m.items || []).join('\n'), 'placeholder="鸡肉饭&#10;炒青菜"')}${fPhoto('img', m.img || '')}<div class="acts">${m.time || (m.items || []).length || m.img ? '<button type="button" class="btn danger" data-a="mealclear">清空</button>' : ''}<button class="btn">保存</button></div>`,
    async f => { ms[k] = { time: f.get('time'), items: String(f.get('items') || '').split('\n').map(s => s.trim()).filter(Boolean), img: f.get('img') }; await saveData(b.id); }, { k, sel });
}

/* =====================================================================
   v2 的动作
   ===================================================================== */
async function bd() { return curBook(); }
const SAVERS = {
  mnote: async t => { const [b, d] = await bd(); d.notes[t.dataset.k] = t.value.trim(); await saveData(b.id); },
  mgoal: async t => { const v = t.value.trim(); if (!v) return; const [b, d] = await bd(); (d.goals[t.dataset.k] ||= []).push({ id: newId(), t: v, done: false }); await saveData(b.id); render(); },
  wadd: async t => { const v = t.value.trim(); if (!v) return; const [b, d] = await bd(); (d.items[t.dataset.d] ||= []).push({ id: newId(), t: v, done: false }); await saveData(b.id); render(); },
  wfocus: async t => { const [b, d] = await bd(); d.focus[t.dataset.k] = t.value.trim(); await saveData(b.id); },
  tadd: async t => { const v = t.value.trim(); if (!v) return; const [b, d] = await bd(); const due = ($('#todo-due') || {}).value || null; S.todoDue = due; d.items.push({ id: newId(), t: v, due, pri: 0, done: false, created: Date.now() }); await saveData(b.id); render(); setTimeout(() => { const i = $('#todo-in'); if (i) i.focus(); }, 50); },
  ladd: async t => { const v = t.value.trim(); if (!v) return; const [b, d] = await bd(); const g = d.groups.find(x => x.id === t.dataset.g); if (!g) return; g.items.push({ id: newId(), t: v, done: false }); await saveData(b.id); render(); },
  dpadd: async t => { const v = t.value.trim(); if (!v) return; const [b, d] = await bd(); (d.extra[t.dataset.k] ||= []).push({ id: newId(), t: v, done: false }); await saveData(b.id); render(); },
  tspot: async t => { const v = t.value.trim(); if (!v) return; const [b, d] = await bd(); const tr = d.trips.find(x => x.id === parseRoute().p[3]); const e = tr.days[t.dataset.d] || (tr.days[t.dataset.d] = {}); (e.spots ||= []).push(v); await saveData(b.id); render(); },
  tpack: async t => { const v = t.value.trim(); if (!v) return; const [b, d] = await bd(); const tr = d.trips.find(x => x.id === parseRoute().p[3]); tr.pack.push({ id: newId(), t: v, done: false }); await saveData(b.id); render(); },
  tmemo: async t => { const [b, d] = await bd(); const tr = d.trips.find(x => x.id === parseRoute().p[3]); tr.memo = t.value; await saveData(b.id); },
  mealnote: async t => { const [b, d] = await bd(); (d.days[t.dataset.k] ||= {}).note = t.value.trim(); await saveData(b.id); },
};
const curTrip = async () => { const [b, d] = await bd(); return [b, d, d.trips.find(x => x.id === parseRoute().p[3])]; };
Object.assign(ACT, {
  segv: el => { const f = el.form || el.closest('form'); f[el.dataset.n].value = el.dataset.v; el.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === el)); },
  rate: el => { const inp = el.form[el.dataset.n]; const v = +el.dataset.v, nv = +inp.value === v ? 0 : v; inp.value = nv; el.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', +x.dataset.v <= nv)); },
  stkpick: el => { el.form[el.dataset.n].value = el.dataset.v; el.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === el)); },
  photoclear: el => { const f = el.form; f[el.dataset.n].value = ''; const p = f.querySelector(`[data-prev="${el.dataset.n}"]`); if (p) p.style.display = 'none'; el.remove(); },
  pkcat: el => { const c = S.sheetCtx; refreshSheet(c.body(el.dataset.v)); },
  pkpick: async el => { const c = S.sheetCtx; closeSheet(); await c.pick(el.dataset.k); },
  setd: el => { S.ym[el.dataset.k] = el.dataset.v; render(); },
  filter: el => { S.filter[el.dataset.k] = el.dataset.v; render(); },
  todoall: el => { S.todoAll = S.todoAll === el.dataset.id ? null : el.dataset.id; render(); },
  // 月计划
  mday: async el => { const [b, d] = await bd(); monthDaySheet(b, d, el.dataset.d); },
  mdayclear: async () => { const [b, d] = await bd(); delete d.days[S.sheetCtx.day]; await saveData(b.id); closeSheet(); render(); },
  mgoal: async el => { const [b, d] = await bd(); for (const L of Object.values(d.goals)) { const g = L.find(x => x.id === el.dataset.id); if (g) g.done = !g.done; } await saveData(b.id); render(); },
  mgoaldel: async el => { const [b, d] = await bd(); for (const k in d.goals) d.goals[k] = d.goals[k].filter(x => x.id !== el.dataset.id); await saveData(b.id); render(); },
  // 周计划
  witem: async el => { const [b, d] = await bd(); const it = (d.items[el.dataset.d] || []).find(x => x.id === el.dataset.id); if (it) it.done = !it.done; await saveData(b.id); render(); },
  witemdel: async el => { const [b, d] = await bd(); d.items[el.dataset.d] = (d.items[el.dataset.d] || []).filter(x => x.id !== el.dataset.id); await saveData(b.id); render(); },
  wstk: async el => { const [b, d] = await bd(); const day = el.dataset.d; pickSticker(`周${WKM[(pd(day).getDay() + 6) % 7]}的贴纸`, ['标记', '计划', '生活', '吃的', '饮品', '天气'], async k => { if (k) d.stk[day] = k; else delete d.stk[day]; await saveData(b.id); render(); }); },
  // Todo
  ttoggle: async el => { const [b, d] = await bd(); const x = d.items.find(i => i.id === el.dataset.id); if (!x) return; x.done = !x.done; x.doneAt = x.done ? Date.now() : null; x.doneDay = x.done ? today() : null; await saveData(b.id); render(); },
  tedit: async el => { const [b, d] = await bd(); todoSheet(b, d, el.dataset.id); },
  // 清单
  lgroup: async el => { const [b, d] = await bd(); groupSheet(b, d, el.dataset.id); },
  lgquick: async el => { const [b, d] = await bd(); d.groups.push({ id: newId(), name: el.dataset.v, c: (d.groups.length % 5) + 1, items: [] }); await saveData(b.id); render(); },
  litem: async el => { const [b, d] = await bd(); const g = d.groups.find(x => x.id === el.dataset.g); const it = g && g.items.find(x => x.id === el.dataset.id); if (it) it.done = !it.done; await saveData(b.id); render(); },
  litemedit: async el => {
    const [b, d] = await bd(); const g = d.groups.find(x => x.id === el.dataset.g); const it = g && g.items.find(x => x.id === el.dataset.id); if (!it) return;
    openSheet('编辑这一项', `${fIn('t', '内容', it.t, 'maxlength="40" required')}<div class="acts"><button type="button" class="btn danger" data-a="arm" data-do="lidel" data-g="${g.id}" data-id="${it.id}">删除</button><button class="btn">保存</button></div>`, async f => { const v = String(f.get('t') || '').trim(); if (!v) return false; it.t = v; await saveData(b.id); });
  },
  // 日计划
  dph: async el => { const hd = await getData(el.dataset.bid); const h = hd.habits.find(x => x.id === el.dataset.hid); const [b] = await bd(); const sel = S.ym[b.id + ':d'] || today(); hLog(hd, h.id)[sel] = 1; await saveData(el.dataset.bid); toast(`${h.name} 已打卡`); render(); },
  dphc: async el => { const hd = await getData(el.dataset.bid); const h = hd.habits.find(x => x.id === el.dataset.hid); const [b] = await bd(); const sel = S.ym[b.id + ':d'] || today(); const L = hLog(hd, h.id); L[sel] = Math.min(99, (L[sel] || 0) + 1); await saveData(el.dataset.bid); render(); },
  dpt: async el => { const td = await getData(el.dataset.bid); const x = td.items.find(i => i.id === el.dataset.tid); if (x) { x.done = true; x.doneAt = Date.now(); x.doneDay = today(); } await saveData(el.dataset.bid); toast('完成一件！'); render(); },
  dpx: async el => { const [b, d] = await bd(); const sel = S.ym[b.id + ':d'] || today(); const x = (d.extra[sel] || []).find(i => i.id === el.dataset.id); if (x) x.done = !x.done; await saveData(b.id); render(); },
  dpxdel: async el => { const [b, d] = await bd(); const sel = S.ym[b.id + ':d'] || today(); d.extra[sel] = (d.extra[sel] || []).filter(i => i.id !== el.dataset.id); await saveData(b.id); render(); },
  dblock: async el => { const [b, d] = await bd(); blockSheet(b, d, S.ym[b.id + ':d'] || today(), el.dataset.id); },
  // 收支
  medit: async el => { const [b, d] = await bd(); moneySheet(b, d, el.dataset.id); },
  // 存钱
  s30: async el => { const [b, d] = await bd(); s30Sheet(b, d, +el.dataset.n); },
  s30clear: async () => { const [b, d] = await bd(); delete d.cells[S.sheetCtx.n]; await saveData(b.id); closeSheet(); render(); },
  s30more: async el => { const [b, d] = await bd(); openSheet(b.name, `<label class="field"><span>目标金额 RM（可不填）</span><input class="in" name="goal" type="number" step="0.01" inputmode="decimal" value="${d.goal ?? ''}"></label><div class="menu" style="margin-top:6px"><button type="button" data-a="pgrename" data-id="${b.id}">${ic('pen')}改页名</button><button type="button" class="del" data-a="arm" data-do="delpage" data-id="${b.id}">${ic('trash')}<span>删除这一页</span></button></div><div class="acts"><button class="btn block">保存目标</button></div>`, async f => { d.goal = numv(f.get('goal')); await saveData(b.id); }); },
  s100: async el => { const [b, d] = await bd(); const n = el.dataset.n; if (d.done[n]) delete d.done[n]; else { d.done[n] = today(); toast(`存了 RM ${n}！`); } await saveData(b.id); render(); },
  // 阅读、观影
  redit: async el => { const [b, d] = await bd(); readSheet(b, d, el.dataset.id); },
  rpg: async el => { const [b, d] = await bd(); const x = d.books.find(i => i.id === el.dataset.id); if (!x) return; x.cur = Math.min(numv(x.pages) || Infinity, (numv(x.cur) || 0) + 10); if (x.pages && x.cur >= x.pages) { x.status = 'done'; x.end = today(); toast('恭喜读完这本书！'); } await saveData(b.id); render(); },
  mvedit: async el => { const [b, d] = await bd(); movieSheet(b, d, el.dataset.id); },
  // 旅行
  tredit: async () => { const [b, d] = await bd(); tripSheet(b, d); },
  trmore: async el => { const [b, d] = await bd(); tripSheet(b, d, el.dataset.id); },
  ttab: el => { S.tab[el.dataset.id] = el.dataset.v; render(); },
  tday: async el => { const [b, d, tr] = await curTrip(); tripDaySheet(b, d, tr, el.dataset.d); },
  tspotdel: async el => { const [b, d, tr] = await curTrip(); (tr.days[el.dataset.d].spots || []).splice(+el.dataset.i, 1); await saveData(b.id); render(); },
  tpack: async el => { const [b, d, tr] = await curTrip(); const p = tr.pack.find(x => x.id === el.dataset.id); if (p) p.done = !p.done; await saveData(b.id); render(); },
  tpackdel: async el => { const [b, d, tr] = await curTrip(); tr.pack = tr.pack.filter(x => x.id !== el.dataset.id); await saveData(b.id); render(); },
  // 食谱
  rcedit: async el => { const [b, d] = await bd(); recipeSheet(b, d, el.dataset.id); },
  rcheck: el => { const c = S.rcheck[el.dataset.id] || (S.rcheck[el.dataset.id] = {}); c[el.dataset.i] = !c[el.dataset.i]; render(); },
  // 每日食谱
  meal: async el => { const [b, d] = await bd(); mealSheet(b, d, el.dataset.k); },
  mealclear: async () => { const [b, d] = await bd(); const c = S.sheetCtx; delete ((d.days[c.sel] || {}).meals || {})[c.k]; await saveData(b.id); closeSheet(); render(); },
  mwater: async el => { const [b, d] = await bd(); const sel = S.ym[b.id + ':d'] || today(); (d.days[sel] ||= {}).water = +el.dataset.n; await saveData(b.id); render(); },
});
const ARM_MORE = {
  tdel: async (el, b, d) => { d.items = d.items.filter(x => x.id !== el.dataset.id); },
  lgdel: async (el, b, d) => { d.groups = d.groups.filter(x => x.id !== el.dataset.id); },
  lidel: async (el, b, d) => { const g = d.groups.find(x => x.id === el.dataset.g); if (g) g.items = g.items.filter(x => x.id !== el.dataset.id); },
  dbdel: async (el, b, d) => { const sel = S.ym[b.id + ':d'] || today(); d.blocks[sel] = (d.blocks[sel] || []).filter(x => x.id !== el.dataset.id); },
  mdel: async (el, b, d) => { d.items = d.items.filter(x => x.id !== el.dataset.id); },
  rdel: async (el, b, d) => { const x = d.books.find(i => i.id === el.dataset.id); if (x && x.img) { await dropImage(x.img); } d.books = d.books.filter(i => i.id !== el.dataset.id); },
  mvdel: async (el, b, d) => { const x = d.items.find(i => i.id === el.dataset.id); if (x && x.img) { await dropImage(x.img); } d.items = d.items.filter(i => i.id !== el.dataset.id); },
  trdel: async (el, b, d) => { const tr = d.trips.find(i => i.id === el.dataset.id); if (tr) for (const e of Object.values(tr.days)) if (e.img) { await dropImage(e.img); } d.trips = d.trips.filter(i => i.id !== el.dataset.id); return '#/p/' + b.id; },
  rcdel: async (el, b, d) => { const r = d.items.find(i => i.id === el.dataset.id); if (r && r.img) { await dropImage(r.img); } d.items = d.items.filter(i => i.id !== el.dataset.id); return '#/p/' + b.id; },
};
/* 收集一本本子里用到的全部图片（预载、删除本子时用） */
function imagesOf(b, d) {
  const out = [];
  const walk = o => { if (!o || typeof o !== 'object') return; for (const [k, v] of Object.entries(o)) { if (typeof v === 'string' && v.startsWith('img:')) out.push(v); else if (typeof v === 'object') walk(v); } };
  walk(d); return out;
}

/* =====================================================================
   启动
   ===================================================================== */
(async () => {
  try { await load(); } catch (e) { console.error(e); }
  await render();
  if (!S.meta.lastGc || Date.now() - S.meta.lastGc > 864e5) setTimeout(() => gcImages().then(releaseImages).catch(() => { }), 4000);
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('./sw.js').catch(() => { });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) toast('已更新到新版本'); });
  }
})();
