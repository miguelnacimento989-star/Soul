/* Lembretes — única lista de tarefas/ideias. A Captura Rápida e a Visão Geral apenas referenciam estes registros. */
let remStatus = "pending", remCat = "Todas", remEd = null, remPrio = "med";
const PRN = { high: "Alta", med: "Média", low: "Baixa" };
const GROUPS = [["Atrasadas", 0], ["Hoje", 1], ["Próximas", 2], ["Sem prazo", 3], ["Concluídas", 4]];

const dueShort = (r, at) => { const tk = iso(at), t = r.time ? ` ${r.time}` : ""; return r.due === tk ? "Hoje" + t : r.due === iso(addDays(at, 1)) ? "Amanhã" + t : fmtBR(r.due).slice(0, 5) + t; };
function renderRem() {
  const at = now(), all = state.reminders, pend = all.filter(r => !r.done);
  let items = all.filter(r => (remStatus === "all" || (remStatus === "pending" && !r.done) || (remStatus === "done" && r.done) || (remStatus === "idea" && r.kind === "idea")) && (remCat === "Todas" || r.cat === remCat)).sort(sortRem);
  /* cada linha: só o título; prazo, prioridade, ideia e descrição viram ícones pequenos (clique abre os detalhes) */
  const row = r => `<div class="rr ${dueRank(r, at) === 0 ? "lt" : ""} ${r.done ? "dn" : ""}"><label class="ck"><input type="checkbox" data-c="remChk" data-id="${r.id}" ${r.done ? "checked" : ""} aria-label="Concluir: ${esc(r.title)}"></label>
    <button class="rb" data-a="remEdit" data-id="${r.id}" aria-label="Abrir detalhes: ${esc(r.title)}"><span class="rtt" title="${esc(r.title)}">${esc(r.title)}</span></button>
    <span class="ri2">${r.kind === "idea" ? `<i class="mi" title="Ideia">${ic("bulb")}</i>` : ""}${r.desc ? `<i class="mi" title="${esc(r.desc)}">${ic("note")}</i>` : ""}<i class="pd p-${r.prio}" title="Prioridade ${PRN[r.prio].toLowerCase()} · ${esc(r.cat)}"></i>${r.due ? `<span class="du">${esc(dueShort(r, at))}</span>` : ""}</span></div>`;
  const body = items.length ? GROUPS.map(([n, k]) => { const g = items.filter(r => dueRank(r, at) === k); return g.length ? `<div class="rgp"><h3>${n} <em>${g.length}</em></h3>${g.map(row).join("")}</div>` : ""; }).join("")
    : `<div class="empty c"><b>${remStatus === "pending" && !all.length ? "Nenhum lembrete ainda" : remStatus === "pending" ? "Tudo em dia" : "Nada por aqui"}</b><span>${all.length ? "Nenhum item neste filtro." : "Digite acima e pressione Enter, ou use a tecla N."}</span></div>`;
  const T = [["pending", "Pendentes"], ["all", "Todas"], ["done", "Concluídas"], ["idea", "Ideias"]];
  $("p-lembretes").innerHTML = `<div class="rtool"><div class="rtrow"><input class="inp rq" id="rquick" maxlength="100" placeholder="Nova tarefa e Enter" aria-label="Adicionar tarefa rápida"><button class="btn pr sm" data-a="remPlus" aria-label="Adicionar lembrete com detalhes">${ic("plus")}</button></div>
      <div class="rfil"><div class="tabs" role="group" aria-label="Status">${T.map(([k, l]) => `<button class="tab" data-a="remStatus" data-id="${k}" aria-pressed="${remStatus === k}">${l}${k === "pending" && pend.length ? ` <span class="num">${pend.length}</span>` : ""}</button>`).join("")}</div>
      <select class="inp rcat" data-c="remCatSel" aria-label="Categoria">${["Todas", ...RCATS].map(c => `<option ${c === remCat ? "selected" : ""}>${c}</option>`).join("")}</select></div></div>
    <div class="card" id="rlist">${body}</div>`;
}
changes.remCatSel = el => { remCat = el.value; renderRem(); };
actions.remPlus = () => { const q = $("rquick"), t = q.value.trim(); if (!t) { openRem(null); return; } addReminder({ title: t, cat: remCat === "Todas" ? "Pessoal" : remCat, prio: "med" }); toast("Lembrete adicionado"); $("rquick")?.focus(); };
actions.remStatus = el => { remStatus = el.dataset.id; renderRem(); };
actions.remCat = el => { remCat = el.dataset.id; renderRem(); };
changes.remChk = el => toggleReminder(el.dataset.id);
addEventListener("keydown", e => {
  if (e.key === "Enter" && e.target.id === "rquick") { const t = e.target.value.trim(); if (!t) return; addReminder({ title: t, cat: remCat === "Todas" ? "Pessoal" : remCat, prio: "med" }); toast("Lembrete adicionado"); $("rquick")?.focus(); }
});
actions.remNew = () => openRem(null);
actions.remEdit = el => openRem(el.dataset.id);
function openRem(id) {
  const r = id ? getR(id) : null; remEd = id; remPrio = r?.prio || "med";
  openModal(mh(r ? "Editar lembrete" : "Novo lembrete", r ? "" : "Tarefa ou ideia para não esquecer") +
    `<label class="lb">Título<input class="inp" id="rm-t" maxlength="100" value="${esc(r?.title || "")}" autofocus></label>
     <label class="lb">Descrição (opcional)<textarea class="inp" id="rm-d" maxlength="300" rows="2">${esc(r?.desc || "")}</textarea></label>
     <div class="two"><label class="lb">Categoria<select class="inp" id="rm-c">${RCATS.map(c => `<option ${c === (r?.cat || (remCat === "Todas" ? "Pessoal" : remCat)) ? "selected" : ""}>${c}</option>`).join("")}</select></label><label class="lb">Tipo<select class="inp" id="rm-k"><option value="task" ${r?.kind !== "idea" ? "selected" : ""}>Tarefa</option><option value="idea" ${r?.kind === "idea" ? "selected" : ""}>Ideia</option></select></label></div>
     <div class="lb">Prioridade</div><div class="seg" id="rm-p">${[["high", "Alta"], ["med", "Média"], ["low", "Baixa"]].map(([k, l]) => `<button data-a="remPrio" data-k="${k}" aria-pressed="${k === remPrio}">${l}</button>`).join("")}</div>
     <div class="two"><label class="lb">Vencimento<input class="inp" id="rm-due" type="date" value="${r?.due || ""}" data-c="remDue"></label><label class="lb">Horário<input class="inp" id="rm-tm" type="time" value="${r?.time || ""}" ${r?.due ? "" : "disabled"}></label></div>
     <div class="err" id="rm-e" role="alert"></div>
     <div class="acts" id="rm-a"><button class="btn gh" data-a="close">Cancelar</button><button class="btn pr" data-a="remSave">Salvar</button></div>
     ${r ? `<div class="acts"><button class="btn dg gh" data-a="remDel">${ic("trash")}Excluir lembrete</button></div>` : ""}
     <div class="acts" id="rm-c2" hidden><span class="muted" style="align-self:center;flex:2">Excluir este lembrete?</span><button class="btn" data-a="remDelNo">Não</button><button class="btn pr" data-a="remDelYes">Excluir</button></div>`);
}
changes.remDue = el => { $("rm-tm").disabled = !el.value; if (!el.value) $("rm-tm").value = ""; };
actions.remPrio = el => { remPrio = el.dataset.k; el.parentElement.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b === el))); };
actions.remSave = () => {
  const t = $("rm-t").value.trim(); if (!t) { $("rm-e").textContent = "Informe o título."; $("rm-t").focus(); return; }
  const d = { title: t, desc: $("rm-d").value.trim(), cat: $("rm-c").value, kind: $("rm-k").value, prio: remPrio, due: $("rm-due").value || null, time: $("rm-tm").value || null };
  if (remEd) updateReminder(remEd, d); else addReminder(d); closeModal(); toast("Lembrete salvo");
};
actions.remDel = () => { $("rm-a").hidden = true; $("rm-c2").hidden = false; };
actions.remDelNo = () => { $("rm-c2").hidden = true; $("rm-a").hidden = false; };
actions.remDelYes = () => { deleteReminder(remEd); closeModal(); toast("Lembrete excluído"); };
addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "rm-t") { e.preventDefault(); actions.remSave(); } });
