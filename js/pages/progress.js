/* Meu Progresso — consolida históricos dos módulos. Cada bloco responde a uma pergunta.
   Regra: só existe "histórico" a partir do primeiro registro real (firstRecord); antes disso nada é calculado nem comparado. */
let prMode = "week";

const mStart = (y, m) => new Date(y, m, 1), mEnd = (y, m) => new Date(y, m + 1, 0);
const rate = st => { const due = st.done + st.overdue; return due ? Math.round(st.done / due * 100) : null; };
const goalsDoneIn = (from, to) => state.goals.filter(g => g.doneAt && g.doneAt >= iso(from) && g.doneAt <= iso(to)).length;
const fdays = days => { const f = firstRecord(); return f ? days.filter(d => iso(d) >= f) : []; };
const pstats = (from, n, at) => stats(fdays(range(from, n)), at);
const hasData = to => { const f = firstRecord(); return !!f && iso(to) >= f; };
const bars = (items, unit = "%") => { const max = unit === "%" ? 100 : Math.max(...items.map(i => i.v || 0), 1);
  return `<div class="pbars">${items.map(i => `<div class="pb2 ${i.cur ? "cur" : ""}" title="${esc(i.tip)}"><span class="mv num">${i.v === null ? "" : i.v + (unit === "%" ? "%" : "")}</span><div class="pcol">${i.v === null ? `<i class="na"></i>` : `<i style="height:${Math.max(i.v ? 4 : 2, i.v / max * 100)}%"></i>`}</div><span class="ml">${i.label}</span></div>`).join("")}</div>`; };
const delta = (cur, prev, suf = "") => prev === null || prev === undefined ? `<span class="dim">sem base de comparação</span>` : cur === prev ? `<span class="muted">igual ao anterior</span>` : `<span class="${cur > prev ? "up" : "dn"}">${cur > prev ? "▲" : "▼"} ${Math.abs(cur - prev)}${suf}</span>`;

function Heatmap(at) {
  const first = firstRecord(), tk = iso(at), cur = weekStart(at), W = 12; let cols = "";
  for (let w = W - 1; w >= 0; w--) { const ws = addDays(cur, -7 * w);
    cols += `<div class="hm-c"><span class="hm-l">${ws.getDate() <= 7 ? ws.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "") : ""}</span>${range(ws, 7).map(d => {
      const k = iso(d), pl = planFor(d, at).list, dn = pl.filter(a => a.done).length;
      if (!first || k < first || k > tk || !pl.length) return `<i class="hm n ${k === tk ? "t" : ""}" title="${fmtBR(k)}: ${k > tk ? "futuro" : !first || k < first ? "sem histórico" : "sem atividades"}"></i>`;
      const p = dn / pl.length, lv = p === 0 ? 0 : p < .5 ? 1 : p < 1 ? 2 : 3;
      return `<i class="hm l${lv} ${k === tk ? "t" : ""}" title="${fmtBR(k)}: ${dn} de ${pl.length}"></i>`; }).join("")}</div>`; }
  return `<section class="card pc-h"><h2>Estou sendo consistente?<span class="cnt">últimas 12 semanas</span></h2>${first ? `<div class="hm-w"><div class="hm-d">${DAY_L.map(x => `<span>${x}</span>`).join("")}</div>${cols}</div><div class="hm-k small muted"><span>Menos</span><i class="hm l0"></i><i class="hm l1"></i><i class="hm l2"></i><i class="hm l3"></i><span>Dia completo</span></div>` : `<div class="empty"><b>Ainda sem histórico</b><span>Conclua atividades na Rotina para ver sua consistência.</span></div>`}</section>`;
}
function Evolution(at) {
  const cur = weekStart(at), items = [];
  if (prMode === "week") for (let i = 7; i >= 0; i--) { const ws = addDays(cur, -7 * i), st = pstats(ws, 7, at), r = rate(st); items.push({ label: `${ws.getDate()}/${ws.getMonth() + 1}`, v: r, cur: i === 0, tip: `${weekRange(ws)}: ${st.done} concluídas, ${st.overdue} pendentes` }); }
  else for (let i = 5; i >= 0; i--) { const d = new Date(at.getFullYear(), at.getMonth() - i, 1), st = pstats(d, mEnd(d.getFullYear(), d.getMonth()).getDate(), at), r = rate(st); items.push({ label: monthName(d.getFullYear(), d.getMonth()).slice(0, 3), v: r, cur: i === 0, tip: `${monthName(d.getFullYear(), d.getMonth())}: ${st.done} concluídas, ${st.overdue} pendentes` }); }
  const real = items.filter(i => i.v !== null);
  return `<section class="card"><h2>Minha rotina está melhorando?<span class="seg2"><button class="tab" data-a="prMode" data-id="week" aria-pressed="${prMode === "week"}">Semanal</button><button class="tab" data-a="prMode" data-id="month" aria-pressed="${prMode === "month"}">Mensal</button></span></h2>
    ${real.length ? bars(items) + `<div class="small muted" style="margin-top:10px">% das atividades já vencidas que foram concluídas${real.length < 2 ? " · a evolução aparece quando houver mais de um período" : ""}.</div>` : `<div class="empty"><b>Ainda sem histórico</b><span>Os períodos aparecem a partir do primeiro registro real.</span></div>`}</section>`;
}
function SkillsBlock() {
  if (!state.skills.length) return `<section class="card"><h2>Como estão minhas habilidades?</h2><div class="empty"><b>Nenhuma habilidade criada</b><span>Crie uma e defina as etapas para evoluir.</span><a class="btn sm" href="#habilidades">Ir para Habilidades</a></div></section>`;
  return `<section class="card"><h2>Como estão minhas habilidades?<span class="cnt">por etapas</span></h2><ul class="prh">${state.skills.map(k => { const f = skillInfo(k);
    return `<li><span class="pn">${esc(k.name)}</span><div class="bar ${f.lv === 4 ? "ok" : ""}"><span style="width:${f.pct}%"></span></div><b class="num">${f.pct}%</b><small class="muted">${f.label}</small></li>`; }).join("")}</ul></section>`;
}
function ReadingBlock(at) {
  if (!state.readingLog.length && !state.library.books.some(b => b.finished)) return `<section class="card"><h2>Quanto estou lendo?</h2><div class="empty"><b>Sem leituras registradas</b><span>Use “Registrar leitura” na Biblioteca.</span></div></section>`;
  const cur = weekStart(at), items = [];
  if (prMode === "week") for (let i = 7; i >= 0; i--) { const ws = addDays(cur, -7 * i); items.push({ label: `${ws.getDate()}/${ws.getMonth() + 1}`, v: pagesInWeek(ws), cur: i === 0, tip: `${weekRange(ws)}: ${pagesInWeek(ws)} páginas` }); }
  else for (let i = 5; i >= 0; i--) { const d = new Date(at.getFullYear(), at.getMonth() - i, 1), n = pagesInRange(d, mEnd(d.getFullYear(), d.getMonth())); items.push({ label: monthName(d.getFullYear(), d.getMonth()).slice(0, 3), v: n, cur: i === 0, tip: `${monthName(d.getFullYear(), d.getMonth())}: ${n} páginas` }); }
  const done = state.library.books.filter(b => b.status === "done" && b.finished).sort((a, b) => b.finished.localeCompare(a.finished)).slice(0, 4);
  return `<section class="card"><h2>Quanto estou lendo?<span class="cnt">páginas por ${prMode === "week" ? "semana" : "mês"}</span></h2>${bars(items, "n")}
    <h4 class="hh">Livros concluídos</h4>${done.length ? `<ul class="slog">${done.map(b => `<li><span class="num muted">${fmtBR(b.finished).slice(0, 5)}</span><span class="sn">${esc(b.title)}</span></li>`).join("")}</ul>` : `<div class="muted small">Nenhum livro concluído com data registrada.</div>`}</section>`;
}
function GoalsBlock(at) {
  const cur = weekStart(at), weeks = []; for (let i = 0; i < 6; i++) { const ws = addDays(cur, -7 * i), g = goalsOf(ws); if (g.length) weeks.push({ ws, g }); }
  const total = state.goals.filter(goalDone).length;
  return `<section class="card"><h2>Quais metas eu bati?<span class="cnt">${total} ${total === 1 ? "meta batida" : "metas batidas"}</span></h2>${weeks.length ? `<ul class="pgl">${weeks.map(({ ws, g }) => `<li><span class="muted small">${weekRange(ws)}</span>${g.map(x => `<div class="pg ${goalDone(x) ? "dn" : ""}"><i>${goalDone(x) ? ic("check") : ""}</i>${esc(x.title)} <span class="dim num">${fmtN(x.value)}/${fmtN(x.target)}${x.unit ? " " + esc(x.unit) : ""}</span></div>`).join("")}</li>`).join("")}</ul>` : `<div class="empty"><b>Nenhuma meta ainda</b><span>Defina até 3 metas por semana na Visão Geral.</span></div>`}</section>`;
}
function Compare(at) {
  const y = at.getFullYear(), m = at.getMonth(), pm = new Date(y, m - 1, 1), curS = pstats(mStart(y, m), mEnd(y, m).getDate(), at), prevS = pstats(pm, mEnd(pm.getFullYear(), pm.getMonth()).getDate(), at);
  const ok = hasData(mEnd(pm.getFullYear(), pm.getMonth())) && (prevS.done + prevS.overdue) > 0;
  const rows = [["Atividades concluídas", curS.done, ok ? prevS.done : null, ""], ["Taxa de conclusão (vencidas)", rate(curS), ok ? rate(prevS) : null, " pts"], ["Metas batidas", goalsDoneIn(mStart(y, m), mEnd(y, m)), ok ? goalsDoneIn(pm, mEnd(pm.getFullYear(), pm.getMonth())) : null, ""], ["Páginas lidas", pagesInRange(mStart(y, m), mEnd(y, m)), ok ? pagesInRange(pm, mEnd(pm.getFullYear(), pm.getMonth())) : null, ""]];
  return `<section class="card"><h2>${monthName(y, m)} × ${monthName(pm.getFullYear(), pm.getMonth())}</h2>${hasData(at) ? `<table class="cmp"><tbody>${rows.map(([l, c, p, s]) => `<tr><th scope="row">${l}</th><td class="num"><b>${c === null ? "—" : c + (s ? "%" : "")}</b></td><td class="num muted">${p === null ? "—" : p + (s ? "%" : "")}</td><td>${c === null ? "" : delta(c, p, s)}</td></tr>`).join("")}</tbody></table>${ok ? "" : `<div class="small dim" style="margin-top:8px">O mês anterior não tem registros suficientes para comparar.</div>`}` : `<div class="empty"><b>Ainda sem histórico</b></div>`}</section>`;
}
function ReviewsBlock() {
  const ks = Object.keys(state.reviews).sort().reverse().slice(0, 5), cur = iso(weekStart(now()));
  return `<section class="card"><h2>Revisões semanais<button class="more" data-a="openReview" data-id="${cur}">${state.reviews[cur] ? "Rever esta semana" : "Revisar esta semana"}</button></h2>${ks.length ? `<ul class="slog">${ks.map(k => `<li><button class="lnkb" data-a="openReview" data-id="${k}"><span class="num muted">${weekRange(pd(k))}</span></button><span class="sn">${esc((state.reviews[k].q3 || state.reviews[k].q1 || state.reviews[k].q2).slice(0, 70))}</span></li>`).join("")}</ul>` : `<div class="empty"><b>Nenhuma revisão salva</b><span>Um momento curto para olhar a semana e preparar a próxima. É opcional.</span></div>`}</section>`;
}
function renderProgress() {
  const at = now(), fr = firstRecord();
  $("p-progresso").innerHTML = `<div class="pr-g">${Heatmap(at)}${Evolution(at)}${SkillsBlock()}${ReadingBlock(at)}${GoalsBlock(at)}${Compare(at)}${ReviewsBlock()}</div>${fr ? `<div class="small dim" style="margin-top:14px">Histórico considerado a partir de ${fmtBR(fr)}, o primeiro registro real.</div>` : ""}`;
}
actions.prMode = el => { prMode = el.dataset.id; renderProgress(); };
