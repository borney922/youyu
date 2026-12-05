// 有余 v4：P人懒人手帐。书架 → 月本 / 慢慢本 / 年本。省电、省空间、不发热。
import { ART } from './art.js';
import { db } from './db.js';

const VERSION = '4.0.2';
const SCHEMA = 4;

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
const nowYM = () => today().slice(0, 7);
const addDays = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ds(d); };
const WK = '日一二三四五六';
const WKM = '一二三四五六日';
const wkOf = s => WK[pd(s).getDay()];
const ymOf = s => s.slice(0, 7);
const ymAdd = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const ymY = ym => +ym.slice(0, 4);
const ymM = ym => +ym.slice(5, 7);
const monthInfo = ym => { const [y, m] = ym.split('-').map(Number); const first = new Date(y, m - 1, 1); return { y, m, lead: (first.getDay() + 6) % 7, n: new Date(y, m, 0).getDate() }; };
const daysOf = ym => { const { n } = monthInfo(ym); return Array.from({ length: n }, (_, i) => `${ym}-${pad(i + 1)}`); };
const mondayOf = s => { const d = pd(s); return addDays(s, -((d.getDay() + 6) % 7)); };
const fm = v => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmt2 = v => (Math.round(v * 100) / 100).toFixed(2);
const numv = v => { const n = parseFloat(String(v ?? '').replace(/,/g, '').replace('，', '.')); return isFinite(n) ? n : null; };
const hash = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const daysBetween = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
const cmd = s => { const d = pd(s); return `${d.getMonth() + 1}/${d.getDate()}`; };
const cdot = s => { const d = pd(s); return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`; };

/* 图案编号：同一个画面每次画出来编号都一样，只更新有变的部分 */
const ids = { r: 0, s: 0 }; let idp = 's';
function inst(svg) {
  const map = {}; const n = ++ids[idp];
  return svg.replace(/__I(\d+)__/g, (m, k) => (map[k] ||= `${idp}${n}_${k}`)).replace(/zzI0zz/g, `${idp}${n}_z`);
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
  up: '<path d="m6 15 6-6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>', eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  eyeoff: '<path d="M3 3l18 18M10.5 6c.5-.1 1-.1 1.5-.1 6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.8M6.5 7.6A16 16 0 0 0 2.5 12S6 18.5 12 18.5c1.6 0 3-.4 4.2-1"/>',
  sticker: '<path d="M5 4h10l4 4v10a2 2 0 0 1-2 2H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M15 4v3a1 1 0 0 0 1 1h3"/><circle cx="9.5" cy="11" r="1"/><circle cx="14" cy="11" r="1"/><path d="M9 15c1.6 1.4 3.6 1.4 5 0"/>',
  book: '<path d="M5 4.5h11a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>', cal: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  pin: '<path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
};
const ic = (n, size = 20, sw = 2) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none;display:block">${IC[n]}</svg>`;

/* ---------- 画：贴纸（白边是同一张图叠三次，静态，不用滤镜） ---------- */
const cutSvg = (vb, ratio, art, w, cls = '') => { const a = inst(art); return `<svg class="art ${cls}" width="${w}" height="${Math.round(w * ratio)}" viewBox="${vb}" aria-hidden="true"><g class="yc2" transform="translate(0 1.8)">${a}</g><g class="yc">${a}</g>${a}</svg>`; };
const STKVB = '-6 -6 76 76';
const RARE = ART.rare.map(r => r[0]);
function stk(k, w = 44, cls = '') {
  if (!k) return '';
  if (k.startsWith('m:')) { const m = ART.mood[+k.slice(2)]; return m ? cutSvg(m[2], m[3], m[4], w * 1.1, cls) : ''; }
  if (k.startsWith('w:')) { const m = ART.wx[+k.slice(2)]; return m ? cutSvg(m[1], m[2], m[3], w * 1.1, cls) : ''; }
  if (k.startsWith('r:')) { const m = ART.rare.find(r => r[0] === k.slice(2)); return m ? cutSvg(m[1], m[2], m[3], w * 1.2, cls) : ''; }
  const a = ART.stk[k]; return a ? cutSvg(STKVB, 1, a, w, cls) : '';
}
const stkName = k => k.startsWith('m:') ? (ART.mood[+k.slice(2)] || [])[1] : k.startsWith('w:') ? (ART.wx[+k.slice(2)] || [])[0] : k.startsWith('r:') ? k.slice(2) : (ART.stkN[k] || '贴纸');
const CATK = n => (ART.cats.find(c => c[0] === n) || [0, []])[1];
const moodSvg = (i, w = 48) => stk('m:' + i, w / 1.1);
const wxSvg = (i, w = 48) => stk('w:' + i, w / 1.1);
const yu = (pose = 'happy', w = 80) => { const y = ART.yu[pose] || ART.yu.happy; return cutSvg(y[0], y[1], y[2], w); };
const fr = (k, w = 60) => inst(ART.fr[k]).replace('<svg', `<svg class="art" width="${w}"`);

/* ---------- 封面（170×230，静态 SVG） ---------- */
const MONTH_COV = { 1: '年年有余', 2: '鼓鼓的情人节', 3: '春天发芽', 4: '泡泡撑伞', 5: '星星的花园', 6: '海边假期', 7: '吃冰的夏天', 8: '星空露营', 9: '中秋赏月', 10: '秋天的书', 11: '雨季窝在家', 12: '圣诞小余' };
const COV_NAME = k => k === 'rb' ? '大家一起游' : k === 'rd' ? '夜晚的海' : `${k.slice(1)} 月 · ${MONTH_COV[+k.slice(1)]}`;
function coverSvg(k, w) { return `<svg class="art" width="${w}" height="${Math.round(w * 230 / 170)}" viewBox="0 0 170 230" aria-hidden="true">${inst(ART.cov[k] || ART.cov.m1)}</svg>`; }
const bookCover = (k, w, extra = '') => `<span class="cv" style="width:${w}px;height:${Math.round(w * 230 / 170)}px;border-radius:${Math.max(3, Math.round(w / 28))}px${extra}">${coverSvg(k, w)}</span>`;
function yearCover(y, w) {
  const t = ART.ycov[(((y - 2026) % 6) + 6) % 6].replace(/__Y__/g, y);
  const sp = Math.max(4, Math.round(w / 18));
  return `<span class="cv thick" style="width:${w}px;height:${Math.round(w * 230 / 170)}px;margin-left:${sp}px;border-radius:${Math.max(3, Math.round(w / 28))}px;--sp:${sp}px"><svg class="art" width="${w}" height="${Math.round(w * 230 / 170)}" viewBox="0 0 170 230" aria-hidden="true">${inst(t)}</svg></span>`;
}
const snailCover = w => `<span class="cv" style="width:${w}px;height:${Math.round(w * 230 / 170)}px;border-radius:${Math.max(3, Math.round(w / 28))}px"><svg class="art" width="${w}" height="${Math.round(w * 230 / 170)}" viewBox="${ART.snailVB}" aria-hidden="true">${inst(ART.snail)}</svg></span>`;
const jarImg = w => `<img src="jar.webp" alt="收集瓶" width="${w}" height="${Math.round(w * 1.21)}" style="display:block">`;

/* =====================================================================
   资料
   ===================================================================== */
const S = {
  meta: null, books: [], recur: [], snail: null, rare: {},
  days: {}, weeks: {}, years: {}, sp: {}, img: {}, need: new Set(), uploads: [],
  route: '', sheetSubmit: null, sheetCtx: null, ui: {}, newm: null, stkEdit: null, backup: null, updateReady: false,
};
const DEF_BTNS = ['mood', 'eat', 'drink', 'money', 'line', 'photo', 'habit', 'weight', 'sleep', 'did', 'done'];

async function load() {
  await db.ready();
  let meta = await db.get('meta');
  if (!meta) { await db.dropOld(); }
  S.meta = meta || { schema: SCHEMA, theme: 'milk', lastBackup: null, created: Date.now(), isz: {}, btns: DEF_BTNS.slice(), hide: [], cnt: {}, seen: {}, h: 160, wGoal: null, lastOpen: Date.now() };
  S.meta.schema = SCHEMA; S.meta.isz ||= {}; S.meta.cnt ||= {}; S.meta.seen ||= {}; S.meta.btns ||= DEF_BTNS.slice(); S.meta.hide ||= [];
  for (const b of DEF_BTNS) if (!S.meta.btns.includes(b)) S.meta.btns.push(b);
  S.prevOpen = S.meta.lastOpen || Date.now();
  S.meta.lastOpen = Date.now();
  await saveMeta();
  S.books = (await db.get('books')) || [];
  S.recur = (await db.get('recur')) || [];
  S.snail = (await db.get('snail')) || null;
  S.rare = (await db.get('rare')) || {};
  applyTheme();
}
const saveMeta = () => db.set('meta', S.meta);
const saveBooks = () => { S.books.sort((a, b) => a.ym < b.ym ? -1 : 1); return db.set('books', S.books); };
const saveRecur = () => db.set('recur', S.recur);
const saveSnail = () => db.set('snail', S.snail);
function applyTheme() { document.documentElement.dataset.theme = S.meta.theme || 'milk'; }
const bookOf = ym => S.books.find(b => b.ym === ym);

/* 每天一份记录 */
async function getDay(d) {
  if (!S.days[d]) S.days[d] = (await db.get('day:' + d)) || {};
  return S.days[d];
}
async function getDays(list) { for (const d of list) await getDay(d); return list.map(d => S.days[d]); }
const hasRec = r => !dayEmpty({ ...r, pin: undefined });   // 只写了「未来写一句」不算记了
const dayEmpty = r => !r || !Object.keys(r).some(k => { const v = r[k]; return Array.isArray(v) ? v.length : v && typeof v === 'object' ? Object.keys(v).length : v !== '' && v != null; });
async function saveDay(d, before) {
  const r = S.days[d];
  for (const k of Object.keys(r)) { const v = r[k]; if (v == null || v === '' || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length)) delete r[k]; }
  if (dayEmpty(r)) await db.del('day:' + d); else await db.set('day:' + d, r);
  await countDelta(d, before, r);
  askPersist();
}
const clone = o => JSON.parse(JSON.stringify(o || {}));
async function editDay(d, fn) {
  const r = await getDay(d); const before = clone(r);
  await fn(r);
  await saveDay(d, before);
  return r;
}
async function getWeek(mon) { if (!S.weeks[mon]) S.weeks[mon] = (await db.get('week:' + mon)) || { items: [] }; return S.weeks[mon]; }
async function saveWeek(mon) { const w = S.weeks[mon]; if (!w.items.length) await db.del('week:' + mon); else await db.set('week:' + mon, w); }
async function getYear(y) { if (!S.years[y]) S.years[y] = (await db.get('year:' + y)) || { goals: [] }; return S.years[y]; }
async function saveYear(y) { await db.set('year:' + y, S.years[y]); }
async function getSP(id) { if (!S.sp[id]) S.sp[id] = (await db.get('sp:' + id)) || {}; return S.sp[id]; }
async function saveSP(id) { await db.set('sp:' + id, S.sp[id]); await countSnail(); }

let persistAsked = false;
async function askPersist() {
  if (persistAsked) return; persistAsked = true;
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) { }
}

/* ---------- 照片：直接存图片本身，只读要显示的 ---------- */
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
  S.need.add(key);
  return key;
}
async function loadImages(keys) {
  for (const k of keys) { if (!k) continue; S.need.add(k); if (S.img[k] === undefined) S.img[k] = toURL(await db.get(k)); }
}
function releaseImages() {
  for (const k of Object.keys(S.img)) if (!S.need.has(k)) { const u = S.img[k]; if (u && u.startsWith('blob:')) URL.revokeObjectURL(u); delete S.img[k]; }
}
async function dropImage(k) {
  if (!k) return; await db.del(k); const u = S.img[k]; if (u && u.startsWith('blob:')) URL.revokeObjectURL(u);
  delete S.img[k]; delete S.meta.isz[k]; await saveMeta();
}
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
      cv.toBlob(b => { cv.width = cv.height = 0; b ? resolve(b) : reject(new Error('图片读不出来')); }, 'image/jpeg', .72);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('图片读不出来')); };
    img.src = url;
  });
}

/* =====================================================================
   界面外壳
   ===================================================================== */
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 1900); }
function openSheet(title, body, onSubmit = null, ctx = null) {
  S.sheetSubmit = onSubmit; S.sheetCtx = ctx;
  $('#sheet-root').innerHTML = `<div class="scrim" data-a="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="grab"></div>${title ? `<h3>${esc(title)}</h3>` : ''}<form id="sf" autocomplete="off">${body}</form></div></div>`;
  document.body.style.overflow = 'hidden';
}
function refreshSheet(body) { const f = $('#sf'); if (f) f.innerHTML = body; }
function closeSheet() { $('#sheet-root').innerHTML = ''; document.body.style.overflow = ''; S.sheetSubmit = null; S.sheetCtx = null; }
const sheetOpen = () => !!$('#sheet-root').innerHTML;

function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
function back() { if (history.length > 1 && S.cameFromApp) history.back(); else go('#/'); }
function parseRoute() { const h = location.hash.replace(/^#/, '') || '/'; return { h, p: h.split('/').filter(Boolean) }; }

function patch(root, html) { const t = document.createElement('template'); t.innerHTML = html; morphKids(root, t.content); }
function sameNode(a, b) { return a.nodeType === b.nodeType && a.nodeName === b.nodeName && (a.nodeType !== 1 || a.getAttribute('data-key') === b.getAttribute('data-key')); }
function morphKids(a, b) {
  const an = [...a.childNodes], bn = [...b.childNodes];
  bn.forEach((y, i) => { const x = an[i]; if (!x) a.appendChild(y); else if (sameNode(x, y)) morph(x, y); else a.replaceChild(y, x); });
  for (let i = bn.length; i < an.length; i++) an[i].remove();
}
function morph(x, y) {
  if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; return; }
  for (const { name } of [...x.attributes]) if (!y.hasAttribute(name)) x.removeAttribute(name);
  for (const { name, value } of [...y.attributes]) if (x.getAttribute(name) !== value) x.setAttribute(name, value);
  const tag = x.nodeName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    if (x !== document.activeElement) { const v = tag === 'TEXTAREA' ? y.textContent : (y.getAttribute('value') ?? ''); if (x.type !== 'file' && x.value !== v) x.value = v; }
    if (tag === 'TEXTAREA') return;
  }
  morphKids(x, y);
}

/* ---------- 共用的小零件 ---------- */
const bar = (title, right = '', backTo = '') => `<div class="bar"><button class="ib" data-a="${backTo ? 'go' : 'back'}" ${backTo ? `data-to="${backTo}"` : ''} aria-label="返回">${ic('back', 22)}</button><span class="ttl2">${title}</span>${right || '<span class="ib0"></span>'}</div>`;
const moreBtn = (act, attrs = '') => `<button class="ib" data-a="${act}" ${attrs} aria-label="更多">${ic('more', 22)}</button>`;
const hint = t => `<p class="hint">💡 ${t}</p>`;
const emptyNote = (t, pose = 'calm') => `<div class="empty">${yu(pose, 64)}<span>${t}</span></div>`;
const hl = (t, c = 's1') => `<span class="hl" style="--hl:var(--${c})">${t}</span>`;
const fIn = (name, label, value = '', attrs = '') => `<label class="field"><span>${label}</span><input class="in" name="${name}" value="${esc(value ?? '')}" ${attrs}></label>`;
const fTa = (name, label, value = '', attrs = '') => `<label class="field"><span>${label}</span><textarea class="in" name="${name}" ${attrs}>${esc(value ?? '')}</textarea></label>`;
const fSeg = (name, label, opts, value) => `<div class="field">${label ? `<span>${label}</span>` : ''}<input type="hidden" name="${name}" value="${esc(value)}"><div class="seg">${opts.map(([v, t]) => `<button type="button" class="${String(v) === String(value) ? 'on' : ''}" data-a="segv" data-n="${name}" data-v="${esc(v)}">${t}</button>`).join('')}</div></div>`;
const acts = (ok = '保存', extra = '') => `<div class="acts">${extra}<button class="btn">${ok}</button></div>`;
const tog = (name, on, label, sub = '') => `<label class="togrow"><span><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</span><input type="checkbox" name="${name}" ${on ? 'checked' : ''}><i class="tg"></i></label>`;
const MINIFISH = 'M2 10C5 3 15 1 22 7l6-5c-1 4-1 12 0 16l-6-5C15 19 5 17 2 10z';
function stamp(text, size = 46, rot = -10) {
  if (size < 30) return `<span class="stamp" style="--s:${size}px;transform:rotate(${rot}deg)"><b>${esc(text)}</b></span>`;
  const t = String(text || '').slice(0, 3), fs = t.length <= 2 ? 20 : 15;
  return `<svg class="vstamp" width="${size}" height="${size}" viewBox="0 0 80 80" role="img" aria-label="${esc(t)}" style="transform:rotate(${rot}deg)"><g style="fill:var(--a1)"><g filter="url(#yyr)"><circle cx="40" cy="40" r="35" stroke-width="3.4" style="fill:var(--s1);stroke:var(--a1)"/><circle cx="40" cy="40" r="28.5" fill="none" stroke-width="1.4" stroke-dasharray="3 3" style="stroke:var(--a1)"/></g><path d="${MINIFISH}" transform="translate(26 9) scale(.95)"/><text x="40" y="${t.length <= 2 ? 50 : 48}" text-anchor="middle" font-size="${fs}" style="font-family:var(--xw)">${esc(t)}</text><circle cx="16" cy="56" r="1.6"/><circle cx="64" cy="56" r="1.6"/></g></svg>`;
}
const MB = n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(0, Math.round(n / 1024)) + ' KB';
/* =====================================================================
   规则：财务分类、每个月都有、习惯与摸鱼、稀有贴纸
   ===================================================================== */
const CAT_OUT = [['餐饮', 'nasilemak'], ['饮品', 'boba'], ['交通', 'bus'], ['购物', 'shopbag'], ['日用', 'cart'], ['娱乐', 'popcorn'],
  ['学习', 'book'], ['健康', 'vitamin'], ['住房', 'home'], ['手机', 'phone'], ['人情', 'gift'], ['其他', 'memo']];
const CAT_IN = [['工资', 'moneybag'], ['兼职', 'laptop'], ['奖学金', 'trophy'], ['红包', 'redpacket'], ['其他收入', 'cash']];
const catK = (kind, c) => ((kind === 'in' ? CAT_IN : CAT_OUT).find(x => x[0] === c) || ['', kind === 'in' ? 'cash' : 'memo'])[1];

/* ---------- 每个月都有：每月 1 号自动记一笔 ---------- */
async function runRecur() {
  const cur = nowYM(); let changed = false;
  for (const r of S.recur) {
    if (r.off) continue;
    let ym = r.last ? ymAdd(r.last, 1) : r.from;
    while (ym <= cur) {
      const d = `${ym}-01`;
      await editDay(d, day => { (day.money ||= []).push({ id: newId(), kind: r.kind, c: r.c, amt: r.amt, note: r.note, rec: r.id }); });
      r.last = ym; ym = ymAdd(ym, 1); changed = true;
    }
  }
  if (changed) await saveRecur();
}

/* ---------- 习惯：每天 / 一周 n 次；摸鱼 ---------- */
// 一天的习惯状态：1 = 盖章，-1 = 自己点的摸鱼；没有 = 还没盖
const SPORT = new Set(['run', 'walk', 'yoga', 'swim', 'bike', 'gym']);
function habitsOfDay(d) { const b = bookOf(ymOf(d)); return b ? (b.habits || []) : []; }
// 每天的习惯：那天过了没盖章 → 自动摸鱼（只从加了习惯那天算；补开的月份在开本子之前的日子不算）
function autoMiss(h, d, rec) {
  if (h.freq !== 'day') return false;
  if (d >= today() || d < (h.added || '9999')) return false;
  const v = (rec.hab || {})[h.id];
  return v !== 1;
}
// 一周 n 次：那一周（周一到周日）合起来算，不管跨不跨月
async function weekCount(h, mon) {
  let n = 0;
  for (let i = 0; i < 7; i++) { const r = await getDay(addDays(mon, i)); if ((r.hab || {})[h.id] === 1) n++; }
  return n;
}

/* ---------- 稀有贴纸：累计制，拿到永久保留 ---------- */
const RARE_RULE = {
  '小余看电影': ['movie', 5, '累计看完 5 部'], '鼓鼓喝珍珠奶茶': ['boba', 20, '累计喝 20 杯珍珠奶茶'], '星星读书': ['read', 1, '读完 1 本书'],
  '钳钳记账': ['money', 30, '累计记 30 笔'], '泡泡撑伞': ['rain', 3, '记 3 个下雨天'], '慢慢去旅行': ['trip', 3, '旅行贴纸贴 3 次'],
  '小余跑步': ['sport', 10, '运动打卡 10 次'], '小余早睡': ['early', 10, '早睡（12 点前）10 次'], '鼓鼓过生日': ['bday', 1, '生日那天记点什么'], '全家福': ['all', 9, '集齐其他 9 张'],
};
const earlySleep = s => { if (!s || !s.a) return false; const h = +s.a.slice(0, 2); return h >= 18 && h <= 23; };
function contrib(d, r) {
  const o = {};
  if (!r) return o;
  o.boba = (r.drink || []).filter(x => x.k === 'boba').length;
  o.money = (r.money || []).filter(x => !x.rec).length;
  o.rain = (r.wx || []).includes(2) ? 1 : 0;
  o.early = earlySleep(r.sleep) ? 1 : 0;
  const hs = habitsOfDay(d);
  o.sport = Object.entries(r.hab || {}).filter(([id, v]) => v === 1 && SPORT.has((hs.find(h => h.id === id) || {}).k)).length;
  o.bday = !dayEmpty(r) && isBirthday(d) ? 1 : 0;
  return o;
}
function isBirthday(d) { const md = d.slice(5); return (S.bdays || []).some(b => b.kind === '生日' && b.md === md); }
async function countDelta(d, before, after) {
  const a = contrib(d, before), b = contrib(d, after); let ch = false;
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const dv = (b[k] || 0) - (a[k] || 0); if (dv) { S.meta.cnt[k] = Math.max(0, (S.meta.cnt[k] || 0) + dv); ch = true; } }
  if (ch) { await saveMeta(); await checkRare(); }
}
async function countSnail() {
  let read = 0, movie = 0; S.bdays = [];
  for (const p of (S.snail || {}).pages || []) {
    if (p.type === 'read') read = ((await getSP(p.id)).items || []).filter(x => x.st === 'done').length;
    if (p.type === 'movie') movie = ((await getSP(p.id)).items || []).filter(x => x.st === 'done').length;
    if (p.type === 'bday') S.bdays = (await getSP(p.id)).items || [];
  }
  S.meta.cnt.read = Math.max(S.meta.cnt.read || 0, read); S.meta.cnt.movie = Math.max(S.meta.cnt.movie || 0, movie);
  await saveMeta(); await checkRare();
}
function rareProg(n) {
  const [k, need] = RARE_RULE[n];
  const have = k === 'all' ? RARE.filter(x => x !== '全家福' && S.rare[x]).length : (S.meta.cnt[k] || 0);
  return [Math.min(have, need), need];
}
async function checkRare() {
  const got = [];
  for (const n of RARE) { if (S.rare[n]) continue; const [h, need] = rareProg(n); if (h >= need) { S.rare[n] = today(); got.push(n); } }
  if (!S.rare['全家福']) { const [h, need] = rareProg('全家福'); if (h >= need) { S.rare['全家福'] = today(); got.push('全家福'); } }
  if (got.length) { await db.set('rare', S.rare); S.rareToast = got; setTimeout(showRareToast, 300); }
}
function showRareToast() {
  const n = (S.rareToast || []).shift(); if (!n) return;
  if (sheetOpen()) { S.rareToast.unshift(n); setTimeout(showRareToast, 1500); return; }
  openSheet('', `<div class="raretoast"><div class="rt-badge">稀有</div>${stk('r:' + n, 150)}<div class="rt-t">拿到稀有贴纸！</div><div class="rt-n">${esc(n)}</div><p class="muted small">${esc(RARE_RULE[n][2])} · 已经放进收集瓶，可以拿去贴了</p><div class="acts"><button type="button" class="btn ghost" data-a="go" data-to="#/jar">看收集瓶</button><button type="button" class="btn" data-a="close">好耶</button></div></div>`);
  if (S.rareToast.length) setTimeout(showRareToast, 2500);
}
/* =====================================================================
   书架
   ===================================================================== */
const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function shelfHint() {
  if (S.updateReady) return `<button class="hintline" data-a="update">${yu('excited', 34)}<span>有新版本，点一下更新</span>${ic('next', 16)}</button>`;
  if (!standalone() && !S.meta.seen.safari) return `<div class="hintline">${yu('surprise', 34)}<span>在 Safari 里：点分享 → 「加到主屏幕」再用，资料才稳。</span><button class="ib sm" data-a="seen" data-k="safari" aria-label="知道了">${ic('x', 16)}</button></div>`;
  const py = ymY(nowYM()) - 1;
  if (S.books.some(b => ymY(b.ym) === py) && !S.meta.seen['y' + py]) return `<div class="hintline">${yu('excited', 34)}<span>${py} 年的月本合成年本啦</span><button class="ib sm" data-a="seen" data-k="y${py}" aria-label="知道了">${ic('x', 16)}</button></div>`;
  if (Date.now() - S.prevOpen > 7 * 864e5 && !S.ui.welcomed) return `<div class="hintline">${yu('love', 34)}<span>欢迎回来～想记什么就记一点</span><button class="ib sm" data-a="welcomed" aria-label="知道了">${ic('x', 16)}</button></div>`;
  return '';
}
const curYear = () => ymY(nowYM());
async function viewShelf() {
  const ym = nowYM();
  const hasAny = S.books.length || S.snail;
  if (!hasAny) {
    return `<div class="shelfhead"><span class="ttl">${hl('我的书架')}</span><button class="ib" data-a="go" data-to="#/set" aria-label="设置">${ic('gear', 22)}</button></div>
${shelfHint()}
<div class="shelfempty"><div class="plank"></div><button class="addbook" data-a="addbook">${yu('excited', 110)}<b>添加本子</b><span>月本 · 慢慢本</span></button><div class="plank"></div></div>`;
  }
  const yg = await getYear(curYear());
  const goals = yg.goals || [];
  const top = `<div class="shelfrow top">
${S.snail ? `<button class="bkbtn" data-a="go" data-to="#/s">${snailCover(78)}<small>慢慢本</small></button>` : `<button class="bkbtn ghostbk" data-a="newsnail"><span class="ghostcv" style="width:78px;height:106px">${ic('plus', 22)}</span><small>慢慢本</small></button>`}
<button class="bkbtn" data-a="go" data-to="#/jar">${jarImg(82)}<small>收集瓶</small></button>
<button class="goalcard" data-a="yeargoal"><b>${curYear()} 年度目标</b>${goals.length ? goals.slice(0, 3).map(g => `<span class="${g.done ? 'done' : ''}">${g.done ? '✓ ' : '· '}${esc(g.t)}</span>`).join('') + (goals.length > 3 ? `<span class="muted">…还有 ${goals.length - 3} 个</span>` : '') : '<span class="muted">点一下写今年想做到的事</span>'}</button></div><div class="plank"></div>`;
  const cur = bookOf(ym);
  const curRow = `<div class="currow">${cur ? `<button class="bkbtn big" data-a="go" data-to="#/m/${ym}">${bookCover(cur.cover, 120)}</button>` : `<button class="bkbtn big ghostbk" data-a="today"><span class="ghostcv" style="width:120px;height:162px">${ic('plus', 26)}<small>${ymM(ym)} 月本</small></span></button>`}
<div class="curinfo"><span class="muted small">正在写</span><b class="xw" style="font-size:30px">${ymM(ym)} 月</b><button class="btn" data-a="today">${ic('pen', 18)}记今天</button></div></div><div class="plank"></div>`;
  // 按年份分层，最新在上；今年（含提前开的未来月份）一本本放；过去的年份合成年本
  const years = [...new Set(S.books.map(b => ymY(b.ym)))].sort((a, b) => b - a);
  let layers = '';
  const nowY = curYear();
  const fut = S.books.filter(b => b.ym > ym);
  if (fut.length) layers += `<div class="ylabel">提前开的</div><div class="shelfrow">${fut.map(b => `<button class="bkbtn" data-a="go" data-to="#/m/${b.ym}">${bookCover(b.cover, 70)}<small>${ymY(b.ym)}.${ymM(b.ym)}</small></button>`).join('')}</div><div class="plank"></div>`;
  for (const y of years) {
    if (y > nowY) continue;
    if (y === nowY) {
      const bs = S.books.filter(b => ymY(b.ym) === y && b.ym < ym).reverse();
      if (bs.length) layers += `<div class="ylabel">${y}</div><div class="shelfrow">${bs.map(b => `<button class="bkbtn" data-a="go" data-to="#/m/${b.ym}">${bookCover(b.cover, 70)}<small>${ymM(b.ym)} 月</small></button>`).join('')}</div><div class="plank"></div>`;
    } else {
      layers += `<div class="ylabel">${y}</div><div class="shelfrow"><button class="bkbtn" data-a="go" data-to="#/y/${y}">${yearCover(y, 76)}<small>${y} 年本 · ${S.books.filter(b => ymY(b.ym) === y).length} 个月</small></button></div><div class="plank"></div>`;
    }
  }
  return `<div class="shelfhead"><span class="ttl">${hl('我的书架')}</span><button class="ib" data-a="addbook" aria-label="添加本子">${ic('plus', 22)}</button><button class="ib" data-a="go" data-to="#/set" aria-label="设置">${ic('gear', 22)}</button></div>
${shelfHint()}<div class="yshelf">${top}${curRow}${layers}</div>`;
}

/* ---------- 添加本子 ---------- */
function addBookSheet() {
  openSheet('添加本子', `<div class="addopts">
<button type="button" class="addopt" data-a="go" data-to="#/new">${bookCover('m' + ymM(nowYM()), 64)}<span><b>月本</b><small>一本 = 一个月<br>选月份 → 封面自动配好（可以换）</small></span>${ic('next', 18)}</button>
${S.snail ? '' : `<button type="button" class="addopt" data-a="newsnail">${snailCover(64)}<span><b>慢慢本</b><small>不属于任何月份<br>一按就建好，只能有一本</small></span>${ic('next', 18)}</button>`}</div>`);
}
async function newSnail() {
  if (S.snail) { go('#/s'); return; }
  S.snail = { created: Date.now(), pages: [] }; await saveSnail();
  closeSheet(); toast('慢慢本建好啦'); go('#/s');
}

/* ---------- 开新月本：先选月份 → 封面自动配好 ---------- */
function viewNewMonth() {
  const st = S.newm ||= { y: ymY(nowYM()), ym: bookOf(nowYM()) ? null : nowYM(), cover: null };
  const months = Array.from({ length: 12 }, (_, i) => `${st.y}-${pad(i + 1)}`);
  const sel = st.ym;
  const cov = st.cover || (sel ? 'm' + ymM(sel) : null);
  const grid = months.map(m => { const has = !!bookOf(m); return `<button class="mchip ${m === sel ? 'on' : ''}" data-a="nmpick" data-v="${m}" ${has ? 'disabled' : ''}>${ymM(m)}月</button>`; }).join('');
  const opt = (k, name) => `<button class="covopt ${cov === k ? 'on' : ''}" data-a="nmcov" data-v="${k}">${bookCover(k, 88)}<small>${name}</small>${cov === k ? `<i class="okdot">${ic('check', 14, 3)}</i>` : ''}</button>`;
  const step2 = sel ? `<div class="step"><span class="stepn">2</span><b>封面 · 已自动配好</b></div>
<div class="covrow">${opt('m' + ymM(sel), `${ymM(sel)} 月主题`)}${opt('rb', '大家一起游')}${opt('rd', '夜晚的海')}${cov !== 'm' + ymM(sel) && cov.startsWith('m') ? opt(cov, `${cov.slice(1)} 月主题`) : ''}<button class="covopt more" data-a="nmother"><span class="ghostcv" style="width:88px;height:119px">${ic('cover', 22)}</span><small>其他月份 ›</small></button></div>
<button class="btn block" data-a="nmopen">开这本</button>` : `<p class="muted small" style="text-align:center">先选月份，封面就自动配好</p>`;
  return `${bar('开一本新月本', '', '#/')}<div class="wrap">
<div class="step"><span class="stepn">1</span><b>选月份</b></div>
<div class="ynav"><button class="ib sm" data-a="nmy" data-v="-1" aria-label="上一年">${ic('back', 18)}</button><b class="n">${st.y}</b><button class="ib sm" data-a="nmy" data-v="1" aria-label="下一年">${ic('next', 18)}</button></div>
<div class="mgrid4">${grid}</div><p class="muted small">已经有本子的月份是灰色的。漏掉的月份可以补开，下个月也可以提前开。</p>
${step2}${hint('不想换封面就直接按「开这本」。')}</div>`;
}
function otherCoverSheet(onPick) {
  openSheet('换封面', `<div class="covgrid">${[...Array.from({ length: 12 }, (_, i) => 'm' + (i + 1)), 'rb', 'rd'].map(k => `<button type="button" class="covopt" data-a="covpick" data-v="${k}">${bookCover(k, 84)}<small>${COV_NAME(k)}</small></button>`).join('')}</div>`, null, { covpick: onPick });
}
// 上一本（这本之前最近的一本）
const prevBook = ym => [...S.books].filter(b => b.ym < ym).sort((a, b) => a.ym < b.ym ? 1 : -1)[0];
async function crossWeekHas(ym) { const mon = mondayOf(`${ym}-01`); if (mon.slice(0, 7) === ym) return null; const w = await getWeek(mon); return w.items.length ? mon : null; }
async function openMonth(ym, cover, reuse) {
  if (bookOf(ym)) { go('#/m/' + ym); return; }
  const prev = prevBook(ym);
  const b = { id: newId(), ym, cover, created: today(), pages: [], habits: [], free: [], goals: [], favs: [] };
  const addDay = ym === nowYM() ? today() : ym < nowYM() ? today() : `${ym}-01`;
  if (prev && reuse) {
    if (reuse.pages) b.pages = prev.pages.slice();
    b.habits = (prev.habits || []).filter(h => (reuse.hab || []).includes(h.id)).map(h => ({ ...h, added: addDay }));
  }
  S.books.push(b); await saveBooks();
  await runRecur();
  S.newm = null; closeSheet();
}
async function reuseSheet(ym, cover, after) {
  const prev = prevBook(ym);
  if (!prev) { await openMonth(ym, cover, null); after(); return; }
  const cw = await crossWeekHas(ym);
  const hs = prev.habits || [];
  const names = hs.slice(0, 3).map(h => h.name).join('、') + (hs.length > 3 ? ` …等 ${hs.length} 个` : '');
  openSheet(`沿用 ${ymM(prev.ym)} 月？`, `<div class="reuse">
${tog('pages', true, '页面组合', prev.pages.length ? prev.pages.map(p => PAGE_NAME[p]).join('、') : '还没加页')}
${hs.length ? tog('habits', true, '习惯项目', esc(names)) + `<details class="hablist"><summary>逐个选</summary>${hs.map(h => `<label class="chkrow"><input type="checkbox" name="h_${h.id}" checked>${stk(h.k, 28)}<span>${esc(h.name)}</span></label>`).join('')}</details>` : ''}
${cw ? tog('week', true, '跨月那一周的周计划', '两本显示同一份') : ''}
</div>${acts('开这本')}`, async f => {
    const reuse = { pages: !!f.get('pages'), hab: f.get('habits') ? hs.filter(h => f.get('h_' + h.id)).map(h => h.id) : [] };
    await openMonth(ym, cover, reuse); after(); return false;
  });
}
async function todayGo() {
  const ym = nowYM();
  if (bookOf(ym)) { go('#/d/' + today()); return; }
  const prev = prevBook(ym);
  const cover = 'm' + ymM(ym);
  if (!prev) { await openMonth(ym, cover, null); toast(`${ymM(ym)} 月本开好啦`); go('#/d/' + today()); return; }
  openSheet('', `<div class="newbook">${bookCover(cover, 110)}<div><b class="xw" style="font-size:24px">${ymM(ym)} 月本开好啦</b><p class="muted small">封面：${MONTH_COV[ymM(ym)]}<br>沿用 ${ymM(prev.ym)} 月的页面组合和习惯</p></div></div><div class="acts"><button type="button" class="btn ghost" data-a="go" data-to="#/new">我要自己选</button><button type="button" class="btn" data-a="todaynew">好，开始写</button></div>`);
}

/* ---------- 年度目标（书架小卡片） ---------- */
async function yearGoalSheet(y = curYear()) {
  const yg = await getYear(y);
  const body = () => `<div class="glist">${(yg.goals || []).map(g => `<div class="gli"><button type="button" class="box ${g.done ? 'on' : ''}" data-a="ygdone" data-id="${g.id}" aria-label="完成">${g.done ? ic('check', 16, 3) : ''}</button><span class="${g.done ? 'done' : ''}">${esc(g.t)}</span><button type="button" class="ib sm" data-a="ygdel" data-id="${g.id}" aria-label="删除">${ic('x', 16)}</button></div>`).join('') || '<p class="muted small">还没有目标</p>'}</div>
<div class="addrow">${ic('plus', 18)}<input class="addin" name="t" placeholder="写一个今年想做到的事" maxlength="40" enterkeyhint="done"></div>${acts('加上')}`;
  openSheet(`${y} 年度目标`, body(), async f => { const t = String(f.get('t') || '').trim(); if (t) { yg.goals.push({ id: newId(), t, done: false }); await saveYear(y); } refreshSheet(body()); render(); return false; }, { y, body });
}
/* =====================================================================
   月本：标签、月历、自由贴纸、月本菜单
   ===================================================================== */
const PAGE_NAME = { weight: '体重', money: '财务', habit: '习惯打卡', goal: '本月目标 · 最爱', week: '周计划' };
const PAGE_DESC = { weight: '上面曲线，下面小体重秤月历', money: '收入支出同一页', habit: '这个月做了几次 · 没做是摸鱼', goal: '这个月想做到的事 + 最好吃、最好看', week: '跨月那一周，两本显示同一份' };
const PAGE_STK = { weight: 'gym', money: 'wallet', habit: 'star', goal: 'flag', week: 'calendar' };
const AUTO = [['sum', '月总结'], ['mood', '心情吃喝'], ['sleep', '睡眠']];
function monthTabs(b, cur) {
  const t = [['cal', '月历', 1], ...b.pages.map(p => [p, PAGE_NAME[p].split(' ')[0], 1]), ...AUTO.map(([k, n]) => [k, n, 2])];
  return `<div class="tabs mt">${t.map(([k, n, kind]) => `<button class="${k === cur ? 'on' : ''} ${kind === 2 ? 'auto' : ''}" data-a="go" data-to="#/m/${b.ym}/${k}">${n}${kind === 2 ? '<i>自动</i>' : ''}</button>`).join('')}<button class="addtab" data-a="addpage" data-ym="${b.ym}" aria-label="加一页">${ic('plus', 16)}</button></div>`;
}
function monthHead(b) {
  return `<div class="bar"><button class="ib" data-a="go" data-to="#/" aria-label="回书架">${ic('back', 22)}</button><span class="ttl2"></span>${moreBtn('monthmenu', `data-ym="${b.ym}"`)}</div>
<div class="mhead"><div><span class="muted small">${ymY(b.ym)} · 月本</span><b class="xw">${hl(ymM(b.ym) + ' 月')}</b></div><button class="mcv" data-a="monthmenu" data-ym="${b.ym}" aria-label="换封面">${bookCover(b.cover, 54)}</button></div>`;
}
async function viewMonth(ym, tab = 'cal') {
  const b = bookOf(ym);
  if (!b) { go('#/'); return ''; }
  const V = { cal: viewCal, weight: viewWeight, money: viewMoney, habit: viewHabit, goal: viewGoal, week: viewWeekPlan, sum: viewSum, mood: viewMoodEat, drink: viewMoodEat, eat: viewMoodEat, sleep: viewSleep };
  const fn = V[tab] || viewCal;
  return monthHead(b) + monthTabs(b, tab) + await fn(b);
}

/* ---------- 月历 ---------- */
function cellContent(d, r, ext) {
  if (ext.bd) return `<span class="cbd b">${stk(ext.bd.k, 30)}<i class="cbdn">${esc(ext.bd.n.slice(0, 4))}</i></span>`;
  const t = r.line || r.pin || ext.text;
  const pin = r.pin && !r.line ? '📌' : '';
  if (t) return `<span class="ctext">${pin}${esc(t.slice(0, 6))}</span>`;
  if (r.photo && S.img[r.photo]) return `<img class="cimg" src="${S.img[r.photo]}" alt="">`;
  if ((r.mood || []).length) return moodSvg(r.mood[0], 34);
  const pool = [...(r.drink || []).map(x => x.k), ...(r.eat || []).map(x => x.k), ...ext.stk];
  if (pool.length) return stk(pool[hash(d) % pool.length], 30);
  return '';
}
// 慢慢本里会出现在月历的东西：生日和重要日子、读完的书、看完的电影
async function monthExtras(ym) {
  const out = {};
  const put = (d, k, t) => { const o = out[d] ||= { stk: [], text: '' }; o.stk.push(k); if (t && !o.text) o.text = t; };
  for (const p of (S.snail || {}).pages || []) {
    const d = await getSP(p.id);
    if (p.type === 'bday') for (const x of d.items || []) { if (String(x.md).slice(0, 2) === ym.slice(5) && (!x.y || x.y === ym.slice(0, 4))) { const dd = `${ym.slice(0, 4)}-${x.md}`; put(dd, x.kind === '生日' ? 'birthday' : 'heart', ''); out[dd].bd ||= { k: x.kind === '生日' ? 'birthday' : 'heart', n: x.name }; } }
    if (p.type === 'read' || p.type === 'movie') for (const x of d.items || []) if (x.st === 'done' && x.end && x.end.startsWith(ym)) put(x.end, p.type === 'read' ? 'book' : 'ticket', '');
  }
  return out;
}
async function viewCal(b) {
  const { lead, n } = monthInfo(b.ym);
  const days = daysOf(b.ym);
  const recs = await getDays(days);
  await loadImages(recs.map(r => r.photo).filter(Boolean));
  const ext = await monthExtras(b.ym);
  const t = today();
  const cells = Array.from({ length: lead }, () => '<span></span>').join('') + days.map((d, i) => {
    const r = recs[i]; const e = ext[d] || { stk: [], text: '' };
    const done = r.done ? `<i class="cdone">${stamp('✓', 18, -12)}</i>` : '';
    const fut = d > t;
    return `<button class="ccell ${d === t ? 'today' : ''} ${fut ? 'fut' : ''}" data-a="${fut ? 'pin' : 'go'}" data-d="${d}" ${fut ? '' : `data-to="#/d/${d}"`}><b class="n">${i + 1}</b>${cellContent(d, r, e)}${done}</button>`;
  }).join('');
  const editing = S.stkEdit && S.stkEdit.scope === 'cal:' + b.ym;
  return `<div class="wrap"><div class="card calcard"><div class="wkh">${[...WKM].map(w => `<span>${w}</span>`).join('')}</div>
<div class="freewrap">${freeLayer(b.free || [], 'cal:' + b.ym, editing)}<div class="cgrid">${cells}</div></div></div>
${freeBar('cal:' + b.ym, editing, (b.free || []).length)}
${hint('点日期进入当日页；点还没到的日子可以先写一句，只出现在月历。')}</div>`;
}
function pinSheet(d) {
  getDay(d).then(r => openSheet(`${ymM(ymOf(d))} 月 ${pd(d).getDate()} 日 · 写一句`, `${fTa('pin', '先写下来（只出现在月历）', r.pin || '', 'rows="3" maxlength="60" placeholder="例如：看牙医 3pm"')}${acts('好了', r.pin ? '<button type="button" class="btn ghost" data-a="pindel" data-d="' + d + '">删掉</button>' : '')}`, async f => {
    await editDay(d, x => { x.pin = String(f.get('pin') || '').trim(); });
  }));
}

/* ---------- 月本菜单：换封面、删除 ---------- */
function monthMenu(ym) {
  const b = bookOf(ym); if (!b) return;
  openSheet(`${ymY(ym)} 年 ${ymM(ym)} 月本`, `<div class="menu"><button type="button" data-a="chcover" data-ym="${ym}">${ic('cover')}换封面<small>十二个月主题，或两款常驻封面</small></button><button type="button" class="del" data-a="delmonth" data-ym="${ym}">${ic('trash')}删除这本</button></div>`);
}
async function deleteMonthSheet(ym) {
  const days = daysOf(ym); const recs = await getDays(days);
  const n = recs.filter(r => !dayEmpty(r)).length;
  const past = ymY(ym) < curYear();
  openSheet('删除这本？', `<div class="delwarn">${yu('surprise', 70)}<p>会删掉 <b>${ymM(ym)} 月</b>的全部记录（${n} 天有记录、照片、自由贴纸），<b class="red">没有撤销</b>。${past ? `<br>${ymY(ym)} 年本里的这个月也会一起删。` : ''}<br>慢慢本不受影响。</p></div><div class="acts"><button type="button" class="btn ghost" data-a="close">先不要</button><button type="button" class="btn danger" data-a="arm" data-do="delmonth" data-ym="${ym}">删除</button></div>`);
}
async function deleteMonth(ym) {
  const days = daysOf(ym);
  for (const d of days) { const r = await getDay(d); if (r.photo) await dropImage(r.photo); const before = clone(r); S.days[d] = {}; await saveDay(d, before); }
  S.books = S.books.filter(b => b.ym !== ym); await saveBooks();
  closeSheet(); toast('删掉了'); go('#/');
}

/* ---------- 加一页（6 个） ---------- */
function addPageSheet(ym) {
  const b = bookOf(ym); if (!b) return;
  const row = k => { const on = b.pages.includes(k); return `<div class="aprow">${stk(PAGE_STK[k], 38)}<span><b>${PAGE_NAME[k]}</b><small>${PAGE_DESC[k]}</small></span>${on ? `<button type="button" class="linkbtn" data-a="rmpage" data-ym="${ym}" data-k="${k}">拿掉</button>` : `<button type="button" class="plusbtn" data-a="addpg" data-ym="${ym}" data-k="${k}" aria-label="加上">${ic('plus', 18)}</button>`}</div>`; };
  openSheet(`加一页到 ${ymM(ym)} 月`, `<p class="muted small" style="margin:-6px 0 6px;text-align:center">只加到这个月 · 拿掉不会删资料</p>${Object.keys(PAGE_NAME).map(row).join('')}<p class="tipbox">书单、片单、清单、想做的事、存钱、生日、支出记录 → 在「慢慢本」<br>月总结、心情、饮品、吃的、睡眠、总结本 → 自动出现，不用加</p>`, null, { ym });
}

/* =====================================================================
   自由贴纸（月历、总结本）：一点就贴上，拖动、两指缩放 / 旋转、长按删除
   ===================================================================== */
const FREE_MAX = 10;
function freeLayer(list, scope, editing) {
  return `<div class="freel ${editing ? 'edit' : ''}" data-scope="${scope}">${list.map((s, i) => `<span class="fs" data-i="${i}" style="left:${s.x}%;top:${s.y}%;transform:translate(-50%,-50%) rotate(${s.r || 0}deg) scale(${s.s || 1})">${stk(s.k, 56)}</span>`).join('')}</div>`;
}
function freeBar(scope, editing, n) {
  return editing ? `<div class="freebar on"><button class="btn ghost" data-a="freeadd" data-scope="${scope}">${ic('sticker', 18)}贴纸抽屉（${n}/${FREE_MAX}）</button><button class="btn" data-a="freedone">好了</button><small>拖动换位置 · 两指缩放旋转 · 长按删除</small></div>`
    : `<div class="freebar"><button class="linkbtn" data-a="freeedit" data-scope="${scope}">${ic('sticker', 16)}自由贴纸</button></div>`;
}
function freeList(scope) {
  const [kind, ym, pg] = scope.split(':');
  const b = bookOf(ym); if (!b) return null;
  if (kind === 'cal') return b.free ||= [];
  return null;
}
function stickerDrawer(onPick, title = '贴纸抽屉') {
  const cats = [...ART.cats.map(c => c[0]), '心情', '天气', '稀有'];
  const keysOf = c => c === '心情' ? ART.mood.map((m, i) => 'm:' + i) : c === '天气' ? ART.wx.map((m, i) => 'w:' + i) : c === '稀有' ? RARE.filter(n => S.rare[n]).map(n => 'r:' + n) : CATK(c);
  const body = cat => `<div class="tabs">${cats.map(c => `<button type="button" class="${c === cat ? 'on' : ''}" data-a="drcat" data-v="${c}">${c}</button>`).join('')}</div><div class="stkgrid">${keysOf(cat).map(k => `<button type="button" data-a="drpick" data-k="${k}" aria-label="${esc(stkName(k))}">${stk(k, 46)}</button>`).join('') || '<p class="muted small">还没拿到稀有贴纸</p>'}</div>`;
  openSheet(title, body(cats[0]), null, { drpick: onPick, drbody: body });
}
// 拖动 / 两指：只改那一张贴纸的 transform，不重画画面
const FG = { pts: new Map(), el: null, start: null, lp: 0 };
function fsTransform(el, s) { el.style.left = s.x + '%'; el.style.top = s.y + '%'; el.style.transform = `translate(-50%,-50%) rotate(${s.r || 0}deg) scale(${s.s || 1})`; }
document.addEventListener('pointerdown', e => {
  const el = e.target.closest('.freel.edit .fs'); if (!el) return;
  e.preventDefault();
  const layer = el.parentElement; const list = freeList(layer.dataset.scope); const s = list[+el.dataset.i]; if (!s) return;
  if (FG.el !== el) { FG.pts.clear(); FG.el = el; }
  FG.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  el.setPointerCapture && el.setPointerCapture(e.pointerId);
  FG.start = { s: { ...s }, pts: new Map([...FG.pts].map(([k, v]) => [k, { ...v }])), rect: layer.getBoundingClientRect() };
  clearTimeout(FG.lp); FG.moved = false;
  FG.lp = setTimeout(() => { if (!FG.moved && FG.el === el) freeDelete(layer.dataset.scope, +el.dataset.i); }, 600);
});
document.addEventListener('pointermove', e => {
  if (!FG.el || !FG.pts.has(e.pointerId)) return;
  FG.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const layer = FG.el.parentElement; const list = freeList(layer.dataset.scope); const s = list[+FG.el.dataset.i]; if (!s) return;
  const st = FG.start; const P = [...FG.pts.values()], P0 = [...st.pts.values()];
  if (P.length === 1 && P0.length >= 1) {
    const dx = P[0].x - P0[0].x, dy = P[0].y - P0[0].y;
    if (Math.abs(dx) + Math.abs(dy) > 4) FG.moved = true;
    s.x = Math.min(98, Math.max(2, st.s.x + dx / st.rect.width * 100)); s.y = Math.min(98, Math.max(2, st.s.y + dy / st.rect.height * 100));
  } else if (P.length >= 2 && P0.length >= 2) {
    FG.moved = true;
    const d0 = Math.hypot(P0[1].x - P0[0].x, P0[1].y - P0[0].y), d1 = Math.hypot(P[1].x - P[0].x, P[1].y - P[0].y);
    const a0 = Math.atan2(P0[1].y - P0[0].y, P0[1].x - P0[0].x), a1 = Math.atan2(P[1].y - P[0].y, P[1].x - P[0].x);
    s.s = Math.min(2.6, Math.max(.4, (st.s.s || 1) * d1 / Math.max(10, d0)));
    s.r = Math.round(((st.s.r || 0) + (a1 - a0) * 180 / Math.PI) % 360);
  }
  fsTransform(FG.el, s);
});
async function freeUp(e) {
  if (!FG.el || !FG.pts.has(e.pointerId)) return;
  FG.pts.delete(e.pointerId); clearTimeout(FG.lp);
  if (FG.pts.size) { const layer = FG.el.parentElement; const s = freeList(layer.dataset.scope)[+FG.el.dataset.i]; FG.start = { s: { ...s }, pts: new Map([...FG.pts].map(([k, v]) => [k, { ...v }])), rect: layer.getBoundingClientRect() }; return; }
  FG.el = null; await saveBooks();
}
document.addEventListener('pointerup', freeUp);
document.addEventListener('pointercancel', freeUp);
function freeDelete(scope, i) {
  FG.el = null; FG.pts.clear();
  openSheet('删掉这张贴纸？', `<div style="display:flex;justify-content:center">${stk(freeList(scope)[i].k, 90)}</div><div class="acts"><button type="button" class="btn ghost" data-a="close">先不要</button><button type="button" class="btn danger" data-a="freedel" data-scope="${scope}" data-i="${i}">删除</button></div>`);
}
async function freeAdd(scope, k) {
  const list = freeList(scope); if (!list) return;
  if (list.length >= FREE_MAX) { toast('这一页贴满啦（最多 10 张）'); return; }
  list.push({ k, x: 50 + (list.length % 3 - 1) * 12, y: 30 + (list.length % 4) * 10, s: 1, r: (hash(k + list.length) % 30) - 15 });
  if ((ART.cats.find(c => c[0] === '旅行') || [0, []])[1].includes(k)) { S.meta.cnt.trip = (S.meta.cnt.trip || 0) + 1; await saveMeta(); await checkRare(); }
  await saveBooks();
}
/* =====================================================================
   当日页：11 个按钮
   ===================================================================== */
const BTN = {
  mood: ['心情天气', 'm:0'], eat: ['吃的', 'nasilemak'], drink: ['喝的', 'boba'], money: ['花费', 'wallet'], line: ['一句话', 'memo'], photo: ['照片', 'camera'],
  habit: ['习惯', 'star'], weight: ['体重', 'gym'], sleep: ['睡眠', 'sleep'], did: ['今天做了什么', 'todo'], done: ['完成章', 'trophy'],
};
const DONE_W = ['做到啦！', '耶！', '超厉害', '搞定啦', '我真棒'];
const NUM3 = '①②③';
// 往左滑出现删除
const swRow = (inner, del) => `<div class="swr"><div class="swin">${inner}</div><button class="swdel" ${del}>${ic('trash', 18)}删除</button></div>`;

async function viewDay(d) {
  const ym = ymOf(d);
  const b = bookOf(ym);
  if (!b) { go('#/'); return ''; }
  const r = await getDay(d);
  if (r.photo) await loadImages([r.photo]);
  const prev = addDays(d, -1), next = addDays(d, 1);
  const canPrev = ymOf(prev) === ym, canNext = ymOf(next) === ym && next <= today();
  const nav = `<div class="dnav"><button class="ib sm" data-a="go" data-to="#/d/${prev}" ${canPrev ? '' : 'disabled'} aria-label="前一天">${ic('back', 18)}</button><div><span class="muted small">${ymY(ym)} · ${ymM(ym)} 月本</span><b class="xw">${hl(`${ymM(ym)} 月 ${pd(d).getDate()} 日`)}</b><span class="muted"> 周${wkOf(d)}</span></div><button class="ib sm" data-a="go" data-to="#/d/${next}" ${canNext ? '' : 'disabled'} aria-label="后一天">${ic('next', 18)}</button></div>`;
  const doneSt = r.done ? doneCard(d, r) : '';
  const blk = (k, inner, right = '') => `<div class="card dblk"><div class="dbh"><span>${stk(BTN[k][1], 26)}<b>${BTN[k][0]}</b></span><button class="linkbtn" data-a="dbtn" data-k="${k}" data-d="${d}">${right || '改'}</button></div>${inner}</div>`;
  const parts = [];
  if ((r.mood || []).length || (r.wx || []).length) parts.push(mwCards(d, r));
  if ((r.eat || []).length) parts.push(blk('eat', `<div class="stkline">${r.eat.map(x => `<span class="sti">${stk(x.k, 44)}<small>${esc(x.n || '')}</small></span>`).join('')}</div>`));
  if ((r.drink || []).length) parts.push(blk('drink', `<div class="stkline">${r.drink.map(x => `<span class="sti">${stk(x.k, 44)}<small>${esc(x.n || '')}</small></span>`).join('')}</div>`));
  if ((r.money || []).length) parts.push(blk('money', r.money.map(m => swRow(`<button class="mrow" data-a="money" data-d="${d}" data-id="${m.id}">${stk(catK(m.kind, m.c), 30)}<span>${esc(m.note || m.c)}${m.rec ? '<small>每个月都有</small>' : ''}</span><b class="n ${m.kind === 'in' ? 'inc' : ''}">${m.kind === 'in' ? '+' : ''}${fm(m.amt)}</b></button>`, `data-a="moneydel" data-d="${d}" data-id="${m.id}"`)).join(''), '记一笔'));
  if (r.line) parts.push(blk('line', `<p class="dtext">${esc(r.line)}</p>`));
  if (r.photo) parts.push(blk('photo', S.img[r.photo] ? `<img class="dphoto" src="${S.img[r.photo]}" alt="">` : ''));
  const hs = b.habits || [];
  if (hs.length) parts.push(blk('habit', `<div class="hstamps">${hs.map(h => { const v = (r.hab || {})[h.id]; const miss = v === -1 || autoMiss(h, d, r); return `<button class="hsb" data-a="habtap" data-d="${d}" data-id="${h.id}">${v === 1 ? stamp(h.name.slice(0, 2), 44, -10) : miss ? `<span class="moyu">${yu('sleep', 40)}<small>摸鱼</small></span>` : '<span class="dashc"></span>'}<small>${esc(h.name)}</small></button>`; }).join('')}</div>`, '管理'));
  if (r.w != null) parts.push(blk('weight', `<b class="xw big">${fmt2(r.w)}<small> kg</small></b>`));
  if (r.sleep) parts.push(blk('sleep', `<span class="xw" style="font-size:22px">${esc(r.sleep.a || '—')} → ${esc(r.sleep.b || '—')}</span>${sleepLen(r.sleep) ? `<span class="muted"> · ${sleepLen(r.sleep)}</span>` : ''}${earlySleep(r.sleep) ? ' <span class="tag">早睡</span>' : ''}`));
  if (r.did) parts.push(blk('did', `<p class="dtext">${esc(r.did)}</p>`));
  const btns = S.meta.btns.filter(k => !S.meta.hide.includes(k) && !used(k, r)).map(k => `<button class="dbtn" data-a="dbtn" data-k="${k}" data-d="${d}">${stk(BTN[k][1], 40)}<small>${BTN[k][0]}</small></button>`).join('');
  return `${bar('', '', `#/m/${ym}`)}${nav}<div class="wrap dwrap">${doneSt}
${r.pin ? `<div class="pinnote">${stk('pin', 24)}<span class="muted">月历上写的：</span><b>${esc(r.pin)}</b></div>` : ''}
${parts.join('') || emptyNote('今天还没记，按下面的按钮记一点就好', 'calm')}
${btns ? `<div class="h2">记点什么</div><div class="dbtns">${btns}</div>` : ''}</div>`;
}
// 用过的按钮就不见（要改按上面那一块的「改」）
function used(k, r) {
  if (k === 'mood') return !!((r.mood || []).length || (r.wx || []).length);
  if (k === 'habit') return Object.keys(r.hab || {}).length > 0;
  if (k === 'weight') return r.w != null;
  if (k === 'line' || k === 'did' || k === 'photo' || k === 'sleep' || k === 'done') return !!r[k];
  return !!(r[k] || []).length;
}
// 完成章卡片：最上面一张，小三角旗 + 小彩纸，字在左，章在右
const CONF = [[8, 18, '#ffcf4a', 20], [34, 8, '#ff8fa0', -30], [62, 26, '#9fc6f0', 40], [110, 6, '#9fd8a0', 10], [150, 22, '#c9b8f0', -20], [196, 10, '#ffcf4a', 30], [236, 30, '#ff8fa0', 0], [268, 8, '#9fd8a0', -40], [300, 24, '#9fc6f0', 15],
  [20, 92, '#c9b8f0', 25], [92, 104, '#ffcf4a', -15], [176, 98, '#ff8fa0', 35], [290, 100, '#9fd8a0', -25]];
function doneCard(d, r) {
  const conf = `<svg class="dcconf" viewBox="0 0 320 120" preserveAspectRatio="none" aria-hidden="true">${CONF.map(([x, y, c, a]) => `<rect x="${x}" y="${y}" width="10" height="4.5" rx="2" fill="${c}" transform="rotate(${a} ${x} ${y})"/>`).join('')}<circle cx="128" cy="40" r="2.6" fill="#ffcf4a"/><circle cx="250" cy="70" r="2.6" fill="#9fc6f0"/><circle cx="48" cy="60" r="2.4" fill="#ff8fa0"/></svg>`;
  const top = `<svg class="dcflag" viewBox="0 0 320 34" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4Q160 22 320 4" fill="none" stroke="#c9a98a" stroke-width="1.6"/>${Array.from({ length: 11 }, (_, i) => { const x = 6 + i * 29; const y = 4 + 18 * Math.sin(Math.PI * (x + 6) / 320) * .5; return `<path d="M${x} ${y.toFixed(1)}l18 ${(1.2).toFixed(1)}l-9.5 16z" fill="${['#ff8fa0', '#ffcf4a', '#9fd8c0', '#9fc6f0', '#c9b8f0'][i % 5]}"/>`; }).join('')}</svg>`;
  return `<button class="card donecard dB" data-a="dbtn" data-k="done" data-d="${d}">${top}${conf}<div class="dcl"><small>完成章 · ${ymM(ymOf(d))} 月 ${pd(d).getDate()} 日</small><b class="xw">${esc(r.done.n || r.done.w)}</b>${r.done.n ? `<span>${esc(r.done.w)}</span>` : ''}</div><div class="dcr">${stamp(r.done.w, 84, -14)}<span class="dcyu">${yu('excited', 50)}</span></div></button>`;
}
// 心情、天气：一行两张小卡片
function mwCards(d, r) {
  const side = (k, list, svg, name) => list.length ? `<button class="card mwc" data-a="dbtn" data-k="mood" data-d="${d}"><span class="mwh">${k}</span><span class="mwl">${list.map((m, i) => `<span class="mwi">${svg(m, 46)}<small>${list.length > 1 ? NUM3[i] + ' ' : ''}${name(m)}</small></span>`).join('')}</span></button>`
    : `<button class="card mwc empty2" data-a="dbtn" data-k="mood" data-d="${d}"><span class="mwh">${k}</span><span class="muted small">${ic('plus', 16)}还没记</span></button>`;
  return `<div class="mwgrid">${side('心情', r.mood || [], moodSvg, m => ART.mood[m][1])}${side('天气', r.wx || [], wxSvg, w => ART.wx[w][0])}</div>`;
}
function sleepLen(s) {
  if (!s || !s.a || !s.b) return '';
  const [ah, am] = s.a.split(':').map(Number), [bh, bm] = s.b.split(':').map(Number);
  let m = bh * 60 + bm - (ah * 60 + am); if (m <= 0) m += 1440;
  return `${Math.floor(m / 60)} 小时${m % 60 ? ` ${m % 60} 分` : ''}`;
}
const sleepMin = s => { if (!s || !s.a || !s.b) return 0; const [ah, am] = s.a.split(':').map(Number), [bh, bm] = s.b.split(':').map(Number); let m = bh * 60 + bm - (ah * 60 + am); if (m <= 0) m += 1440; return m; };

/* ---------- 各个按钮的面板 ---------- */
async function dayBtn(k, d) {
  const r = await getDay(d);
  const b = bookOf(ymOf(d));
  if (k === 'mood') return moodSheet(d, r);
  if (k === 'eat' || k === 'drink') return stkListSheet(d, r, k);
  if (k === 'money') return moneySheet(d, null);
  if (k === 'line' || k === 'did') return openSheet(BTN[k][0], `${fTa('t', '', r[k] || '', `rows="${k === 'did' ? 6 : 4}" placeholder="${k === 'line' ? '今天的一句话' : '今天做了什么，想写多少都可以'}"`)}${acts()}`, async f => { await editDay(d, x => { x[k] = String(f.get('t') || '').trim(); }); });
  if (k === 'photo') return openSheet('照片', `<p class="muted small" style="margin-top:0">一天一张，长边压到 1080，大约 100KB。</p>${r.photo && S.img[r.photo] ? `<img class="dphoto" src="${S.img[r.photo]}" alt="">` : ''}<div class="acts">${r.photo ? `<button type="button" class="btn ghost" data-a="photodel" data-d="${d}">移除</button>` : ''}<label class="btn">${ic('image', 18)}${r.photo ? '换一张' : '选照片'}<input type="file" accept="image/*" data-dphoto="${d}" hidden></label></div>`);
  if (k === 'habit') return habitDaySheet(d, r, b);
  if (k === 'weight') return openSheet('体重', `${fIn('w', '公斤（两位小数）', r.w != null ? fmt2(r.w) : '', 'inputmode="decimal" placeholder="例如 54.80"')}${acts('保存', r.w != null ? `<button type="button" class="btn ghost" data-a="wdel" data-d="${d}">删掉</button>` : '')}`, async f => { const v = numv(f.get('w')); await editDay(d, x => { if (v == null) delete x.w; else x.w = Math.round(v * 100) / 100; }); });
  if (k === 'sleep') return openSheet('睡眠', `<div class="row2">${fIn('a', '几点睡', (r.sleep || {}).a || '23:30', 'type="time"')}${fIn('b', '几点起', (r.sleep || {}).b || '07:30', 'type="time"')}</div><p class="muted small">算在入睡那一晚。12 点前睡算早睡。</p>${acts('保存', r.sleep ? `<button type="button" class="btn ghost" data-a="sleepdel" data-d="${d}">删掉</button>` : '')}`, async f => { await editDay(d, x => { x.sleep = { a: String(f.get('a') || ''), b: String(f.get('b') || '') }; }); });
  if (k === 'done') return openSheet('完成章', `${fSeg('w', '章上的字', DONE_W.map(w => [w, w]), (r.done || {}).w || DONE_W[0])}${fIn('n', '想写几个字（可不写）', (r.done || {}).n || '', 'maxlength="20" placeholder="例如：考完试了！"')}<p class="muted small">斜斜盖在右上角，一天一个。月历那天角落多一个小章。</p>${acts('盖章', r.done ? `<button type="button" class="btn ghost" data-a="donedel" data-d="${d}">拿掉</button>` : '')}`, async f => { await editDay(d, x => { x.done = { w: String(f.get('w') || DONE_W[0]), n: String(f.get('n') || '').trim() }; }); });
}
function pickGrid(list, sel, act) {
  return `<div class="pgrid">${list.map((html, i) => { const n = sel.indexOf(i); return `<button type="button" class="pcell ${n >= 0 ? 'on' : ''}" data-a="${act}" data-i="${i}">${n >= 0 ? `<i class="pn">${n + 1}</i>` : ''}${n === 0 ? '<i class="rep">代表</i>' : ''}${html}</button>`; }).join('')}</div>`;
}
function moodSheet(d, r) {
  const st = { mood: (r.mood || []).slice(), wx: (r.wx || []).slice() };
  const body = () => `<div class="h3">心情 · 最多 3 个，第一个是代表</div>${pickGrid(ART.mood.map((m, i) => moodSvg(i, 50) + `<small>${m[1]}</small>`), st.mood, 'mpick')}
<div class="h3">天气 · 最多 3 个</div>${pickGrid(ART.wx.map((w, i) => wxSvg(i, 50) + `<small>${w[0]}</small>`), st.wx, 'wpick')}${acts('选好了')}`;
  openSheet('心情天气', body(), async () => { await editDay(d, x => { x.mood = st.mood; x.wx = st.wx; }); }, { st, body });
}
function stkListSheet(d, r, k) {
  const cat = k === 'eat' ? '吃的' : '饮品';
  const st = { items: (r[k] || []).map(x => ({ ...x })) };
  const body = () => `${st.items.length ? `<div class="sitems">${st.items.map((x, i) => `<div class="sitem">${stk(x.k, 40)}<input class="in" data-sn="${i}" value="${esc(x.n || '')}" placeholder="${k === 'drink' ? '喝了什么（照你自己的字）' : '吃了什么（可不写）'}" maxlength="30"><button type="button" class="ib sm" data-a="srm" data-i="${i}" aria-label="拿掉">${ic('x', 16)}</button></div>`).join('')}</div>` : ''}
<div class="stkgrid">${CATK(cat).map(s => `<button type="button" data-a="sadd" data-k="${s}" aria-label="${esc(stkName(s))}">${stk(s, 44)}</button>`).join('')}</div>${acts('好了')}`;
  openSheet(BTN[k][0], body(), async f => {
    document.querySelectorAll('#sf [data-sn]').forEach(inp => { const it = st.items[+inp.dataset.sn]; if (it) it.n = inp.value.trim(); });
    await editDay(d, x => { x[k] = st.items; });
  }, { st, body, k });
}
function syncSheetInputs() { const st = (S.sheetCtx || {}).st; if (!st || !st.items) return; document.querySelectorAll('#sf [data-sn]').forEach(inp => { const it = st.items[+inp.dataset.sn]; if (it) it.n = inp.value; }); }

/* ---------- 花费 / 记一笔（月本财务用同一个） ---------- */
async function moneySheet(d, id) {
  const r = await getDay(d);
  const m = id ? (r.money || []).find(x => x.id === id) : null;
  const st = { kind: m ? m.kind : 'out', c: m ? m.c : '餐饮', d };
  const body = () => {
    const cats = st.kind === 'in' ? CAT_IN : CAT_OUT;
    return `${fSeg('kind', '', [['out', '支出'], ['in', '收入']], st.kind)}
<label class="amt"><span>RM</span><input class="in big n" name="amt" inputmode="decimal" value="${m ? fmt2(m.amt) : ''}" placeholder="0.00" required></label>
<div class="catgrid">${cats.map(([c, k]) => `<button type="button" class="catc ${c === st.c ? 'on' : ''}" data-a="mcat" data-v="${c}">${stk(k, 34)}<small>${c}</small></button>`).join('')}</div>
${fIn('note', '备注（可不写）', m ? m.note : '', 'maxlength="30"')}
${id ? '' : fIn('date', '日期', d, 'type="date"')}
${m && m.rec ? '<p class="muted small">这一笔是「每个月都有」自动记的。</p>' : id ? '' : tog('rec', false, '每个月都有', '例如房租、手机配套：之后每月 1 号自动记')}
${acts(id ? '保存' : '记好了', id ? `<button type="button" class="btn ghost" data-a="moneydel" data-d="${d}" data-id="${id}">删除</button>` : '')}`;
  };
  openSheet(id ? '改这一笔' : '记一笔', body(), async f => {
    const amt = numv(f.get('amt')); if (amt == null || amt <= 0) { toast('写一下金额'); return false; }
    const note = String(f.get('note') || '').trim();
    const dd = String(f.get('date') || d) || d;
    if (m) { m.amt = Math.round(amt * 100) / 100; m.note = note; m.kind = st.kind; m.c = st.c; const before = clone(r); await saveDay(d, before); return; }
    let recId;
    if (f.get('rec')) { recId = newId(); S.recur.push({ id: recId, kind: st.kind, c: st.c, amt: Math.round(amt * 100) / 100, note, from: ymAdd(ymOf(dd), 1), last: null }); await saveRecur(); }
    await editDay(dd, x => { (x.money ||= []).push({ id: newId(), kind: st.kind, c: st.c, amt: Math.round(amt * 100) / 100, note, ...(recId ? { rec: recId } : {}) }); });
    toast('记好了');
  }, { st, body, keep: ['amt', 'note', 'date', 'rec'] });
}
async function moneyDelete(d, id) {
  await editDay(d, x => { x.money = (x.money || []).filter(m => m.id !== id); });
  closeSheet(); toast('删掉了'); render();
}

/* ---------- 习惯：当日页盖章 ---------- */
function habitDaySheet(d, r, b) {
  const hs = b.habits || [];
  if (!hs.length) { openSheet('习惯', `${emptyNote('这个月还没有习惯项目', 'calm')}<div class="acts"><button type="button" class="btn" data-a="go" data-to="#/m/${ymOf(d)}/habit">去加习惯</button></div>`); return; }
  openSheet('习惯 · 点一下盖章，再点一下摸鱼', `<div class="hstamps big">${hs.map(h => { const v = (r.hab || {})[h.id]; return `<button type="button" class="hsb" data-a="habtap" data-d="${d}" data-id="${h.id}">${v === 1 ? stamp(h.name.slice(0, 2), 50, -10) : v === -1 ? `<span class="moyu">${yu('sleep', 46)}<small>摸鱼</small></span>` : '<span class="dashc"></span>'}<small>${esc(h.name)}</small></button>`; }).join('')}</div><div class="acts"><button type="button" class="btn ghost" data-a="go" data-to="#/m/${ymOf(d)}/habit">管理习惯</button><button type="button" class="btn" data-a="close">好了</button></div>`);
}
async function habTap(d, id) {
  await editDay(d, x => { x.hab ||= {}; const v = x.hab[id]; if (v === 1) x.hab[id] = -1; else if (v === -1) delete x.hab[id]; else x.hab[id] = 1; });
  if (sheetOpen() && (S.sheetCtx || {}).hab !== false) { const r = await getDay(d); habitDaySheet(d, r, bookOf(ymOf(d))); }
  render();
}
/* =====================================================================
   ＋加页：体重、财务、习惯打卡、本月目标 · 最爱、周计划
   ===================================================================== */

/* ---------- 体重：上面跟 v3 一样，下面小体重秤月历 ---------- */
async function weightPoints(ym) {
  const days = daysOf(ym); const recs = await getDays(days);
  return days.map((d, i) => [d, recs[i].w]).filter(x => x[1] != null);
}
async function lastWeightBefore(d) {
  for (let i = 1; i <= 120; i++) { const dd = addDays(d, -i); const r = S.days[dd] || (await getDay(dd)); if (r.w != null) return [dd, r.w]; }
  return null;
}
function wChart(pts, ym, goal) {
  if (!pts.length) return '';
  const W = 330, H = 110, ws = pts.map(p => p[1]);
  let lo = Math.min(...ws), hi = Math.max(...ws);
  if (goal && (goal < lo - 1 || goal > hi + 1)) goal = 0; else if (goal) { lo = Math.min(lo, goal); hi = Math.max(hi, goal); }
  if (hi - lo < 1) { const m = (hi + lo) / 2; hi = m + .5; lo = m - .5; }
  const ix = Object.fromEntries(pts.map((p, i) => [p[0], i])), X = d => pts.length < 2 ? W / 2 : 24 + ix[d] / (pts.length - 1) * (W - 48), Y = v => 12 + (hi - v) / (hi - lo) * (H - 28);
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join('');
  return `<svg class="wchart" viewBox="0 0 ${W} ${H}" aria-label="这个月的体重曲线">${goal ? `<path d="M10 ${Y(goal).toFixed(1)}H${W - 10}" stroke="var(--a5)" stroke-width="1.6" stroke-dasharray="5 5"/><text x="${W - 12}" y="${Y(goal) - 4}" text-anchor="end" font-size="10" fill="var(--a5)">目标 ${fmt2(goal)}</text>` : ''}
<path d="${path}" fill="none" stroke="var(--a1)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>${pts.map(p => `<circle cx="${X(p[0]).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="3.2" fill="#fff" stroke="var(--a1)" stroke-width="2"/>`).join('')}</svg>`;
}
function scaleSvg(val, delta) {
  const box = '<rect x="1.5" y="1.5" width="41" height="51" rx="9" fill="#fff" stroke-width="1.5" style="stroke:var(--ink)"/>';
  if (val == null) return `<svg width="40" height="49" viewBox="0 0 44 54" aria-hidden="true">${box}<path d="M11 13q11-8 22 0M22 9v4" fill="none" stroke-width="1.5" style="stroke:var(--ink)" opacity=".6"/></svg>`;
  const tri = !delta ? '' : delta > 0 ? '<path d="M18 33h8l-4-6z" fill="#c0503f"/>' : '<path d="M18 27h8l-4 6z" fill="#3f8a63"/>';
  const dt = delta == null ? '' : `<text x="22" y="45" text-anchor="middle" font-size="8" style="fill:var(--mute);font-family:var(--xw)">${delta === 0 ? '±0' : fmt2(Math.abs(delta))}kg</text>`;
  return `<svg width="40" height="49" viewBox="0 0 44 54" role="img" aria-label="${fmt2(val)} 公斤">${box}<rect x="5" y="6" width="34" height="17" rx="4" fill="#fff" stroke-width="1.3" style="stroke:var(--ink)"/><text x="22" y="19" text-anchor="middle" font-size="${fmt2(val).length > 5 ? 10 : 11.5}" style="fill:var(--ink);font-family:var(--xw)">${fmt2(val)}</text>${tri}${dt}</svg>`;
}
async function viewWeight(b) {
  const pts = await weightPoints(b.ym);
  const goal = S.meta.wGoal, h = S.meta.h;
  const last = pts[pts.length - 1];
  let facts = [], hero = '';
  if (last) {
    const before = pts.length > 1 ? pts[pts.length - 2] : await lastWeightBefore(last[0]);
    const diff = (a, c) => { const v = Math.round((a - c) * 100) / 100; return v === 0 ? '±0.00' : `${v < 0 ? '▼' : '▲'}${fmt2(Math.abs(v))}`; };
    if (before) facts.push(`比上次 <b>${diff(last[1], before[1])}</b>`);
    if (pts.length > 1) facts.push(`这个月 <b>${diff(last[1], pts[0][1])}</b>`);
    if (goal) facts.push(`目标 ${fmt2(goal)} kg · ${last[1] > goal ? `还差 ${fmt2(last[1] - goal)}` : '达标啦'}`);
    if (h) facts.push(`BMI ${(last[1] / ((h / 100) ** 2)).toFixed(1)}`);
    hero = `<div class="whero"><b class="xw">${fmt2(last[1])}<small>kg</small></b><div class="wfacts">${facts.map(f => `<span>${f}</span>`).join('')}</div></div>${wChart(pts, b.ym, goal)}`;
  } else hero = emptyNote('这个月还没记体重', 'calm');
  const { lead } = monthInfo(b.ym); const days = daysOf(b.ym);
  const map = Object.fromEntries(pts), dl = {};
  if (pts.length) { const b0 = await lastWeightBefore(pts[0][0]); let pv = b0 ? b0[1] : null; for (const [d, v] of pts) { if (pv != null) dl[d] = Math.round((v - pv) * 100) / 100; pv = v; } }
  const cal = `<div class="wkh">${[...WKM].map(w => `<span>${w}</span>`).join('')}</div><div class="wgrid">${'<span></span>'.repeat(lead)}${days.map((d, i) => `<button class="wcell ${d === today() ? 'today' : ''}" data-a="dbtn" data-k="weight" data-d="${d}" ${d > today() ? 'disabled' : ''}>${map[d] != null ? scaleSvg(map[d], dl[d] ?? null) : ''}<i class="n">${i + 1}</i></button>`).join('')}</div>`;
  return `<div class="wrap"><div class="card">${hero}<div class="right"><button class="linkbtn" data-a="wset">${ic('target', 16)}身高、目标</button></div></div>
<div class="card">${cal}</div><button class="btn block" data-a="dbtn" data-k="weight" data-d="${today() <= days[days.length - 1] && today() >= days[0] ? today() : days[0]}">${ic('plus', 18)}记体重</button>${hint('当日页记的体重也会出现在这里，资料只存一份。')}</div>`;
}
IC.target = '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>';
function weightSet() {
  openSheet('身高、目标', `${fIn('h', '身高（cm，算 BMI 用）', S.meta.h || '', 'inputmode="decimal"')}${fIn('g', '目标体重（kg，可不填）', S.meta.wGoal ? fmt2(S.meta.wGoal) : '', 'inputmode="decimal"')}${acts()}`, async f => { S.meta.h = numv(f.get('h')); S.meta.wGoal = numv(f.get('g')); await saveMeta(); });
}

/* ---------- 财务 ---------- */
async function monthMoney(ym) {
  const days = daysOf(ym); const recs = await getDays(days);
  const items = []; days.forEach((d, i) => (recs[i].money || []).forEach(m => items.push({ ...m, d })));
  return items;
}
const BARC = ['var(--a1)', 'var(--a4)', 'var(--a2)', 'var(--a5)', 'var(--a3)', '#cfc4d6'];
async function viewMoney(b) {
  const items = await monthMoney(b.ym);
  const out = items.filter(x => x.kind !== 'in'), inc = items.filter(x => x.kind === 'in');
  const so = out.reduce((s, x) => s + x.amt, 0), si = inc.reduce((s, x) => s + x.amt, 0);
  const by = {}; out.forEach(x => by[x.c] = (by[x.c] || 0) + x.amt);
  const cats = Object.entries(by).sort((a, b) => b[1] - a[1]);
  const bar_ = so ? `<div class="mbar">${cats.map(([c, v], i) => `<i style="width:${(v / so * 100).toFixed(1)}%;background:${BARC[i % 6]}"></i>`).join('')}</div>` : '';
  const crow = cats.map(([c, v], i) => `<div class="mli"><i class="dot" style="background:${BARC[i % 6]}"></i>${stk(catK('out', c), 30)}<span>${c}</span><small>${(v / so * 100).toFixed(0)}%</small><b class="n">${fm(v)}</b></div>`).join('');
  const recent = items.slice().sort((a, c) => a.d < c.d ? 1 : -1).map(m => swRow(`<button class="mrow" data-a="money" data-d="${m.d}" data-id="${m.id}"><span class="md n">${cmd(m.d)}</span>${stk(catK(m.kind, m.c), 28)}<span>${esc(m.note || m.c)}${m.rec ? '<small>每个月都有</small>' : ''}</span><b class="n ${m.kind === 'in' ? 'inc' : ''}">${m.kind === 'in' ? '+' : ''}${fm(m.amt)}</b></button>`, `data-a="moneydel" data-d="${m.d}" data-id="${m.id}"`)).join('');
  const rec = S.recur.map(r => `<div class="mli"><span>${stk(catK(r.kind, r.c), 28)}</span><span>${esc(r.note || r.c)}<small>${r.kind === 'in' ? '收入' : '支出'} · 每月 1 号</small></span><b class="n">${fm(r.amt)}</b><button class="linkbtn" data-a="recoff" data-id="${r.id}">${r.off ? '已关掉 · 打开' : '关掉'}</button></div>`).join('');
  const dflt = ymOf(today()) === b.ym ? today() : `${b.ym}-01`;
  return `<div class="wrap"><div class="card"><div class="msum"><div><small>支出</small><b class="n">${fm(so)}</b></div><div><small>收入</small><b class="n inc">${fm(si)}</b></div><div><small>结余</small><b class="n ${si - so < 0 ? 'neg' : ''}">${fm(si - so)}</b></div></div>${bar_}</div>
<button class="btn block" data-a="moneynew" data-d="${dflt}">${ic('plus', 18)}记一笔</button>
${cats.length ? `<div class="card"><div class="h3">花在哪里</div>${crow}</div>` : ''}
<div class="card"><div class="h3">这个月每一笔 <small class="muted">点一下改 · 左滑删除</small></div>${recent || '<p class="muted small">还没有记录</p>'}</div>
${S.recur.length ? `<div class="card"><div class="h3">每个月都有</div>${rec}</div>` : ''}
${hint('当日页里记的花费会自动出现在这里，不用记两次。')}</div>`;
}

/* ---------- 习惯打卡 ---------- */
async function viewHabit(b) {
  const hs = b.habits || [];
  const days = daysOf(b.ym); const recs = await getDays(days);
  const t = today();
  const rows = [];
  for (const h of hs) {
    if (h.freq === 'week') {
      // 这个月里的每一周（以星期日所在的月份为准）
      let mon = mondayOf(days[0]); const weeks = [];
      while (mon <= days[days.length - 1]) { const sun = addDays(mon, 6); weeks.push([mon, sun]); mon = addDays(mon, 7); }
      const wr = [];
      for (const [mon2, sun] of weeks) {
        const cnt = await weekCount(h, mon2);
        const inThis = ymOf(sun) === b.ym;
        const over = sun < t;
        wr.push(`<div class="wrow"><span class="n">${cmd(mon2)}–${cmd(sun)}</span><span class="dots">${Array.from({ length: h.n }, (_, i) => `<i class="${i < cnt ? 'on' : ''}"></i>`).join('')}</span>${inThis ? (over ? (cnt >= h.n ? '<b class="ok">做到啦</b>' : `<b class="moyu2">摸鱼 ${h.n - cnt} 次</b>`) : `<small>${cnt} / ${h.n}</small>`) : `<small class="muted">这周跨到 ${ymM(ymOf(sun))} 月，在 ${ymM(ymOf(sun))} 月本算</small>`}</div>`);
      }
      rows.push(`<div class="card hcard"><div class="hhead">${stk(h.k, 40)}<span><b>${esc(h.name)}</b><small>一周 ${h.n} 次</small></span><button class="ib sm" data-a="habedit" data-ym="${b.ym}" data-id="${h.id}" aria-label="修改">${ic('pen', 16)}</button></div>${wr.join('')}</div>`);
    } else {
      const done = days.filter((d, i) => (recs[i].hab || {})[h.id] === 1).length;
      const miss = days.filter((d, i) => (recs[i].hab || {})[h.id] === -1 || autoMiss(h, d, recs[i])).length;
      const dots = days.map((d, i) => { const v = (recs[i].hab || {})[h.id]; const m = v === -1 || autoMiss(h, d, recs[i]); return `<button class="hd ${v === 1 ? 'on' : m ? 'miss' : ''} ${d === t ? 'today' : ''}" data-a="habtap" data-d="${d}" data-id="${h.id}" ${d > t ? 'disabled' : ''} aria-label="${i + 1} 日"><span class="n">${i + 1}</span></button>`; }).join('');
      rows.push(`<div class="card hcard"><div class="hhead">${stk(h.k, 40)}<span><b>${esc(h.name)}</b><small>每天 · 做了 ${done} 次 · 摸鱼 ${miss} 次</small></span><button class="ib sm" data-a="habedit" data-ym="${b.ym}" data-id="${h.id}" aria-label="修改">${ic('pen', 16)}</button></div><div class="hdots">${dots}</div></div>`);
    }
  }
  return `<div class="wrap"><div class="right"><button class="linkbtn" data-a="habedit" data-ym="${b.ym}">${ic('plus', 16)}加习惯</button></div>
${rows.join('') || emptyNote('这个月还没有习惯项目，右上角加一个', 'calm')}
${hint('没做的日子是摸鱼，不会变红。一周 n 次的习惯，那周过完没做够的次数才算摸鱼。')}</div>`;
}
function habitForm(ym, id) {
  const b = bookOf(ym); const h = id ? b.habits.find(x => x.id === id) : null;
  const st = { k: h ? h.k : 'run', freq: h ? h.freq : 'day', n: h ? h.n : 3 };
  const body = () => `${fIn('name', '名字', h ? h.name : '', 'maxlength="12" required placeholder="例如：跑步"')}
<div class="field"><span>贴纸</span><div class="stkrow">${[...CATK('习惯'), ...CATK('计划/标记')].map(k => `<button type="button" class="${k === st.k ? 'on' : ''}" data-a="habk" data-v="${k}">${stk(k, 36)}</button>`).join('')}</div></div>
${fSeg('freq', '多常做', [['day', '每天'], ['week', '一周几次']], st.freq)}
${st.freq === 'week' ? `<div class="field"><span>一周几次</span><div class="seg">${[1, 2, 3, 4, 5, 6].map(n => `<button type="button" class="${n === st.n ? 'on' : ''}" data-a="habn" data-v="${n}">${n}</button>`).join('')}</div></div>` : ''}
${acts(h ? '保存' : '加上', h ? `<button type="button" class="btn ghost" data-a="arm" data-do="habdel" data-ym="${ym}" data-id="${id}">删除</button>` : '')}${h ? '<p class="muted small">删掉的习惯，以前盖的章会保留，以后不再出现。</p>' : ''}`;
  openSheet(h ? '修改习惯' : '加习惯', body(), async f => {
    const name = String(f.get('name') || '').trim(); if (!name) return false;
    if (h) Object.assign(h, { name, k: st.k, freq: st.freq, n: st.n });
    else b.habits.push({ id: newId(), name, k: st.k, freq: st.freq, n: st.n, added: ym === nowYM() ? today() : (ym < nowYM() ? '9999' : `${ym}-01`) });
    await saveBooks();
  }, { st, body, keep: ['name'] });
}

/* ---------- 本月目标 · 本月最爱 ---------- */
async function viewGoal(b) {
  const gl = (b.goals || []).map(g => swRow(`<div class="gli"><button class="box ${g.done ? 'on' : ''}" data-a="mgdone" data-ym="${b.ym}" data-id="${g.id}" aria-label="完成">${g.done ? ic('check', 16, 3) : ''}</button><span class="${g.done ? 'done' : ''}">${esc(g.t)}</span>${g.done ? stamp('做到啦！', 40, -10) : ''}</div>`, `data-a="mgdel" data-ym="${b.ym}" data-id="${g.id}"`)).join('');
  const fl = (b.favs || []).map(x => swRow(`<div class="fli">${stk(x.k || 'heart', 36)}<span><small>${esc(x.c || '最爱')}</small><b>${esc(x.t)}</b></span></div>`, `data-a="mfdel" data-ym="${b.ym}" data-id="${x.id}"`)).join('');
  return `<div class="wrap"><div class="card"><div class="h3">本月目标</div>${gl || '<p class="muted small">这个月想做到的事</p>'}<div class="addrow">${ic('plus', 18)}<input class="addin" data-save="mgoal" data-ym="${b.ym}" placeholder="加一个目标" maxlength="40" enterkeyhint="done"></div></div>
<div class="card"><div class="h3">本月最爱</div>${fl || '<p class="muted small">最好吃、最好看、最好听……只写字 + 贴纸</p>'}<button class="linkbtn" data-a="favnew" data-ym="${b.ym}">${ic('plus', 16)}加一个最爱</button></div>
${hint('做到的目标会盖上「做到啦！」章。')}</div>`;
}
function favForm(ym) {
  const st = { k: 'heart' };
  const body = () => `${fSeg('c', '哪一种', ['最好吃', '最好喝', '最好看', '最好听', '最开心', '最想推荐'].map(x => [x, x]), (S.sheetCtx && S.sheetCtx.c) || '最好吃')}${fIn('t', '写下来', '', 'maxlength="30" required')}
<div class="field"><span>贴纸</span><div class="stkrow">${[...CATK('吃的'), ...CATK('饮品'), ...CATK('阅读观影'), ...CATK('生活')].map(k => `<button type="button" class="${k === st.k ? 'on' : ''}" data-a="habk" data-v="${k}">${stk(k, 34)}</button>`).join('')}</div></div>${acts('加上')}`;
  openSheet('本月最爱', body(), async f => { const t = String(f.get('t') || '').trim(); if (!t) return false; const b = bookOf(ym); (b.favs ||= []).push({ id: newId(), t, c: String(f.get('c') || ''), k: st.k }); await saveBooks(); }, { st, body, keep: ['t', 'c'] });
}

/* ---------- 周计划：按"哪一周"存，跨月那周两本同一份 ---------- */
async function viewWeekPlan(b) {
  const days = daysOf(b.ym);
  let mon = mondayOf(days[0]); const out = [];
  while (mon <= days[days.length - 1]) {
    const w = await getWeek(mon); const sun = addDays(mon, 6);
    const cross = ymOf(mon) !== ymOf(sun);
    out.push(`<div class="card ${mon <= today() && today() <= sun ? 'curw' : ''}"><div class="h3">${cmd(mon)} – ${cmd(sun)} ${cross ? '<small class="muted">跨月 · 两本同一份</small>' : ''}</div>
${w.items.map(it => swRow(`<div class="gli"><button class="box ${it.done ? 'on' : ''}" data-a="wkdone" data-w="${mon}" data-id="${it.id}" aria-label="完成">${it.done ? ic('check', 16, 3) : ''}</button><span class="${it.done ? 'done' : ''}">${esc(it.t)}</span></div>`, `data-a="wkdel" data-w="${mon}" data-id="${it.id}"`)).join('')}
<div class="addrow">${ic('plus', 18)}<input class="addin" data-save="wkadd" data-w="${mon}" placeholder="这周想做的事" maxlength="40" enterkeyhint="done"></div></div>`);
    mon = addDays(mon, 7);
  }
  return `<div class="wrap">${out.join('')}${hint('跨月那一周，两本月本显示的是同一份。')}</div>`;
}
/* =====================================================================
   自动页：月总结、心情格子、饮品图集、吃了什么、睡眠图表、总结本
   （不另外存资料，打开时才从当日页算出来）
   ===================================================================== */
async function monthStats(ym) {
  const days = daysOf(ym); const recs = await getDays(days);
  const b = bookOf(ym);
  const st = { rec: 0, spend: 0, drink: 0, photo: 0, moods: {}, drinks: {}, eats: {}, early: 0, miss: 0, w: [] };
  days.forEach((d, i) => {
    const r = recs[i]; if (!hasRec(r)) return; st.rec++;
    (r.money || []).forEach(m => { if (m.kind !== 'in') st.spend += m.amt; });
    (r.drink || []).forEach(x => { st.drink++; st.drinks[x.k] = (st.drinks[x.k] || 0) + 1; });
    (r.eat || []).forEach(x => { st.eats[x.k] = (st.eats[x.k] || 0) + 1; });
    if (r.photo) st.photo++;
    (r.mood || []).slice(0, 1).forEach(m => st.moods[m] = (st.moods[m] || 0) + 1);
    if (earlySleep(r.sleep)) st.early++;
    if (r.w != null) st.w.push(r.w);
    for (const h of (b ? b.habits : []) || []) if ((r.hab || {})[h.id] === -1 || autoMiss(h, d, r)) st.miss++;
  });
  return st;
}
const top3 = o => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 3);
async function viewSum(b) {
  const st = await monthStats(b.ym);
  if (!st.rec) return `<div class="wrap">${emptyNote('这个月还没有记录，记了就会自动出现在这里', 'calm')}</div>`;
  const tiles = [['calendar', `${st.rec} 天`, '记了'], ['wallet', `RM ${Math.round(st.spend)}`, '花了'], ['boba', `${st.drink} 杯`, '喝了'], ['camera', `${st.photo} 张`, '照片']]
    .map(([k, v, t]) => `<div class="tile">${stk(k, 40)}<div><b class="xw">${v}</b><small>${t}</small></div></div>`).join('');
  const mm = Object.entries(st.moods).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...mm.map(x => x[1]));
  const moods = mm.length ? `<div class="card"><div class="h3">这个月的心情</div><div class="mbars">${mm.map(([m, n]) => `<div><i style="height:${n / max * 60 + 6}px"></i>${moodSvg(+m, 40)}<small class="n">${n}</small></div>`).join('')}</div></div>` : '';
  const fav = [...top3(st.drinks).map(x => [x[0], x[1]]), ...top3(st.eats).slice(0, 2)];
  const favs = fav.length ? `<div class="card"><div class="h3">最常喝 · 最常吃</div><div class="favrow">${fav.map(([k, n]) => `<div>${stk(k, 50)}<small>${esc(stkName(k))}</small><small class="n muted">×${n}</small></div>`).join('')}</div></div>` : '';
  const extra = [];
  if (st.w.length > 1) extra.push(`体重 <b class="n">${fmt2(st.w[0])} → ${fmt2(st.w[st.w.length - 1])}</b>`);
  if (st.early) extra.push(`早睡 <b class="n">${st.early} 次</b>`);
  if (st.miss) extra.push(`摸鱼 ${st.miss} 次，下个月再说～`);
  return `<div class="wrap"><div class="card"><div class="tiles">${tiles}</div></div>${moods}${favs}${extra.length ? `<div class="card sumx">${stk('run', 40)}<span>${extra.join('　')}</span></div>` : ''}${hint('这页完全自动，从当日页的记录算出来。没有资料的项目不会出现。')}</div>`;
}
// 心情吃喝：上面心情月历，下面喝了什么、吃了什么（没记就不出现）
function galCount(recs, key) {
  const c = {}; recs.forEach(r => (r[key] || []).forEach(x => { c[x.k] = (c[x.k] || 0) + 1; }));
  return Object.entries(c).sort((a, b) => b[1] - a[1]);
}
function galCard(ym, key, e) {
  if (!e.length) return '';
  const total = e.reduce((s, x) => s + x[1], 0);
  return `<div class="card"><div class="h3">${key === 'drink' ? '喝了什么' : '吃了什么'} · ${total} ${key === 'drink' ? '杯' : '次'}</div><div class="galgrid">${e.map(([k, n]) => `<button class="galc" data-a="gallist" data-ym="${ym}" data-key="${key}" data-k="${k}">${stk(k, 50)}<b class="xw">×${n}</b></button>`).join('')}</div></div>`;
}
async function viewMoodEat(b) {
  const { lead } = monthInfo(b.ym); const days = daysOf(b.ym); const recs = await getDays(days);
  const dr = galCount(recs, 'drink'), ea = galCount(recs, 'eat');
  return `<div class="wrap"><div class="card"><div class="h3">心情格子</div><div class="wkh">${[...WKM].map(w => `<span>${w}</span>`).join('')}</div><div class="mgrid">${'<span></span>'.repeat(lead)}${days.map((d, i) => `<span class="mg">${(recs[i].mood || []).length ? moodSvg(recs[i].mood[0], 40) : `<i class="n">${i + 1}</i>`}</span>`).join('')}</div></div>
${galCard(b.ym, 'drink', dr)}${galCard(b.ym, 'eat', ea)}${hint(dr.length || ea.length ? '点一个贴纸，就列出几号喝了、吃了什么，照你自己写的字。' : '没记心情的日子只显示淡淡的日期。整年的心情格子在年本里。')}</div>`;
}
async function galCounts(ym, key) {
  const days = daysOf(ym); const recs = await getDays(days); const list = {};
  days.forEach((d, i) => (recs[i][key] || []).forEach(x => { (list[x.k] ||= []).push([d, x.n || stkName(x.k)]); }));
  return { list };
}
async function galList(ym, key, k) {
  const { list } = await galCounts(ym, key);
  openSheet(key === 'drink' ? '喝了什么' : '吃了什么', `<div class="galhead">${stk(k, 40)}<span class="muted">这个贴纸 · ${(list[k] || []).length} 次</span></div>${(list[k] || []).map(([d, t]) => `<div class="kv"><span class="n">${cmd(d)}</span><span>${esc(t)}</span></div>`).join('')}`);
}
async function viewSleep(b) {
  const days = daysOf(b.ym); const recs = await getDays(days);
  const vals = days.map((d, i) => sleepMin(recs[i].sleep));
  const has = vals.filter(Boolean);
  if (!has.length) return `<div class="wrap">${emptyNote('这个月还没记睡眠', 'sleep')}</div>`;
  const avg = has.reduce((s, x) => s + x, 0) / has.length;
  const early = days.filter((d, i) => earlySleep(recs[i].sleep)).length;
  const W = 330, H = 120, bw = (W - 20) / days.length;
  const bars = vals.map((v, i) => v ? `<rect x="${10 + i * bw + 1}" y="${H - 14 - v / 720 * (H - 24)}" width="${Math.max(2, bw - 2)}" height="${v / 720 * (H - 24)}" rx="2" fill="${earlySleep(recs[i].sleep) ? 'var(--a5)' : 'var(--a2)'}"/>` : '').join('');
  const l8 = H - 14 - 480 / 720 * (H - 24);
  return `<div class="wrap"><div class="card"><div class="msum"><div><small>平均</small><b class="n">${Math.floor(avg / 60)}h${Math.round(avg % 60)}m</b></div><div><small>早睡</small><b class="n">${early} 次</b></div><div><small>记了</small><b class="n">${has.length} 晚</b></div></div>
<svg class="wchart" viewBox="0 0 ${W} ${H}" aria-label="睡眠长度"><path d="M8 ${l8}H${W - 8}" stroke="var(--line)" stroke-dasharray="4 4"/><text x="${W - 10}" y="${l8 - 3}" text-anchor="end" font-size="10" fill="var(--mute)">8 小时</text>${bars}</svg>
<p class="muted small">绿色是 12 点前睡的晚上。</p></div></div>`;
}

/* =====================================================================
   年本（自动合成）
   ===================================================================== */
async function viewYear(y) {
  const bs = S.books.filter(b => ymY(b.ym) === y);
  if (!bs.length) { go('#/'); return ''; }
  const yg = await getYear(y);
  let rec = 0, spend = 0, drink = 0, early = 0;
  const rows = [];
  for (let m = 1; m <= 12; m++) {
    const ym = `${y}-${pad(m)}`; const has = !!bookOf(ym);
    const days = daysOf(ym); const recs = has ? await getDays(days) : [];
    if (has) recs.forEach(r => { if (hasRec(r)) rec++; (r.money || []).forEach(x => { if (x.kind !== 'in') spend += x.amt; }); drink += (r.drink || []).length; if (earlySleep(r.sleep)) early++; });
    rows.push(`<div class="yrow"><span class="n">${m}</span>${days.map((d, i) => { const mo = has ? (recs[i].mood || [])[0] : undefined; return `<i class="${mo != null ? 'm' + mo : ''}"></i>`; }).join('')}</div>`);
  }
  const goals = (yg.goals || []).map(g => `<div class="gli"><span class="box ${g.done ? 'on' : ''}">${g.done ? ic('check', 16, 3) : ''}</span><span class="${g.done ? 'done' : ''}">${esc(g.t)}</span>${g.done ? stamp('做到啦！', 38, -10) : ''}</div>`).join('');
  return `${bar(`${y} 年本`, '', '#/')}<div class="wrap"><div class="ycover">${yearCover(y, 150)}<div><b class="xw" style="font-size:30px">${y}</b><p class="muted small">新年第一次打开时自动合成。<br>里面的月本点开还能补记。</p></div></div>
<div class="card"><div class="h3">年度目标</div>${goals || '<p class="muted small">这一年没有写目标</p>'}<button class="linkbtn" data-a="yeargoal" data-y="${y}">${ic('pen', 16)}修改</button></div>
<div class="card"><div class="h3">年度回顾</div><div class="tiles"><div class="tile">${stk('calendar', 38)}<div><b class="xw">${rec} 天</b><small>记了</small></div></div><div class="tile">${stk('wallet', 38)}<div><b class="xw">RM ${Math.round(spend)}</b><small>花了</small></div></div><div class="tile">${stk('boba', 38)}<div><b class="xw">${drink} 杯</b><small>喝了</small></div></div><div class="tile">${stk('sleep', 38)}<div><b class="xw">${early} 次</b><small>早睡</small></div></div></div></div>
<div class="card"><div class="h3">年度格子 · 心情</div><div class="ygrid">${rows.join('')}</div><div class="ylegend">${ART.mood.map((m, i) => `<span><i class="m${i}"></i>${m[1]}</span>`).join('')}</div></div>
<div class="card"><div class="h3">里面的月本 · 点开还能补记</div><div class="ybooks">${bs.map(b => `<button class="bkbtn" data-a="go" data-to="#/m/${b.ym}">${bookCover(b.cover, 62)}<small>${ymM(b.ym)} 月</small></button>`).join('')}</div></div></div>`;
}

/* =====================================================================
   慢慢本
   ===================================================================== */
const SP_TYPES = { read: ['阅读', 'book', '在读、读完、想读'], movie: ['观影', 'ticket', '想看、看完'], list: ['清单', 'pin', '买菜、搬家要买……可以加很多页'], want: ['想做的事', 'idea', '做到了就盖章'], s30: ['30 天存钱', 'piggy', '一天存一格'], bday: ['生日和重要日子', 'birthday', '会出现在那个月的月历'], exp: ['支出记录', 'wallet', '旅行、搬家、买大件……可以加很多页'] };
const SP_MULTI = new Set(['list', 'exp']);
async function viewSnail() {
  if (!S.snail) { go('#/'); return ''; }
  const rows = [];
  for (const p of S.snail.pages) {
    const d = await getSP(p.id); const t = SP_TYPES[p.type];
    let sub = '';
    if (p.type === 'read') { const it = d.items || []; sub = `在读 ${it.filter(x => x.st === 'reading').length} 本 · 读完 ${it.filter(x => x.st === 'done').length} 本`; }
    else if (p.type === 'movie') { const it = d.items || []; sub = `想看 ${it.filter(x => x.st !== 'done').length} · 看完 ${it.filter(x => x.st === 'done').length}`; }
    else if (p.type === 'list') { const it = d.items || []; sub = `${it.filter(x => x.done).length} / ${it.length}`; }
    else if (p.type === 'want') sub = `${(d.items || []).length} 件`;
    else if (p.type === 's30') sub = `第 ${Object.keys(d.cells || {}).length} 天`;
    else if (p.type === 'bday') sub = `${(d.items || []).length} 个`;
    else if (p.type === 'exp') sub = expRange(d) || '还没有记录';
    const name = p.type === 'list' ? `清单 · ${p.name}` : p.type === 'exp' ? `支出 · ${p.name}` : t[0];
    rows.push(`<button class="sprow ${p.type === 'exp' ? 'exp' : ''}" data-a="go" data-to="#/s/${p.id}">${stk(p.k || t[1], 36)}<span><b>${esc(name)}</b><small>${esc(sub)}</small></span>${ic('next', 18)}</button>`);
  }
  return `${bar('', moreBtn('snailmenu'), '#/')}<div class="shead">${snailCover(84)}<div><b class="xw">${hl('慢慢本', 's3')}</b><p class="muted small">不属于任何月份<br>慢慢读、慢慢看、慢慢做</p></div></div>
<div class="wrap"><div class="card list">${rows.join('') || '<p class="muted small" style="padding:8px 0">还没有页，下面加一页</p>'}</div>
<div class="center"><button class="dashbtn" data-a="spadd">${ic('plus', 18)}加一页</button></div>${hint('读完一本书、看完一部、生日那天，会出现在那个月的月历和总结本里。支出记录跟月本分开，不会同步。')}</div>`;
}
function spAddSheet() {
  const has = t => S.snail.pages.some(p => p.type === t);
  openSheet('加一页', Object.entries(SP_TYPES).map(([t, [n, k, d]]) => `<div class="aprow">${stk(k, 36)}<span><b>${n}</b><small>${d}</small></span>${!SP_MULTI.has(t) && has(t) ? '<small class="muted">已加入</small>' : `<button type="button" class="plusbtn" data-a="spnew" data-t="${t}" aria-label="加上">${ic('plus', 18)}</button>`}</div>`).join(''));
}
async function spNew(t) {
  if (t === 'list') return openSheet('新的清单', `${fIn('name', '清单名字', '', 'maxlength="14" required placeholder="例如：买菜、搬家要买"')}${acts('开这一页')}`, async f => { const name = String(f.get('name') || '').trim(); if (!name) return false; const p = { id: newId(), type: 'list', name }; S.snail.pages.push(p); await saveSnail(); closeSheet(); go('#/s/' + p.id); return false; });
  if (t === 'exp') return expNewSheet();
  const p = { id: newId(), type: t }; S.snail.pages.push(p); await saveSnail(); closeSheet(); go('#/s/' + p.id);
}
async function viewSP(id) {
  const p = (S.snail || { pages: [] }).pages.find(x => x.id === id);
  if (!p) { go('#/s'); return ''; }
  const d = await getSP(id);
  const right = moreBtn('spmenu', `data-id="${id}"`);
  const head = t => bar(esc(t), right, '#/s');
  if (p.type === 'read' || p.type === 'movie') return head(SP_TYPES[p.type][0]) + viewRM(p, d);
  if (p.type === 'list' || p.type === 'want') return head(p.type === 'list' ? p.name : '想做的事') + viewChecklist(p, d);
  if (p.type === 's30') return head('30 天存钱') + viewS30(p, d);
  if (p.type === 'bday') return head('生日和重要日子') + viewBday(p, d);
  if (p.type === 'exp') return head(p.name) + viewExp(p, d);
  return '';
}
// 阅读 / 观影
function viewRM(p, d) {
  const isR = p.type === 'read';
  const st = isR ? [['reading', '在读'], ['want', '想读'], ['done', '读完']] : [['want', '想看'], ['done', '看完']];
  const items = d.items || [];
  const sec = ([k, n]) => { const it = items.filter(x => (x.st || 'want') === k); return it.length ? `<div class="card"><div class="h3">${n} · ${it.length}</div>${it.map(x => swRow(`<button class="rmrow" data-a="rmedit" data-id="${p.id}" data-i="${x.id}">${stk(isR ? 'book' : 'ticket', 30)}<span><b>${esc(x.t)}</b>${x.a ? `<small>${esc(x.a)}</small>` : ''}</span>${x.st === 'done' ? `<small class="n muted">${x.end ? cdot(x.end) : ''}</small>` : ''}</button>`, `data-a="rmdel" data-id="${p.id}" data-i="${x.id}"`)).join('')}</div>` : ''; };
  return `<div class="wrap"><button class="btn block" data-a="rmedit" data-id="${p.id}">${ic('plus', 18)}${isR ? '加一本书' : '加一部'}</button>${st.map(sec).join('') || emptyNote(isR ? '还没有书' : '还没有片子', 'read')}${hint(isR ? '读完的那天会出现在那个月的月历和总结本。' : '看完的那天会出现在那个月的月历和总结本。')}</div>`;
}
function rmForm(pid, iid) {
  const p = S.snail.pages.find(x => x.id === pid); const d = S.sp[pid]; const isR = p.type === 'read';
  const x = iid ? d.items.find(y => y.id === iid) : null;
  const opts = isR ? [['reading', '在读'], ['want', '想读'], ['done', '读完']] : [['want', '想看'], ['done', '看完']];
  openSheet(x ? '修改' : (isR ? '加一本书' : '加一部'), `${fIn('t', isR ? '书名' : '片名', x ? x.t : '', 'maxlength="40" required')}${fIn('a', isR ? '作者（可不写）' : '备注（可不写）', x ? x.a : '', 'maxlength="30"')}${fSeg('st', '状态', opts, x ? x.st : opts[0][0])}${fIn('end', isR ? '读完那天' : '看完那天', x && x.end ? x.end : today(), 'type="date"')}${acts()}`, async f => {
    const t = String(f.get('t') || '').trim(); if (!t) return false;
    const o = x || { id: newId() }; o.t = t; o.a = String(f.get('a') || '').trim(); o.st = String(f.get('st')); o.end = o.st === 'done' ? String(f.get('end') || today()) : '';
    if (!x) (d.items ||= []).push(o); await saveSP(pid);
  });
}
// 清单 / 想做的事
function viewChecklist(p, d) {
  const items = d.items || []; const want = p.type === 'want';
  return `<div class="wrap"><div class="card">${items.map(it => swRow(`<div class="gli"><button class="box ${it.done ? 'on' : ''}" data-a="cldone" data-id="${p.id}" data-i="${it.id}" aria-label="完成">${it.done ? ic('check', 16, 3) : ''}</button><span class="${it.done ? 'done' : ''}">${esc(it.t)}</span>${want && it.done ? stamp('做到啦！', 38, -10) : ''}</div>`, `data-a="cldel" data-id="${p.id}" data-i="${it.id}"`)).join('') || '<p class="muted small">还没有</p>'}
<div class="addrow">${ic('plus', 18)}<input class="addin" data-save="cladd" data-id="${p.id}" placeholder="${want ? '想做的一件事' : '加一项'}" maxlength="40" enterkeyhint="done"></div></div>${want ? hint('做到了就盖上「做到啦！」章。') : ''}</div>`;
}
// 30 天存钱
function viewS30(p, d) {
  const cells = d.cells || {}; const total = Object.values(cells).reduce((s, v) => s + v, 0);
  return `<div class="wrap"><div class="card"><div class="msum"><div><small>存了</small><b class="n">RM ${fm(total)}</b></div><div><small>第几天</small><b class="n">${Object.keys(cells).length} / 30</b></div></div></div>
<div class="s30g">${Array.from({ length: 30 }, (_, i) => { const v = cells[i + 1]; return `<button class="s30c ${v ? 'on' : ''}" data-a="s30" data-id="${p.id}" data-i="${i + 1}"><i class="n">${i + 1}</i>${v ? `${stk('piggy', 30)}<b class="n">${fm(v)}</b>` : `<small class="n">RM ${i + 1}</small>`}</button>`; }).join('')}</div>${hint('第几天就存几块。点一下盖章，再点一下取消。')}</div>`;
}
// 生日和重要日子
function viewBday(p, d) {
  const t = today(); const y = ymY(nowYM());
  const items = (d.items || []).map(x => { let nx = x.y ? `${x.y}-${x.md}` : `${y}-${x.md}`; if (!x.y && nx < t) nx = `${y + 1}-${x.md}`; return { ...x, nx, left: daysBetween(t, nx) }; }).sort((a, b) => (a.left < 0) - (b.left < 0) || a.left - b.left);
  return `<div class="wrap"><button class="btn block" data-a="bdedit" data-id="${p.id}">${ic('plus', 18)}加一个日子</button><div class="card">${items.map(x => swRow(`<button class="rmrow" data-a="bdedit" data-id="${p.id}" data-i="${x.id}">${stk(x.kind === '生日' ? 'birthday' : 'heart', 32)}<span><b>${esc(x.name)}${x.kind === '生日' ? ' 生日' : ''}</b><small>${x.y ? x.y + ' 年 ' : ''}${+x.md.slice(0, 2)} 月 ${+x.md.slice(3)} 日 · ${x.kind}</small></span><small class="n">${x.left === 0 ? '就是今天！' : x.left < 0 ? '已经过了' : `还有 ${x.left} 天`}</small></button>`, `data-a="bddel" data-id="${p.id}" data-i="${x.id}"`)).join('') || '<p class="muted small">还没有</p>'}</div>${hint('每年那天都会出现在那个月的月历上。生日那天记点什么，可以拿到稀有贴纸。')}</div>`;
}
function bdForm(pid, iid) {
  const d = S.sp[pid]; const x = iid ? d.items.find(y => y.id === iid) : null;
  openSheet(x ? '修改日子' : '加一个日子', `${fIn('name', '名字', x ? x.name : '', 'maxlength="20" required placeholder="例如：妈妈、看牙医"')}${fSeg('kind', '哪一种', [['生日', '生日'], ['纪念日', '纪念日'], ['重要日子', '重要日子']], x ? x.kind : '生日')}${fIn('date', '日期', x ? `${x.y || ymY(nowYM())}-${x.md}` : today(), 'type="date"')}<p class="muted small">生日、纪念日每年都会出现；重要日子只出现那一次。</p>${acts()}`, async f => {
    const name = String(f.get('name') || '').trim(); const dt = String(f.get('date') || ''); if (!name || !dt) return false;
    const o = x || { id: newId() }; o.name = name; o.kind = String(f.get('kind')); o.md = dt.slice(5); if (o.kind === '重要日子') o.y = dt.slice(0, 4); else delete o.y;
    if (!x) (d.items ||= []).push(o); await saveSP(pid);
  });
}
/* =====================================================================
   慢慢本 · 支出记录（可以重复加；跟月本完全分开，不同步）
   ===================================================================== */
const CURS = [['RM', '马币'], ['USD', '美元'], ['SGD', '新加坡元'], ['THB', '泰铢'], ['IDR', '印尼盾'], ['VND', '越南盾'], ['PHP', '菲律宾比索'], ['JPY', '日元'], ['KRW', '韩元'], ['TWD', '台币'],
  ['HKD', '港币'], ['MOP', '澳门币'], ['CNY', '人民币'], ['EUR', '欧元'], ['GBP', '英镑'], ['AUD', '澳元'], ['NZD', '纽西兰元'], ['CHF', '瑞士法郎'], ['CAD', '加拿大元'], ['INR', '印度卢比'], ['TRY', '土耳其里拉']];
const NODEC = new Set(['JPY', 'KRW', 'VND', 'IDR']);      // 没有小数的钱；汇率反过来问 1 RM = ___
const curName = c => (CURS.find(x => x[0] === c) || [c, c])[1];
const famt = (c, v) => `${c} ${Number(v || 0).toLocaleString('en-US', NODEC.has(c) ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
function expRange(d) {
  const short = (a, z) => a.slice(0, 4) === z.slice(0, 4) ? `${+z.slice(5, 7)}.${+z.slice(8)}` : cdot(z);
  if (d.from || d.to) return d.from && d.to ? `${cdot(d.from)} → ${short(d.from, d.to)}` : cdot(d.from || d.to);
  const ds_ = (d.items || []).map(x => x.date).filter(Boolean).sort();
  if (!ds_.length) return '';
  const a = ds_[0], z = ds_[ds_.length - 1];
  return a === z ? cdot(a) : `${cdot(a)} → ${short(a, z)}`;
}
function curOrder(d) { const c = ['RM', ...(d.curs || []).filter(x => x !== 'RM')]; return c; }

/* ---------- 新开一页 / 编辑这一页 ---------- */
function expNewSheet(pid, st0, vals0) {
  const p = pid ? S.snail.pages.find(x => x.id === pid) : null;
  const d = p ? S.sp[pid] : {};
  const used = new Set((d.items || []).map(x => x.cur));
  const st = st0 || { k: p ? (p.k || 'suitcase') : 'suitcase', curs: p ? curOrder(d) : ['RM'], rates: { ...(d.rates || {}) } };
  const rateRow = c => {
    const v = st.rates[c]; const inv = NODEC.has(c);
    const shown = v ? (inv ? String(Math.round(1 / v)) : String(v)) : '';
    return `<label class="raterow"><span class="n">${inv ? '1 RM =' : `1 ${c} =`}</span><input class="in n" name="r_${c}" inputmode="decimal" value="${esc(shown)}" placeholder=""><span class="n">${inv ? c : 'RM'}</span></label>`;
  };
  const body = () => `<div class="field"><span>贴纸（目录里的小图）</span><div class="stkrow">${['suitcase', 'plane', 'home', 'gift', 'shopbag', 'beach', 'mountain', 'hotel', 'map', 'passport'].map(k => `<button type="button" class="${k === st.k ? 'on' : ''}" data-a="habk" data-v="${k}">${stk(k, 36)}</button>`).join('')}</div></div>
${fIn('name', '名字（同名也可以）', p ? p.name : '', 'maxlength="14" required placeholder="例如：港澳、搬家"')}
<div class="row2">${fIn('from', '开始（可不填）', d.from || '', 'type="date"')}${fIn('to', '结束（可不填）', d.to || '', 'type="date"')}</div>
<div class="field"><span>花什么钱 · 可以选好几种（马币一定能用）</span><div class="chips">${st.curs.filter(c => c !== 'RM').map(c => `<span class="chip on">${curName(c)} ${c}${used.has(c) ? '' : `<button type="button" class="chipx" data-a="curoff" data-v="${c}" aria-label="拿掉">${ic('x', 14)}</button>`}</span>`).join('')}<button type="button" class="chip" data-a="curpick">＋ 其他…</button></div>${[...used].some(c => c !== 'RM') ? '<small class="muted">已经有笔在用的货币不能拿掉</small>' : ''}</div>
${st.curs.length > 1 ? `<div class="ratebox"><div class="rbh"><span>汇率</span><small>选填 · 之后也可以补</small></div>${st.curs.filter(c => c !== 'RM').map(rateRow).join('')}<small class="muted">都填了，总额下面才多一行「全部换成 RM 约…」。</small></div>` : ''}
${acts(p ? '保存' : '开这一页')}`;
  openSheet(p ? '编辑这一页' : '新的一页 · 支出记录', body(), async f => {
    const name = String(f.get('name') || '').trim(); if (!name) { toast('写个名字'); return false; }
    const rates = {};
    for (const c of st.curs) if (c !== 'RM') { const v = numv(f.get('r_' + c)); if (v && v > 0) rates[c] = NODEC.has(c) ? 1 / v : v; }
    if (p) { p.name = name; p.k = st.k; d.from = String(f.get('from') || ''); d.to = String(f.get('to') || ''); d.curs = st.curs; d.rates = rates; await saveSnail(); await saveSP(pid); return; }
    const np = { id: newId(), type: 'exp', name, k: st.k }; S.snail.pages.push(np); await saveSnail();
    S.sp[np.id] = { from: String(f.get('from') || ''), to: String(f.get('to') || ''), curs: st.curs, rates, items: [], last: st.curs[1] || 'RM' };
    await db.set('sp:' + np.id, S.sp[np.id]); closeSheet(); go('#/s/' + np.id); return false;
  }, { st, body, pid, keep: ['name', 'from', 'to', ...st.curs.map(c => 'r_' + c)] });
  if (vals0) restoreVals(vals0);
}
function curPickSheet(st) {
  const body = () => `<div class="curlist">${CURS.filter(c => c[0] !== 'RM').map(([c, n]) => `<button type="button" class="currow ${st.curs.includes(c) ? 'on' : ''}" data-a="curtog" data-v="${c}"><span>${n}</span><small class="n">${c}</small><i>${st.curs.includes(c) ? ic('check', 14, 3) : ''}</i></button>`).join('')}</div>
<div class="addrow">${ic('plus', 18)}<input class="addin" name="own" placeholder="清单里没有？自己填，例如 斯里兰卡卢比" maxlength="12"></div><div class="acts"><button type="button" class="btn" data-a="curdone">选好了</button></div>`;
  openSheet('选货币 · 可以选好几种', body(), null, { st, body });
}

/* ---------- 支出记录页 ---------- */
function expTotals(d) {
  const t = {};
  for (const x of d.items || []) t[x.cur] = (t[x.cur] || 0) + (x.kind === 'in' ? -x.amt : x.amt);
  const order = curOrder(d).filter(c => t[c] != null).concat(Object.keys(t).filter(c => !curOrder(d).includes(c)));
  let rm = 0, ok = true;
  for (const c of order) { if (c === 'RM') rm += t[c]; else if (d.rates && d.rates[c]) rm += t[c] * d.rates[c]; else ok = false; }
  return { t, order, rm: ok && order.some(c => c !== 'RM') ? rm : null };
}
function viewExp(p, d) {
  const { t, order, rm } = expTotals(d);
  const items = d.items || [];
  const groups = {};
  for (const x of items) (groups[x.date || ''] ||= []).push(x);
  const keys = Object.keys(groups).sort((a, b) => a === '' ? -1 : b === '' ? 1 : a < b ? -1 : 1);
  const row = x => swRow(`<button class="erow" data-a="expadd" data-id="${p.id}" data-i="${x.id}">${stk(catK(x.kind, x.c), 30)}<span>${esc(x.note || x.c)}${x.kind === 'in' ? '<i class="intag">收入</i>' : ''}</span><b class="n ${x.kind === 'in' ? 'inc' : ''}">${x.kind === 'in' ? '+' : ''}${famt(x.cur, x.amt)}</b></button>`, `data-a="expdel" data-id="${p.id}" data-i="${x.id}"`);
  const list = keys.map(k => `<div class="egh">${k ? `<b class="n">${cmd(k)}</b><small>周${wkOf(k)}</small>` : '<span class="nodate">没写日期</span><small>机票、订房这种，忘了哪天也没关系</small>'}</div>${groups[k].map(row).join('')}`).join('');
  const range = expRange(d);
  return `<div class="ehead">${stk(p.k || 'suitcase', 54)}<div><b class="xw">${hl(esc(p.name), 's5')}</b><small class="n muted">${range || '还没有日期'}</small></div></div>
<div class="wrap"><div class="card"><div class="muted small">这趟总共 · 支出 − 收入</div>${order.length ? order.map(c => `<div class="etot"><span>${curName(c)}</span><b class="xw">${famt(c, t[c])}</b></div>`).join('') : '<p class="muted small">还没有记录</p>'}${rm != null ? `<div class="erm"><span>全部换成 RM 约</span><b class="xw">RM ${fm(rm)}</b></div>` : ''}</div>
<div class="card"><div class="h3">每一笔 <small class="muted">点一下改 · 左滑删除</small></div>${list || '<p class="muted small">还没有</p>'}</div>
<button class="btn block" data-a="expadd" data-id="${p.id}">${ic('plus', 18)}记一笔</button>
${hint('只在慢慢本里，不会出现在当日页和月本。每一笔只记当时付的钱，不换算。')}</div>`;
}
function expAddSheet(pid, iid) {
  const d = S.sp[pid]; const x = iid ? d.items.find(y => y.id === iid) : null;
  const curs = curOrder(d);
  const st = { kind: x ? x.kind : 'out', c: x ? x.c : '餐饮', cur: x ? x.cur : (curs.includes(d.last) ? d.last : curs[curs.length > 1 ? 1 : 0]), date: x ? (x.date || '') : today() };
  const body = () => {
    const cats = st.kind === 'in' ? CAT_IN : CAT_OUT;
    return `${fSeg('kind', '', [['out', '支出'], ['in', '收入']], st.kind)}
<div class="seg cur">${curs.map(c => `<button type="button" class="${c === st.cur ? 'on' : ''}" data-a="excur" data-v="${c}">${c}</button>`).join('')}</div>
<label class="amt"><span class="n">${st.cur}</span><input class="in big n" name="amt" inputmode="${NODEC.has(st.cur) ? 'numeric' : 'decimal'}" value="${x ? (NODEC.has(x.cur) ? Math.round(x.amt) : fmt2(x.amt)) : ''}" placeholder="${NODEC.has(st.cur) ? '0' : '0.00'}" required></label>
<div class="catgrid ${st.kind === 'in' ? 'five' : ''}">${cats.map(([c, k]) => `<button type="button" class="catc ${c === st.c ? 'on' : ''}" data-a="mcat" data-v="${c}">${stk(k, 34)}<small>${c}</small></button>`).join('')}</div>
<div class="field"><span>日期</span><div class="daterow"><input class="in" type="date" name="date" value="${esc(st.date)}">${st.date ? `<button type="button" class="linkbtn" data-a="exnodate">忘了就清空 ✕</button>` : '<small class="muted">没写日期</small>'}</div></div>
${fIn('note', '备注（可不写）', x ? x.note : '', 'maxlength="30"')}
${acts(x ? '保存' : '记好了', x ? `<button type="button" class="btn ghost" data-a="expdel" data-id="${pid}" data-i="${x.id}">删除</button>` : '')}`;
  };
  openSheet(x ? '改这一笔' : '记一笔', body(), async f => {
    const amt = numv(f.get('amt')); if (amt == null || amt <= 0) { toast('写一下金额'); return false; }
    const o = x || { id: newId() };
    Object.assign(o, { kind: st.kind, c: st.c, cur: st.cur, amt: NODEC.has(st.cur) ? Math.round(amt) : Math.round(amt * 100) / 100, date: String(f.get('date') || '') || null, note: String(f.get('note') || '').trim() });
    if (!x) d.items.push(o);
    d.last = st.cur; await saveSP(pid);
  }, { st, body, keep: ['amt', 'note', 'date'] });
}
/* =====================================================================
   收集瓶
   ===================================================================== */
function viewJar() {
  const got = RARE.filter(n => S.rare[n]).length;
  const rare = ART.rare.map(([n]) => {
    const ok = !!S.rare[n]; const [h, need] = rareProg(n);
    return `<div class="rcell ${ok ? 'ok' : ''}"><div class="rbox">${ok ? stk('r:' + n, 74) : `<span class="sil">${stk('r:' + n, 74)}</span>`}</div><b>${ok ? esc(n) : '？？？'}</b>${ok ? `<small class="muted n">${S.rare[n]}</small>` : `<small>${esc(RARE_RULE[n][2])}<br><b class="n">${n === '鼓鼓过生日' && !h ? '还没到' : `${h} / ${need}`}</b></small>`}</div>`;
  }).join('');
  const cats = [...ART.cats.map(c => [c[0], c[1].length]), ['心情', ART.mood.length], ['天气', ART.wx.length]];
  return `${bar('收集瓶', '', '#/')}<div class="wrap"><div class="jarhead">${jarImg(120)}<div><b class="xw" style="font-size:26px">稀有款 ${got} / ${RARE.length}</b><p class="muted small">累计制，拿到就永远是你的。<br>平常款全部都可以用。</p></div></div>
<div class="card"><div class="h3">稀有款</div><div class="rgrid">${rare}</div></div>
<div class="card"><div class="h3">平常款 · ${ART.cats.reduce((s, c) => s + c[1].length, 0) + 16} 张</div>${cats.map(([c, n]) => `<button class="kv kvbtn" data-a="catview" data-v="${c}"><span>${c}</span><span class="muted">${n} 张 ›</span></button>`).join('')}</div>
${hint('还没拿到的是灰色剪影 + 拿到的方法和进度，看得到目标，但不会催你。')}</div>`;
}
function catView(c) {
  const ks = c === '心情' ? ART.mood.map((m, i) => 'm:' + i) : c === '天气' ? ART.wx.map((m, i) => 'w:' + i) : CATK(c);
  openSheet(c, `<div class="stkgrid named">${ks.map(k => `<div>${stk(k, 50)}<small>${esc(stkName(k))}</small></div>`).join('')}</div>`);
}

/* =====================================================================
   设置
   ===================================================================== */
const THEMES = [{ k: 'milk', n: '奶茶暖色', d: '默认 · 暖暖的' }, { k: 'morandi', n: '莫兰迪', d: '灰灰柔柔' }, { k: 'sakura', n: '樱花晚霞', d: '粉粉的' }, { k: 'mist', n: '雾蓝星空', d: '安静的蓝' }, { k: 'matcha', n: '奶油抹茶', d: '清新的绿' }];
async function recordBytes() {
  let n = 0;
  for (const k of await db.keys()) { if (String(k).startsWith('img:')) { n += S.meta.isz[k] || 0; continue; } const v = await db.get(k); n += new Blob([JSON.stringify(v ?? null)]).size; }
  return n;
}
async function cacheBytes() {
  let n = 0;
  try { if (!('caches' in window)) return 0; for (const name of await caches.keys()) { const c = await caches.open(name); for (const req of await c.keys()) { const r = await c.match(req); if (r) { const len = +r.headers.get('content-length'); n += len || (await r.clone().blob()).size; } } } } catch (e) { }
  return n;
}
async function viewSettings() {
  let persisted = '—';
  try { if (navigator.storage && navigator.storage.persisted) persisted = (await navigator.storage.persisted()) ? '已开启' : '未开启（从主屏幕打开会更稳）'; } catch (e) { }
  const [rec, app] = await Promise.all([recordBytes(), cacheBytes()]);
  const last = S.meta.lastBackup;
  const themes = THEMES.map(t => `<button class="theme ${S.meta.theme === t.k ? 'on' : ''}" data-key="${t.k}" data-theme="${t.k}" data-a="theme" data-v="${t.k}" aria-pressed="${S.meta.theme === t.k}"><span class="thy">${yu('happy', 50)}</span><span style="flex:1"><b class="xw" style="font-size:18px;font-weight:400">${t.n}</b><br><span class="small muted">${t.d}</span><span class="sw5">${[1, 2, 3, 4, 5].map(i => `<i style="background:var(--a${i})"></i>`).join('')}</span></span>${S.meta.theme === t.k ? ic('check', 22, 2.6) : ''}</button>`).join('');
  const btns = S.meta.btns.map((k, i) => { const hid = S.meta.hide.includes(k); return `<div class="brow ${hid ? 'hid' : ''}">${stk(BTN[k][1], 30)}<span>${BTN[k][0]}</span><button class="ib sm" data-a="bup" data-i="${i}" ${i ? '' : 'disabled'} aria-label="往上">${ic('up', 16)}</button><button class="ib sm" data-a="bdown" data-i="${i}" ${i < S.meta.btns.length - 1 ? '' : 'disabled'} aria-label="往下">${ic('down', 16)}</button><button class="ib sm" data-a="bhide" data-k="${k}" aria-label="${hid ? '显示' : '隐藏'}">${ic(hid ? 'eyeoff' : 'eye', 16)}</button></div>`; }).join('');
  return `${bar('设置', '', '#/')}<div class="wrap">
<div class="h2">主题色</div><div class="themes">${themes}</div>
<div class="h2">当日页按钮</div><div class="card">${btns}<p class="muted small">排顺序；不用的可以隐藏，资料还在，随时能打开。</p></div>
<div class="h2">备份与恢复</div>
<div class="card"><p class="small" style="margin:0 0 4px">记录只存在这台手机里。</p><p class="muted small" style="margin:0">${last ? `上次备份：${N(Math.floor((Date.now() - last) / 864e5))} 天前` : '还没有备份过'}</p>
<div class="bkbtns">${S.backup ? `<button class="btn block" data-a="export">${ic('download')}存到「文件」（${MB(S.backup.blob.size)}）</button>` : `<button class="btn block" data-a="prepbackup">${ic('download')}备份（含照片）</button>`}<label class="btn ghost block">${ic('upload')}从备份恢复<input type="file" accept=".json,application/json" id="f-restore" hidden></label></div></div>
<div class="h2">空间</div>
<div class="card"><div class="kv"><span>我的记录和照片</span><span>${N(MB(rec))}</span></div><div class="kv"><span>App 和字体</span><span>${N(MB(app))}</span></div><div class="kv"><span>月本</span><span>${N(S.books.length)} 本</span></div><div class="kv"><span>长期保存</span><span class="small">${persisted}</span></div></div>
<button class="btn ghost block" style="margin-top:12px" data-a="arm" data-do="clearcache">${ic('trash', 18)}清除缓存</button>
<p class="muted small">只清掉 App 文件和字体的缓存，下次联网打开会重新下载。<b>你的记录和照片不会动。</b></p>
<p class="muted small" style="text-align:center;margin:20px 0">有余 · 版本 ${N(VERSION)}${db.usingFallback ? ' · 简易存储模式' : ''}</p></div>`;
}
async function clearCache() {
  const app = await cacheBytes();
  try { if ('caches' in window) for (const k of await caches.keys()) await caches.delete(k); } catch (e) { }
  S.backup = null; toast(`清掉了 ${MB(app)}`); render();
}
async function buildBackup() {
  const all = await db.all();
  for (const [k, v] of Object.entries(all)) if (String(k).startsWith('img:') && v && v.buf) all[k] = await blobToDataURL(new Blob([v.buf], { type: v.type }));
  const payload = { app: 'youyu', v: SCHEMA, exported: new Date().toISOString(), data: all };
  S.backup = { name: `youyu-v4-backup-${today()}.json`, blob: new Blob([JSON.stringify(payload)], { type: 'application/json' }) };
}
async function exportBackup() {
  if (!S.backup) await buildBackup();
  const { name, blob } = S.backup; let done = false;
  try { const file = new File([blob], name, { type: 'application/json' }); if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: '有余备份' }); done = true; } } catch (e) { if (e && e.name === 'AbortError') { toast('已取消'); return; } }
  if (!done) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }
  S.backup = null; S.meta.lastBackup = Date.now(); await saveMeta(); toast('备份好了'); render();
}
async function readRestore(file) {
  let o; try { o = JSON.parse(await file.text()); } catch (e) { toast('这个文件不是有余的备份'); return; }
  if (!o || o.app !== 'youyu' || !o.data) { toast('这个文件不是有余的备份'); return; }
  if ((o.v || 1) < SCHEMA) { toast('这是 v3 以前的备份，v4 没办法恢复'); return; }
  S.pendingRestore = o;
  openSheet('从备份恢复', `<div class="delwarn">${yu('surprise', 64)}<p>备份时间：${N(String(o.exported || '').slice(0, 10))}<br><b class="red">会用备份里的内容换掉现在全部的记录。</b><br>备份之后新记的东西会不见。</p></div><div class="acts"><button type="button" class="btn ghost" data-a="close">先不要</button><button type="button" class="btn danger" data-a="arm" data-do="restore">换掉并恢复</button></div>`);
}
async function doRestore() {
  const o = S.pendingRestore; if (!o) return;
  await db.clear(); const isz = {};
  for (const [k, v] of Object.entries(o.data)) {
    if (String(k).startsWith('img:') && typeof v === 'string') { const parts = dataURLtoParts(v); if (!parts) continue; isz[k] = parts.buf.byteLength; await db.set(k, db.usingFallback ? v : parts); }
    else if (k !== 'meta') await db.set(k, v);
  }
  await db.set('meta', { ...(o.data.meta || {}), schema: SCHEMA, isz });
  for (const u of Object.values(S.img)) if (u && u.startsWith('blob:')) URL.revokeObjectURL(u);
  Object.assign(S, { pendingRestore: null, days: {}, weeks: {}, years: {}, sp: {}, img: {} });
  await load(); await countSnail(); closeSheet(); toast('已经恢复'); go('#/');
}

/* =====================================================================
   画面路由
   ===================================================================== */
let renderSeq = 0;
async function render() {
  const tok = ++renderSeq;
  const { h, p } = parseRoute();
  const sameRoute = S.route === h;
  S.need = new Set(); ids.r = 0; idp = 'r';
  let html = '';
  try {
    if (!p.length) html = await viewShelf();
    else if (p[0] === 'new') html = viewNewMonth();
    else if (p[0] === 'm') html = await viewMonth(p[1], p[2] || 'cal');
    else if (p[0] === 'd') html = await viewDay(p[1]);
    else if (p[0] === 'y') html = await viewYear(+p[1]);
    else if (p[0] === 's') html = p[1] ? await viewSP(p[1]) : await viewSnail();
    else if (p[0] === 'jar') html = viewJar();
    else if (p[0] === 'set') html = await viewSettings();
    else { idp = 's'; go('#/'); return; }
  } catch (err) { console.error(err); html = `${bar('出了点问题', '', '#/')}<div class="wrap">${emptyNote('这一页出了点问题，回书架再试一次', 'cry')}<p class="muted small">${esc(err && err.message)}</p></div>`; }
  finally { idp = 's'; }
  if (tok !== renderSeq || !html) return;
  const app = $('#app');
  if (sameRoute) patch(app, html); else { app.innerHTML = html; window.scrollTo(0, 0); S.route = h; const on = app.querySelector('.tabs.mt button.on'); if (on) on.parentElement.scrollLeft = Math.max(0, on.offsetLeft - 60); }
  releaseImages();
}

/* =====================================================================
   按钮
   ===================================================================== */
const ctx = () => S.sheetCtx || {};
function keepVals() { const f = $('#sf'); const out = {}; if (!f) return out; for (const n of ctx().keep || []) { const el = f.elements[n]; if (el) out[n] = el.type === 'checkbox' ? el.checked : el.value; } return out; }
function restoreVals(v) { const f = $('#sf'); if (!f) return; for (const [n, x] of Object.entries(v)) { const el = f.elements[n]; if (!el) continue; if (el.type === 'checkbox') el.checked = x; else el.value = x; } }
function reSheet() { const c = ctx(); if (!c.body) return; const v = keepVals(); refreshSheet(c.body()); restoreVals(v); }
async function rmItem(list, id) { const i = list.findIndex(x => x.id === id); if (i >= 0) list.splice(i, 1); }
const ACT = {
  go: el => { S.cameFromApp = true; closeSheet(); go(el.dataset.to); },
  back: () => back(),
  close: () => closeSheet(),
  scrim: (el, e) => { if (e.target === el) closeSheet(); },
  seen: async el => { S.meta.seen[el.dataset.k] = 1; await saveMeta(); render(); },
  welcomed: () => { S.ui.welcomed = 1; render(); },
  update: () => { if (S.swReg && S.swReg.waiting) S.swReg.waiting.postMessage('skip'); else location.reload(); },
  addbook: () => addBookSheet(),
  newsnail: () => newSnail(),
  today: () => todayGo(),
  todaynew: async () => { const ym = nowYM(); const prev = prevBook(ym); await openMonth(ym, 'm' + ymM(ym), { pages: true, hab: (prev.habits || []).map(h => h.id) }); toast(`${ymM(ym)} 月本开好啦`); go('#/d/' + today()); },
  yeargoal: el => yearGoalSheet(el.dataset.y ? +el.dataset.y : curYear()),
  ygdone: async el => { const c = ctx(); const yg = S.years[c.y]; const g = yg.goals.find(x => x.id === el.dataset.id); if (g) g.done = !g.done; await saveYear(c.y); refreshSheet(c.body()); render(); },
  ygdel: async el => { const c = ctx(); const yg = S.years[c.y]; yg.goals = yg.goals.filter(x => x.id !== el.dataset.id); await saveYear(c.y); refreshSheet(c.body()); render(); },
  // 开新月本
  nmy: el => { S.newm.y += +el.dataset.v; render(); },
  nmpick: el => { S.newm.ym = el.dataset.v; S.newm.cover = null; render(); },
  nmcov: el => { S.newm.cover = el.dataset.v; render(); },
  nmother: () => otherCoverSheet(k => { S.newm.cover = k; closeSheet(); render(); }),
  covpick: el => ctx().covpick && ctx().covpick(el.dataset.v),
  nmopen: () => { const st = S.newm; if (!st || !st.ym) return; const ym = st.ym, cov = st.cover || 'm' + ymM(ym); reuseSheet(ym, cov, () => { toast(`${ymM(ym)} 月本开好啦`); go('#/m/' + ym); }); },
  // 月本
  monthmenu: el => monthMenu(el.dataset.ym),
  chcover: el => { const ym = el.dataset.ym; otherCoverSheet(async k => { bookOf(ym).cover = k; await saveBooks(); closeSheet(); render(); }); },
  delmonth: el => deleteMonthSheet(el.dataset.ym),
  addpage: el => addPageSheet(el.dataset.ym),
  addpg: async el => { const b = bookOf(el.dataset.ym); if (!b.pages.includes(el.dataset.k)) b.pages.push(el.dataset.k); await saveBooks(); addPageSheet(b.ym); render(); },
  rmpage: async el => { const b = bookOf(el.dataset.ym); b.pages = b.pages.filter(x => x !== el.dataset.k); await saveBooks(); addPageSheet(b.ym); render(); },
  pin: el => pinSheet(el.dataset.d),
  pindel: async el => { await editDay(el.dataset.d, x => { delete x.pin; }); closeSheet(); render(); },
  // 自由贴纸
  freeedit: el => { S.stkEdit = { scope: el.dataset.scope }; render(); },
  freedone: () => { S.stkEdit = null; render(); },
  freeadd: el => { const scope = el.dataset.scope; stickerDrawer(async k => { await freeAdd(scope, k); closeSheet(); render(); }); },
  drcat: el => refreshSheet(ctx().drbody(el.dataset.v)),
  drpick: el => ctx().drpick && ctx().drpick(el.dataset.k),
  freedel: async el => { const list = freeList(el.dataset.scope); list.splice(+el.dataset.i, 1); await saveBooks(); closeSheet(); render(); },
  // 当日页
  dbtn: el => dayBtn(el.dataset.k, el.dataset.d),
  mpick: el => { const st = ctx().st; const i = +el.dataset.i; const j = st.mood.indexOf(i); if (j >= 0) st.mood.splice(j, 1); else if (st.mood.length < 3) st.mood.push(i); else toast('最多 3 个'); refreshSheet(ctx().body()); },
  wpick: el => { const st = ctx().st; const i = +el.dataset.i; const j = st.wx.indexOf(i); if (j >= 0) st.wx.splice(j, 1); else if (st.wx.length < 3) st.wx.push(i); else toast('最多 3 个'); refreshSheet(ctx().body()); },
  sadd: el => { syncSheetInputs(); const c = ctx(); c.st.items.push({ k: el.dataset.k, n: c.k === 'drink' ? stkName(el.dataset.k) : '' }); refreshSheet(c.body()); },
  srm: el => { syncSheetInputs(); const c = ctx(); c.st.items.splice(+el.dataset.i, 1); refreshSheet(c.body()); },
  photodel: async el => { const d = el.dataset.d; const r = await getDay(d); const k = r.photo; await editDay(d, x => { delete x.photo; }); await dropImage(k); closeSheet(); render(); },
  wdel: async el => { await editDay(el.dataset.d, x => { delete x.w; }); closeSheet(); render(); },
  sleepdel: async el => { await editDay(el.dataset.d, x => { delete x.sleep; }); closeSheet(); render(); },
  donedel: async el => { await editDay(el.dataset.d, x => { delete x.done; }); closeSheet(); render(); },
  habtap: el => habTap(el.dataset.d, el.dataset.id),
  money: el => moneySheet(el.dataset.d, el.dataset.id),
  moneynew: el => moneySheet(el.dataset.d, null),
  moneydel: el => moneyDelete(el.dataset.d, el.dataset.id),
  mcat: el => { ctx().st.c = el.dataset.v; reSheet(); },
  segv: el => {
    const c = ctx(); const n = el.dataset.n, v = el.dataset.v;
    if (c.st && n === 'kind') { c.st.kind = v; c.st.c = v === 'in' ? (c.st.cur !== undefined ? '其他收入' : '工资') : '餐饮'; reSheet(); return; }
    if (c.st && n === 'freq') { c.st.freq = v; reSheet(); return; }
    const f = $('#sf'); if (f && f.elements[n]) f.elements[n].value = v;
    el.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === el));
  },
  // 加页
  wset: () => weightSet(),
  recoff: async el => { const r = S.recur.find(x => x.id === el.dataset.id); if (r) { r.off = !r.off; if (!r.off) r.last = nowYM(); } await saveRecur(); render(); },
  habedit: el => habitForm(el.dataset.ym, el.dataset.id),
  habk: el => { ctx().st.k = el.dataset.v; reSheet(); },
  habn: el => { ctx().st.n = +el.dataset.v; reSheet(); },
  mgdone: async el => { const b = bookOf(el.dataset.ym); const g = b.goals.find(x => x.id === el.dataset.id); if (g) g.done = !g.done; await saveBooks(); render(); },
  mgdel: async el => { const b = bookOf(el.dataset.ym); await rmItem(b.goals, el.dataset.id); await saveBooks(); render(); },
  favnew: el => favForm(el.dataset.ym),
  mfdel: async el => { const b = bookOf(el.dataset.ym); await rmItem(b.favs, el.dataset.id); await saveBooks(); render(); },
  wkdone: async el => { const w = await getWeek(el.dataset.w); const it = w.items.find(x => x.id === el.dataset.id); if (it) it.done = !it.done; await saveWeek(el.dataset.w); render(); },
  wkdel: async el => { const w = await getWeek(el.dataset.w); await rmItem(w.items, el.dataset.id); await saveWeek(el.dataset.w); render(); },
  gallist: el => galList(el.dataset.ym, el.dataset.key, el.dataset.k),
  // 慢慢本
  snailmenu: () => openSheet('慢慢本', `<div class="menu"><button type="button" class="del" data-a="delsnail">${ic('trash')}删除整本慢慢本</button></div><p class="muted small">要删某一页，进到那一页按右上角 ⋯。</p>`),
  delsnail: () => openSheet('删除整本慢慢本？', `<div class="delwarn">${yu('surprise', 64)}<p>里面的 ${S.snail.pages.length} 页全部删掉，<b class="red">没有撤销</b>。月本不受影响。</p></div><div class="acts"><button type="button" class="btn ghost" data-a="close">先不要</button><button type="button" class="btn danger" data-a="arm" data-do="delsnail">删除</button></div>`),
  spadd: () => spAddSheet(),
  spnew: el => spNew(el.dataset.t),
  spmenu: el => { const p = S.snail.pages.find(x => x.id === el.dataset.id); const n = (S.sp[p.id].items || []).length; openSheet('这一页', `<div class="menu">${p.type === 'exp' ? `<button type="button" data-a="expedit" data-id="${p.id}">${ic('pen')}编辑这一页<small>名字、日期、货币、汇率</small></button>` : ''}${p.type === 'list' ? `<button type="button" data-a="listren" data-id="${p.id}">${ic('pen')}改名字</button>` : ''}<button type="button" class="del" data-a="spdelask" data-id="${p.id}">${ic('trash')}删除这一页</button></div>`); },
  spdelask: el => { const p = S.snail.pages.find(x => x.id === el.dataset.id); const n = (S.sp[p.id].items || []).length; openSheet('删除这一页？', `<div class="delwarn">${yu('surprise', 64)}<p>会删掉这一页${n ? `的 <b>${n} 笔</b>` : ''}，<b class="red">没有撤销</b>。${p.type === 'exp' ? '月本和当日页不受影响。' : ''}</p></div><div class="acts"><button type="button" class="btn ghost" data-a="close">先不要</button><button type="button" class="btn danger" data-a="arm" data-do="spdel" data-id="${p.id}">删除</button></div>`); },
  listren: el => { const p = S.snail.pages.find(x => x.id === el.dataset.id); openSheet('改名字', `${fIn('name', '清单名字', p.name, 'maxlength="14" required')}${acts()}`, async f => { const v = String(f.get('name') || '').trim(); if (!v) return false; p.name = v; await saveSnail(); }); },
  rmedit: el => rmForm(el.dataset.id, el.dataset.i),
  rmdel: async el => { const d = S.sp[el.dataset.id]; await rmItem(d.items, el.dataset.i); await saveSP(el.dataset.id); render(); },
  cldone: async el => { const d = S.sp[el.dataset.id]; const it = d.items.find(x => x.id === el.dataset.i); if (it) it.done = !it.done; await saveSP(el.dataset.id); render(); },
  cldel: async el => { const d = S.sp[el.dataset.id]; await rmItem(d.items, el.dataset.i); await saveSP(el.dataset.id); render(); },
  s30: async el => { const d = S.sp[el.dataset.id]; d.cells ||= {}; const i = +el.dataset.i; if (d.cells[i]) delete d.cells[i]; else d.cells[i] = i; await saveSP(el.dataset.id); render(); },
  bdedit: el => bdForm(el.dataset.id, el.dataset.i),
  bddel: async el => { const d = S.sp[el.dataset.id]; await rmItem(d.items, el.dataset.i); await saveSP(el.dataset.id); render(); },
  expedit: el => expNewSheet(el.dataset.id),
  curoff: el => { const st = ctx().st; st.curs = st.curs.filter(c => c !== el.dataset.v); reSheet(); },
  curpick: () => { const c = ctx(); S.curBack = { pid: c.pid, vals: keepVals() }; curPickSheet(c.st); },
  curtog: el => { const st = ctx().st; const c = el.dataset.v; if (st.curs.includes(c)) st.curs = st.curs.filter(x => x !== c); else st.curs.push(c); refreshSheet(ctx().body()); },
  curdone: () => {
    const own = ($('#sf').elements.own || {}).value; const st = ctx().st;
    if (own && own.trim() && !st.curs.includes(own.trim())) st.curs.push(own.trim());
    const bk = S.curBack || {}; S.curBack = null;
    expNewSheet(bk.pid, st, bk.vals);
  },
  expadd: el => expAddSheet(el.dataset.id, el.dataset.i),
  expdel: async el => { const d = S.sp[el.dataset.id]; await rmItem(d.items, el.dataset.i); await saveSP(el.dataset.id); closeSheet(); render(); },
  excur: el => { ctx().st.cur = el.dataset.v; reSheet(); },
  exnodate: () => { const v = keepVals(); ctx().st.date = ''; v.date = ''; refreshSheet(ctx().body()); restoreVals(v); },
  // 收集瓶、设置
  catview: el => catView(el.dataset.v),
  theme: async el => { S.meta.theme = el.dataset.v; applyTheme(); await saveMeta(); render(); },
  bup: async el => { const i = +el.dataset.i; const a = S.meta.btns; [a[i - 1], a[i]] = [a[i], a[i - 1]]; await saveMeta(); render(); },
  bdown: async el => { const i = +el.dataset.i; const a = S.meta.btns; [a[i + 1], a[i]] = [a[i], a[i + 1]]; await saveMeta(); render(); },
  bhide: async el => { const k = el.dataset.k; S.meta.hide = S.meta.hide.includes(k) ? S.meta.hide.filter(x => x !== k) : [...S.meta.hide, k]; await saveMeta(); render(); },
  prepbackup: async el => { el.disabled = true; el.textContent = '正在准备…'; try { await buildBackup(); } catch (e) { toast('准备备份失败，再试一次'); } render(); },
  export: () => exportBackup(),
  arm: async el => {
    if (!el.classList.contains('arm')) { el.classList.add('arm'); el.dataset.old = el.innerHTML; el.textContent = '再点一次确认'; setTimeout(() => { if (el.isConnected) { el.classList.remove('arm'); el.innerHTML = el.dataset.old; } }, 3500); return; }
    const what = el.dataset.do;
    if (what === 'delmonth') return deleteMonth(el.dataset.ym);
    if (what === 'restore') return doRestore();
    if (what === 'clearcache') return clearCache();
    if (what === 'habdel') { const b = bookOf(el.dataset.ym); b.habits = b.habits.filter(h => h.id !== el.dataset.id); await saveBooks(); closeSheet(); render(); return; }
    if (what === 'spdel') { const id = el.dataset.id; S.snail.pages = S.snail.pages.filter(p => p.id !== id); await saveSnail(); await db.del('sp:' + id); delete S.sp[id]; await countSnail(); closeSheet(); toast('删掉了'); go('#/s'); return; }
    if (what === 'delsnail') { for (const p of S.snail.pages) await db.del('sp:' + p.id); S.snail = null; S.sp = {}; await db.del('snail'); await countSnail(); closeSheet(); toast('删掉了'); go('#/'); }
  },
};
// 输入框按完成就存（目标、周计划、清单）
const SAVERS = {
  mgoal: async el => { const v = el.value.trim(); if (!v) return; const b = bookOf(el.dataset.ym); (b.goals ||= []).push({ id: newId(), t: v, done: false }); el.value = ''; await saveBooks(); render(); },
  wkadd: async el => { const v = el.value.trim(); if (!v) return; const w = await getWeek(el.dataset.w); w.items.push({ id: newId(), t: v, done: false }); el.value = ''; await saveWeek(el.dataset.w); render(); },
  cladd: async el => { const v = el.value.trim(); if (!v) return; const d = S.sp[el.dataset.id]; (d.items ||= []).push({ id: newId(), t: v, done: false }); el.value = ''; await saveSP(el.dataset.id); render(); },
};

document.addEventListener('click', e => {
  if (!e.target.closest('.swr.open .swdel')) document.querySelectorAll('.swr.open').forEach(x => { if (!x.contains(e.target)) x.classList.remove('open'); });
  if (SW.swiped) { SW.swiped = false; e.preventDefault(); return; }
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const fn = ACT[el.dataset.a]; if (!fn) return;
  if (el.tagName === 'BUTTON' && el.type !== 'submit') e.preventDefault();
  Promise.resolve(fn(el, e)).catch(err => { console.error(err); toast('出了点问题，再试一次'); });
});
document.addEventListener('submit', async e => {
  e.preventDefault();
  if (e.target.id !== 'sf') return;
  const fn = S.sheetSubmit;
  if (!fn) return;
  try { const r = await fn(new FormData(e.target)); if (r !== false) { closeSheet(); render(); } } catch (err) { console.error(err); toast('出了点问题，再试一次'); }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.type !== 'file') { if (t.dataset && t.dataset.save && SAVERS[t.dataset.save]) await SAVERS[t.dataset.save](t); return; }
  try {
    if (t.id === 'f-restore' && t.files[0]) await readRestore(t.files[0]);
    if (t.dataset.dphoto && t.files[0]) {
      const d = t.dataset.dphoto; const key = await putImage(await compressImage(t.files[0], 1080));
      const r = await getDay(d); const old = r.photo;
      await editDay(d, x => { x.photo = key; }); if (old) await dropImage(old);
      closeSheet(); toast('照片放好了'); render();
    }
  } catch (err) { toast(err.message || '出了点问题，再试一次'); }
  t.value = '';
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && sheetOpen()) closeSheet();
  if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('addin') && !e.isComposing && !e.target.closest('#sf')) { e.preventDefault(); e.target.blur(); }
});
// 往左滑出现删除
const SW = { x: 0, y: 0, el: null, swiped: false };
document.addEventListener('touchstart', e => { const r = e.target.closest('.swr'); SW.el = r; if (r) { SW.x = e.touches[0].clientX; SW.y = e.touches[0].clientY; } }, { passive: true });
document.addEventListener('touchmove', e => {
  if (!SW.el) return; const dx = e.touches[0].clientX - SW.x, dy = e.touches[0].clientY - SW.y;
  if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy) * 1.5) { SW.el.classList.toggle('open', dx < 0); SW.swiped = true; SW.el = null; }
}, { passive: true });
document.addEventListener('touchend', () => { SW.el = null; setTimeout(() => { SW.swiped = false; }, 350); }, { passive: true });
window.addEventListener('hashchange', () => { closeSheet(); if (!/^#\/new/.test(location.hash)) S.newm = null; S.stkEdit = null; render(); });

/* =====================================================================
   更新：有新版本时，书架最上面提示，点一下就换
   ===================================================================== */
function setupSW() {
  if (!('serviceWorker' in navigator)) return;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloading) return; reloading = true; location.reload(); });
  navigator.serviceWorker.register('sw.js').then(reg => {
    S.swReg = reg;
    const mark = () => { if (reg.waiting && navigator.serviceWorker.controller) { S.updateReady = true; if (!parseRoute().p.length) render(); } };
    mark();
    reg.addEventListener('updatefound', () => { const w = reg.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') mark(); }); });
  }).catch(() => { });
}

/* =====================================================================
   开始
   ===================================================================== */
(async function boot() {
  const st = document.createElement('style'); st.textContent = ART.cut; document.head.appendChild(st);
  try { await load(); await countSnail(); await runRecur(); }
  catch (err) { console.error(err); $('#app').innerHTML = '<p style="padding:40px 20px;text-align:center">打不开资料，请重新打开一次。</p>'; return; }
  await render();
  setupSW();
})();
