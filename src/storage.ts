import type { Lesson } from "./model";
const db = new Promise<IDBDatabase>((resolve, reject) => {
  const req = indexedDB.open("classcue-lessons", 1);
  req.onupgradeneeded = () => {
    req.result.createObjectStore("lessons", { keyPath: "id" });
    req.result.createObjectStore("audio");
  };
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});
export async function save(l: Lesson, id?: string, blob?: Blob) {
  const tx = (await db).transaction(["lessons", "audio"], "readwrite");
  tx.objectStore("lessons").put(l);
  if (id && blob) tx.objectStore("audio").put(blob, l.id + "/" + id);
  return finished(tx);
}
const finished = (tx: IDBTransaction) =>
  new Promise<void>((res, rej) => {
    tx.oncomplete = () => res();
    tx.onabort = () => rej(tx.error);
    tx.onerror = () => rej(tx.error);
  });
async function read<T>(store: string, key?: string) {
  const tx = (await db).transaction(store);
  const obj = tx.objectStore(store);
  const req = key ? obj.get(key) : obj.getAll();
  return new Promise<T>((res, rej) => {
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}
export const lessons = () => read<Lesson[]>("lessons");
export const audio = (l: Lesson, id: string) =>
  read<Blob | undefined>("audio", l.id + "/" + id);
export async function remove(l: Lesson) {
  const tx = (await db).transaction(["lessons", "audio"], "readwrite");
  tx.objectStore("lessons").delete(l.id);
  tx.objectStore("audio").delete(
    IDBKeyRange.bound(l.id + "/", l.id + "/\uffff"),
  );
  await finished(tx);
}
export async function discard(l: Lesson, id: string) {
  const tx = (await db).transaction("audio", "readwrite");
  tx.objectStore("audio").delete(l.id + "/" + id);
  await finished(tx);
}
