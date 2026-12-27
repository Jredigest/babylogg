/* Babylogg local database: IndexedDB-backed Firestore-compatible subset. */
(() => {
  'use strict';
  const DB_NAME = 'babylogg-local', DB_VERSION = 1, STORE = 'records';
  let opening;
  const open = () => opening ||= new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('IndexedDB støttes ikke i denne nettleseren.'));
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => { const db = req.result; if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'path' }); };
    req.onsuccess = () => { const db = req.result; db.onclose = () => { opening = undefined; }; db.onversionchange = () => { opening = undefined; db.close(); }; resolve(db); }; req.onerror = () => reject(req.error);
  });
  /* telefonen kan stenge lageret mens appen ligger i bakgrunnen: åpne det igjen, og prøv én gang til */
  const again = async job => { try { return await job(await open()); } catch { opening = undefined; return job(await open()); } };
  const listeners = new Set();
  const read = ask => again(db => new Promise((resolve, reject) => { const r = ask(db.transaction(STORE).objectStore(STORE)); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); }));
  /* bare samlingen det gjelder, og én lesing for alle som spør samtidig, så en stor logg ikke gjør appen treg. En lesing som begynte før en lagring, brukes ikke om igjen */
  let lagringer = 0; const paaVei = new Map();
  const all = prefix => { const k = lagringer + ' ' + prefix; let p = paaVei.get(k); if (!p) { p = read(s => s.getAll(IDBKeyRange.bound(prefix, prefix + '\uffff'))).then(r => r || []); paaVei.set(k, p); const slipp = () => paaVei.delete(k); p.then(slipp, slipp); } return p; };
  const one = path => read(s => s.get(path));
  let spurt;      // be telefonen om å ta vare på loggen, også når det er lite plass
  const write = async (path, value) => { if (!spurt) { spurt = true; navigator.storage?.persist?.().catch(() => {}); } await again(db => new Promise((resolve, reject) => { const tx = db.transaction(STORE, 'readwrite'); if (value == null) tx.objectStore(STORE).delete(path); else tx.objectStore(STORE).put({ path, data: value }); tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error); })); notify(path); };
  const notify = path => { lagringer++; for (const l of [...listeners]) if (l.about(path)) queueMicrotask(() => l.run().catch(console.error)); };
  const docSnap = (path, row) => ({ id: path.split('/').at(-1), exists: !!row, data: () => row ? { ...row.data } : undefined, metadata: { fromCache: false, hasPendingWrites: false } });
  class Query {
    constructor(collection, filters = [], sort = null, max = Infinity) { this.collection = collection; this.filters = filters; this.sort = sort; this.max = max; }
    where(field, op, value) { return new Query(this.collection, [...this.filters, [field, op, value]], this.sort, this.max); }
    orderBy(field, direction = 'asc') { return new Query(this.collection, this.filters, [field, direction], this.max); }
    limit(n) { return new Query(this.collection, this.filters, this.sort, Math.max(0, n)); }
    async get() {
      const prefix = this.collection + '/'; let rows = (await all(prefix)).filter(x => !x.path.slice(prefix.length).includes('/'));
      rows = rows.filter(x => this.filters.every(([f, op, v]) => { const a = x.data?.[f]; if (op === '>=') return a >= v; if (op === '>') return a > v; if (op === '<=') return a <= v; if (op === '<') return a < v; if (op === '==') return a === v; return false; }));
      if (this.sort) { const [f, d] = this.sort; rows.sort((a,b) => (a.data?.[f] < b.data?.[f] ? -1 : a.data?.[f] > b.data?.[f] ? 1 : 0) * (d === 'desc' ? -1 : 1)); }
      rows = rows.slice(0, this.max);
      return { docs: rows.map(x => ({ id: x.path.split('/').at(-1), data: () => ({ ...x.data }) })), metadata: { fromCache: false, hasPendingWrites: false } };
    }
    onSnapshot(next, error) { let active = true; const run = async () => { try { const snap = await this.get(); if (active) next(snap); } catch (e) { if (active) error?.(e); } }; const l = { run, about: p => p.startsWith(this.collection + '/') }; listeners.add(l); run(); return () => { active = false; listeners.delete(l); }; }
  }
  const api = {
    collection(name) { return new Query(name); },
    doc(path) {
      return {
        async get() { return docSnap(path, await one(path)); },
        async set(value) { await write(path, value); },
        async delete() { await write(path, null); },
        onSnapshot(next, error) { let active = true; const run = async () => { try { const row = await one(path); if (active) next(docSnap(path, row)); } catch (e) { if (active) error?.(e); } }; const l = { run, about: p => p === path }; listeners.add(l); run(); return () => { active = false; listeners.delete(l); }; }
      };
    }
  };
  window.BabyloggLocalDB = api;
  /* kopien som fil: delearket på telefonen («Arkiver i Filer»), ellers en vanlig nedlasting */
  window.BabyloggFil = { async save({ filename, data }) {
    const fil = new File([data], filename, { type: 'application/json' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [fil] })) {
      try { await navigator.share({ files: [fil] }); return { status: 'saved' }; } catch (e) { throw { code: e?.name === 'AbortError' ? 'declined' : 'ukjent' }; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(fil); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); return { status: 'saved' };
  } };
})();
