/* Rotina Semanal — tabela de planilha (7 dias), calendário lateral, rascunho × salvo.
   Alterações de texto/checkbox ficam num rascunho até "Salvar alterações" (igual à versão original).
   Concluir pela Visão Geral grava direto no salvo e acompanha o rascunho (domain.setCheck). */
let rWs = weekStart(now()), rCal = { y: now().getFullYear(), m: now().getMonth() }, rEd = null, rDay = -1;   // rDay: dia mostrado no celular (-1 = hoje, ou segunda)

function renderRoutine() {
  const at = now(), tk = iso(at), R = view(), days = DAYS.map((_, i) => addDays(rWs, i)), dirty = isDirty();
  const pz = days.map(d => pausedOn(d)), sel = rDay >= 0 ? rDay : Math.max(0, days.findIndex(d => iso(d) === tk));
  const body = R.rows.map(r => `<tr><th class="hr" scope="row">${esc(r.time)}</th>${days.map((d, i) => {
    const k = iso(d), t = pz[i] ? (R.over?.[k]?.[r.id] || "") : r.cells[i], tdy = k === tk ? " tdy" : "";
    if (!t) return `<td class="c e${tdy}"><button class="ct" data-a="cellEdit" data-id="${r.id}|${i}" aria-label="Adicionar atividade: ${DAYS[i]}, ${esc(r.time)}">${ic("plus")}</button></td>`;
    const done = !!R.checks[`${k}|${r.id}`], late = !done && k < tk;
    return `<td class="c ${done ? "dn" : late ? "lt" : ""}${tdy}"><div class="ci"><label class="ck"><input type="checkbox" data-c="rtChk" data-k="${r.id}|${i}" ${done ? "checked" : ""} aria-label="Concluída: ${esc(t)}, ${DAYS[i]}"></label><button class="ct" data-a="cellEdit" data-id="${r.id}|${i}">${esc(t).replace(/\//g, "/<wbr>")}</button></div></td>`;
  }).join("")}</tr>`).join("");
  const e = days[6], sm = d => d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
  const range = rWs.getMonth() === e.getMonth() ? `${rWs.getDate()} – ${e.getDate()} de ${e.toLocaleDateString("pt-BR", { month: "long" })} de ${e.getFullYear()}` : `${rWs.getDate()} ${sm(rWs)} – ${e.getDate()} ${sm(e)} de ${e.getFullYear()}`;
  $("p-rotina-semanal").innerHTML = `<div class="rl"><div class="rcol">
    <div class="card rbar"><div class="wk2"><div><small>Semana selecionada</small><b>${range}</b></div>${dirty ? `<span class="pill am"><i></i>Alterações pendentes</span>` : ""}</div>
      <div class="ba"><button class="btn gh sm" data-a="rtCancel" ${dirty ? "" : "disabled"}>Cancelar</button><button class="btn pr sm" data-a="rtSave" ${dirty ? "" : "disabled"}>Salvar alterações</button></div></div>
    <div class="card" style="padding:10px"><div class="rdy" role="tablist" aria-label="Dia da semana">${days.map((d, i) => `<button class="${i === sel ? "on" : ""}${iso(d) === tk ? " td" : ""}" role="tab" aria-selected="${i === sel}" data-a="rtDay" data-i="${i}">${DAYS[i].slice(0, 3)}<b>${d.getDate()}</b></button>`).join("")}</div><div class="sw"><table class="sht" data-d="${sel}"><thead><tr><th scope="col">Horários</th>${days.map((d, i) => `<th scope="col" class="${iso(d) === tk ? "t" : ""}">${DAYS[i]}<b>${d.getDate()}</b></th>`).join("")}</tr></thead><tbody>${body}</tbody></table></div></div></div>
    <aside class="side2"><div class="card mc" id="mc">${calHtml(at)}</div>${sideHtml(at, R)}</aside></div>`;
  $("nav-rotina-semanal")?.toggleAttribute("data-pend", dirty);
  if (renderRoutine.f) { document.querySelector(`[data-k="${renderRoutine.f}"]`)?.focus(); renderRoutine.f = null; }
}
function calHtml(at) {
  const tk = iso(at), first = new Date(rCal.y, rCal.m, 1), last = new Date(rCal.y, rCal.m + 1, 0), start = weekStart(first); let rows = "";
  for (let w = 0; w < 6; w++) {
    const ws = addDays(start, w * 7); if (ws > last) break; const on = iso(ws) === iso(rWs);
    rows += `<div class="wr ${on ? "on" : ""}" role="button" tabindex="0" aria-pressed="${on}" data-a="rtWeek" data-id="${iso(ws)}" aria-label="Semana de ${ws.getDate()} a ${addDays(ws, 6).getDate()}">${range(ws, 7).map(d => `<span class="${d.getMonth() !== rCal.m ? "o" : ""} ${iso(d) === tk ? "t" : ""}">${d.getDate()}</span>`).join("")}</div>`;
  }
  return `<div class="mt"><b>${cap(first.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }))}</b><span><button class="x sm" data-a="rtMonth" data-d="-1" aria-label="Mês anterior">${ic("chl")}</button><button class="x sm" data-a="rtMonth" data-d="1" aria-label="Próximo mês">${ic("chr")}</button></span></div><div class="wh">${DAY_L.map(x => `<span>${x}</span>`).join("")}</div>${rows}`;
}
function sideHtml(at, R) {
  const wk = stats(weekDays(rWs), at, R), mo = stats(range(new Date(rCal.y, rCal.m, 1), new Date(rCal.y, rCal.m + 1, 0).getDate()), at, R);
  const bar = p => `<div class="bar" style="margin-top:12px"><span style="width:${p}%"></span></div>`;
  return `<div class="card"><h2>Resumo da semana ${ic("check")}</h2><div class="sg"><div><b class="num">${wk.planned}</b><span>Planejadas</span></div><div><b class="num">${wk.done}</b><span>Concluídas</span></div><div><b class="num">${wk.overdue}</b><span>Pendentes</span></div><div><b class="num">${pc(wk.done, wk.planned)}%</b><span>Conclusão</span></div></div>${bar(pc(wk.done, wk.planned))}</div>
    <div class="card"><h2>Resumo de ${monthName(rCal.y, rCal.m)} ${ic("cal")}</h2><div class="sl"><span>Planejadas</span><b class="num">${mo.planned}</b></div><div class="sl"><span>Concluídas</span><b class="num">${mo.done}</b></div><div class="sl"><span>Semana</span><b>${weekRange(rWs)}</b></div><div class="sl"><span>Progresso do mês</span><b class="num">${pc(mo.done, mo.planned)}%</b></div>${bar(pc(mo.done, mo.planned))}</div>`;
}
const fmtPz = p => { const a = pd(p.from), b = pd(p.to), f = d => d.toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", ""); return p.from < "2001-01-01" ? `até ${f(b)} de ${b.getFullYear()}` : p.from === p.to ? `${f(a)} de ${a.getFullYear()}` : `${f(a)} – ${f(b)} de ${b.getFullYear()}`; };
/* O cartão "Pausas da rotina" está escondido da tela (as pausas continuam valendo); para mostrar de novo, coloque ${pausesHtml()} antes de sideHtml no render. */
function pausesHtml() {
  const ps = (state.routine.pauses || []).slice().sort((a, b) => a.from < b.from ? -1 : 1);
  return `<div class="card"><h2>Pausas da rotina ${ic("cal")}</h2><p class="hint" style="margin:6px 0 10px">Estes períodos não seguem o modelo semanal: ficam vazios. Se você adicionar uma atividade num deles, ela vale só para aquele dia.</p>
    ${ps.length ? ps.map(p => `<div class="sl pzr"><span><b>${esc(p.label)}</b><br><small class="muted">${fmtPz(p)}</small></span><button class="x sm" data-a="pzDel" data-id="${p.id}" aria-label="Remover pausa ${esc(p.label)}">${ic("close")}</button></div>`).join("") : `<div class="muted small">Nenhuma pausa definida.</div>`}
    <button class="btn sm" style="margin-top:12px;width:100%" data-a="pzNew">${ic("plus")} Adicionar pausa</button></div>`;
}
actions.pzNew = () => {
  const t = iso(now());
  openModal(mh("Nova pausa", "Período sem atividades na rotina") + `<label class="lb">Nome<input class="inp" id="pz-l" maxlength="30" value="Recesso"></label>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label class="lb">De<input class="inp" id="pz-a" type="date" value="${t}"></label><label class="lb">Até<input class="inp" id="pz-b" type="date" value="${t}"></label></div>
    <div class="err" id="pz-e" role="alert"></div><div class="acts"><button class="btn gh" data-a="close">Cancelar</button><button class="btn pr" data-a="pzSave">Salvar</button></div>`);
};
actions.pzSave = () => {
  const a = $("pz-a").value, b = $("pz-b").value, l = $("pz-l").value.trim() || "Pausa";
  if (!a || !b) { $("pz-e").textContent = "Escolha as duas datas."; return; }
  if (a > b) { $("pz-e").textContent = "A data final precisa ser igual ou depois da inicial."; return; }
  commit(s => { s.routine.pauses = [...(s.routine.pauses || []), { id: uid("p"), from: a, to: b, label: l.slice(0, 30) }]; });
  closeModal(); toast("Pausa adicionada");
};
actions.pzDel = el => { commit(s => { s.routine.pauses = (s.routine.pauses || []).filter(p => p.id !== el.dataset.id); }); toast("Pausa removida"); };
actions.rtWeek = el => { rWs = pd(el.dataset.id); rDay = -1; renderRoutine(); };
actions.rtDay = el => { rDay = +el.dataset.i; renderRoutine(); };
actions.rtMonth = el => { rCal.m += +el.dataset.d; if (rCal.m < 0) { rCal.m = 11; rCal.y--; } if (rCal.m > 11) { rCal.m = 0; rCal.y++; } renderRoutine(); };
changes.rtChk = el => { const [r, d] = el.dataset.k.split("|"); setDraftCheck(`${iso(addDays(rWs, +d))}|${r}`, el.checked); renderRoutine.f = el.dataset.k; renderRoutine(); };
actions.rtSave = () => { if (saveDraft()) toast("Alterações salvas"); else toast("Não foi possível salvar neste navegador", true); };
actions.rtCancel = () => { cancelDraft(); renderRoutine(); toast("Alterações descartadas"); };
actions.cellEdit = el => {
  const [rid, d] = el.dataset.id.split("|"), r = view().rows.find(x => x.id === rid), dk = iso(addDays(rWs, +d)), onlyDay = !!pausedOn(pd(dk)); rEd = { rid, d: +d, dk, onlyDay }; const cur = onlyDay ? (view().over?.[dk]?.[rid] || "") : r.cells[rEd.d];
  openModal(mh(cur ? "Editar atividade" : "Nova atividade", `${DAYS[rEd.d]} · ${r.time}`) +
    `<label class="lb">Atividade<input class="inp" id="cinp" maxlength="40" value="${esc(cur)}" autofocus></label>
     <div class="hint">${rEd.onlyDay ? "Vale só para este dia (período em pausa)." : "Vale para este horário em todas as semanas."} Confirme depois em “Salvar alterações”.</div>
     <div class="acts" id="cact"><button class="btn pr" data-a="cellSave">Aplicar</button>${cur ? `<button class="btn dg" data-a="cellClr">Limpar célula</button>` : ""}</div>
     <div class="acts" id="cconf" hidden><span class="muted" style="align-self:center;flex:2">Limpar esta célula?</span><button class="btn" data-a="cellNo">Cancelar</button><button class="btn pr" data-a="cellOk">Limpar</button></div>`);
  $("cinp").select();
};
const cellApply = t => { setCellDraft(rEd.rid, rEd.d, t, rEd.dk); closeModal(); renderRoutine(); };
actions.cellSave = () => cellApply($("cinp").value.trim());
actions.cellClr = () => { $("cact").hidden = true; $("cconf").hidden = false; };
actions.cellNo = () => { $("cconf").hidden = true; $("cact").hidden = false; };
actions.cellOk = () => cellApply("");
addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "cinp") { e.preventDefault(); cellApply(e.target.value.trim()); } });
