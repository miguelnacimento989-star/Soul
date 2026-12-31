/* Habilidades — o usuário define etapas (treinos/tarefas) para cada habilidade; o nível sobe conforme as etapas são concluídas.
   Nenhum dado inventado: níveis e percentuais são calculados só a partir das etapas cadastradas. */
let skEd = null;
function renderSkills() {
  const cards = state.skills.map(k => { const f = skillInfo(k);
    return `<article class="card sk" id="sk-${k.id}"><div class="sk-top"><div class="sk-ti"><h3 title="${esc(k.name)}">${esc(k.name)}</h3><span class="lvl">${f.label}</span></div><button class="x sm" data-a="skEdit" data-id="${k.id}" aria-label="Editar ${esc(k.name)}">${ic("pen")}</button></div>
      <div class="sk-lv">${lvBar(f.lv)}<span class="small muted num">${f.total ? `${f.done} de ${f.total} etapas` : "sem etapas"}</span></div>
      ${f.next ? `<div class="sk-next"><span class="eyebrow">Próximo passo</span><b>${esc(f.next.title)}</b></div>` : f.total ? `<div class="sk-next ok"><span class="eyebrow">Nível máximo</span><b>Todas as etapas concluídas</b></div>` : `<div class="sk-next"><span class="eyebrow">Comece aqui</span><b>Adicione a primeira etapa abaixo</b></div>`}
      <ul class="stl">${k.steps.map(t => `<li class="${t.done ? "done" : ""}"><label class="ck"><input type="checkbox" data-c="stepChk" data-sk="${k.id}" data-id="${t.id}" ${t.done ? "checked" : ""} aria-label="${esc(t.title)}"></label><span title="${esc(t.title)}">${esc(t.title)}</span><button class="x sm" data-a="stepDel" data-sk="${k.id}" data-id="${t.id}" aria-label="Remover etapa: ${esc(t.title)}">${ic("close")}</button></li>`).join("")}</ul>
      <div class="sk-add"><input class="inp" maxlength="70" placeholder="Nova etapa (ex.: treinar frenagem)" data-sk="${k.id}" id="st-${k.id}" aria-label="Nova etapa de ${esc(k.name)}"><button class="btn sm" data-a="stepAdd" data-id="${k.id}">${ic("plus")}Adicionar</button></div></article>`; }).join("");
  $("p-habilidades").innerHTML = `<div class="skbar"><span class="muted small">Defina etapas para cada habilidade. O nível sobe conforme você as conclui.</span><button class="btn pr sm" data-a="skNew">${ic("plus")}Nova habilidade</button></div>
    ${cards ? `<div class="skgrid">${cards}</div>` : `<div class="card"><div class="empty c"><div class="ico">${ic("medal")}</div><b>Nenhuma habilidade ainda</b><span>Crie uma habilidade que você quer melhorar, como direção de moto, e quebre em etapas.</span><button class="btn pr sm" data-a="skNew">${ic("plus")}Criar habilidade</button></div></div>`}`;
}
changes.stepChk = el => toggleStep(el.dataset.sk, el.dataset.id);
actions.stepDel = el => deleteStep(el.dataset.sk, el.dataset.id);
actions.stepAdd = el => { const inp = $("st-" + el.dataset.id), t = inp.value.trim(); if (!t) { inp.focus(); return; } addStep(el.dataset.id, t); $("st-" + el.dataset.id)?.focus(); };
addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id?.startsWith("st-")) { e.preventDefault(); actions.stepAdd({ dataset: { id: e.target.dataset.sk } }); } });
actions.skNew = () => openSkill(null);
actions.skEdit = el => openSkill(getSk(el.dataset.id));
function openSkill(k) {
  skEd = k?.id || null;
  openModal(mh(k ? "Editar habilidade" : "Nova habilidade", "O que você quer melhorar?") +
    `<label class="lb">Nome<input class="inp" id="sk-n" maxlength="40" value="${esc(k?.name || "")}" placeholder="Ex.: Direção de moto" autofocus></label><div class="err" id="sk-e" role="alert"></div>
     <div class="acts" id="sk-a"><button class="btn gh" data-a="close">Cancelar</button><button class="btn pr" data-a="skSave">Salvar</button></div>${k ? `<div class="acts"><button class="btn dg gh" data-a="skDel">${ic("trash")}Excluir habilidade</button></div>` : ""}
     <div class="acts" id="sk-c" hidden><span class="muted" style="align-self:center;flex:2">Excluir e perder as etapas?</span><button class="btn" data-a="skDelNo">Não</button><button class="btn pr" data-a="skDelYes">Excluir</button></div>`);
}
actions.skSave = () => { const n = $("sk-n").value.trim(); if (!n) { $("sk-e").textContent = "Dê um nome à habilidade."; $("sk-n").focus(); return; } if (skEd) renameSkill(skEd, n); else addSkill(n); closeModal(); toast("Habilidade salva"); };
actions.skDel = () => { $("sk-a").hidden = true; $("sk-c").hidden = false; };
actions.skDelNo = () => { $("sk-c").hidden = true; $("sk-a").hidden = false; };
actions.skDelYes = () => { deleteSkill(skEd); closeModal(); toast("Habilidade excluída"); };
addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "sk-n") { e.preventDefault(); actions.skSave(); } });
