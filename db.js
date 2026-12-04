// 有余 v4 · 本机存储（资料库名字 youyu4，跟有途分开）：优先用 IndexedDB（空间大、稳定），不可用时退回 localStorage。
const DB_NAME = 'youyu4';
const STORE = 'kv';
let dbp = null;

function openDB() {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) { reject(new Error('no idb')); return; }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(STORE); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbp;
}

function tx(mode, fn) {
  return openDB().then(db => new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const store = t.objectStore(STORE);
    let out;
    Promise.resolve(fn(store)).then(r => { out = r; });
    t.oncomplete = () => resolve(out);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  }));
}

const reqP = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

const LS = 'youyu4:';
const fallback = {
  async get(k) { try { const v = localStorage.getItem(LS + k); return v == null ? undefined : JSON.parse(v); } catch (e) { return undefined; } },
  async set(k, v) { localStorage.setItem(LS + k, JSON.stringify(v)); },
  async del(k) { localStorage.removeItem(LS + k); },
  async keys() { return Object.keys(localStorage).filter(k => k.startsWith(LS)).map(k => k.slice(LS.length)); },
  async clear() { for (const k of await this.keys()) localStorage.removeItem(LS + k); },
};

let useFallback = false;

export const db = {
  async ready() {
    try { await openDB(); } catch (e) { useFallback = true; }
    return !useFallback;
  },
  async get(k) {
    if (useFallback) return fallback.get(k);
    return tx('readonly', s => reqP(s.get(k)));
  },
  async set(k, v) {
    if (useFallback) return fallback.set(k, v);
    return tx('readwrite', s => { s.put(v, k); });
  },
  async del(k) {
    if (useFallback) return fallback.del(k);
    return tx('readwrite', s => { s.delete(k); });
  },
  async keys() {
    if (useFallback) return fallback.keys();
    return tx('readonly', s => reqP(s.getAllKeys()));
  },
  async all() {
    const out = {};
    for (const k of await this.keys()) out[k] = await this.get(k);
    return out;
  },
  async clear() {
    if (useFallback) return fallback.clear();
    return tx('readwrite', s => { s.clear(); });
  },
  get usingFallback() { return useFallback; },
  // 换成 v4 时清掉 v3 的旧资料（v3 用的是 youyu 这个名字；有途用的是别的名字，不会动到）
  async dropOld() {
    try { if ('indexedDB' in window) indexedDB.deleteDatabase('youyu'); } catch (e) { }
    try { Object.keys(localStorage).filter(k => k.startsWith('youyu:')).forEach(k => localStorage.removeItem(k)); } catch (e) { }
  },
};
