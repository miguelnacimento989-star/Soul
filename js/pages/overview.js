/* Visão Geral — painel de uma tela só. Só lê dados (via domain.js); nenhum registro próprio.
   Linha 1: Agora · Metas da semana · Leitura   |   Linha 2: Agenda do dia   |   Linha 3: Lembretes · Água · Habilidades */
const STATUS_LABEL = { done: "Concluída", now: "Em andamento", next: "A seguir", late: "Pendente", future: "Mais tarde", past: "Madrugada" };
const greet = () => { const h = now().getHours(); return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite"; };
const dateTxt = () => cap(now().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }));
const fmtDur = m => { m = Math.max(1, Math.round(m)); return m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}min` : ""}` : `${m}min`; };
const iconFor = n => { n = n.toLowerCase(); return /treino|academia/.test(n) ? "dumbbell" : /corrida/.test(n) ? "run" : /pedal/.test(n) ? "bike" : /trabalho|projeto/.test(n) ? "briefcase" : /estud|program|leitura|livro/.test(n) ? "book" : /dormir|descanso/.test(n) ? "moon" : "target"; };

/* ---- Animações da Visão Geral ----
   Toda renderização recria o HTML, então o "valor anterior" fica guardado aqui: barras e copos animam DE onde estavam PARA onde foram.
   ovEnter = entrada da página (cartões surgem em sequência); ovFx = efeito de uma vez só pedido por uma ação (concluir, somar, registrar). */
let ovPrev = {}, ovEnter = true, ovSlide = 0; const ovFxSet = new Set();
const ovReduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const ovFx = k => ovFxSet.add(k), ovFxTake = k => ovFxSet.delete(k);
const ovFrom = (k, v, d = 0) => { const p = ovPrev[k]; ovPrev[k] = v; return p === undefined ? d : p; };
function ovReset() { ovPrev = {}; ovFxSet.clear(); ovEnter = true; ovSlide = 0; }
function ovCount() { // números que "contam" até o novo valor
  if (ovReduce()) return;
  document.querySelectorAll("[data-cu]").forEach(el => {
    const to = +el.dataset.cu, from = +el.dataset.from; if (from === to) return; const t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / 700), v = from + (to - from) * (1 - Math.pow(1 - k, 3)); el.textContent = fmtN(Math.round(v * 10) / 10); if (k < 1 && el.isConnected) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}

function dayMessage(list, nx, at) {
  if (!list.length) return "Nada planejado para hoje.";
  if (list.every(a => a.done)) return "Todas as atividades de hoje foram concluídas.";
  if (nx) return nx.status === "now" ? `Em andamento: ${nx.name}, até ${nx.end}.` : `Próxima atividade: ${nx.name}, às ${nx.time}.`;
  const late = list.filter(a => a.status === "late").length;
  return late ? `${late} ${late > 1 ? "atividades ficaram" : "atividade ficou"} sem conclusão hoje.` : "Sem mais atividades por hoje.";
}

/* ---- 1 · Agora (destaque) ---- */
function Hero(list, nx, at) {
  const nm = at.getHours() * 60 + at.getMinutes(), done = list.filter(a => a.done).length;
  let body;
  if (nx) {
    const rest = nx.status === "now" ? `termina em ${fmtDur(nx.e - nm)}` : `começa em ${fmtDur(nx.s - nm)}`;
    const after = list.find(a => !a.done && a.s > nx.s && a.id !== nx.id);
    body = `<div class="hero-main"><div class="ico lg">${ic(iconFor(nx.name))}</div><div class="hero-t"><h2 class="hero-title" title="${esc(nx.name)}">${esc(nx.name)}</h2><div class="hero-time num">${nx.time} – ${nx.end} · ${rest}</div></div></div>
      <div class="hero-act"><button class="btn pr" data-a="todayToggle" data-id="${nx.id}">${ic("check")}Concluir</button><span class="hero-nx small">${after ? `Depois: ${esc(after.name)} · ${after.time}` : "Última atividade do dia"}</span></div>`;
  } else if (!list.length) body = `<div class="hero-main"><div class="ico lg">${ic("cal")}</div><div class="hero-t"><h2 class="hero-title">Nada planejado</h2><div class="hero-time">Defina atividades na Rotina.</div></div></div><div class="hero-act"><a class="btn" href="#rotina-semanal">Abrir Rotina</a></div>`;
  else {
    const open = list.filter(a => !a.done && a.status === "late").length;
    body = `<div class="hero-main"><div class="ico lg">${ic(open ? "clock" : "check")}</div><div class="hero-t"><h2 class="hero-title">${open ? "Sem mais atividades" : "Dia concluído"}</h2><div class="hero-time">${open ? `${open} sem conclusão hoje` : `${list.length} de ${list.length} feitas`}</div></div></div>`;
  }
  const live = nx?.status === "now", fxh = ovFxTake("hero"), hp = pc(done, list.length), hfrom = ovFrom("hero", hp);
  const foot = list.length ? `<div class="hero-ft"><div class="bar"><span style="width:${hp}%;--from:${hfrom}%"></span></div><span class="small num">${done} de ${list.length} hoje</span></div>` : "";
  return `<article class="card hl hero ${live ? "live" : ""} ${fxh ? "fx-done" : ""}"><div class="hero-top"><span class="eyebrow">${nx?.status === "now" ? "Agora" : "A seguir"}</span>${nx ? `<span class="pill am"><i></i>${STATUS_LABEL[nx.status]}</span>` : ""}</div>${body}${foot}</article>`;
}

const sameTpl = gs => state.goalTpl.length === gs.length && gs.every((g, i) => { const t = state.goalTpl[i]; return t && t.title === g.title && t.target === g.target && t.unit === g.unit && t.auto === g.auto; });
const goalTplRow = gs => state.goalTpl?.length
  ? `<div class="gtpl"><span>${ic("check")} Metas fixas: repetem toda semana</span>${state.goalTpl.some(t => !gs.some(g => g.title === t.title)) && gs.length < MAXG ? `<button data-a="goalTplApply">Adicionar as fixas</button>` : ""}${sameTpl(gs) ? "" : `<button data-a="goalTplSet">Usar as atuais</button>`}<button data-a="goalTplOff">Desligar</button></div>`
  : `<div class="gtpl"><button data-a="goalTplSet">${ic("plus")} Repetir estas metas toda semana</button></div>`;
/* ---- 2 · Metas da semana ---- */
function GoalsCard(at) {
  const ws = weekStart(at), gs = goalsOf(ws), prevN = goalsOf(addDays(ws, -7)).length;
  const head = `<h2>Metas da semana <span class="ch-r">${gs.length ? `<span class="cnt num">${gs.filter(goalDone).length}/${gs.length}</span>` : ""}${gs.length && gs.length < MAXG ? `<button class="x sm" data-a="goalNew" aria-label="Nova meta">${ic("plus")}</button>` : ""}</span></h2>`;
  if (!gs.length) return `<article class="card goals">${head}<div class="empty c"><div class="ico">${ic("target")}</div><b>Defina suas metas da semana</b><span>Até 6 metas simples: “correr 3 vezes”, “ler 30 páginas” ou só “meditar”. Algumas se contam sozinhas.</span>
    <div class="row2">${state.goalTpl?.length ? `<button class="btn pr sm" data-a="goalTplApply">${ic("plus")}Usar minhas metas fixas</button><button class="btn sm" data-a="goalNew">Criar outra</button>` : `<button class="btn pr sm" data-a="goalNew">${ic("plus")}Definir metas</button>`}${prevN ? `<button class="btn sm" data-a="goalRepeat">Repetir da semana passada</button>` : ""}</div></div></article>`;
  return `<article class="card goals">${head}<ul class="glist">${gs.map(g => { const ok = goalDone(g), gf = ovFrom("g:" + g.id, goalPct(g)), fxg = ovFxTake("g:" + g.id), yn = g.target === 1 && !g.unit && !g.auto, left = Math.max(0, r1(g.target - g.value));
    const sub = ok ? "Meta batida" : yn ? "Pendente" : `${fmtN(g.value)} de ${fmtN(g.target)}${g.unit ? " " + esc(g.unit) : ""} · faltam ${fmtN(left)}`;
    return `<li class="${ok ? "done" : ""} ${fxg ? "fx" : ""} ${fxg && ok ? "fx-ok" : ""}"><button class="gbody" data-a="goalEdit" data-id="${g.id}" aria-label="Editar meta: ${esc(g.title)}"><span class="gring" style="--p:${goalPct(g)}">${ic(ok ? "check" : goalIcon(g))}</span><span class="gmain"><span class="g1"><b title="${esc(g.title)}">${esc(g.title)}</b>${g.auto ? `<i class="gauto">auto</i>` : ""}</span><small class="num">${sub}</small><span class="bar ${ok ? "ok" : ""}"><span style="width:${goalPct(g)}%;--from:${gf}%"></span></span></span></button>
      <button class="x" data-a="goalBump" data-id="${g.id}" aria-label="${g.auto === "water" ? "Registrar um copo de água" : g.auto ? "Abrir para registrar" : `Somar ${fmtN(g.step)} em`}: ${esc(g.title)}">${ic(yn ? "check" : "plus")}</button></li>`; }).join("")}</ul>${goalTplRow(gs)}</article>`;
}

/* ---- 3 · Leitura (setas entre os livros em leitura) ---- */
let ovBook = null;
function ReadingCard(at) {
  const list = state.library.books.filter(b => b.status === "reading"), ws = weekStart(at), pg = pagesInWeek(ws);
  if (!list.length) return `<article class="card read"><h2>Leitura <a class="more" href="#biblioteca">Biblioteca</a></h2><div class="empty c"><div class="ico">${ic("book")}</div><b>Nenhum livro em leitura</b><span>Escolha o próximo na Biblioteca.</span></div></article>`;
  const b = list.find(x => x.id === ovBook) || effFeatured() || list[0], i = list.indexOf(b);
  const has = b.page !== null && b.total > 0, p = has ? b.page / b.total * 100 : 0, pf = ovFrom("rd:" + b.id, p), sl = ovSlide, fxr = ovFxTake("read"); ovSlide = 0;
  const nav = list.length > 1 ? `<span class="rnav"><button class="x sm" data-a="readNav" data-d="-1" aria-label="Livro anterior">${ic("chl")}</button><span class="num small muted">${i + 1}/${list.length}</span><button class="x sm" data-a="readNav" data-d="1" aria-label="Próximo livro">${ic("chr")}</button></span>` : "";
  return `<article class="card read ${sl ? (sl > 0 ? "slide-r" : "slide-l") : ""} ${fxr ? "fx" : ""}"><h2>Leitura ${nav}</h2>
    <button class="read-b" data-a="openProgress" data-id="${b.id}" aria-label="Atualizar progresso de ${esc(b.title)}"><div class="rcov">${Cover(b)}</div><div class="rinf"><b title="${esc(b.title)}">${esc(b.title)}</b>
    ${has ? `<span class="muted small num">Página ${b.page} de ${b.total}</span><div class="bar"><span style="width:${p}%;--from:${pf}%"></span></div><span class="small num">${fp(p)}% · restam ${b.total - b.page}</span>` : `<span class="muted small">Páginas ainda não preenchidas</span>`}</div></button>
    <div class="read-f">${has ? `<span class="rq2"><input class="inp" id="rd-n" type="number" inputmode="numeric" min="1" placeholder="Págs. lidas" aria-label="Páginas lidas agora em ${esc(b.title)}" data-book="${b.id}"><button class="btn pr sm" data-a="readQuick" data-id="${b.id}">Registrar</button></span>` : `<button class="btn sm" data-a="openProgress" data-id="${b.id}">Informar páginas</button>`}<span class="small muted num rwk">${pg} ${pg === 1 ? "pág." : "págs."} na semana</span></div></article>`;
}

/* ---- Agenda do dia ---- */
function Timeline(list) {
  const cnt = list.length ? `${list.filter(a => a.done).length} de ${list.length}` : "";
  const items = list.length ? list.map((a, ix) => `<li class="tl-i ${a.status}" style="--i:${ix}"><time class="num">${a.time}</time><div class="tl-dot"></div>
      <div class="tl-c"><button class="tl-body" data-a="openAct" data-id="${a.id}" aria-label="Abrir ${esc(a.name)}, ${STATUS_LABEL[a.status]}"><span class="ico sm">${ic(a.done ? "check" : iconFor(a.name))}</span><span class="tt"><strong title="${esc(a.name)}">${esc(a.name)}</strong><small class="num">${a.time} – ${a.end}</small></span></button>
      <button class="tick ${ovFxTake("tl:" + a.id) ? "pop" : ""}" data-a="todayToggle" data-id="${a.id}" aria-pressed="${a.done}" aria-label="${a.done ? "Desfazer conclusão" : "Concluir"}: ${esc(a.name)}">${a.done ? ic("check") : ""}</button></div></li>`).join("")
    : `<li class="tl-empty">Nenhuma atividade planejada para hoje. Planeje na <a href="#rotina-semanal">Rotina Semanal</a>.</li>`;
  return `<section class="card tl"><h2>Agenda do dia <span class="cnt num">${cnt}</span></h2><ol class="tl-list" id="timeline">${items}</ol></section>`;
}

/* ---- Lembretes ---- */
function RemindersCard(at) {
  const open = state.reminders.filter(r => !r.done).sort(sortRem), top = open.slice(0, 3);
  const head = `<h2>Lembretes <span class="ch-r"><button class="x sm" data-a="capture" aria-label="Novo lembrete">${ic("plus")}</button></span></h2>`;
  if (!open.length) return `<article class="card rems">${head}<div class="empty c"><div class="ico">${ic("check")}</div><b>Tudo em dia</b><span>Nenhuma tarefa pendente.</span></div></article>`;
  return `<article class="card rems">${head}<ul class="rlist2">${top.map(r => { const rk = dueRank(r, at); return `<li class="${rk === 0 ? "lt" : ""}"><button class="tick sq" data-a="remToggle" data-id="${r.id}" aria-pressed="false" aria-label="Concluir: ${esc(r.title)}"></button><b class="rt1" title="${esc(r.title)}">${esc(r.title)}</b><small class="rdue">${r.kind === "idea" && !r.due ? "Ideia" : esc(r.due ? dueShort(r, at) : "Sem prazo")}</small></li>`; }).join("")}</ul>
    <div class="card-f small"><span class="muted">${open.length} ${open.length === 1 ? "pendente" : "pendentes"}</span><a class="more" href="#lembretes">Ver todos</a></div></article>`;
}
function dueLabel(r, at = now()) {
  if (r.done) return "Concluído"; if (!r.due) return "Sem prazo"; const tk = iso(at), t = r.time ? ` · ${r.time}` : "";
  if (r.due === tk) return "Hoje" + t; if (r.due === iso(addDays(at, 1))) return "Amanhã" + t; if (r.due < tk) return "Atrasado · " + fmtBR(r.due).slice(0, 5) + t;
  return fmtBR(r.due).slice(0, 5) + t;
}

/* ---- Água ---- */
function WaterCard(at) {
  const cfg = waterCfg(), k = iso(at), n = waterCupsOf(k, cfg), ml = state.water[k] || 0, pace = waterPace(at, cfg), L = v => fmtN(v / 1000);
  const pn = ovFrom("water", n), pml = ovFrom("waterMl", ml), wpf = pml / cfg.goal * 100;
  const cups = Array.from({ length: cfg.cups }, (_, i) => `<button class="cup ${i < n ? "on" : ""} ${i < n && i >= pn ? "new" : ""} ${i >= n && i < pn ? "drain" : ""} ${i === pace - 1 && n < pace ? "pace" : ""}" style="--i:${Math.max(0, i - pn)}" data-a="waterSet" data-n="${i + 1}" aria-pressed="${i < n}" aria-label="${i + 1}º copo, ${cfg.cup} ml, às ${hhmm(waterSlot(i + 1, cfg))}" title="${hhmm(waterSlot(i + 1, cfg))}"></button>`).join("");
  const nx = waterNext(n, at, cfg);
  const nxt = !nx ? `<span class="wn-t ok">Meta batida — bom trabalho</span>`
    : nx.d <= 0 ? `<span class="wn-t late">Beba agora <b class="num">${hhmm(nx.t)}</b></span>`
    : `<span class="wn-t">Próximo copo <b class="num">${hhmm(nx.t)}</b></span><span class="wn-d">em ${fmtDur(nx.d)}</span>`;
  const msg = n >= cfg.cups ? "Meta de hoje batida" : n >= pace ? "No ritmo de hoje" : `Faltam ${pace - n} ${pace - n === 1 ? "copo" : "copos"} para o ritmo`;
  return `<article class="card water"><h2>Água <button class="x sm" data-a="waterCfg" aria-label="Ajustar meta de água">${ic("gear")}</button></h2>
    <div class="w-top"><b class="w-big num" data-cu="${ml / 1000}" data-from="${pml / 1000}">${L(ml)}</b><span class="muted">de ${L(cfg.goal)} L</span></div>
    <div class="bar ${n >= cfg.cups ? "ok" : ""}"><span style="width:${Math.min(100, ml / cfg.goal * 100)}%;--from:${Math.min(100, wpf)}%"></span></div>
    <div class="wn ${nx && nx.d <= 0 ? "late" : ""}" role="status">${nxt}${nx && nx.d > 0 ? `<i class="wn-bar"><s style="width:${Math.round(nx.f * 100)}%"></s></i>` : ""}</div>
    <div class="cups" role="group" aria-label="Copos de ${cfg.cup} ml">${cups}</div>
    <div class="small muted w-msg">${msg} · cada copo ${cfg.cup} ml</div></article>`;
}

/* ---- Habilidades ---- */
const lvBar = (lv, prev) => `<span class="lvb" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => `<i class="${i <= lv ? "on" : ""} ${i <= lv && i > prev ? "n" : ""}" style="--i:${Math.max(0, i - prev - 1)}"></i>`).join("")}</span>`;
function SkillsCard() {
  const head = n => `<h2>Habilidades <a class="more" href="#habilidades">${n ? "Ver todas" : ""}</a></h2>`;
  if (!state.skills.length) return `<article class="card skills">${head(0)}<div class="empty c"><div class="ico">${ic("medal")}</div><b>Evolua suas habilidades</b><span>Crie etapas e acompanhe seu nível.</span><a class="btn pr sm" href="#habilidades">${ic("plus")}Criar habilidade</a></div></article>`;
  const list = state.skills.slice(0, 2);
  return `<article class="card skills">${head(1)}<ul class="sklist">${list.map(k => { const f = skillInfo(k), pl = ovFrom("lv:" + k.id, f.lv, -1), fxk = ovFxTake("sk:" + k.id);
    return `<li class="${fxk ? "fx" : ""} ${pl >= 0 && f.lv > pl ? "up" : ""}"><div class="sk-h"><span class="sk-hn">${skIc(k)}<b title="${esc(k.name)}">${esc(k.name)}</b></span><span class="lvl">${f.label}</span></div>${lvBar(f.lv, pl)}
      ${f.next ? `<div class="sk-n"><button class="tick sq" data-a="stepToggle" data-sk="${k.id}" data-id="${f.next.id}" aria-pressed="false" aria-label="Concluir etapa: ${esc(f.next.title)}"></button><span title="${esc(f.next.title)}">${esc(f.next.title)}${f.next.need > 1 ? ` <small class="muted num">${f.next.count}/${f.next.need}</small>` : ""}</span></div>` : `<div class="sk-n muted small">${f.total ? `Nível ${esc(f.label)} concluído` : "Defina as etapas na página da habilidade"}</div>`}</li>`; }).join("")}</ul>
    ${state.skills.length > 2 ? `<div class="card-f small"><span class="muted">+${state.skills.length - 2} ${state.skills.length - 2 === 1 ? "habilidade" : "habilidades"}</span></div>` : ""}</article>`;
}

let ovLastNx = null;
function renderOverview() {
  const at = now(), { list, nx } = planFor(at, at), done = list.filter(a => a.done).length;
  const prevScroll = $("timeline")?.scrollLeft || 0, typed = $("rd-n")?.value || "";
  $("hring").innerHTML = list.length ? `${ring(pc(done, list.length), 58, 6)}` : "";
  $("p-visao-geral").innerHTML = `<div class="ov-grid ${ovEnter ? "enter" : ""}">${Hero(list, nx, at)}${GoalsCard(at)}${ReadingCard(at)}${Timeline(list)}${RemindersCard(at)}${WaterCard(at)}${SkillsCard()}</div>`;
  ovEnter = false; ovFxSet.clear(); ovCount();
  if (typed && $("rd-n")) $("rd-n").value = typed;
  const tl = $("timeline"), idx = nx ? list.indexOf(nx) : -1;
  if (tl && idx >= 0 && nx.id !== ovLastNx) { const li = tl.children[idx]; if (li) tl.scrollLeft = Math.max(0, li.offsetLeft - 24); }
  else if (tl) tl.scrollLeft = prevScroll; // re-renderizar não pode "pular" a agenda que o usuário rolou
  ovLastNx = nx?.id ?? null;

}
const overviewHeader = () => { const at = now(), { list, nx } = planFor(at, at); return { title: greet(), sub: dateTxt(), msg: dayMessage(list, nx, at) }; };

/* ---- ações da Visão Geral ---- */
actions.todayToggle = el => { const id = el.dataset.id, k = todayIso(), on = !isChecked(k, id); if (on) { ovFx("hero"); ovFx("tl:" + id); } setCheck(k, id, on); toast(on ? "Atividade concluída" : "Conclusão desfeita"); };
actions.remToggle = el => { const li = el.closest("li"), id = el.dataset.id; if (!li || ovReduce()) return toggleReminder(id); li.classList.add("leaving"); setTimeout(() => toggleReminder(id), 330); };
actions.goalBump = el => { const g = state.goals.find(x => x.id === el.dataset.id); if (!g) return; const was = goalDone(g); ovFx("g:" + g.id); bumpGoal(g.id, g.step); if (!was && goalDone(state.goals.find(x => x.id === g.id))) toast("Meta batida"); };
actions.goalRepeat = () => { const ws = weekStart(now()); repeatGoals(addDays(ws, -7), ws); toast("Metas repetidas, contador zerado"); };
actions.readNav = el => {
  const list = state.library.books.filter(b => b.status === "reading"); if (list.length < 2) return;
  const cur = list.findIndex(b => b.id === (ovBook || effFeatured()?.id)); ovBook = list[(Math.max(0, cur) + +el.dataset.d + list.length) % list.length].id; ovSlide = +el.dataset.d; renderOverview();
};
actions.readQuick = el => {
  const inp = $("rd-n"), n = Number(inp?.value); if (!Number.isInteger(n) || n < 1) { toast("Informe quantas páginas você leu", true); inp?.focus(); return; }
  ovFx("read"); const res = logPages(el.dataset.id, n); if (!res.ok) { ovFxSet.delete("read"); toast(res.error || "Não foi possível registrar", true); return; }
  if (res.finished) askFinish(el.dataset.id); else toast(`${res.added} ${res.added === 1 ? "página registrada" : "páginas registradas"}`);
};
addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "rd-n") { e.preventDefault(); document.querySelector('[data-a="readQuick"]')?.click(); } });
actions.waterSet = el => { const k = todayIso(), n = +el.dataset.n, cur = waterCupsOf(k); setWaterCups(k, n === cur ? n - 1 : n); };
actions.stepToggle = el => { ovFx("sk:" + el.dataset.sk); const t = getSk(el.dataset.sk)?.steps.find(x => x.id === el.dataset.id); bumpStep(el.dataset.sk, el.dataset.id, 1); toast(t && t.need > 1 && !getSk(el.dataset.sk).steps.find(x => x.id === el.dataset.id).done ? `Registrado: ${getSk(el.dataset.sk).steps.find(x => x.id === el.dataset.id).count} de ${t.need}` : "Etapa concluída"); };
actions.openAct = el => {
  const at = now(), a = planFor(at, at).list.find(x => x.id === el.dataset.id); if (!a) return;
  openModal(mh(a.name, `${a.time} – ${a.end} · ${STATUS_LABEL[a.status]}`) + `<div class="acts"><button class="btn ${a.done ? "" : "pr"}" data-a="modalToggle" data-id="${a.id}">${a.done ? "Desfazer conclusão" : "Marcar como concluída"}</button></div>`);
};
actions.modalToggle = el => { const k = todayIso(), on = !isChecked(k, el.dataset.id); setCheck(k, el.dataset.id, on); closeModal(); toast(on ? "Atividade concluída" : "Conclusão desfeita"); };
