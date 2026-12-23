// Minimal IndexedDB key/value store for uploaded images (demo mode).
const DB = 'sk-images', STORE = 'kv';
let dbp: Promise<IDBDatabase> | null = null;
function open() {
  if (!dbp) dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  return dbp;
}
export async function idbPut(key: string, val: string) {
  const db = await open();
  await new Promise<void>((res, rej) => { const t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).put(val, key); t.oncomplete = () => res(); t.onerror = () => rej(t.error); });
}
export async function idbGet(key: string): Promise<string | undefined> {
  try {
    const db = await open();
    return await new Promise((res) => { const t = db.transaction(STORE, 'readonly'); const r = t.objectStore(STORE).get(key); r.onsuccess = () => res(r.result); r.onerror = () => res(undefined); });
  } catch { return undefined; }
}
