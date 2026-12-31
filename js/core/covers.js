/* Capas e PDFs dos livros no IndexedDB.
   Bancos atuais: "soul" (capas) e "soul-files" (PDFs). Bancos antigos "lifeos" e "lifeos-files" continuam sendo LIDOS (nada é copiado nem apagado
   por conta do novo nome); gravações vão só para os novos; "apagar" remove dos dois para o item não reaparecer. Chave = id do livro. */
const coverUrls = {};
const coverStatus = { ok: true };
const DB = { cover: ["soul", "lifeos"], pdf: ["soul-files", "lifeos-files"] }, STORE = { cover: "covers", pdf: "pdfs" };
const idbOpen = (name, store) => new Promise((res, rej) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => r.result.createObjectStore(store); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function idbRun(name, store, mode, fn) {
  const db = await idbOpen(name, store);
  try { return await new Promise((res, rej) => { const t = db.transaction(store, mode); const out = fn(t.objectStore(store)); t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); }
  finally { db.close(); }
}
async function idbEach(name, store, fn) { // percorre tudo; devolve false se não conseguiu abrir
  let db; try { db = await idbOpen(name, store); } catch { return false; }
  await new Promise(res => { try { const rq = db.transaction(store).objectStore(store).openCursor(); rq.onsuccess = () => { const c = rq.result; if (c) { fn(c.key, c.value); c.continue(); } else res(); }; rq.onerror = () => res(); } catch { res(); } });
  db.close(); return true;
}
const idbDelBoth = (kind, id) => Promise.all(DB[kind].map(n => idbRun(n, STORE[kind], "readwrite", s => s.delete(id)).catch(() => {})));

/* Fila de arquivos para a nuvem (lida por sync.js): "up" = precisa enviar, "del" = precisa apagar lá. Só guarda ids, nunca o arquivo. */
function cvQueue(kind, id) {
  try {
    const q = JSON.parse(localStorage.getItem("soul.cvq")) || { up: [], del: [] }, a = kind === "up" ? "up" : "del", b = a === "up" ? "del" : "up";
    q[b] = (q[b] || []).filter(x => x !== id); q[a] = q[a] || []; if (!q[a].includes(id)) q[a].push(id);
    localStorage.setItem("soul.cvq", JSON.stringify(q)); window.dispatchEvent(new Event("soul-files"));
  } catch {}
}
async function coverSave(id, blob, quiet = false) {
  if (coverUrls[id]) URL.revokeObjectURL(coverUrls[id]);
  coverUrls[id] = URL.createObjectURL(blob);
  try { await idbRun(DB.cover[0], "covers", "readwrite", s => s.put(blob, id)); coverStatus.ok = true; if (!quiet) cvQueue("up", id); return true; } catch { coverStatus.ok = false; return false; } // quem chama avisa o usuário
}
async function coverDelete(id, quiet = false) {
  if (coverUrls[id]) URL.revokeObjectURL(coverUrls[id]); delete coverUrls[id];
  await idbDelBoth("cover", id); if (!quiet) cvQueue("del", id);
}
async function coverLoad() {
  await idbEach(DB.cover[1], "covers", (k, v) => { coverUrls[k] = URL.createObjectURL(v); });
  const ok = await idbEach(DB.cover[0], "covers", (k, v) => { if (coverUrls[k]) URL.revokeObjectURL(coverUrls[k]); coverUrls[k] = URL.createObjectURL(v); });
  if (!ok) coverStatus.ok = false;
}
async function coverCounts() { let n = 0, o = 0; await idbEach(DB.cover[0], "covers", () => { n++; }); await idbEach(DB.cover[1], "covers", () => { o++; }); return { n, o }; }
async function coverAll() { // para backup: antigas + novas (as novas vencem)
  const out = {}; for (const n of [DB.cover[1], DB.cover[0]]) await idbEach(n, "covers", (k, v) => { out[k] = v; }); return out;
}

/* PDFs: ficam só neste navegador e NÃO entram no backup (arquivos grandes). */
async function pdfSave(id, blob) { try { await idbRun(DB.pdf[0], "pdfs", "readwrite", s => s.put(blob, id)); try { navigator.storage?.persist?.(); } catch {} return true; } catch { return false; } }
async function pdfGet(id) {
  for (const n of DB.pdf) { try { const r = (await idbRun(n, "pdfs", "readonly", s => s.get(id))).result; if (r) return r; } catch {} }
  return null;
}
async function pdfDelete(id) { await idbDelBoth("pdf", id); }
