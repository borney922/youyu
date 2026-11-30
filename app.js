// 有余 · 第一阶段：首页、模板库、选封面、设置、习惯打卡、饮品记录、体重记录
import { ART } from './art.js';
import { db } from './db.js';

const VERSION = '1.0.1';
const SCHEMA = 1;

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
const numv = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };

let idc = 0;
function inst(svg) {
  const map = {};
  idc++;
  return svg.replace(/__I(\d+)__/g, (m, k) => (map[k] ||= `i${idc}_${k}`));
}
let fid = 0;
const nid = () => `f${++fid}`;

/* ---------- 图标 ---------- */
const IC = {
  back: '<path d="m15 5-7 7 7 7"/>', next: '<path d="m9 5 7 7-7 7"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  more: '<circle cx="5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="19" cy="12" r="1.4" fill="currentColor"/>',
  check: '<path d="m6 12.5 4 4 8-9"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/>',
  image: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4.5 3.5 3 3-2.5 4.5 4"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  cover: '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8 3.5v17"/>', download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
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
  const c = ci ? `var(--a${ci})` : '#8c7f88', soft = ci ? `var(--s${ci})` : '#f2eef0', f = nid();
  const t = String(text || '').slice(0, 3);
  const fs = t.length <= 2 ? 20 : 15;
  return `<svg width="${size}" height="${size}" viewBox="0 0 80 80" role="img" aria-label="${esc(t)}" style="display:block;flex:none;transform:rotate(${rot}deg)"><defs><filter id="${f}"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="2.2"/></filter></defs><g filter="url(#${f})"><circle cx="40" cy="40" r="35" stroke-width="3.4" style="fill:${soft};stroke:${c}"/><circle cx="40" cy="40" r="28.5" fill="none" stroke-width="1.4" stroke-dasharray="3 3" style="stroke:${c}"/><path d="${MINIFISH}" transform="translate(26 9) scale(.95)" style="fill:${c}"/><text x="40" y="${t.length <= 2 ? 50 : 48}" text-anchor="middle" font-size="${fs}" style="fill:${c};font-family:var(--xw)">${esc(t)}</text><circle cx="16" cy="56" r="1.6" style="fill:${c}"/><circle cx="64" cy="56" r="1.6" style="fill:${c}"/></g></svg>`;
}
function mini(ci, state, size = 28) {
  if (state === 'done') return `<svg width="${size}" height="${size}" viewBox="0 0 30 30" aria-label="完成" role="img" style="display:block;flex:none"><circle cx="15" cy="15" r="13" style="fill:var(--a${ci})"/><circle cx="15" cy="15" r="10.5" fill="none" stroke="#fff" stroke-width="1" stroke-dasharray="2 2" opacity=".8"/><path d="${MINIFISH}" transform="translate(5.5 9) scale(.66)" fill="#fff"/></svg>`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 30 30" aria-hidden="true" style="display:block;flex:none;opacity:${state === 'future' ? .45 : 1}"><circle cx="15" cy="15" r="12" fill="none" stroke-width="1.6" stroke-dasharray="3 3" style="stroke:var(--mute)" opacity=".5"/></svg>`;
}
function scaleSvg(val, delta) {
  const box = '<rect x="1.5" y="1.5" width="41" height="51" rx="9" fill="#fff" stroke-width="1.5" style="stroke:var(--ink)"/>';
  if (val == null) return `<svg width="44" height="54" viewBox="0 0 44 54" aria-hidden="true">${box}<path d="M11 13q11-8 22 0M22 9v4" fill="none" stroke-width="1.5" style="stroke:var(--ink)" opacity=".6"/></svg>`;
  const up = delta != null && delta > 0;
  const tri = delta == null || delta === 0 ? '' : (up ? '<path d="M18 33h8l-4-6z" fill="#c0503f"/>' : '<path d="M18 27h8l-4 6z" fill="#3f8a63"/>');
  const dt = delta == null ? '' : `<text x="22" y="45" text-anchor="middle" font-size="8" style="fill:var(--mute);font-family:var(--xw)">${delta === 0 ? '±0' : Math.abs(delta).toFixed(1)}kg</text>`;
  return `<svg width="44" height="54" viewBox="0 0 44 54" role="img" aria-label="${val} 公斤">${box}<rect x="5" y="6" width="34" height="17" rx="4" fill="#fff" stroke-width="1.3" style="stroke:var(--ink)"/><text x="22" y="19" text-anchor="middle" font-size="12.5" style="fill:var(--ink);font-family:var(--xw)">${fmt1(val)}</text>${tri}${dt}</svg>`;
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
  { k: 'month', n: '月计划', cat: '计划', w: 'cal' }, { k: 'week', n: '周计划', cat: '计划', w: 'list' }, { k: 'day', n: '日计划', cat: '计划', w: 'time' },
  { k: 'todo', n: 'Todo List', cat: '计划', w: 'list' }, { k: 'list', n: '清单', cat: '计划', w: 'list' },
  { k: 'money', n: '收支记录', cat: '记账', w: 'table' }, { k: 's30', n: '30 天存钱', cat: '记账', w: 'coins' }, { k: 's100', n: '100 天存钱', cat: '记账', w: 'coins' },
  { k: 'read', n: '阅读记录', cat: '档案', w: 'card' }, { k: 'movie', n: '观影记录', cat: '档案', w: 'card' }, { k: 'travel', n: '旅行记录', cat: '档案', w: 'travel' },
  { k: 'recipe', n: '食谱', cat: '档案', w: 'card' }, { k: 'meals', n: '每日食谱', cat: '档案', w: 'table' },
];
const tplOf = k => TPL.find(t => t.k === k);
const BLANK = { habit: () => ({ habits: [], log: {} }), drink: () => ({ days: {} }), weight: () => ({ entries: {}, target: null, height: null }) };
const DEFAULT_COVER = { habit: 'c1', drink: 'c3', weight: 'c9' };

const THEMES = [
  { k: 'milk', n: '奶茶暖色', d: '温柔、有手帐感（默认）' }, { k: 'morandi', n: '莫兰迪', d: '灰一点、安静、成熟' }, { k: 'sakura', n: '樱花晚霞', d: '粉紫梦幻，和水彩封面最搭' },
  { k: 'mist', n: '雾蓝星空', d: '安静的蓝紫，像夜里的天空' }, { k: 'matcha', n: '奶油抹茶', d: '清爽的绿 + 奶油色' },
];

/* =====================================================================
   状态与存储
   ===================================================================== */
const S = { meta: null, books: [], data: {}, img: {}, ym: {}, tplTab: '全部', route: '', sheetSubmit: null, sheetCtx: null };

async function load() {
  await db.ready();
  S.meta = (await db.get('meta')) || { schema: SCHEMA, theme: 'milk', lastBackup: null, created: Date.now() };
  if (!S.meta.created) S.meta.created = Date.now();
  S.books = (await db.get('books')) || [];
  for (const b of S.books) if (b.photoKey) S.img[b.photoKey] = await db.get(b.photoKey);
  applyTheme();
}
const saveMeta = () => db.set('meta', S.meta);
const saveBooks = () => db.set('books', S.books);
async function getData(id) {
  if (!S.data[id]) {
    const b = S.books.find(x => x.id === id);
    S.data[id] = (await db.get('b:' + id)) || (b ? BLANK[b.tpl]() : {});
  }
  return S.data[id];
}
async function saveData(id) {
  await db.set('b:' + id, S.data[id]);
  const b = S.books.find(x => x.id === id);
  if (b) { b.updated = Date.now(); await saveBooks(); }
  askPersist();
}
let persistAsked = false;
async function askPersist() {
  if (persistAsked) return; persistAsked = true;
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) { }
}
function applyTheme() { document.documentElement.dataset.theme = S.meta.theme || 'milk'; }

async function putImage(dataUrl) {
  const key = 'img:' + newId();
  await db.set(key, dataUrl);
  S.img[key] = dataUrl;
  return key;
}
async function loadImages(keys) {
  for (const k of keys) if (k && S.img[k] === undefined) S.img[k] = await db.get(k);
}

function compressImage(file, max = 720) {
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
      resolve(cv.toDataURL(alpha ? 'image/png' : 'image/jpeg', .82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('图片读不出来')); };
    img.src = url;
  });
}

/* =====================================================================
   界面外壳：路由、弹出面板、提示
   ===================================================================== */
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 1800); }

function openSheet(title, body, onSubmit = null, ctx = null) {
  S.sheetSubmit = onSubmit; S.sheetCtx = ctx;
  $('#sheet-root').innerHTML = `<div class="scrim" data-a="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="grab"></div><h3>${esc(title)}</h3><form id="sf" autocomplete="off">${body}</form></div></div>`;
  document.body.style.overflow = 'hidden';
}
function refreshSheet(body) { const f = $('#sf'); if (f) f.innerHTML = body; }
function closeSheet() { $('#sheet-root').innerHTML = ''; document.body.style.overflow = ''; S.sheetSubmit = null; S.sheetCtx = null; }

function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
function back() { if (history.length > 1 && S.cameFromApp) history.back(); else go('#/'); }

function parseRoute() {
  const h = location.hash.replace(/^#/, '') || '/';
  const p = h.split('/').filter(Boolean);
  return { h, p };
}

async function render() {
  const { h, p } = parseRoute();
  let html = '';
  if (!p.length) html = viewHome();
  else if (p[0] === 'templates') html = viewTemplates();
  else if (p[0] === 'new') html = viewCoverPick({ tpl: p[1] });
  else if (p[0] === 'edit') html = viewCoverPick({ edit: p[1] });
  else if (p[0] === 'settings') html = await viewSettings();
  else if (p[0] === 'b') {
    const b = S.books.find(x => x.id === p[1]);
    if (!b) { go('#/'); return; }
    const d = await getData(b.id);
    if (b.tpl === 'habit') html = p[2] === 'h' ? viewHabitDetail(b, d, p[3]) : viewHabits(b, d);
    else if (b.tpl === 'drink') html = await viewDrinks(b, d);
    else if (b.tpl === 'weight') html = viewWeight(b, d);
  } else { go('#/'); return; }
  $('#app').innerHTML = html;
  if (S.route !== h) { window.scrollTo(0, 0); S.route = h; }
}

/* =====================================================================
   首页
   ===================================================================== */
function relTime(t) {
  if (!t) return '';
  const d = new Date(t), now = new Date();
  if (ds(d) === ds(now)) return `今天 ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (ds(d) === addDays(ds(now), -1)) return '昨天';
  return `${d.getMonth() + 1}.${d.getDate()}`;
}
function backupBanner() {
  if (!S.books.length) return '';
  const last = S.meta.lastBackup, now = Date.now();
  const days = last ? Math.floor((now - last) / 864e5) : Math.floor((now - (S.meta.created || now)) / 864e5);
  if (last ? days < 14 : days < 7) return '';
  return `<div class="banner">${yu('surprise', 40, false)}<span style="flex:1">${last ? `已经 ${N(days)} 天没备份了` : '还没有备份过记录'}，存一份到"文件"更安心。</span><button class="btn" data-a="go" data-to="#/settings">去备份</button></div>`;
}
function viewHome() {
  const now = new Date();
  const W = Math.min(window.innerWidth, 480);
  const cw = Math.floor((W - 40 - 16) / 2);
  const books = [...S.books].sort((a, b) => (b.updated || 0) - (a.updated || 0));
  const list = books.map(b => `<div class="book"><button class="cvbtn" data-a="go" data-to="#/b/${b.id}" aria-label="打开 ${esc(b.name)}">${coverBox(b, cw)}</button><div class="bk-meta"><div><b>${esc(b.name)}</b><small>最近修改 ${N(relTime(b.updated))}</small></div><button class="more" data-a="bookmenu" data-id="${b.id}" aria-label="${esc(b.name)} 的选项">${ic('more')}</button></div></div>`).join('');
  const empty = `<div class="card empty" style="margin:14px 20px 0"><div class="yu">${yu('bubble', 120)}</div><p style="margin:0 0 4px;font:400 20px var(--xw)">还没有本子</p><p class="muted small" style="margin:0 0 14px">点右下角的「新本子」，选一个模板开始吧。</p><button class="btn" data-a="go" data-to="#/templates">${ic('plus')}新建第一本</button></div>`;
  return `<header class="top"><div><div class="sub muted small">有余 · ${now.getMonth() + 1}月${now.getDate()}日 星期${WK[now.getDay()]}</div><h1 style="margin:2px 0 0;font:400 34px/1.15 var(--xw)"><span class="hl">我的本子</span></h1></div>
<div class="row"><span class="avatar">${yu(books.length ? 'happy' : 'calm', 46, false)}</span><button class="ib" data-a="go" data-to="#/settings" aria-label="设置">${ic('gear')}</button></div></header>
${backupBanner()}
${books.length ? `<div class="grid2">${list}</div>` : empty}
<button class="fab" data-a="go" data-to="#/templates">${ic('plus', 22, 2.5)}新本子</button>`;
}
function bookMenu(id) {
  const b = S.books.find(x => x.id === id); if (!b) return;
  openSheet(b.name, `<div class="menu"><button type="button" data-a="go" data-to="#/edit/${b.id}">${ic('cover')}改名字和封面</button><button type="button" class="del" data-a="arm" data-do="delbook" data-id="${b.id}">${ic('trash')}<span>删除这本本子</span></button></div><p class="muted small" style="margin:10px 4px 0">删除后里面的记录也会一起删掉，没办法恢复。</p>`);
}

/* =====================================================================
   模板库（黑白版排版）
   ===================================================================== */
function viewTemplates() {
  const cats = ['全部', '打卡', '计划', '记账', '档案'];
  const list = TPL.filter(t => S.tplTab === '全部' || t.cat === S.tplTab);
  return `<div class="bar"><button class="ib" data-a="back" aria-label="返回">${ic('back', 22)}</button><span class="ttl2">新建本子</span></div>
<div class="pad" style="padding-top:12px"><div class="tabs" role="tablist">${cats.map(c => `<button role="tab" aria-selected="${c === S.tplTab}" class="${c === S.tplTab ? 'on' : ''}" data-a="tpltab" data-v="${c}">${c}</button>`).join('')}</div>
<div class="grid3">${list.map(t => `<button class="tpl" ${t.on ? `data-a="go" data-to="#/new/${t.k}"` : 'disabled'} aria-label="${t.n}${t.on ? '' : '（即将推出）'}"><span class="pv">${ART.wires[t.w]}</span><span class="nm">${t.n}</span>${t.on ? '' : '<span class="soon">即将推出</span>'}</button>`).join('')}</div>
<p class="muted small" style="margin:20px 0">点一个模板 → 取名字 → 选封面，就会出现在首页。第一阶段先开放「打卡与追踪」三个模板。</p></div>`;
}

/* =====================================================================
   选封面（新建 / 编辑本子）
   ===================================================================== */
function viewCoverPick({ tpl, edit }) {
  let b;
  if (edit) { b = S.books.find(x => x.id === edit); if (!b) return viewHome(); }
  const t = tplOf(edit ? b.tpl : tpl); if (!t || !t.on) return viewTemplates();
  const st = S.pick && S.pick.key === (edit || tpl) ? S.pick : (S.pick = { key: edit || tpl, name: edit ? b.name : t.n, title: edit ? (b.coverTitle || b.name) : t.n, coverId: edit ? b.coverId : DEFAULT_COVER[t.k], photoKey: edit ? b.photoKey : null, titleTouched: edit ? true : false });
  const fake = { name: st.name, coverTitle: st.title };
  const W = Math.min(window.innerWidth, 480);
  const cw = Math.min(110, Math.floor((W - 48 - 20) / 3));
  const opts = [...(st.photoKey ? [{ id: 'photo' }] : []), ...ART.covers];
  const grid = opts.map(c => `<button type="button" class="pick ${c.id === st.coverId ? 'on' : ''}" data-a="pickcover" data-id="${c.id}" aria-label="${c.id === 'photo' ? '我的照片封面' : esc(c.name)}" aria-pressed="${c.id === st.coverId}"><span class="ok">${ic('check', 16, 2.8)}</span>${coverBox({ ...fake, coverId: c.id, photoKey: st.photoKey }, cw)}</button>`).join('');
  return `<div class="bar"><button class="ib" data-a="back" aria-label="返回">${ic('back', 22)}</button><span class="ttl2">${edit ? '改名字和封面' : '选择封面'}</span></div>
<div style="padding:20px 24px 0">
<label class="field"><span>本子名字</span><input class="uline" id="f-name" value="${esc(st.name)}" maxlength="20"><span class="hint">显示在首页列表</span></label>
<label class="field"><span>封面书名</span><input class="uline" id="f-title" value="${esc(st.title)}" maxlength="12"><span class="hint">写在封面上的字，可以和本子名字不一样，以后也能改</span></label>
<div class="row" style="justify-content:space-between;margin:8px 0 16px"><span style="font:400 17px var(--xw)">封面</span><label class="btn ghost" style="min-height:40px;font-size:14px;padding:0 14px;border-radius:20px;font-family:var(--sans)">${ic('image', 16)}用照片<input type="file" accept="image/*" id="f-photo" hidden></label></div>
<div class="covers">${grid}</div>
<button class="btn block" style="margin-top:26px" data-a="savebook" data-edit="${edit || ''}" data-tpl="${t.k}">${edit ? '保存' : '完成'}</button></div>`;
}
async function saveBook(edit, tpl) {
  const st = S.pick;
  const name = (st.name || '').trim() || tplOf(tpl).n;
  const title = (st.title || '').trim() || name;
  if (edit) {
    const b = S.books.find(x => x.id === edit);
    Object.assign(b, { name, coverTitle: title, coverId: st.coverId, photoKey: st.coverId === 'photo' ? st.photoKey : b.photoKey, updated: Date.now() });
    await saveBooks(); S.pick = null; toast('已保存'); go('#/');
  } else {
    const b = { id: newId(), tpl, name, coverTitle: title, coverId: st.coverId, photoKey: st.coverId === 'photo' ? st.photoKey : null, created: Date.now(), updated: Date.now() };
    S.books.push(b); S.data[b.id] = BLANK[tpl]();
    await db.set('b:' + b.id, S.data[b.id]); await saveBooks(); askPersist();
    S.pick = null; location.replace('#/b/' + b.id);
  }
}
async function deleteBook(id) {
  const b = S.books.find(x => x.id === id); if (!b) return;
  const d = await getData(id);
  const imgs = [];
  if (b.tpl === 'drink') for (const arr of Object.values(d.days || {})) for (const it of arr) if (it.img) imgs.push(it.img);
  if (b.photoKey) imgs.push(b.photoKey);
  for (const k of imgs) { await db.del(k); delete S.img[k]; }
  await db.del('b:' + id); delete S.data[id];
  S.books = S.books.filter(x => x.id !== id); await saveBooks();
  closeSheet(); toast('已删除'); go('#/');
}

/* =====================================================================
   设置
   ===================================================================== */
async function viewSettings() {
  try { await buildBackup(); } catch (e) { S.backup = null; }
  let used = '—', quota = '', persisted = '—';
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const e = await navigator.storage.estimate();
      used = e.usage != null ? (e.usage / 1048576).toFixed(1) + ' MB' : '—';
      quota = e.quota ? `（手机允许最多约 ${(e.quota / 1073741824).toFixed(1)} GB）` : '';
    }
    if (navigator.storage && navigator.storage.persisted) persisted = (await navigator.storage.persisted()) ? '已开启' : '未开启（加到主屏幕后会更稳）';
  } catch (e) { }
  const last = S.meta.lastBackup;
  const themes = THEMES.map(t => `<button class="theme ${S.meta.theme === t.k ? 'on' : ''}" data-theme="${t.k}" data-a="theme" data-v="${t.k}" aria-pressed="${S.meta.theme === t.k}"><span style="background:var(--bg);border-radius:14px;padding:2px">${yu('happy', 58, false)}</span><span style="flex:1"><b style="font:400 19px var(--xw)">${t.n}</b><br><span class="small muted">${t.d}</span><span class="sw5">${[1, 2, 3, 4, 5].map(i => `<i style="background:var(--a${i})"></i>`).join('')}</span></span>${S.meta.theme === t.k ? `<span style="color:var(--a1d)">${ic('check', 22, 2.6)}</span>` : ''}</button>`).join('');
  return `<div class="bar"><button class="ib" data-a="back" aria-label="返回">${ic('back', 22)}</button><span class="ttl2">设置</span></div>
<div class="wrap" style="padding-top:8px">
<div class="h2">主题色</div><div style="display:flex;flex-direction:column;gap:10px">${themes}</div>
<div class="h2">备份与恢复</div>
<div class="card"><div class="row" style="align-items:flex-start;gap:12px">${yu('money', 64, false)}<p style="margin:0;font-size:14px;line-height:1.7">记录只存在这台手机里。<b>${last ? `上次备份：${N(new Date(last).getMonth() + 1 + '.' + new Date(last).getDate())}（${N(Math.floor((Date.now() - last) / 864e5))} 天前）` : '还没有备份过'}</b><br>建议每 1–2 周备份一次，存到"文件"App 或 iCloud Drive。</p></div>
<div style="display:flex;flex-direction:column;gap:10px;margin-top:14px"><button class="btn block" data-a="export">${ic('download')}导出备份文件</button><label class="btn ghost block">${ic('upload')}从备份文件恢复<input type="file" accept=".json,application/json" id="f-restore" hidden></label></div></div>
<div class="h2">空间</div>
<div class="card" style="padding:4px 14px"><div class="kv"><span>已用空间</span><span>${N(used)}<span class="small muted">${quota}</span></span></div><div class="kv"><span>持久保存</span><span class="small">${persisted}</span></div><div class="kv"><span>本子数量</span><span>${N(S.books.length)}</span></div></div>
<div class="h2">使用小提醒</div>
<div class="card"><ul class="tips"><li>一直从主屏幕的小余图标打开</li><li>不要删除主屏幕图标，也不要清除网站数据</li><li>手机空间别塞满，定期备份</li><li>没网也能打开和记录</li></ul></div>
<p class="muted small" style="text-align:center;margin:20px 0">有余 · 版本 ${N(VERSION)}${db.usingFallback ? ' · 简易存储模式' : ''}</p></div>`;
}
async function buildBackup() {
  const all = await db.all();
  const payload = { app: 'youyu', v: SCHEMA, exported: new Date().toISOString(), data: all };
  const name = `youyu-backup-${today()}.json`;
  const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
  S.backup = { name, blob };
}
async function exportBackup() {
  if (!S.backup) await buildBackup();
  const { name, blob } = S.backup;
  let done = false;
  try {
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: '有余备份' });
      done = true;
    }
  } catch (e) { if (e && e.name === 'AbortError') { toast('已取消'); return; } }
  if (!done) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  S.meta.lastBackup = Date.now(); await saveMeta();
  toast('备份文件已导出'); render();
}
async function readRestore(file) {
  let o;
  try { o = JSON.parse(await file.text()); } catch (e) { toast('这个文件不是有余的备份'); return; }
  if (!o || o.app !== 'youyu' || !o.data || typeof o.data !== 'object') { toast('这个文件不是有余的备份'); return; }
  const nb = (o.data.books || []).length;
  S.pendingRestore = o;
  openSheet('从备份恢复', `<p style="margin:0 0 6px">备份时间：${N(String(o.exported || '').slice(0, 10))}，里面有 ${N(nb)} 本本子。</p><p class="muted small" style="margin:0">恢复会用备份<b>替换</b>现在手机里的全部记录。</p><div class="acts"><button type="button" class="btn ghost" data-a="close">取消</button><button type="button" class="btn danger" data-a="arm" data-do="restore">替换并恢复</button></div>`);
}
async function doRestore() {
  const o = S.pendingRestore; if (!o) return;
  await db.clear();
  for (const [k, v] of Object.entries(o.data)) await db.set(k, v);
  S.pendingRestore = null; S.data = {}; S.img = {};
  await load();
  closeSheet(); toast('已从备份恢复'); go('#/');
}

/* =====================================================================
   习惯打卡
   ===================================================================== */
const hLog = (d, hid) => (d.log[hid] ||= {});
const isDone = (h, v) => h.type === 'count' ? (v || 0) >= (h.target || 1) : !!v;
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
const bookHead = (b, sub, right = 'bookmore') => `<header class="top"><button class="ib" data-a="go" data-to="#/" aria-label="回到首页">${ic('back')}</button><button class="ib" data-a="${right}" data-id="${b.id}" aria-label="更多">${ic('more')}</button></header><div class="ttl"><div class="sub">${sub}</div><h1><span class="hl">${esc(b.name)}</span></h1></div>`;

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
      return `<div class="hrow"><span class="cnt" style="background:var(--s${c})">${N(`${v}/${tg}`)}</span><div class="mid"><button class="nm" data-a="go" data-to="#/b/${b.id}/h/${h.id}"><b>${esc(h.name)}</b><small>${v >= tg ? '今天达标啦' : `还差 ${N(tg - v)} ${esc(h.unit || '次')}`}</small></button><div class="segbar">${segs}</div></div><button class="plus" style="background:var(--a${c})" data-a="hplus" data-id="${h.id}" aria-label="${esc(h.name)} 加一">${ic('plus', 20, 2.6)}</button></div>`;
    }
    const wk = Array.from({ length: 7 }, (_, i) => { const day = addDays(mon, i); const st = isDone(h, L[day]) ? 'done' : day > t ? 'future' : 'miss'; return `<span class="${day === t ? 'today' : ''}"><i>${WKM[i]}</i>${mini(c, st, 28)}</span>`; }).join('');
    const on = isDone(h, v);
    const s = streakOf(d, h);
    return `<div class="hrow"><button class="chk" style="${on ? `background:var(--a${c})` : `box-shadow:inset 0 0 0 2.5px var(--a${c})`}" data-a="htoggle" data-id="${h.id}" data-d="${t}" aria-label="${on ? '取消' : ''}打卡：${esc(h.name)}" aria-pressed="${on}"><span style="color:#fff;opacity:${on ? 1 : 0}">${ic('check', 22, 3)}</span></button><div class="mid"><button class="nm" data-a="go" data-to="#/b/${b.id}/h/${h.id}"><b>${esc(h.name)}</b><small>${s ? `连续 ${N(s)} 天` : (h.goal ? `每周 ${N(h.goal)} 天` : '今天还没打卡')}</small></button><div class="week">${wk}</div></div><button class="ib" style="box-shadow:none;background:none;width:32px" data-a="go" data-to="#/b/${b.id}/h/${h.id}" aria-label="${esc(h.name)} 详情">${ic('next', 18)}</button></div>`;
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
    else if (!fut && h.missText && day >= (h.createdDay || '0000')) art = stamp(h.missText, 0, 44, (k * 7) % 14 - 4);
    cells += `<button class="dcell ${day === t ? 'today' : ''}" data-a="hday" data-id="${h.id}" data-d="${day}" ${fut ? 'disabled' : ''} aria-label="${m}月${k}日"><i>${N(k)}</i>${art}</button>`;
  }
  const tabs = d.habits.map(x => `<a href="#/b/${b.id}/h/${x.id}" class="${x.id === hid ? 'on' : ''}" ${x.id === hid ? 'aria-current="page"' : ''}>${esc(x.name)}</a>`).join('') + `<button data-a="hedit" aria-label="新习惯">＋</button>`;
  const pose = s >= 7 ? 'love' : s >= 1 ? 'happy' : 'sleep';
  return `<header class="top"><button class="ib" data-a="go" data-to="#/b/${b.id}" aria-label="回到习惯总览">${ic('back')}</button><button class="ib" data-a="hedit" data-id="${h.id}" aria-label="编辑习惯">${ic('pen')}</button></header>
<div class="ttl"><div class="sub">习惯详情 · ${y}年${m}月</div><h1><span class="hl">${esc(h.name)}</span></h1></div>
<nav class="htabs">${tabs}</nav>
<div class="wrap"><div class="card row" style="gap:8px">${yu(pose, 74)}<div class="stats"><div><b>${s} 天</b><small>连续</small></div><div><b>${mc} 天</b><small>本月</small></div><div><b>${best} 天</b><small>最长</small></div></div></div>
<div class="mnav"><button class="ib" data-a="ym" data-k="${b.id}:${hid}" data-v="${ymAdd(ym, -1)}" aria-label="上个月">${ic('back', 18)}</button><span class="m">${m} 月</span><button class="ib" data-a="ym" data-k="${b.id}:${hid}" data-v="${ymAdd(ym, 1)}" aria-label="下个月">${ic('next', 18)}</button></div>
<div class="wkh">${[...WKM].map(w => `<span>${w}</span>`).join('')}</div><div class="mgrid">${cells}</div>
<div class="card legend" style="margin-top:14px"><span>${stamp(h.doneText || '完成', c, 34)}完成 ${N(mc)} 天</span>${h.missText ? `<span>${stamp(h.missText, 0, 34, 6)}没做到</span>` : ''}<span>${h.type === 'count' ? '点日期可以改那天的次数' : '点日期可以补打或取消'}</span></div></div>`;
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
const DCATS = [['饮品', ART.stkCats[0][1]], ['吃的', ART.stkCats[1][1]], ['小余', ['yu:happy', 'yu:love', 'yu:water', 'yu:cheer', 'yu:tired', 'yu:sleep', 'yu:cry', 'yu:surprise', 'yu:bubble', 'yu:money', 'fr:gugu_angry', 'fr:gugu_love', 'fr:star', 'fr:crab', 'fr:jelly', 'fr:snail']], ['天气', ART.stkCats[2][1]], ['生活', ART.stkCats[3][1]], ['标记', ART.stkCats[4][1]]];
function daySheetBody(b, d, day, cat) {
  const arr = d.days[day] || [];
  const items = arr.map((it, i) => `<span class="it">${it.t === 'p' ? `<img src="${S.img[it.img] || ''}" alt="照片">` : stk(it.k, 48)}<button type="button" class="x" data-a="ddel" data-i="${i}" aria-label="移除">${ic('x', 12, 3)}</button></span>`).join('');
  const list = (DCATS.find(c => c[0] === cat) || DCATS[0])[1];
  return `<div class="small muted" style="margin-bottom:6px">这一天贴了 ${N(arr.length)} 个</div><div class="items">${items || '<span class="muted small">还没有，点下面的贴纸加上去</span>'}</div>
<div class="tabs" style="margin-top:10px">${DCATS.map(c => `<button type="button" class="${c[0] === cat ? 'on' : ''}" data-a="dcat" data-v="${c[0]}">${c[0]}</button>`).join('')}</div>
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
  const sign = v => v > 0 ? `<b class="up">▲${fmt1(v)}</b>` : v < 0 ? `<b class="down">▼${fmt1(-v)}</b>` : '<b>±0</b>';
  let hero;
  if (last) {
    const lk = last[1].kg;
    const mch = inMonth.length > 1 ? inMonth[inMonth.length - 1][1].kg - inMonth[0][1].kg : null;
    const facts = [prev ? `比上次 ${sign(lk - prev[1].kg)}` : '', mch != null ? `这个月 ${sign(mch)}` : '', tg != null ? `目标 <b class="n">${fmt1(tg)}</b> kg · 还差 <b class="n">${fmt1(Math.abs(lk - tg))}</b> kg` : '', ht ? `BMI <b class="n">${fmt1(lk / ((ht / 100) ** 2))}</b>` : '', `初始 <b class="n">${fmt1(first[1].kg)}</b> kg（${md(first[0])}）`].filter(Boolean).join('<br>');
    hero = `<div class="row" style="align-items:flex-end;gap:16px;flex-wrap:wrap"><div class="wnum">${fmt1(lk)}<small>kg</small></div><div class="wfacts">${facts}</div></div>${chart(inMonth, tg, ym)}`;
  } else hero = `<div class="row">${yu('cheer', 84)}<p class="muted small" style="margin:0">记下第一次体重吧！记两次以上就会出现曲线。目标和身高可以在右上角「⋯」里设置。</p></div>`;
  let cells = '';
  for (let i = 0; i < lead; i++) cells += '<div></div>';
  for (let k = 1; k <= n; k++) {
    const day = `${ym}-${pad(k)}`; const e = d.entries[day]; const fut = day > t;
    let delta = null;
    if (e && idx[day] > 0) delta = Math.round((e.kg - all[idx[day] - 1][1].kg) * 10) / 10;
    cells += `<button class="scell" data-a="wday" data-d="${day}" ${fut ? 'disabled' : ''} aria-label="${m}月${k}日${e ? '，' + fmt1(e.kg) + ' 公斤' : ''}">${scaleSvg(e ? e.kg : null, delta)}<i>${N(k)}</i></button>`;
  }
  return bookHead(b, tg != null ? `目标 ${fmt1(tg)} kg` : '每天一格体重秤', 'wmore') + `<div class="wrap">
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
  const tl = tg != null && tg > lo && tg < hi ? `<path d="M14 ${Y(tg).toFixed(1)}H${W - 14}" stroke-width="1.5" stroke-dasharray="5 5" style="stroke:var(--a1)"/><text x="${W - 14}" y="${(Y(tg) - 5).toFixed(1)}" text-anchor="end" font-size="11" style="fill:var(--mute);font-family:var(--xw)">目标 ${fmt1(tg)}</text>` : '';
  const dots = pts.length <= 31 ? pts.map(p => `<circle cx="${X(p[0]).toFixed(1)}" cy="${Y(p[1].kg).toFixed(1)}" r="3" fill="#fff" stroke-width="2" style="stroke:var(--a4)"/>`).join('') : '';
  return `<svg width="100%" viewBox="0 0 ${W} ${H}" role="img" aria-label="这个月的体重曲线" style="margin-top:10px;display:block"><path d="${area}" style="fill:var(--s4)"/>${tl}<path d="${line}" fill="none" stroke-width="2.5" stroke-linejoin="round" style="stroke:var(--a4)"/>${dots}<text x="14" y="${H - 4}" font-size="11" style="fill:var(--mute);font-family:var(--xw)">${md(pts[0][0])}</text><text x="${W - 14}" y="${H - 4}" text-anchor="end" font-size="11" style="fill:var(--mute);font-family:var(--xw)">${md(pts[pts.length - 1][0])}</text></svg>`;
}
function weightSheet(b, d, day) {
  const e = d.entries[day];
  const all = Object.entries(d.entries).filter(([k, v]) => v && k < day).sort((a, b2) => a[0].localeCompare(b2[0]));
  const ph = all.length ? fmt1(all[all.length - 1][1].kg) : '';
  openSheet(`${md(day)} 的体重`, `<div class="row2"><label class="field"><span>日期</span><input class="in" type="date" name="date" value="${day}" max="${today()}"></label><label class="field"><span>体重 kg</span><input class="in" name="kg" type="number" step="0.1" min="20" max="300" inputmode="decimal" value="${e ? fmt1(e.kg) : ''}" placeholder="${ph}" required></label></div>
<label class="field"><span>备注（可不填）</span><input class="in" name="note" maxlength="30" value="${esc(e ? e.note || '' : '')}" placeholder="例如：早上空腹"></label>
<div class="acts">${e ? `<button type="button" class="btn danger" data-a="arm" data-do="delw" data-d="${day}">删除</button>` : ''}<button class="btn">保存</button></div>`,
    async f => {
      const kg = numv(f.get('kg')); if (kg == null || kg < 20 || kg > 300) { toast('请输入正确的体重'); return false; }
      const date = f.get('date') || day;
      if (date !== day && e) delete d.entries[day];
      d.entries[date] = { kg: Math.round(kg * 10) / 10, note: String(f.get('note') || '').trim() };
      await saveData(b.id); toast(e ? '已更新' : '已记录');
    });
}
function weightSettings(b, d) {
  openSheet('目标与身高', `<p class="muted small" style="margin:0 0 12px">都可以不填。填了身高会顺便算出 BMI。</p><div class="row2"><label class="field"><span>目标体重 kg</span><input class="in" name="target" type="number" step="0.1" inputmode="decimal" value="${d.target ?? ''}"></label><label class="field"><span>身高 cm</span><input class="in" name="height" type="number" step="0.1" inputmode="decimal" value="${d.height ?? ''}"></label></div><div class="acts"><button class="btn block">保存</button></div>`,
    async f => { d.target = numv(f.get('target')); d.height = numv(f.get('height')); await saveData(b.id); toast('已保存'); });
}

/* =====================================================================
   事件
   ===================================================================== */
async function curBook() { const { p } = parseRoute(); const b = S.books.find(x => x.id === p[1]); return b ? [b, await getData(b.id)] : [null, null]; }

const ACT = {
  go: el => { S.cameFromApp = true; closeSheet(); go(el.dataset.to); },
  back: () => back(),
  close: () => closeSheet(),
  scrim: (el, e) => { if (e.target === el) closeSheet(); },
  bookmenu: el => bookMenu(el.dataset.id),
  bookmore: el => bookMenu(el.dataset.id),
  tpltab: el => { S.tplTab = el.dataset.v; render(); },
  pickcover: el => { S.pick.coverId = el.dataset.id; document.querySelectorAll('.covers .pick').forEach(x => { const on = x === el; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); },
  savebook: el => saveBook(el.dataset.edit, el.dataset.tpl),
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
    if (what === 'restore') return doRestore();
    const [b, d] = await curBook(); if (!b) return;
    if (what === 'delhabit') { d.habits = d.habits.filter(h => h.id !== el.dataset.id); delete d.log[el.dataset.id]; await saveData(b.id); closeSheet(); toast('已删除'); go('#/b/' + b.id); }
    if (what === 'delw') { delete d.entries[el.dataset.d]; await saveData(b.id); closeSheet(); toast('已删除'); render(); }
  },
  ym: el => { S.ym[el.dataset.k] = el.dataset.v; render(); },
  // 习惯
  htoggle: async el => { const [b, d] = await curBook(); const L = hLog(d, el.dataset.id); const k = el.dataset.d; if (L[k]) delete L[k]; else L[k] = 1; await saveData(b.id); render(); },
  hplus: async el => { const [b, d] = await curBook(); const L = hLog(d, el.dataset.id); const k = today(); L[k] = Math.min(99, (L[k] || 0) + 1); const h = d.habits.find(x => x.id === el.dataset.id); await saveData(b.id); if (L[k] === h.target) toast(`${h.name} 达标啦！`); render(); },
  hday: async el => {
    const [b, d] = await curBook(); const h = d.habits.find(x => x.id === el.dataset.id); if (!h) return;
    if (h.type === 'count') return countSheet(b, d, h, el.dataset.d);
    const L = hLog(d, h.id); const k = el.dataset.d; if (L[k]) delete L[k]; else L[k] = 1; await saveData(b.id); render();
  },
  cstep: async el => { const c = S.sheetCtx; const L = hLog(c.d, c.h.id); const v = Math.max(0, Math.min(99, (L[c.day] || 0) + parseInt(el.dataset.v))); if (v) L[c.day] = v; else delete L[c.day]; refreshSheet(c.body(v)); await saveData(c.b.id); render(); },
  hedit: async el => { const [b, d] = await curBook(); habitForm(b, d, el.dataset.id); },
  hpreset: async el => { const [b, d] = await curBook(); const [name, type, target, unit] = JSON.parse(el.dataset.p); d.habits.push({ id: newId(), name, type, target: target || 1, unit: unit || '次', doneText: defaultStamp(name), missText: '', color: (d.habits.length % 5) + 1, created: Date.now(), createdDay: today() }); await saveData(b.id); toast('已加入'); render(); },
  seg: el => { const f = el.form; f.type.value = el.dataset.v; el.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === el)); const cf = f.querySelector('#cnt-fields'); if (cf) cf.style.display = el.dataset.v === 'count' ? '' : 'none'; },
  color: el => { el.form.color.value = el.dataset.v; el.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === el)); },
  // 饮品
  dday: async el => { const [b, d] = await curBook(); openDay(b, d, el.dataset.d); },
  dcat: el => { const c = S.sheetCtx; c.cat = el.dataset.v; refreshSheet(daySheetBody(c.b, c.d, c.day, c.cat)); },
  dadd: el => dayAdd({ t: 's', k: el.dataset.k }),
  ddel: async el => { const c = S.sheetCtx; const arr = c.d.days[c.day] || []; const [it] = arr.splice(+el.dataset.i, 1); if (!arr.length) delete c.d.days[c.day]; if (it && it.img) { await db.del(it.img); delete S.img[it.img]; } await saveData(c.b.id); refreshSheet(daySheetBody(c.b, c.d, c.day, c.cat)); render(); },
  // 体重
  wday: async el => { const [b, d] = await curBook(); weightSheet(b, d, el.dataset.d); },
  wmore: async el => {
    const [b] = await curBook();
    openSheet(b.name, `<div class="menu"><button type="button" data-a="wset">${ic('target')}目标体重与身高</button><button type="button" data-a="go" data-to="#/edit/${b.id}">${ic('cover')}改名字和封面</button><button type="button" class="del" data-a="arm" data-do="delbook" data-id="${b.id}">${ic('trash')}<span>删除这本本子</span></button></div>`);
  },
  wset: async () => { const [b, d] = await curBook(); weightSettings(b, d); },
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
  if (t.type !== 'file') return;
  try {
    if (t.id === 'f-photo' && t.files[0]) { const url = await compressImage(t.files[0], 720); S.pick.photoKey = await putImage(url); S.pick.coverId = 'photo'; render(); }
    if (t.id === 'f-restore' && t.files[0]) await readRestore(t.files[0]);
    if (t.id === 'f-dphoto' && t.files[0]) { const url = await compressImage(t.files[0], 480); const key = await putImage(url); await dayAdd({ t: 'p', img: key }); toast('照片已贴上'); }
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
  try { const url = await compressImage(file, 480); const key = await putImage(url); await dayAdd({ t: 'p', img: key }); toast('图片已贴上'); } catch (err) { toast('图片读不出来'); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#sheet-root').innerHTML) closeSheet(); });
window.addEventListener('hashchange', () => { closeSheet(); render(); });
let rw = window.innerWidth;
window.addEventListener('resize', () => { if (Math.abs(window.innerWidth - rw) > 40) { rw = window.innerWidth; render(); } });

/* =====================================================================
   启动
   ===================================================================== */
(async () => {
  try { await load(); } catch (e) { console.error(e); }
  await render();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('./sw.js').catch(() => { });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) toast('已更新到新版本'); });
  }
})();
