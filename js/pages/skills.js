/* Habilidades — o usuário define etapas (treinos/tarefas) para cada habilidade; o nível sobe conforme as etapas são concluídas.
   Nenhum dado inventado: níveis e percentuais são calculados só a partir das etapas cadastradas. */
let skEd = null;
/* Modelos prontos: 8 etapas por habilidade, misturando teoria e prática; [título, vezes para fazer]. Adiciona sem apagar nada do que já existe. */
const SK_TPL = [
  { name: "Direção de moto", stage: "Básico", steps: [["Estudar os comandos da moto e o painel (teoria)", 1], ["Revisar sinalização e regras de trânsito para motos", 1], ["Checar antes de sair: pneus, freios, luzes e capacete", 3], ["Praticar partida, equilíbrio e arranque em local fechado", 3], ["Praticar frenagem (dianteiro e traseiro) em local fechado", 3], ["Fazer curvas e slalom em baixa velocidade", 3], ["Rodar em rua tranquila em horário de pouco movimento", 4], ["Fazer conversões e trocar de faixa olhando o ombro", 3]] },
  { name: "Direção de carro", stage: "Básico", steps: [["Revisar placas, sinalização e preferencial (teoria)", 1], ["Checar o carro: pneus, óleo, água e luzes", 2], ["Ajustar banco, retrovisores e cinto antes de sair", 3], ["Praticar arrancada e parada suave em local vazio", 3], ["Treinar marcha à ré e baliza em local vazio", 4], ["Dirigir em ruas tranquilas do bairro", 4], ["Trocar de faixa e fazer conversões com segurança", 3], ["Praticar na ida e volta da academia", 5]] },
  { name: "Inglês", stage: "Intermediário", steps: [["Estudar 20 palavras novas com revisão (flashcards)", 4], ["Assistir a um episódio com legenda em inglês e anotar expressões", 4], ["Ouvir um podcast em inglês por 20 minutos", 5], ["Escrever um parágrafo sobre o seu dia em inglês", 4], ["Revisar tempos verbais com exercícios (teoria)", 3], ["Falar em voz alta por 10 minutos (repetir falas ou gravar áudio)", 5], ["Conversar 15 minutos com alguém ou com um tutor", 4], ["Ler um capítulo ou artigo em inglês anotando palavras", 4]] },
  { name: "Culinária básica", stage: "Básico", steps: [["Conhecer facas, panelas e higiene na cozinha (teoria)", 1], ["Fazer ovo mexido, frito e cozido no ponto certo", 3], ["Fazer arroz soltinho com a medida certa de água", 3], ["Cozinhar feijão com tempero na panela de pressão", 2], ["Cortar cebola, tomate e cenoura com segurança", 3], ["Grelhar frango ou carne no ponto certo", 3], ["Fazer macarrão com molho de tomate caseiro", 2], ["Montar um prato completo: arroz, feijão, proteína e salada", 3]] }
];
const norm = x => String(x).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
const tplMissing = () => SK_TPL.some(t => { const k = state.skills.find(x => norm(x.name) === norm(t.name) || (t.name === "Culinária básica" && norm(x.name).startsWith("culin"))); return !k || t.steps.some(([ti]) => !k.steps.some(y => norm(y.title) === norm(ti))); });
const tplBanner = () => !localStorage.getItem("soul.sktpl") && tplMissing() ? `<div class="card sk-tpl"><div><b>Habilidades prontas para você</b><span>Direção de moto e de carro (Básico), Inglês (Intermediário) e Culinária (Básico), com 8 etapas cada, misturando teoria e prática. Não apaga nada do que você já criou.</span></div><button class="btn pr sm" data-a="skTplApply">${ic("plus")}Adicionar</button></div>` : "";
actions.skTplApply = () => {
  commit(s => { SK_TPL.forEach(t => {
    let k = s.skills.find(x => norm(x.name) === norm(t.name) || (t.name === "Culinária básica" && norm(x.name).startsWith("culin")));
    if (!k) { k = { id: uid("sk"), name: t.name, stage: t.stage, steps: [], created: iso(now()) }; s.skills.push(k); }
    else if (!k.stage) { k.stage = t.stage; k.steps.forEach(y => { if (!y.lvl) y.lvl = t.stage; }); }
    t.steps.forEach(([ti, need]) => { if (!k.steps.some(y => norm(y.title) === norm(ti))) k.steps.push({ id: uid("st"), title: ti, need, count: 0, done: false, doneAt: null, lvl: k.stage || "" }); });
  }); });
  localStorage.setItem("soul.sktpl", "1"); toast("Habilidades adicionadas");
};
/* Limpeza única (pedida pelo usuário): nas 4 habilidades prontas, remove etapas de teste que não fazem parte do modelo. Só roda depois de o modelo estar completo e uma única vez (marca sincronizada). */
const tplFind = (s, t) => s.skills.find(x => norm(x.name) === norm(t.name) || (t.name === "Culinária básica" && norm(x.name).startsWith("culin")));
function skTplCleanOnce() {
  if (state.skTplClean || (typeof meta !== "undefined" && meta.demo)) return;
  const ready = SK_TPL.every(t => { const k = tplFind(state, t); return k && t.steps.filter(([ti]) => k.steps.some(y => norm(y.title) === norm(ti))).length >= 6; });
  if (!ready) return;
  commit(s => { SK_TPL.forEach(t => { const k = tplFind(s, t), keep = new Set(t.steps.map(([ti]) => norm(ti))); if (k) k.steps = k.steps.filter(y => keep.has(norm(y.title))); }); s.skTplClean = true; });
}

function renderSkills() {
  const cards = state.skills.map(k => { const f = skillInfo(k);
    return `<article class="card sk" id="sk-${k.id}"><div class="sk-top"><div class="sk-ti"><h3 title="${esc(k.name)}">${esc(k.name)}</h3><span class="lvl">${f.label}</span></div><button class="x sm" data-a="skEdit" data-id="${k.id}" aria-label="Editar ${esc(k.name)}">${ic("pen")}</button></div>
      <div class="sk-lv">${lvBar(f.lv)}<span class="small muted num">${f.total ? `${f.done} de ${f.total} etapas` : "sem etapas"}</span></div>
      ${f.next ? `<div class="sk-next"><span class="eyebrow">Próximo passo</span><b>${esc(f.next.title)}</b></div>` : f.total ? `<div class="sk-next ok"><span class="eyebrow">Nível máximo</span><b>Todas as etapas concluídas</b></div>` : `<div class="sk-next"><span class="eyebrow">Comece aqui</span><b>Adicione a primeira etapa abaixo</b></div>`}
      <ul class="stl">${f.cur.map(t => `<li class="${t.done ? "done" : ""}">${t.need > 1 ? `<button class="rep ${t.done ? "ok" : ""}" data-a="stepBump" data-sk="${k.id}" data-id="${t.id}" aria-label="Registrar uma vez: ${esc(t.title)} (${t.count} de ${t.need})">${t.done ? ic("check") : `<b class="num">${t.count}/${t.need}</b>`}</button>` : `<label class="ck"><input type="checkbox" data-c="stepChk" data-sk="${k.id}" data-id="${t.id}" ${t.done ? "checked" : ""} aria-label="${esc(t.title)}"></label>`}<span title="${esc(t.title)}">${esc(t.title)}${t.need > 1 ? ` <small class="muted num">${t.done ? `${t.need}× feito` : `faça ${t.need}×`}</small>` : ""}</span>${t.need > 1 && (t.count > 0 || t.done) ? `<button class="x sm" data-a="stepUndo" data-sk="${k.id}" data-id="${t.id}" aria-label="Desfazer uma vez">−</button>` : ""}<button class="x sm" data-a="stepDel" data-sk="${k.id}" data-id="${t.id}" aria-label="Remover etapa">${ic("close")}</button></li>`).join("")}</ul>
      ${f.complete ? `<div class="sk-up"><span>${ic("check")} Nível ${esc(f.label)} concluído!</span>${f.nextStage ? `<button class="btn pr sm" data-a="skUp" data-id="${k.id}">Subir para ${f.nextStage}</button>` : ""}</div>` : ""}
      ${f.past ? `<div class="small muted sk-past">+ ${f.past} ${f.past === 1 ? "etapa" : "etapas"} de níveis anteriores</div>` : ""}
      <div class="sk-add"><input class="inp" maxlength="70" placeholder="Nova etapa (ex.: treinar frenagem)" data-sk="${k.id}" id="st-${k.id}" aria-label="Nova etapa de ${esc(k.name)}"><input class="inp num sk-rep" id="sn-${k.id}" inputmode="numeric" maxlength="2" value="1" aria-label="Repetições necessárias" title="Quantas vezes fazer"><button class="btn sm" data-a="stepAdd" data-id="${k.id}">${ic("plus")}Adicionar</button></div></article>`; }).join("");
  $("p-habilidades").innerHTML = `${tplBanner()}<div class="skbar"><span class="muted small">Defina etapas para cada habilidade. O nível sobe conforme você as conclui.</span><button class="btn pr sm" data-a="skNew">${ic("plus")}Nova habilidade</button></div>
    ${cards ? `<div class="skgrid">${cards}</div>` : `<div class="card"><div class="empty c"><div class="ico">${ic("medal")}</div><b>Nenhuma habilidade ainda</b><span>Crie uma habilidade que você quer melhorar, como direção de moto, e quebre em etapas.</span><button class="btn pr sm" data-a="skNew">${ic("plus")}Criar habilidade</button></div></div>`}`;
}
changes.stepChk = el => toggleStep(el.dataset.sk, el.dataset.id);
let stDel = null;
actions.stepDel = el => {
  const k = getSk(el.dataset.sk), t = k?.steps.find(x => x.id === el.dataset.id); if (!t) return; stDel = { sk: k.id, id: t.id };
  openModal(mh("Excluir esta etapa?", esc(k.name)) + `<p class="muted" style="margin:0 0 14px;line-height:1.45">“${esc(t.title)}”${t.need > 1 ? ` (${t.count} de ${t.need} feitas)` : ""}<br>Isso não pode ser desfeito.</p>
    <div class="acts"><button class="btn gh" data-a="close">Cancelar</button><button class="btn pr" data-a="stepDelYes">${ic("trash")}Excluir etapa</button></div>`);
};
actions.stepDelYes = () => { if (stDel) deleteStep(stDel.sk, stDel.id); stDel = null; closeModal(); toast("Etapa excluída"); };
actions.stepAdd = el => { const inp = $("st-" + el.dataset.id), t = inp.value.trim(); if (!t) { inp.focus(); return; } addStep(el.dataset.id, t, Number($("sn-" + el.dataset.id)?.value) || 1); if (!matchMedia("(pointer:coarse)").matches) $("st-" + el.dataset.id)?.focus(); };
actions.stepBump = el => bumpStep(el.dataset.sk, el.dataset.id, 1);
actions.stepUndo = el => bumpStep(el.dataset.sk, el.dataset.id, -1);
actions.skUp = el => { const k = getSk(el.dataset.id), f = skillInfo(k); levelUp(el.dataset.id); toast(`Agora no nível ${f.nextStage}. Adicione as novas etapas`); };
addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id?.startsWith("st-")) { e.preventDefault(); actions.stepAdd({ dataset: { id: e.target.dataset.sk } }); } });
actions.skNew = () => openSkill(null);
actions.skEdit = el => openSkill(getSk(el.dataset.id));
function openSkill(k) {
  skEd = k?.id || null;
  openModal(mh(k ? "Editar habilidade" : "Nova habilidade", "O que você quer melhorar?") +
    `<label class="lb">Nome<input class="inp" id="sk-n" maxlength="40" value="${esc(k?.name || "")}" placeholder="Ex.: Direção de moto"></label>
     <label class="lb">Nível atual<select class="inp" id="sk-s"><option value="">Automático (pelo progresso)</option>${STAGES.map(x => `<option ${k?.stage === x ? "selected" : ""}>${x}</option>`).join("")}</select></label><div class="err" id="sk-e" role="alert"></div>
     <div class="acts" id="sk-a"><button class="btn gh" data-a="close">Cancelar</button><button class="btn pr" data-a="skSave">Salvar</button></div>${k ? `<div class="acts"><button class="btn dg gh" data-a="skDel">${ic("trash")}Excluir habilidade</button></div>` : ""}
     <div class="acts" id="sk-c" hidden><span class="muted" style="align-self:center;flex:2">Excluir e perder as etapas?</span><button class="btn" data-a="skDelNo">Não</button><button class="btn pr" data-a="skDelYes">Excluir</button></div>`);
}
actions.skSave = () => { const n = $("sk-n").value.trim(); if (!n) { $("sk-e").textContent = "Dê um nome à habilidade."; $("sk-n").focus(); return; } const st = $("sk-s").value || null; if (skEd) updateSkill(skEd, n, st); else addSkill(n, st); closeModal(); toast("Habilidade salva"); };
actions.skDel = () => { $("sk-a").hidden = true; $("sk-c").hidden = false; };
actions.skDelNo = () => { $("sk-c").hidden = true; $("sk-a").hidden = false; };
actions.skDelYes = () => { deleteSkill(skEd); closeModal(); toast("Habilidade excluída"); };
addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "sk-n") { e.preventDefault(); actions.skSave(); } });
