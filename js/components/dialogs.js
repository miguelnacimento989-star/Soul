/* Janelas compartilhadas: captura rápida, prioridades, objetivos, revisão semanal, seus dados (backup). */

/* ---------- Captura rápida (reutiliza o cadastro de Lembretes) ---------- */
let capKind = "task", capDue = null;
actions.capture = () => {
  capKind = "task"; capDue = null;
  openModal(mh("Captura rápida", "Registre agora, organize depois") +
    `<div class="seg" role="group" aria-label="Tipo"><button data-a="capKind" data-k="task" aria-pressed="true">${ic("tasks")} Tarefa</button><button data-a="capKind" data-k="idea" aria-pressed="false">${ic("bulb")} Ideia</button></div>
     <input class="inp" id="cap-t" maxlength="100" placeholder="O que você quer registrar?" autocomplete="off" autofocus>
     <div class="tabs cap-due" role="group" aria-label="Data" id="cap-due"><button class="tab" data-a="capDue" data-v="" aria-pressed="true">Sem data</button><button class="tab" data-a="capDue" data-v="0" aria-pressed="false">Hoje</button><button class="tab" data-a="capDue" data-v="1" aria-pressed="false">Amanhã</button><label class="tab dpick" aria-pressed="false">Escolher data<input type="date" id="cap-d" data-c="capDate" aria-label="Escolher data"></label></div>
     <div class="err" id="cap-e" role="alert"></div>
     <div class="acts"><button class="btn gh" data-a="close">Cancelar</button><button class="btn pr" data-a="capSave">Salvar</button></div>`);
};
actions.capKind = el => { capKind = el.dataset.k; el.parentElement.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b === el))); $("cap-t").focus(); };
const capMark = v => { document.querySelectorAll("#cap-due .tab").forEach(t => t.setAttribute("aria-pressed", String(t.dataset.v === v || (v === "pick" && t.classList.contains("dpick"))))); };
actions.capDue = el => { const v = el.dataset.v; capDue = v === "" ? null : iso(addDays(now(), +v)); $("cap-d").value = ""; capMark(v); };
changes.capDate = el => { capDue = el.value || null; capMark(el.value ? "pick" : ""); };
actions.capSave = () => {
  const t = $("cap-t").value.trim(); if (!t) { $("cap-e").textContent = "Escreva algo para salvar."; $("cap-t").focus(); return; }
  addReminder({ title: t, kind: capKind, due: capDue, cat: "Pessoal", prio: "med" }); closeModal(); toast(capKind === "idea" ? "Ideia registrada" : "Lembrete criado");
};
addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "cap-t") { e.preventDefault(); actions.capSave(); } });
addEventListener("keydown", e => { // atalho "N" para captura rápida fora de campos de texto
  if (e.key.toLowerCase() === "n" && !e.ctrlKey && !e.metaKey && !e.altKey && !modalOpen() && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && !e.target.isContentEditable) { e.preventDefault(); actions.capture(); }
});

/* ---------- Metas da semana (até 3, números simples) ---------- */
let goalEd = null;
const GOAL_EX = [["Exercício", "Fazer exercício", 3, "vezes", 1], ["Leitura", "Ler", 30, "páginas", 10], ["Estudo", "Estudar", 3, "h", 0.5]];
function openGoal(g) {
  goalEd = { id: g?.id || null, week: g?.week || iso(weekStart(now())) };
  openModal(mh(g ? "Editar meta" : "Nova meta", "Algo simples que você quer bater nesta semana") +
    (g ? "" : `<div class="tabs" role="group" aria-label="Exemplos">${GOAL_EX.map((x, i) => `<button class="tab" data-a="goalEx" data-i="${i}">${x[0]}</button>`).join("")}</div>`) +
    `<label class="lb">Meta<input class="inp" id="g-t" maxlength="60" value="${esc(g?.title || "")}" placeholder="Ex.: Correr ou fazer cardio" autofocus></label>
     <div class="two"><label class="lb">Quanto<input class="inp num" id="g-n" inputmode="decimal" value="${g ? fmtN(g.target) : ""}" placeholder="3"></label><label class="lb">Unidade<input class="inp" id="g-u" maxlength="14" value="${esc(g?.unit || "")}" placeholder="vezes, páginas, h"></label></div>
     <div class="two"><label class="lb">Cada toque no + soma<input class="inp num" id="g-s" inputmode="decimal" value="${g ? fmtN(g.step) : "1"}"></label>${g ? `<label class="lb">Feito até agora<input class="inp num" id="g-v" inputmode="decimal" value="${fmtN(g.value)}"></label>` : ""}</div>
     <div class="err" id="g-e" role="alert"></div>
     <div class="acts" id="g-a"><button class="btn gh" data-a="close">Cancelar</button><button class="btn pr" data-a="goalSave">Salvar</button></div>${g ? `<div class="acts"><button class="btn dg gh" data-a="goalDel">${ic("trash")}Excluir meta</button></div>` : ""}
     <div class="acts" id="g-c" hidden><span class="muted" style="align-self:center;flex:2">Excluir esta meta?</span><button class="btn" data-a="goalDelNo">Não</button><button class="btn pr" data-a="goalDelYes">Excluir</button></div>`);
}
const numIn = v => Number(String(v).trim().replace(",", "."));
actions.goalEx = el => { const x = GOAL_EX[+el.dataset.i]; $("g-t").value = x[1]; $("g-n").value = fmtN(x[2]); $("g-u").value = x[3]; $("g-s").value = fmtN(x[4]); };
actions.goalNew = () => { if (goalsOf(weekStart(now())).length >= 3) { toast("Máximo de 3 metas por semana", true); return; } openGoal(null); };
actions.goalEdit = el => { const g = state.goals.find(x => x.id === el.dataset.id); if (g) openGoal(g); };
actions.goalSave = () => {
  const t = $("g-t").value.trim(), n = numIn($("g-n").value), st = numIn($("g-s").value), v = $("g-v") ? numIn($("g-v").value) : 0, e = $("g-e");
  if (!t) { e.textContent = "Escreva a meta."; $("g-t").focus(); return; }
  if (!(n > 0) || n > 9999) { e.textContent = "Informe quanto quer alcançar (maior que zero)."; $("g-n").focus(); return; }
  if (!(st > 0) || st > n) { e.textContent = "O valor do toque deve ser maior que zero e não passar da meta."; $("g-s").focus(); return; }
  if (!(v >= 0)) { e.textContent = "O valor feito não pode ser negativo."; return; }
  const d = { title: t, target: r1(n), unit: $("g-u").value.trim(), step: r1(st) };
  if (goalEd.id) updateGoal(goalEd.id, { ...d, value: r1(v) }); else if (!addGoal({ ...d, week: goalEd.week })) { e.textContent = "Esta semana já tem 3 metas."; return; }
  closeModal(); toast("Meta salva");
};
actions.goalDel = () => { $("g-a").hidden = true; $("g-c").hidden = false; };
actions.goalDelNo = () => { $("g-c").hidden = true; $("g-a").hidden = false; };
actions.goalDelYes = () => { deleteGoal(goalEd.id); closeModal(); toast("Meta excluída"); };

/* ---------- Meta de água ---------- */
actions.waterCfg = () => {
  const c = state.settings;
  openModal(mh("Meta de água", "Calculada pelo seu peso") +
    `<div class="two"><label class="lb">Peso (kg)<input class="inp num" id="w-kg" inputmode="decimal" value="${fmtN(c.weightKg)}"></label><label class="lb">Tamanho do copo<select class="inp" id="w-cup">${[200, 250, 300, 400, 500].map(v => `<option ${v === c.cupMl ? "selected" : ""} value="${v}">${v} ml</option>`).join("")}</select></label></div>
     <div class="hint" id="w-pv"></div><div class="hint">Referência geral de cerca de 35 ml por kg, dividida em copos. Não substitui orientação médica.</div><div class="err" id="w-e" role="alert"></div>
     <div class="acts"><button class="btn gh" data-a="close">Cancelar</button><button class="btn pr" data-a="waterSave">Salvar</button></div>`);
  waterPv();
};
function waterPv() { const kg = numIn($("w-kg").value), cup = +$("w-cup").value; if (!(kg >= 30 && kg <= 300)) { $("w-pv").textContent = ""; return; } const n = Math.max(1, Math.round(kg * 35 / cup)); $("w-pv").innerHTML = `Meta: <b class="num">${n} copos</b> de ${cup} ml = <b class="num">${fmtN(n * cup / 1000)} L</b> por dia`; }
document.addEventListener("input", e => { if (e.target.id === "w-kg") waterPv(); }); changes.waterCup = waterPv; document.addEventListener("change", e => { if (e.target.id === "w-cup") waterPv(); });
actions.waterSave = () => { const kg = numIn($("w-kg").value); if (!(kg >= 30 && kg <= 300)) { $("w-e").textContent = "Informe um peso entre 30 e 300 kg."; return; } setWaterSettings(r1(kg), +$("w-cup").value); closeModal(); toast("Meta de água atualizada"); };

/* ---------- Revisão semanal ---------- */
let revWs = null;
actions.openReview = el => openReview(pd(el.dataset.id));
function openReview(ws) {
  revWs = ws; const at = now(), k = iso(ws), D = reviewData(ws, at), rv = state.reviews[k] || { q1: "", q2: "", q3: "" }, cur = iso(weekStart(at));
  const nxt = iso(addDays(ws, 7)) <= cur;
  openModal(mh("Revisão da semana", weekRange(ws) + (k === cur ? " · semana atual" : "")) +
    `<div class="rv-nav"><button class="x sm" data-a="revNav" data-d="-7" aria-label="Semana anterior">${ic("chl")}</button><button class="x sm" data-a="revNav" data-d="7" ${nxt ? "" : "disabled"} aria-label="Próxima semana">${ic("chr")}</button></div>
     <div class="rv-sum"><div><b class="num">${D.st.done}<small>/${D.st.planned}</small></b><span>atividades</span></div><div><b class="num">${D.goals.length ? `${D.goalsDone}<small>/${D.goals.length}</small>` : "—"}</b><span>metas</span></div><div><b class="num">${D.steps}</b><span>etapas de habilidades</span></div><div><b class="num">${D.pages}</b><span>páginas lidas</span></div></div>
     ${D.pending.length ? `<div class="rv-p"><span class="eyebrow">Ficaram pendentes (${D.pending.length})</span><ul>${D.pending.slice(0, 5).map(p => `<li>${esc(p.name)} <span class="dim">· ${DAYS_S[dow(p.date)]} ${p.date.getDate()}</span></li>`).join("")}${D.pending.length > 5 ? `<li class="dim">+ ${D.pending.length - 5} outras</li>` : ""}</ul></div>` : ""}
     <label class="lb">O que consegui realizar nesta semana?<textarea class="inp" id="rv1" rows="2" maxlength="600">${esc(rv.q1)}</textarea></label>
     <label class="lb">O que ficou pendente?<textarea class="inp" id="rv2" rows="2" maxlength="600">${esc(rv.q2)}</textarea></label>
     <label class="lb">O que quero melhorar na próxima semana?<textarea class="inp" id="rv3" rows="2" maxlength="600">${esc(rv.q3)}</textarea></label>
     <div class="acts"><button class="btn gh" data-a="close">Agora não</button><button class="btn pr" data-a="revSave">Salvar revisão</button></div>`, { wide: true });
}
actions.revNav = el => openReview(addDays(revWs, +el.dataset.d));
actions.revSave = () => {
  const q = { q1: $("rv1").value, q2: $("rv2").value, q3: $("rv3").value };
  if (!q.q1.trim() && !q.q2.trim() && !q.q3.trim()) { toast("Escreva ao menos uma resposta", true); return; }
  saveReview(iso(revWs), q); closeModal(); toast("Revisão salva");
};

/* ---------- Seus dados: exportar / importar ---------- */
const blobToDataUrl = b => new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(b); });
actions.openData = () => {
  const n = state; const cv = Object.keys(coverUrls).length;
  openModal(mh("Seus dados", "Ficam somente neste navegador") +
    `<p class="hint" style="margin-top:0">Hoje: ${n.skills.length} habilidades · ${n.goals.length} metas · ${n.reminders.length} lembretes · ${n.library.books.length} livros (${cv} capas) · ${n.readingLog.length} sessões de leitura · ${Object.keys(n.routine.checks).length} conclusões na rotina.</p>
     <div class="small muted" id="dg" style="margin-top:10px">Verificando capas…</div>
     <div class="acts end" style="margin-top:12px"><button class="btn sm" data-a="avatarPick">Trocar foto de perfil</button><input type="file" id="av-file" accept="image/*" hidden data-c="avatarFile"></div>
     <div class="acts"><button class="btn pr" data-a="doExport">${ic("download")}Exportar backup</button><label class="btn" tabindex="0">${ic("upload")}Importar<input type="file" accept=".json,application/json" hidden data-c="doImport"></label></div>
     <div class="demo-b"><div><b>Exemplos para visualizar</b><span class="small muted">${hasDemo() ? "Exemplos carregados. Seus dados reais não foram alterados." : "Metas, habilidades e lembretes de exemplo. Dá para remover depois."}</span></div><button class="btn sm" data-a="${hasDemo() ? "demoOff" : "demoOn"}">${hasDemo() ? "Remover exemplos" : "Carregar exemplos"}</button></div>
     <p class="hint">Os dados pertencem ao endereço onde o app está aberto. Abrir de outro endereço ou trocar de navegador mostra um Soul vazio — por isso, exporte um backup de vez em quando. Antes de importar, uma cópia interna do estado atual é guardada.</p><div id="imp-r"></div><div class="brand-f" aria-label="Soul: System, Organization, Unity, Life"><b>S</b>ystem · <b>O</b>rganization · <b>U</b>nity · <b>L</b>ife</div>`);
  fillDiag();
};
async function fillDiag() { // mostra onde as capas estão; ajuda a entender "sumiram"
  const c = await coverCounts(), el = $("dg"); if (!el) return;
  const addr = location.protocol === "file:" ? decodeURIComponent(location.pathname).split("/").slice(-3).join("/") : location.origin;
  el.textContent = `Capas: ${Object.keys(coverUrls).length} carregadas (banco novo ${c.n} · banco antigo ${c.o}) · aberto em …/${addr}`;
}
actions.doExport = async () => {
  const covers = {}, blobs = await coverAll(); for (const [id, b] of Object.entries(blobs)) covers[id] = await blobToDataUrl(b);
  const data = JSON.stringify({ format: "soul-backup", version: 2, exportedAt: new Date().toISOString(), state, covers });
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type: "application/json" })); a.download = `soul-backup-${todayIso()}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast("Backup exportado");
};
let pendingImport = null;
changes.doImport = async el => {
  const f = el.files[0]; if (!f) return; const box = $("imp-r");
  try {
    const o = JSON.parse(await f.text()); let raw, covers = {};
    if ((o.format === "soul-backup" || o.format === "lifeos-pro-backup") && o.state) { raw = o.state; covers = o.covers || {}; }
    else if (o.format === "lifeos-v1-export" && o.data) { raw = { ...defaults(), ...v1ToRaw(o.data) }; covers = o.covers || {}; }
    else throw new Error("Formato não reconhecido");
    const s = sanitize(raw); pendingImport = { s, covers };
    box.innerHTML = `<div class="rv-p"><span class="eyebrow">Arquivo válido</span><ul><li>${s.library.books.length} livros · ${s.reminders.length} lembretes · ${s.skills.length} habilidades · ${s.goals.length} metas</li><li>${Object.keys(s.routine.checks).length} conclusões na rotina · ${Object.keys(covers).length} capas</li></ul><p class="hint">Importar <b>substitui</b> os dados atuais (uma cópia de segurança interna é guardada antes).</p><div class="acts"><button class="btn gh" data-a="impNo">Cancelar</button><button class="btn pr" data-a="impYes">Substituir e importar</button></div></div>`;
  } catch (e) { box.innerHTML = `<div class="err" role="alert">Não consegui ler este arquivo: ${esc(e.message)}.</div>`; }
};
const v1ToRaw = d => { const raw = {}; if (d.sheet && Array.isArray(d.sheet.rows)) raw.routine = { rows: d.sheet.rows, checks: d.sheet.checks || [] }; if (d.library && Array.isArray(d.library.books)) raw.library = d.library; if (d.reminders && Array.isArray(d.reminders.items)) raw.reminders = d.reminders.items; return raw; };
actions.impNo = () => { pendingImport = null; $("imp-r").innerHTML = ""; };
actions.impYes = async () => {
  if (!pendingImport) return; const { s, covers } = pendingImport; pendingImport = null;
  snapshotBackup("pre-import"); cancelDraft();
  for (const id of Object.keys(coverUrls)) await coverDelete(id);
  for (const [id, url] of Object.entries(covers)) { try { await coverSave(id, await (await fetch(url)).blob()); } catch {} }
  replaceState(s); closeModal(); toast("Dados importados");
};

/* ---------- Exemplos (só para visualizar; ids "demo-…" permitem remover sem tocar nos dados reais) ---------- */
const hasDemo = () => [...state.goals, ...state.skills, ...state.reminders].some(x => x.id.startsWith("demo-"));
actions.demoOn = () => {
  if (hasDemo()) return; const at = now(), ws = iso(weekStart(at)), d = n => iso(addDays(at, n));
  const sk = (id, name, steps) => ({ id, name, created: iso(at), steps: steps.map(([t, done], i) => ({ id: `${id}-${i}`, title: t, done, doneAt: done ? iso(at) : null })) });
  commit(s => {
    const free = 3 - s.goals.filter(g => g.week === ws).length;
    [["Fazer cardio ou exercício", 3, "vezes", 1, 1], ["Ler 30 páginas", 30, "páginas", 10, 10], ["Estudar", 3, "h", 0.5, 1.5]].slice(0, Math.max(0, free)).forEach(([title, target, unit, step, value], i) => s.goals.push({ id: "demo-g" + i, title, week: ws, target, unit, step, value, doneAt: null }));
    s.skills.push(sk("demo-sk1", "Direção de moto", [["Frenagem de emergência", true], ["Curvas em baixa velocidade", true], ["Equilíbrio em baixa velocidade", false], ["Rodar na chuva", false], ["Garupa com segurança", false], ["Estrada em velocidade de cruzeiro", false]]));
    s.skills.push(sk("demo-sk2", "Direção de carro", [["Baliza em vaga apertada", true], ["Ladeira com câmbio manual", false], ["Dirigir à noite", false], ["Estrada com ultrapassagens", false], ["Estacionar em ladeira", false]]));
    [["Marcar dentista", d(1), "med", "Saúde", "task"], ["Pagar boleto do cartão", d(0), "high", "Pessoal", "task"], ["Renovar seguro da moto", d(5), "med", "Pessoal", "task"], ["App de receitas", null, "low", "Projetos", "idea"]]
      .forEach(([title, due, prio, cat, kind], i) => s.reminders.push({ id: "demo-r" + i, title, desc: "", cat, prio, due, time: null, done: false, doneAt: null, kind, created: iso(at) }));
  });
  closeModal(); toast("Exemplos carregados");
};
actions.demoOff = () => { commit(s => { s.goals = s.goals.filter(x => !x.id.startsWith("demo-")); s.skills = s.skills.filter(x => !x.id.startsWith("demo-")); s.reminders = s.reminders.filter(x => !x.id.startsWith("demo-")); }); closeModal(); toast("Exemplos removidos"); };
