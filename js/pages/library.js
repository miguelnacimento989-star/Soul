/* Biblioteca + acompanhamento de leitura.
   Fonte única do progresso: livro.page. As sessões (readingLog) só registram QUANTAS páginas foram lidas e QUANDO;
   registrar uma sessão avança livro.page, e atualizar a página vira sessão (aumento) ou corrige o histórico (redução). */
let libAct = false, libCat = "Todas", beCover = null, beId = null, pgId = null, rlId = null, beOkFinish = false;
const Cover = b => `<div class="bc">${coverUrls[b.id] ? `<img src="${coverUrls[b.id]}" alt="Capa de ${esc(b.title)}">` : `<div class="ph"><span>${esc(b.title)}</span></div>`}</div>`;
const parsePages = (pv, tv) => {
  const p = pv.trim() === "" ? null : Number(pv), t = tv.trim() === "" ? null : Number(tv);
  if (p !== null && (!Number.isInteger(p) || p < 0)) return { error: "A página atual deve ser um número inteiro (0 ou mais)." };
  if (t !== null && (!Number.isInteger(t) || t < 1)) return { error: "O total deve ser um número inteiro maior que zero." };
  if (p !== null && t === null) return { error: "Informe o total de páginas." };
  if (p !== null && p > t) return { error: "A página atual não pode passar do total." };
  return { page: p, total: t };
};

const dragHint = `<span class="dh">${matchMedia("(hover:none)").matches ? "segure e arraste para ordenar" : "arraste para ordenar"}</span>`;
function renderLib() {
  const bs = state.library.books, cats = ["Todas", ...CATS_L], vis = b => libCat === "Todas" || b.cat === libCat;
  const by = s => bs.filter(b => b.status === s && vis(b));
  const reading = by("reading"), next = by("next"), done = by("done").sort((a, b) => (b.finished || "").localeCompare(a.finished || ""));
  const wkPages = pagesInWeek(weekStart(now()));
  const rc = b => { const has = b.page !== null && b.total > 0, p = has ? b.page / b.total * 100 : 0, feat = effFeatured()?.id === b.id;
    return `<article class="card rc" data-bid="${b.id}">${`<div class="bcw">${Cover(b)}</div>`}<div class="ri"><div><div class="rt">${esc(b.title)}</div><div class="meta">${esc(b.cat)}${b.author ? " · " + esc(b.author) : ""}</div></div>
      ${has ? `<div><div class="bar"><span style="width:${p}%"></span></div><div class="meta num" style="margin-top:6px">Pág. ${b.page} de ${b.total} · restam ${b.total - b.page} · ${fp(p)}%</div></div>` : `<div class="meta">Páginas ainda não preenchidas</div>`}
      <div class="ra"><button class="btn pr sm" data-a="logRead" data-id="${b.id}">Registrar leitura</button><button class="btn sm" data-a="openProgress" data-id="${b.id}">${has ? "Atualizar página" : "Informar páginas"}</button>
      <button class="x" data-a="bookFeat" data-id="${b.id}" aria-pressed="${feat}" aria-label="${feat ? "Em destaque na Visão Geral" : "Destacar na Visão Geral"}">${ic("star")}</button><button class="x" data-a="bookInfo" data-id="${b.id}" aria-label="Ver detalhes de ${esc(b.title)}" title="Detalhes">${ic("info")}</button></div></div></article>`; };
  const shelf = (l, kind) => l.length ? `<div class="shelf" ${kind === "next" ? 'data-drag="next"' : ""}>${l.map(b => `<div class="bk" data-bid="${b.id}"><button class="bkb" data-a="bookInfo" data-id="${b.id}" aria-label="Ver detalhes de ${esc(b.title)}">${Cover(b)}<div class="bt2">${esc(b.title)}</div></button>
      <div class="meta">${kind === "done" ? (b.finished ? "Concluído em " + fmtBR(b.finished) : "Concluído") : esc(b.cat)}</div>
      <div class="ra">${kind === "next" ? `<button class="btn sm" data-a="bookMove" data-id="${b.id}" data-to="reading">Começar</button>` : `<button class="btn sm" data-a="bookMove" data-id="${b.id}" data-to="reading">Reler</button><button class="btn sm gh" data-a="bookMove" data-id="${b.id}" data-to="next">À fila</button>`}<button class="x" data-a="bookInfo" data-id="${b.id}" aria-label="Ver detalhes de ${esc(b.title)}" title="Detalhes">${ic("info")}</button></div></div>`).join("")}</div>` : `<div class="empty"><span>Nenhum livro aqui.</span></div>`;
  $("p-biblioteca").innerHTML = `<div class="ltop"><div class="tabs" role="group" aria-label="Categorias">${cats.map(c => `<button class="tab" data-a="libCat" data-id="${esc(c)}" aria-pressed="${c === libCat}">${esc(c)}</button>`).join("")}</div><div class="lact"><button class="btn sm gh" data-a="libAct" aria-pressed="${libAct}">${ic("chart")}Atividade${wkPages ? ` · ${wkPages} pág.` : ""}</button><button class="btn pr sm" data-a="bookNew">${ic("plus")}Adicionar livro</button></div></div>
    ${libAct ? ReadingActivity() : ""}
    <section class="lsec"><h2 class="sh">Lendo atualmente <em>${reading.length}</em>${reading.length > 1 ? dragHint : ""}</h2>${reading.length ? `<div class="lgrid" data-drag="reading">${reading.map(rc).join("")}</div>` : `<div class="empty"><span>Nenhum livro em leitura${libCat === "Todas" ? "" : " nesta categoria"}.</span></div>`}</section>
    <section class="lsec"><h2 class="sh">Próximas leituras <em>${next.length}</em>${next.length > 1 ? dragHint : ""}</h2>${shelf(next, "next")}</section>
    <section class="lsec"><h2 class="sh">Concluídos <em>${done.length}</em></h2>${shelf(done, "done")}</section>`;
}
function weeklyPages(n = 8) { const cur = weekStart(now()); return Array.from({ length: n }, (_, i) => { const ws = addDays(cur, -7 * (n - 1 - i)); return { ws, v: pagesInWeek(ws) }; }); }
function ReadingActivity() {
  const log = state.readingLog;
  if (!log.length) return `<section class="card ract"><h2>Atividade de leitura</h2><div class="empty"><b>Nenhuma sessão registrada ainda</b><span>Use “Registrar leitura” para anotar quantas páginas você leu. O progresso do livro é atualizado junto.</span></div></section>`;
  const wk = weeklyPages(), max = Math.max(...wk.map(x => x.v), 1), cur = weekStart(now()), recent = [...log].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 5);
  return `<section class="card ract"><h2>Atividade de leitura</h2><div class="ra-g"><div class="ra-n"><b class="num">${pagesInWeek(cur)}</b><span class="muted">páginas nesta semana</span></div>
    <div class="mbars" role="img" aria-label="Páginas lidas por semana nas últimas 8 semanas">${wk.map((x, i) => `<div class="mb ${i === wk.length - 1 ? "cur" : ""}" title="${weekRange(x.ws)}: ${x.v} páginas"><span class="mv num">${x.v || ""}</span><i style="height:${Math.max(x.v ? 6 : 2, x.v / max * 100)}%"></i><span class="ml">${x.ws.getDate()}/${x.ws.getMonth() + 1}</span></div>`).join("")}</div>
    <ul class="slog">${recent.map(e => { const b = getB(e.bookId); return `<li><span class="num muted">${fmtBR(e.date).slice(0, 5)}</span><span class="sn">${esc(b?.title || "Livro removido")}</span><b class="num">${e.pages} pág.</b></li>`; }).join("")}</ul></div></section>`;
}
actions.libAct = () => { libAct = !libAct; renderLib(); };
actions.libCat = el => { libCat = el.dataset.id; renderLib(); };
actions.bookFeat = el => { commit(s => { s.library.featured = s.library.featured === el.dataset.id ? null : el.dataset.id; }); };
actions.bookMove = el => { const id = el.dataset.id, to = el.dataset.to; if (to === "done") { askFinish(id); return; } moveBook(id, to); toast(to === "done" ? "Livro concluído" : to === "reading" ? "Movido para Lendo atualmente" : "Movido para Próximas leituras"); };

/* ---- Registrar sessão de leitura ---- */
actions.logRead = el => {
  const b = getB(el.dataset.id); if (!b) return; rlId = b.id;
  openModal(mh("Registrar leitura", b.title) +
    `<label class="lb">Páginas lidas nesta sessão<input class="inp num" id="rl-p" type="number" inputmode="numeric" min="1" step="1" placeholder="Ex.: 15" autofocus></label>
     <label class="lb">Data<input class="inp" id="rl-d" type="date" value="${todayIso()}" max="${todayIso()}"></label>
     <div class="bi hint num" id="rl-pv"></div><div class="err" id="rl-e" role="alert"></div>
     <div class="acts"><button class="btn gh" data-a="close">Cancelar</button><button class="btn pr" data-a="rlSave">Salvar</button></div>`);
  rlPreview();
};
function rlPreview() {
  const b = getB(rlId), n = parseInt($("rl-p").value, 10), cur = b.page || 0; if (!n || n < 1) { $("rl-pv").textContent = b.page !== null ? `Você está na página ${cur}${b.total ? ` de ${b.total}` : ""}.` : "Este livro ainda não tem página registrada."; return; }
  const to = b.total ? Math.min(b.total, cur + n) : cur + n; $("rl-pv").textContent = `Página ${cur} → ${to}${b.total ? ` de ${b.total} (${fp(to / b.total * 100)}%)` : ""}${b.total && to >= b.total ? " · última página" : ""}`;
}
document.addEventListener("input", e => { if (e.target.id === "rl-p") rlPreview(); });
actions.rlSave = () => {
  const n = Number($("rl-p").value), d = $("rl-d").value || todayIso(); if (!Number.isInteger(n) || n < 1) { $("rl-e").textContent = "Informe um número inteiro de páginas (1 ou mais)."; return; }
  if (d > todayIso()) { $("rl-e").textContent = "A data não pode ser futura."; return; }
  const res = logPages(rlId, n, d); if (!res.ok) { $("rl-e").textContent = res.error || "Não foi possível registrar."; return; }
  closeModal(); if (res.finished) askFinish(rlId); else toast(`${res.added} ${res.added === 1 ? "página registrada" : "páginas registradas"}`);
};
addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "rl-p") { e.preventDefault(); actions.rlSave(); } });

/* ---- Atualizar página atual (aumento vira sessão de hoje) ---- */
actions.openProgress = el => {
  const b = getB(el.dataset.id); if (!b) return; pgId = b.id;
  openModal(mh("Atualizar leitura", b.title) +
    `<div class="two"><label class="lb">Página atual<input class="inp num" id="pg-p" inputmode="numeric" value="${b.page ?? ""}" autofocus></label><label class="lb">Total de páginas<input class="inp num" id="pg-t" inputmode="numeric" value="${b.total ?? ""}"></label></div>
     <div class="bi hint num" id="pg-pv"></div><div class="err" id="pg-e" role="alert"></div>
     <div class="hint">Avançar a página registra as páginas lidas hoje no histórico.</div>
     <div class="acts"><button class="btn gh" data-a="close">Cancelar</button><button class="btn pr" data-a="pgSave" id="pg-s">Salvar</button><button class="btn" data-a="pgDone" id="pg-d" hidden>Salvar e concluir</button></div>
     ${b.status === "done" ? "" : `<div class="acts"><button class="btn gh" data-a="pgFinish">${ic("check")}Marcar livro como concluído</button></div>`}`);
  pgPreview();
};
function pgPreview() {
  const r = parsePages($("pg-p").value, $("pg-t").value), b = getB(pgId), pv = $("pg-pv");
  $("pg-e").textContent = r.error || ""; $("pg-s").disabled = !!r.error; $("pg-d").hidden = !(r.page !== null && r.total && r.page === r.total);
  if (r.error || r.page === null) { pv.textContent = ""; return; }
  const gain = r.page - (b.page || 0); pv.textContent = `${fp(r.page / r.total * 100)}% · restam ${r.total - r.page} páginas${gain > 0 ? ` · +${gain} hoje` : gain < 0 ? " · correção do histórico" : ""}`;
}
document.addEventListener("input", e => { if (e.target.id === "pg-p" || e.target.id === "pg-t") pgPreview(); });
function pgSave(done) {
  const r = parsePages($("pg-p").value, $("pg-t").value); if (r.error) return;
  setBookPage(pgId, r.page, r.total); closeModal(); if (done) askFinish(pgId); else toast("Leitura atualizada");
}
actions.pgSave = () => pgSave(false); actions.pgDone = () => pgSave(true); actions.pgFinish = () => askFinish(pgId);
/* Concluir um livro sempre passa por uma confirmação (evita concluir sem querer). */
let finId = null;
function askFinish(id) {
  const b = getB(id); if (!b || b.status === "done") return; finId = id;
  openModal(mh("Concluir este livro?", b.title) + `<p class="hint" style="margin-top:8px">Confirma que você terminou de ler? Ele vai para Concluídos, com a data de hoje.</p>
    <div class="acts"><button class="btn gh" data-a="close">Ainda não</button><button class="btn pr" data-a="finYes">Sim, terminei</button></div>`);
}
actions.finYes = () => { moveBook(finId, "done"); closeModal(); toast("Livro concluído"); };
addEventListener("keydown", e => { if ((e.target.id === "pg-p" || e.target.id === "pg-t") && e.key === "Enter") { e.preventDefault(); if (!$("pg-s").disabled) pgSave(false); } });

/* ---- Adicionar / editar livro ---- */
actions.bookNew = () => openBookEdit(null);
actions.bookEdit = el => openBookEdit(el.dataset.id);
function openBookEdit(id) {
  const b = id ? getB(id) : null; beId = id; beOkFinish = false; beCover = { file: null, remove: false };
  openModal(mh(b ? "Editar livro" : "Adicionar livro", b ? b.title : "Novo na sua biblioteca") +
    `<div class="bkrow"><div class="bkcov" id="be-cov">${b ? Cover(b) : `<div class="bc"><div class="ph"><span>Capa</span></div></div>`}</div><div class="bkfile"><label class="lb" style="margin-top:0">Capa (imagem, até 8 MB)<input class="inp" id="be-f" type="file" accept="image/*" data-c="bookFile" style="padding:9px 12px;height:auto"></label><button class="btn sm gh" data-a="rmCover" id="be-rm" ${b && coverUrls[b.id] ? "" : "hidden"}>Remover capa</button>${b ? `<button class="btn sm" data-a="bookFind" data-id="${b.id}" style="margin-top:8px">${ic("spark")}Buscar capa e dados</button>` : ""}</div></div>
     <label class="lb">Título<input class="inp" id="be-t" maxlength="120" value="${esc(b?.title || "")}" autofocus></label>
     <label class="lb">Autor (opcional)<input class="inp" id="be-au" maxlength="120" value="${esc(b?.author || "")}"></label>
     <div class="two"><label class="lb">Categoria<select class="inp" id="be-c">${CATS_L.map(c => `<option ${c === (b?.cat || libCat) ? "selected" : ""}>${c}</option>`).join("")}</select></label><label class="lb">Status<select class="inp" id="be-s" data-c="beStatus">${[["reading", "Lendo"], ["next", "Próxima leitura"], ["done", "Concluído"]].map(([v, l]) => `<option value="${v}" ${v === (b?.status || "next") ? "selected" : ""}>${l}</option>`).join("")}</select></label></div>
     <div class="two"><label class="lb">Página atual<input class="inp num" id="be-p" inputmode="numeric" value="${b?.page ?? ""}"></label><label class="lb">Total de páginas<input class="inp num" id="be-n" inputmode="numeric" value="${b?.total ?? ""}"></label></div>
     <label class="lb" id="be-fd" ${(b?.status || "next") === "done" ? "" : "hidden"}>Data de conclusão<input class="inp" id="be-d" type="date" value="${b?.finished || ""}" max="${todayIso()}"></label>
     <label class="lb">Descrição (opcional)<textarea class="inp" id="be-x" maxlength="400" rows="2">${esc(b?.desc || "")}</textarea></label>
     <div class="hint">Aqui a página é um ajuste do cadastro; para registrar leitura, use “Registrar leitura”.</div><div class="err" id="be-e" role="alert"></div>
     <div class="acts" id="be-a"><button class="btn gh" data-a="close">Cancelar</button><button class="btn pr" data-a="beSave">Salvar</button></div>
     ${b ? `<div class="acts"><button class="btn dg gh" data-a="beDel">${ic("trash")}Excluir livro</button></div>` : ""}
     <div class="acts" id="be-c3" hidden><span class="muted" style="align-self:center;flex:2">Confirma que terminou de ler este livro?</span><button class="btn" data-a="beFinNo">Ainda não</button><button class="btn pr" data-a="beFinYes">Sim, terminei</button></div>
     <div class="acts" id="be-c2" hidden><span class="muted" style="align-self:center;flex:2">Excluir este livro e suas sessões?</span><button class="btn" data-a="beDelNo">Não</button><button class="btn pr" data-a="beDelYes">Excluir</button></div>`);
}
changes.beStatus = el => { $("be-fd").hidden = el.value !== "done"; };
changes.bookFile = el => {
  const f = el.files[0]; if (!f) return; if (!f.type.startsWith("image/")) { $("be-e").textContent = "Escolha um arquivo de imagem."; el.value = ""; return; }
  if (f.size > 8 * 1024 * 1024) { $("be-e").textContent = "A imagem passa de 8 MB."; el.value = ""; return; }
  $("be-e").textContent = ""; beCover = { file: f, remove: false }; $("be-cov").innerHTML = `<div class="bc"><img src="${URL.createObjectURL(f)}" alt="Prévia da capa"></div>`; $("be-rm").hidden = false;
};
actions.rmCover = () => { beCover = { file: null, remove: true }; $("be-f").value = ""; $("be-cov").innerHTML = `<div class="bc"><div class="ph"><span>${esc($("be-t").value || "Capa")}</span></div></div>`; $("be-rm").hidden = true; };
actions.beSave = async () => {
  const t = $("be-t").value.trim(); if (!t) { $("be-e").textContent = "Informe o título do livro."; $("be-t").focus(); return; }
  const r = parsePages($("be-p").value, $("be-n").value); if (r.error) { $("be-e").textContent = r.error; return; }
  const status = $("be-s").value, fin = status === "done" ? ($("be-d").value || todayIso()) : null, id = beId || uid("b");
  if (status === "done" && getB(id)?.status !== "done" && !beOkFinish) { $("be-a").hidden = true; $("be-c3").hidden = false; return; }
  beOkFinish = false;
  commit(s => {
    let b = s.library.books.find(x => x.id === id); if (!b) { b = { id }; s.library.books.push(b); }
    Object.assign(b, { title: t, author: $("be-au").value.trim(), cat: $("be-c").value, status, desc: $("be-x").value.trim(), page: r.page, total: r.total, finished: fin });
    if (status !== "reading" && s.library.featured === id) s.library.featured = null;
    if (r.page !== null) { let sum = 0; const mine = s.readingLog.filter(e => e.bookId === id).sort((a, c) => c.date.localeCompare(a.date)); sum = mine.reduce((a, e) => a + e.pages, 0); let cut = sum - r.page; for (const e of mine) { if (cut <= 0) break; const k = Math.min(cut, e.pages); e.pages -= k; cut -= k; } s.readingLog = s.readingLog.filter(e => e.pages > 0); }
    else s.readingLog = s.readingLog.filter(e => e.bookId !== id);
  });
  let warn = false;
  if (beCover.remove) await coverDelete(id); else if (beCover.file) warn = !(await coverSave(id, beCover.file));
  closeModal(); renderLib(); renderOverview(); toast(warn ? "Livro salvo, mas a capa não pôde ser guardada neste navegador" : beId ? "Livro atualizado" : "Livro adicionado", warn);
};
actions.beFinNo = () => { $("be-c3").hidden = true; $("be-a").hidden = false; };
actions.beFinYes = () => { beOkFinish = true; actions.beSave(); };
actions.beDel = () => { $("be-a").hidden = true; $("be-c2").hidden = false; };
actions.beDelNo = () => { $("be-c2").hidden = true; $("be-a").hidden = false; };
actions.beDelYes = async () => { const id = beId; deleteBook(id); await coverDelete(id); await pdfDelete(id); closeModal(); toast("Livro excluído"); };


/* ---- Buscar capa e dados online (Open Library) ----
   Fluxo: busca pelo título -> lista de opções (as de título idêntico primeiro) -> usuário escolhe -> tela de confirmação
   com um campo marcável por item -> salva no livro; a capa vai para o IndexedDB (permanente, entra no backup).
   Só o texto do título sai do computador. Campos que o usuário já preencheu vêm desmarcados (nunca sobrescreve sem querer). */
let fdId = null, fdQ = "", fdTok = 0, fdRes = [], fdSel = null, fdSaving = false, fdCov = null;
const OLB = "https://openlibrary.org", fdNorm = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
async function fdFetch(url, type = "json") {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 12000);
  try { const r = await fetch(url, { signal: ac.signal, referrerPolicy: "no-referrer" }); if (!r.ok) throw new Error("http " + r.status); return await r[type](); } finally { clearTimeout(t); }
}
const fdAlive = (tok, title) => tok === fdTok && modalOpen() && $("mtitle")?.textContent === title;
async function fdSearch(q) {
  const f = "key,title,author_name,cover_i,number_of_pages_median,first_publish_year";
  let docs = (await fdFetch(`${OLB}/search.json?q=${encodeURIComponent(q)}&limit=8&fields=${f}`)).docs || [];
  if (!docs.length) docs = (await fdFetch(`${OLB}/search.json?title=${encodeURIComponent(q)}&limit=8&fields=${f}`)).docs || [];
  const nq = fdNorm(q);
  return docs.filter(x => /^\/works\/OL\d+W$/.test(x.key || "") && x.title).map(x => ({ key: x.key, title: x.title, author: (x.author_name || [])[0] || "", pages: x.number_of_pages_median || null, cover: Number.isInteger(x.cover_i) ? x.cover_i : null, year: x.first_publish_year || null, sure: fdNorm(x.title) === nq && !!(x.author_name || []).length }))
    .sort((a, b) => (b.sure - a.sure) || ((b.cover ? 1 : 0) - (a.cover ? 1 : 0)));
}
function fdDesc(d) {
  let t = typeof d === "string" ? d : d?.value || "";
  t = t.split(/\r?\n\s*-{3,}/)[0].replace(/\n\s*\[\d+\]:.*$/gm, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\[([^\]]+)\]\[\d+\]/g, "$1").replace(/[*_]{1,2}/g, "").replace(/\s+/g, " ").trim();
  if (t.length > 400) { t = t.slice(0, 399); const i = t.lastIndexOf(". "); t = i > 200 ? t.slice(0, i + 1) : t.slice(0, t.lastIndexOf(" ")) + "…"; }
  return t;
}
const fdCover = (id, sz) => `https://covers.openlibrary.org/b/id/${id}-${sz}.jpg`;
function fdHead(sub) { return mh("Buscar capa e dados", sub); }
function fdList(msg = "") {
  const b = getB(fdId); if (!b) return;
  openModal(fdHead(b.title) + `<div class="fdq"><input class="inp" id="fd-q" maxlength="120" value="${esc(fdQ)}" aria-label="Título para buscar"><button class="btn pr" data-a="fdGo">Buscar</button></div>
    ${msg ? `<div class="hint">${msg}</div>` : ""}
    ${fdRes.length ? `<div class="cands">${fdRes.map((c, i) => `<button class="cand" data-a="fdPick" data-i="${i}"><span class="cth">${c.cover ? `<img src="${fdCover(c.cover, "S")}" alt="" referrerpolicy="no-referrer" loading="lazy">` : ""}</span><span class="cin"><b>${esc(c.title)}</b><span class="meta">${esc([c.author, c.year, c.pages ? c.pages + " págs." : ""].filter(Boolean).join(" · ") || "Sem mais dados")}</span>${c.sure ? `<span class="ctag">Título idêntico</span>` : ""}</span></button>`).join("")}</div>` : ""}
    <div class="hint">Só o texto do título é enviado ao openlibrary.org. As descrições costumam vir em inglês; você edita antes de salvar.</div>`);
}
async function fdRun(q) {
  fdQ = q.trim(); if (!fdQ) return; const tok = ++fdTok; fdRes = []; fdList("Buscando…");
  try { const r = await fdSearch(fdQ); if (!fdAlive(tok, "Buscar capa e dados")) return; fdRes = r; fdList(r.length ? "Escolha o livro certo. “Título idêntico” quer dizer que o título é igual ao seu; os outros são parecidos." : "Nada encontrado. Tente o título em inglês ou junto do nome do autor."); }
  catch { if (fdAlive(tok, "Buscar capa e dados")) fdList("Não consegui buscar agora. Confira a internet e tente de novo."); }
}
actions.bookFind = el => { const b = getB(el.dataset.id); if (!b) return; fdId = b.id; fdRun(b.title); };
actions.fdGo = () => fdRun($("fd-q").value);
addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "fd-q") { e.preventDefault(); actions.fdGo(); } });
actions.fdBack = () => fdList("Escolha o livro certo.");
actions.fdPick = async el => {
  const c = fdRes[+el.dataset.i]; if (!c) return; fdSel = c; fdCov = c.cover; const tok = ++fdTok;
  openModal(fdHead(getB(fdId).title) + `<div class="hint">Buscando a descrição…</div>`);
  let desc = ""; try { desc = fdDesc((await fdFetch(`${OLB}${c.key}.json`)).description); } catch {}
  if (!fdAlive(tok, "Buscar capa e dados")) return; fdConfirm(c, desc);
};
function fdConfirm(c, desc) {
  const b = getB(fdId); if (!b) return;
  const alts = [...new Set(fdRes.map(x => x.cover).filter(v => v && v !== c.cover))].slice(0, 6);
  const row = (k, label, on, field, note = "") => `<div class="fdrow"><input type="checkbox" id="fd-k-${k}" ${on ? "checked" : ""} aria-label="Salvar ${label}"><label class="lb">${label}${note ? ` <span class="muted">${note}</span>` : ""}${field}</label></div>`;
  openModal(mh("Confirmar dados", b.title) +
    `<div class="bkrow"><div class="bkcov"><div class="bc">${fdCov ? `<img id="fd-pv" src="${fdCover(fdCov, "M")}" alt="" referrerpolicy="no-referrer">` : `<div class="ph"><span>Sem capa</span></div>`}</div></div><div class="bkfile"><b>${esc(c.title)}</b><div class="meta">${esc([c.author, c.year].filter(Boolean).join(" · "))}</div><div class="hint" style="margin-top:6px">Marque o que quer salvar. O que você já preencheu vem desmarcado.</div></div></div>
     ${fdCov || alts.length ? row("c", "Capa", !!fdCov && !coverUrls[b.id], alts.length ? `<span class="hint" style="display:block;margin:2px 0 0">${fdCov ? "Ou use a capa de outra edição:" : "Este resultado não tem capa. Use a de outra edição:"}</span><div class="alts">${alts.map(v => `<button type="button" class="alt" data-a="fdAlt" data-v="${v}" aria-pressed="${v === fdCov}" aria-label="Usar esta capa"><img src="${fdCover(v, "S")}" alt="" referrerpolicy="no-referrer"></button>`).join("")}</div>` : "", coverUrls[b.id] ? "(já existe uma; marque para trocar)" : "") : ""}
     ${row("au", "Autor", !b.author && !!c.author, `<input class="inp" id="fd-au" maxlength="120" value="${esc(c.author)}">`)}
     ${row("n", "Total de páginas", b.total === null && !!c.pages, `<input class="inp num" id="fd-n" inputmode="numeric" value="${c.pages || ""}">`, c.pages ? "" : "(não informado na fonte)")}
     ${row("x", "Descrição", !b.desc && !!desc, `<textarea class="inp" id="fd-x" maxlength="400" rows="3">${esc(desc)}</textarea>`, desc ? "" : "(não encontrada)")}
     <div class="err" id="fd-e" role="alert"></div>
     <div class="acts"><button class="btn gh" data-a="fdBack">Voltar</button><button class="btn pr" data-a="fdApply">Salvar no livro</button></div>`);
}
actions.fdAlt = el => { fdCov = +el.dataset.v; const pv = $("fd-pv"); if (pv) pv.src = fdCover(fdCov, "M"); else $("fd-k-c").closest(".fdrow").parentNode.querySelector(".bc").innerHTML = `<img id="fd-pv" src="${fdCover(fdCov, "M")}" alt="" referrerpolicy="no-referrer">`; document.querySelectorAll(".alt").forEach(a => a.setAttribute("aria-pressed", a === el)); $("fd-k-c").checked = true; };
actions.fdApply = async () => {
  if (fdSaving) return; const id = fdId, b = getB(id), c = fdSel; if (!b || !c) return;
  const on = k => $("fd-k-" + k)?.checked, err = t => { $("fd-e").textContent = t; }, upd = {}; let cov = null, warn = "";
  if (on("au")) upd.author = $("fd-au").value.trim().slice(0, 120);
  if (on("n")) { const n = Number($("fd-n").value.trim()); if (!Number.isInteger(n) || n < 1) return err("Informe o total de páginas como número inteiro."); if (b.page !== null && b.page > n) return err(`Você já está na página ${b.page}; o total não pode ser menor.`); upd.total = n; }
  if (on("x")) upd.desc = $("fd-x").value.trim().slice(0, 400);
  if (!Object.keys(upd).length && !on("c")) return err("Marque pelo menos um item para salvar.");
  fdSaving = true;
  if (on("c") && fdCov) { try { const bl = await fdFetch(fdCover(fdCov, "L") + "?default=false", "blob"); if (!/^image\//.test(bl.type) || bl.size < 1500 || bl.size > 8 * 1024 * 1024) throw new Error("img"); cov = bl; } catch { warn = "A capa não pôde ser baixada; o resto foi salvo."; } }
  if (Object.keys(upd).length && getB(id)) commit(s => Object.assign(s.library.books.find(x => x.id === id), upd));
  if (cov && !(await coverSave(id, cov))) warn = "A capa não pôde ser guardada neste navegador; o resto foi salvo.";
  fdSaving = false; closeModal(); renderLib(); renderOverview(); toast(warn || "Dados do livro salvos", !!warn);
};


/* ---- Detalhes do livro: capa grande, dados, preenchimento automático e PDF ---- */
let biId = null;
const STL = { reading: "Lendo", next: "Próxima leitura", done: "Concluído" }, fmtSize = n => n >= 1048576 ? (n / 1048576).toFixed(1).replace(".", ",") + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";
function bookInfoView(msg = "", isErr = false) {
  const b = getB(biId); if (!b) return; const has = b.page !== null && b.total > 0, p = has ? b.page / b.total * 100 : 0;
  openModal(mh("Detalhes do livro", b.cat) +
    `<div class="bi"><div class="bi-cov"><div class="bcw">${Cover(b)}</div></div><div class="bi-t"><h3>${esc(b.title)}</h3><div class="muted">${b.author ? esc(b.author) : "Autor não informado"}</div>
       <div class="bi-m"><span class="pill am">${STL[b.status]}</span>${b.status === "done" && b.finished ? `<span class="small muted">em ${fmtBR(b.finished)}</span>` : ""}</div>
       ${b.total ? `<div class="small muted num">${has ? `Pág. ${b.page} de ${b.total} · ${fp(p)}%` : `${b.total} páginas`}</div>` : `<div class="small muted">Total de páginas não preenchido</div>`}</div></div>
     <h4 class="bi-h">Descrição</h4><p class="bi-d ${b.desc ? "" : "muted"}">${b.desc ? esc(b.desc) : "Sem descrição ainda."}</p>
     <div class="acts bi-a"><button class="btn" data-a="bookAuto" id="bi-auto">${ic("spark")}Preencher páginas e descrição</button><button class="btn gh" data-a="bookEdit" data-id="${b.id}">${ic("pen")}Editar</button></div>
     <div class="${isErr ? "err" : "hint"}" id="bi-st" role="status">${msg}</div>
     <h4 class="bi-h">PDF do livro</h4>
     ${b.pdf ? `<div class="bi-pdf"><div class="bi-pn"><b>${esc(b.pdf.name)}</b><span class="small muted">${fmtSize(b.pdf.size)}${b.pdf.added ? " · adicionado em " + fmtBR(b.pdf.added) : ""}</span></div>
         <div class="bi-pa"><button class="btn sm pr" data-a="pdfOpen">Abrir</button><button class="btn sm" data-a="pdfDl">Baixar</button><label class="btn sm gh">Trocar<input type="file" accept="application/pdf,.pdf" data-c="pdfFile" hidden></label><button class="btn sm gh dg" data-a="pdfRm">Remover</button></div></div>
         <div class="acts" id="bi-c" hidden><span class="muted" style="align-self:center;flex:2">Remover o PDF guardado? O livro continua na biblioteca.</span><button class="btn" data-a="pdfRmNo">Não</button><button class="btn pr" data-a="pdfRmYes">Remover</button></div>`
       : `<div class="bi-pdf"><div class="bi-pn"><span class="muted">Nenhum PDF guardado ainda.</span></div><div class="bi-pa"><label class="btn sm pr">Adicionar PDF<input type="file" accept="application/pdf,.pdf" data-c="pdfFile" hidden></label></div></div>`}
     <div class="hint">O PDF fica guardado só neste navegador (não entra no backup). Mantenha o original nos seus arquivos.</div>`);
}
actions.bookInfo = el => { biId = el.dataset.id; bookInfoView(); };

/* Preenchimento automático: pesquisa por título (+ autor) na Open Library e preenche SÓ o que está vazio. Não é IA: é busca em base pública. */
function fdBest(docs, title, author) {
  const nt = fdNorm(title), na = fdNorm(author), words = na.split(" ").filter(w => w.length > 2);
  let best = null, bs = 0;
  for (const d of docs) {
    const t = fdNorm(d.title || ""); if (!t) continue;
    const ts = t === nt ? 3 : (t.includes(nt) || nt.includes(t)) && Math.min(t.length, nt.length) >= 5 ? 2 : 0;
    const as = !na ? 0 : (d.author_name || []).some(a => { const x = fdNorm(a); return x === na || words.some(w => x.includes(w)); }) ? 2 : -9;
    const sc = ts ? ts + as + (d.number_of_pages_median ? 1 : 0) : 0;
    if (sc > bs) { bs = sc; best = d; }
  }
  return bs >= (na ? 4 : 3) ? best : null;
}
actions.bookAuto = async () => {
  const id = biId, b = getB(id); if (!b) return; const needP = b.total === null, needD = !b.desc;
  if (!needP && !needD) return bookInfoView("Páginas e descrição já estão preenchidas. Para trocar, apague o campo em Editar e clique de novo.");
  const tok = ++fdTok, say = (m, e) => { if (tok === fdTok && modalOpen() && $("bi-st")) { $("bi-st").className = e ? "err" : "hint"; $("bi-st").textContent = m; } };
  $("bi-auto").disabled = true; say("Pesquisando…");
  try {
    const f = "key,title,author_name,number_of_pages_median", enc = encodeURIComponent;
    let docs = (await fdFetch(`${OLB}/search.json?title=${enc(b.title)}${b.author ? "&author=" + enc(b.author) : ""}&limit=10&fields=${f}`)).docs || [];
    let hit = fdBest(docs, b.title, b.author);
    if (!hit) { docs = (await fdFetch(`${OLB}/search.json?q=${enc((b.title + " " + b.author).trim())}&limit=10&fields=${f}`)).docs || []; hit = fdBest(docs, b.title, b.author); }
    if (tok !== fdTok || !modalOpen()) return;
    if (!hit || !/^\/works\/OL\d+W$/.test(hit.key || "")) { bookInfoView("Não tenho certeza de qual edição é este livro. Use “Buscar capa e dados” em Editar para escolher na lista.", true); return; }
    const upd = {}, got = [];
    if (needP && hit.number_of_pages_median) { upd.total = hit.number_of_pages_median; got.push(`${upd.total} páginas`); }
    if (needD) { try { const d = fdDesc((await fdFetch(`${OLB}${hit.key}.json`)).description); if (d) { upd.desc = d; got.push("descrição"); } } catch {} }
    if (upd.total && b.page !== null && b.page > upd.total) delete upd.total;
    if (!Object.keys(upd).length) { bookInfoView(`Achei “${hit.title}”, mas a fonte não tem ${needP && needD ? "páginas nem descrição" : needP ? "o total de páginas" : "a descrição"} deste livro.`, true); return; }
    commit(s => Object.assign(s.library.books.find(x => x.id === id), upd)); renderLib();
    bookInfoView(`Preenchi ${got.join(" e ")} com base em “${hit.title}”${(hit.author_name || [])[0] ? " — " + hit.author_name[0] : ""}. A descrição costuma vir em inglês; edite se quiser.`);
  } catch { if (tok === fdTok && modalOpen()) bookInfoView("Não consegui pesquisar agora. Confira a internet e tente de novo.", true); }
};

/* PDF */
changes.pdfFile = async el => {
  const f = el.files[0], id = biId; if (!f) return;
  if (f.type !== "application/pdf" && !/\.pdf$/i.test(f.name)) return bookInfoView("Escolha um arquivo PDF.", true);
  if (f.size > 300 * 1024 * 1024) return bookInfoView("O PDF passa de 300 MB.", true);
  $("bi-st").className = "hint"; $("bi-st").textContent = "Guardando o PDF…";
  if (!(await pdfSave(id, f))) return bookInfoView("Não consegui guardar o PDF neste navegador (armazenamento cheio ou bloqueado).", true);
  commit(s => { const b = s.library.books.find(x => x.id === id); if (b) b.pdf = { name: f.name.slice(0, 200), size: f.size, added: todayIso() }; });
  renderLib(); bookInfoView("PDF guardado.");
};
async function pdfBlob() { const b = getB(biId), bl = b?.pdf ? await pdfGet(biId) : null; if (!bl) bookInfoView("O arquivo não está neste navegador (talvez o backup tenha sido importado). Use “Trocar” para anexar de novo.", true); return bl ? { b, bl } : null; }
actions.pdfOpen = async () => { const r = await pdfBlob(); if (!r) return; const u = URL.createObjectURL(r.bl); if (!window.open(u, "_blank")) { const a = document.createElement("a"); a.href = u; a.download = r.b.pdf.name; a.click(); } setTimeout(() => URL.revokeObjectURL(u), 120000); };
actions.pdfDl = async () => { const r = await pdfBlob(); if (!r) return; const u = URL.createObjectURL(r.bl), a = document.createElement("a"); a.href = u; a.download = r.b.pdf.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
actions.pdfRm = () => { $("bi-c").hidden = false; };
actions.pdfRmNo = () => { $("bi-c").hidden = true; };
actions.pdfRmYes = async () => { const id = biId; await pdfDelete(id); commit(s => { const b = s.library.books.find(x => x.id === id); if (b) b.pdf = null; }); renderLib(); bookInfoView("PDF removido."); };


/* ---- Reordenar arrastando (Lendo atualmente e Próximas leituras) ----
   Mouse: arrastar a partir de 6 px. Toque: segurar ~0,35 s e arrastar (rolar a página continua normal).
   A ordem é a própria ordem do array de livros; com filtro de categoria, só as posições dos livros visíveis são trocadas. */
let dg = null, dgEnd = 0;
const dgItems = () => [...dg.box.children].filter(x => x.dataset.bid);
function dgStart() {
  if (!dg || dg.on) return; dg.on = true; const r = dg.it.getBoundingClientRect(), g = dg.it.cloneNode(true);
  g.classList.add("dg-ghost"); g.removeAttribute("data-bid"); g.style.cssText = `width:${r.width}px;height:${r.height}px;left:${r.left}px;top:${r.top}px`;
  document.body.appendChild(g); dg.g = g; dg.it.classList.add("dg-src"); document.body.classList.add("dg-on");
  dg.sc = setInterval(() => { if (dg.cy < 70) scrollBy(0, -14); else if (dg.cy > innerHeight - 70) scrollBy(0, 14); dgPlace(); }, 30);
  try { navigator.vibrate?.(15); } catch {}
}
function dgPlace() {
  const px = dg.cx, py = dg.cy; dg.g.style.transform = `translate(${px - dg.x}px,${py - dg.y}px) scale(1.03)`;
  const others = dgItems().filter(x => x !== dg.it); if (!others.length) return;
  const rect = o => o.getBoundingClientRect();
  let hit = others.find(o => { const r = rect(o); return px >= r.left && px <= r.right && py >= r.top && py <= r.bottom; });
  if (!hit) hit = others.reduce((a, o) => { const r = rect(o), d = Math.hypot(px - (r.left + r.width / 2), py - (r.top + r.height / 2)); return !a || d < a.d ? { o, d } : a; }, null).o;
  const r = rect(hit), inRow = py >= r.top && py <= r.bottom, before = inRow ? px < r.left + r.width / 2 : py < r.top;
  const ref = before ? hit : hit.nextElementSibling; if (ref !== dg.it) dg.box.insertBefore(dg.it, ref);
}
function dgFinish(cancel) {
  if (!dg) return; clearTimeout(dg.t); clearInterval(dg.sc); const d = dg; dg = null; if (!d.on) return;
  d.g.remove(); document.body.classList.remove("dg-on"); dgEnd = Date.now();
  const ids = [...d.box.children].filter(x => x.dataset.bid).map(x => x.dataset.bid);
  if (!cancel) commit(s => { const bs = s.library.books, set = new Set(ids), pos = bs.map((b, i) => set.has(b.id) ? i : -1).filter(i => i >= 0), m = new Map(bs.map(b => [b.id, b])); pos.forEach((p, k) => { bs[p] = m.get(ids[k]); }); });
  renderLib();
}
document.addEventListener("pointerdown", e => {
  const it = e.target.closest?.("#p-biblioteca [data-bid]"), box = it?.closest("[data-drag]"); if (!it || !box || (e.pointerType === "mouse" && e.button !== 0) || e.target.closest(".ra")) return;
  dg = { it, box, x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, on: false, touch: e.pointerType !== "mouse" };
  if (dg.touch) dg.t = setTimeout(dgStart, 350);
});
document.addEventListener("pointermove", e => {
  if (!dg) return; dg.cx = e.clientX; dg.cy = e.clientY;
  if (!dg.on) { const d = Math.hypot(dg.cx - dg.x, dg.cy - dg.y); if (dg.touch) { if (d > 10) { clearTimeout(dg.t); dg = null; } } else if (d > 6) dgStart(); }
  if (dg?.on) { e.preventDefault(); dgPlace(); }
});
document.addEventListener("pointerup", () => dgFinish(false));
document.addEventListener("pointercancel", () => dgFinish(true));
document.addEventListener("touchmove", e => { if (dg?.on) e.preventDefault(); }, { passive: false });
document.addEventListener("contextmenu", e => { if (dg) e.preventDefault(); });
document.addEventListener("dragstart", e => { if (e.target.closest?.("#p-biblioteca [data-drag]")) e.preventDefault(); });
document.addEventListener("click", e => { if (Date.now() - dgEnd < 120) { e.stopPropagation(); e.preventDefault(); } }, true);
