/* Regras de negócio: leituras (seletores) e escritas (mutações) sobre o estado único.
   Princípio: cada informação existe num só lugar. Prioridades, objetivos e hábitos guardam REFERÊNCIAS
   (rowId / habitId / reminderId); o "feito" é sempre lido do registro original. */

const clone = o => JSON.parse(JSON.stringify(o));

/* =====================  ROTINA  ===================== */
const draft = { v: null };
const view = () => draft.v || state.routine;
const canon = r => JSON.stringify({ rows: r.rows, checks: Object.keys(r.checks).sort(), over: r.over || {} });
const isDirty = () => !!draft.v && canon(draft.v) !== canon(state.routine);
const beginDraft = () => { if (!draft.v) draft.v = clone(state.routine); };
const cancelDraft = () => { draft.v = null; };
function saveDraft() { if (!draft.v) return; const d = draft.v; draft.v = null; return commit(s => { s.routine = { ...clone(d), pauses: s.routine.pauses || [], over: d.over || {} }; }); }
/* Pausas da rotina: dentro de um período a lista do dia fica vazia (nada planejado, nada atrasado). */
const pausedOn = date => { const k = iso(date); return (state.routine.pauses || []).find(p => k >= p.from && k <= p.to) || null; };
function setCellDraft(rowId, di, text, dateIso) {
  if (dateIso && pausedOn(pd(dateIso))) {   // dia em pausa: a atividade vale só para esta data
    beginDraft(); const o = (draft.v.over = draft.v.over || {}); const m = (o[dateIso] = o[dateIso] || {});
    if (text) m[rowId] = text; else { delete m[rowId]; delete draft.v.checks[`${dateIso}|${rowId}`]; }
    if (!Object.keys(m).length) delete o[dateIso]; return;
  }
  beginDraft(); const r = draft.v.rows.find(x => x.id === rowId); if (!r) return; r.cells[di] = text;
  if (!text) Object.keys(draft.v.checks).forEach(k => { const [dt, rr] = k.split("|"); if (rr === rowId && (pd(dt).getDay() + 6) % 7 === di) delete draft.v.checks[k]; });
}
function setDraftCheck(key, on) { beginDraft(); if (on) draft.v.checks[key] = true; else delete draft.v.checks[key]; }
/* Conclusão direta (Visão Geral, Hábitos vinculados, Prioridades): grava no salvo e acompanha o rascunho. */
function setCheck(dateIso, rowId, on) {
  const k = `${dateIso}|${rowId}`;
  return commit(s => { if (on) s.routine.checks[k] = true; else delete s.routine.checks[k]; if (draft.v) { if (on) draft.v.checks[k] = true; else delete draft.v.checks[k]; } });
}
const isChecked = (dateIso, rowId) => !!state.routine.checks[`${dateIso}|${rowId}`];

const isNight = r => mins(r.time.split(" – ")[0]) < 300; // linhas que começam antes das 05:00 (ex.: Dormir 00:00)
function planFor(date, at = now(), src = state.routine) {
  const di = dow(date), key = iso(date), tk = iso(at), nm = at.getHours() * 60 + at.getMinutes();
  const ov = pausedOn(date) ? (src.over?.[key] || {}) : null, nameOf = r => (ov ? ov[r.id] : r.cells[di]);
  const list = src.rows.filter(r => nameOf(r)).map(r => {
    const [s, e] = r.time.split(" – "), night = isNight(r);
    return { id: r.id, name: nameOf(r), time: s, end: e, s: mins(s), e: mins(e), night, done: !!src.checks[`${key}|${r.id}`], date: key };
  }).sort((a, b) => a.s - b.s);
  const nx = key === tk ? list.find(a => !a.done && a.e > nm) : null;
  list.forEach(a => {
    a.status = a.done ? "done" : key < tk ? "late" : key > tk ? "future"
      : a === nx ? (a.s <= nm ? "now" : "next") : a.e <= nm ? (a.night ? "past" : "late") : "future";
  });
  return { list, nx };
}
/* planejadas / concluídas / atrasadas ("late") / restantes. Atividades de madrugada já passadas hoje não contam como atrasadas. */
function stats(dates, at = now(), src = state.routine) {
  const t = { planned: 0, done: 0, overdue: 0, left: 0 };
  for (const d of dates) for (const a of planFor(d, at, src).list) { t.planned++; if (a.done) t.done++; else if (a.status === "late") t.overdue++; else t.left++; }
  return t;
}
const weekDays = ws => range(ws, 7);
function weekStats(ws, at = now()) { return stats(weekDays(ws), at); }
function dayComplete(d, at = now()) { const l = planFor(d, at).list; return l.length > 0 && l.every(a => a.done); }
/* Comparação com a semana anterior: só se a anterior tiver atividades planejadas E ao menos uma conclusão registrada. */
function weekCompare(ws, at = now()) {
  const cur = weekStats(ws, at), prev = weekStats(addDays(ws, -7), at);
  const dueCur = cur.done + cur.overdue, duePrev = prev.done + prev.overdue;
  if (!prev.planned || !prev.done || !dueCur) return null;
  const rc = Math.round(cur.done / dueCur * 100), rp = Math.round(prev.done / duePrev * 100);
  return { cur: rc, prev: rp, delta: rc - rp };
}

/* =====================  HÁBITOS  ===================== */
const habitRow = h => (h.rowId ? state.routine.rows.find(r => r.id === h.rowId) : null);
function habitScheduled(h, d) {
  if (pausedOn(d)) return !!(h.rowId && state.routine.over?.[iso(d)]?.[h.rowId]);
  if (h.rowId) { const r = habitRow(h); return !!r && !!r.cells[dow(d)]; }
  if (h.freq.type === "days") return h.freq.days.includes(dow(d));
  return true; // daily e weekly: qualquer dia pode ser feito
}
const habitDone = (h, dateIso) => (h.rowId ? !!state.routine.checks[`${dateIso}|${h.rowId}`] : !!state.habitLog[`${dateIso}|${h.id}`]);
const habitIsWeekly = h => !h.rowId && h.freq.type === "weekly";
function toggleHabit(h, dateIso) {
  if (h.rowId) return setCheck(dateIso, h.rowId, !habitDone(h, dateIso));
  const k = `${dateIso}|${h.id}`;
  return commit(s => { const hh = s.habits.find(x => x.id === h.id); if (s.habitLog[k]) delete s.habitLog[k]; else { s.habitLog[k] = true; if (hh && dateIso < hh.created) hh.created = dateIso; } });
}
/* progresso da semana de um hábito */
function habitWeek(h, ws, at = now()) {
  const tk = iso(at), cr = h.created; let done = 0, target = 0, due = 0;
  if (habitIsWeekly(h)) {
    const days = weekDays(ws); done = days.filter(d => habitDone(h, iso(d))).length;
    return { done, target: h.freq.perWeek, due: h.freq.perWeek, weekly: true, started: iso(addDays(ws, 6)) >= cr };
  }
  for (const d of weekDays(ws)) { const k = iso(d); const on = habitDone(h, k); if (on) done++; if (habitScheduled(h, d) && (k >= cr || on)) { target++; if (k <= tk) due++; } }
  return { done, target, due, weekly: false, started: true };
}
function habitStreak(h, at = now()) {
  const tk = iso(at);
  if (habitIsWeekly(h)) {
    let n = 0, ws = weekStart(at);
    const cur = habitWeek(h, ws, at); if (cur.done >= h.freq.perWeek) n++;
    for (let i = 1; i < 400; i++) { ws = addDays(ws, -7); if (iso(addDays(ws, 6)) < h.created) break; const w = habitWeek(h, ws, at); if (w.done >= h.freq.perWeek) n++; else break; }
    return { n, unit: n === 1 ? "semana" : "semanas" };
  }
  let n = 0;
  for (let i = 0; i < 800; i++) {
    const d = addDays(at, -i), k = iso(d);
    if (k < h.created && !habitDone(h, k)) break;
    if (!habitScheduled(h, d)) continue;
    if (habitDone(h, k)) n++; else if (k === tk) continue; else break;
  }
  return { n, unit: n === 1 ? "dia" : "dias" };
}
/* taxa de realização num período (só dias já vencidos e após a criação); null = sem histórico */
function habitRate(h, from, to, at = now()) {
  const tk = iso(at); let due = 0, done = 0;
  if (habitIsWeekly(h)) {
    let ws = weekStart(from); const lastWs = weekStart(to);
    for (; ws <= lastWs; ws = addDays(ws, 7)) { const end = iso(addDays(ws, 6)); if (end >= tk || end < h.created) continue; due += h.freq.perWeek; done += Math.min(h.freq.perWeek, habitWeek(h, ws, at).done); }
  } else for (let d = from; d <= to; d = addDays(d, 1)) { const k = iso(d); if (k > tk) break; const on = habitDone(h, k); if (on || (habitScheduled(h, d) && k >= h.created)) { due++; if (on) done++; } }
  return due ? { rate: Math.round(done / due * 100), done, due } : null;
}
const freqLabel = h => h.rowId ? "Segue a Rotina" : h.freq.type === "daily" ? "Todos os dias" : h.freq.type === "weekly" ? `${h.freq.perWeek}× por semana` : h.freq.days.map(i => ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"][i]).join(" · ");
function addHabit(d) { const id = uid("hb"); commit(s => { s.habits.push({ id, name: d.name, freq: d.freq, rowId: d.rowId || null, created: iso(now()) }); }); return id; }
function updateHabit(id, d) { commit(s => { const h = s.habits.find(x => x.id === id); if (h) Object.assign(h, { name: d.name, freq: d.freq, rowId: d.rowId || null }); }); }
function deleteHabit(id) { commit(s => { s.habits = s.habits.filter(h => h.id !== id); Object.keys(s.habitLog).forEach(k => { if (k.endsWith("|" + id)) delete s.habitLog[k]; }); }); }
const habitHistory = h => { // datas realizadas, mais recentes primeiro
  const out = []; if (h.rowId) Object.keys(state.routine.checks).forEach(k => { const [d, r] = k.split("|"); if (r === h.rowId) out.push(d); });
  else Object.keys(state.habitLog).forEach(k => { const [d, r] = k.split("|"); if (r === h.id) out.push(d); });
  return out.sort().reverse();
};

/* =====================  LEMBRETES  ===================== */
const getR = id => state.reminders.find(r => r.id === id);
function dueRank(r, at = now()) { // 0 atrasada · 1 hoje · 2 futura · 3 sem prazo · 4 concluída
  if (r.done) return 4; if (!r.due) return 3; const tk = iso(at);
  if (r.due < tk) return 0; if (r.due > tk) return 2;
  return r.time && r.time <= `${String(at.getHours()).padStart(2, "0")}:${String(at.getMinutes()).padStart(2, "0")}` ? 0 : 1;
}
const PR = { high: 0, med: 1, low: 2 };
function sortRem(a, b) { return dueRank(a) - dueRank(b) || PR[a.prio] - PR[b.prio] || (a.due || "9").localeCompare(b.due || "9") || (a.time || "99").localeCompare(b.time || "99") || state.reminders.indexOf(a) - state.reminders.indexOf(b); }
function addReminder(d) { const id = uid("t"); commit(s => { s.reminders.push({ id, title: d.title, desc: d.desc || "", cat: d.cat || "Pessoal", prio: d.prio || "med", due: d.due || null, time: d.due ? d.time || null : null, done: false, doneAt: null, kind: d.kind === "idea" ? "idea" : "task", created: iso(now()) }); }); return id; }
function updateReminder(id, d) { commit(s => { const r = s.reminders.find(x => x.id === id); if (r) Object.assign(r, d, { time: d.due ? d.time || null : null }); }); }
function deleteReminder(id) { commit(s => { s.reminders = s.reminders.filter(r => r.id !== id); }); }
function toggleReminder(id) { commit(s => { const r = s.reminders.find(x => x.id === id); if (!r) return; r.done = !r.done; r.doneAt = r.done ? iso(now()) : null; }); }

/* =====================  PRIORIDADES DO DIA  ===================== */
function priorityItems(dateIso, at = now()) {
  const d = pd(dateIso), plan = planFor(d, at).list; const out = [];
  for (const ref of state.priorities[dateIso] || []) {
    if (ref.type === "row") { const a = plan.find(x => x.id === ref.id); if (a) out.push({ ref, title: a.name, sub: `${a.time} – ${a.end}`, done: a.done, icon: "clock", kind: "Rotina" }); }
    else { const r = getR(ref.id); if (r) out.push({ ref, title: r.title, sub: r.due ? "Lembrete · " + (r.due === dateIso ? "hoje" : r.due.split("-").reverse().join("/")) : "Lembrete", done: r.done, icon: "tasks", kind: "Lembrete" }); }
  }
  return out;
}
function setPriorities(dateIso, refs) { commit(s => { if (refs.length) s.priorities[dateIso] = refs.slice(0, 3); else delete s.priorities[dateIso]; }); }
function togglePriority(dateIso, ref) {
  if (ref.type === "row") return setCheck(dateIso, ref.id, !isChecked(dateIso, ref.id));
  return toggleReminder(ref.id);
}

/* =====================  METAS DA SEMANA  ===================== */
/* Até 3 por semana, números simples: "correr 3 vezes", "ler 30 páginas", "estudar 3 h". Concluída quando valor >= meta. */
const goalsOf = ws => state.goals.filter(g => g.week === iso(ws));
const goalPct = g => Math.min(100, Math.round(g.value / g.target * 100));
const goalDone = g => g.value >= g.target;
const fmtN = n => String(r1(n)).replace(".", ",");
/* Metas automáticas: o valor vem sempre dos registros reais da semana (água, treinos, páginas lidas). */
const MAXG = 6, AUTO_GOALS = { cardio: "sessões de cardio registradas (aba Treinos)", water: "copos de água registrados", workout: "dias com treino registrado (aba Treinos)", read: "páginas lidas registradas (aba Biblioteca)" };
function autoVal(s, g) {
  const days = range(pd(g.week), 7).map(iso);
  if (g.auto === "water") return days.reduce((n, k) => n + Math.round((s.water[k] || 0) / s.settings.cupMl), 0);
  if (g.auto === "cardio") return s.workouts.filter(w => w.kind === "cardio" && days.includes(w.date)).length;
  if (g.auto === "workout") return new Set(s.workouts.filter(w => days.includes(w.date)).map(w => w.date)).size;
  if (g.auto === "read") return s.readingLog.filter(e => days.includes(e.date)).reduce((n, e) => n + e.pages, 0);
  return 0;
}
function syncAutoGoals(s) {
  s.goals.forEach(g => { if (!g.auto) return; g.value = autoVal(s, g); g.doneAt = g.value >= g.target ? g.doneAt || iso(now()) : null; });
}
function addGoal(d) {
  if (goalsOf(pd(d.week)).length >= MAXG) return false; const id = uid("g");
  commit(s => { const g = { id, title: d.title, week: d.week, target: d.target, unit: d.unit || "", step: d.step || 1, value: d.value || 0, doneAt: null, auto: AUTO_GOALS[d.auto] ? d.auto : null }; s.goals.push(g); }); return id;
}
function updateGoal(id, d) { commit(s => { const g = s.goals.find(x => x.id === id); if (!g) return; Object.assign(g, d); g.doneAt = goalDone(g) ? g.doneAt || iso(now()) : null; }); }
function bumpGoal(id, delta) {
  const a = state.goals.find(x => x.id === id);
  if (a?.auto === "water") { const k = iso(now()); if (a.week === iso(weekStart(now()))) setWaterCups(k, waterCupsOf(k) + 1); return; }   // o "+" da meta de água registra um copo hoje
  if (a?.auto === "workout" || a?.auto === "cardio") { location.hash = "#treinos"; return; }   // treinos e leitura são registrados nas próprias abas
  if (a?.auto === "read") { location.hash = "#biblioteca"; return; }
  commit(s => { const g = s.goals.find(x => x.id === id); if (!g) return; g.value = Math.max(0, r1(g.value + delta)); g.doneAt = goalDone(g) ? g.doneAt || iso(now()) : null; }); }
function deleteGoal(id) { commit(s => { s.goals = s.goals.filter(g => g.id !== id); }); }
/* Metas fixas: no começo de cada semana, se ela ainda não tem metas, cria as do modelo (uma vez por semana; ids iguais em todos os aparelhos). */
function applyGoalTpl() {
  if (meta.demo) return; const ws = weekStart(now()), k = iso(ws);
  if (!state.goalTpl?.length || state.goalTplWeek === k) return;
  commit(s => { s.goalTplWeek = k; if (!s.goals.some(g => g.week === k)) s.goalTpl.slice(0, MAXG).forEach((t, i) => s.goals.push({ id: `gt-${k}-${i}`, title: t.title, week: k, target: t.target, unit: t.unit, step: t.step, value: 0, doneAt: null, auto: t.auto })); });
}
function repeatGoals(fromWs, toWs) { // copia as metas da semana anterior, com o contador zerado
  const src = goalsOf(fromWs); if (!src.length || goalsOf(toWs).length) return 0;
  commit(s => { src.slice(0, MAXG).forEach(g => s.goals.push({ ...g, id: uid("g"), week: iso(toWs), value: 0, doneAt: null })); }); return src.length;
}

/* =====================  ÁGUA  ===================== */
/* Meta = ~35 ml por kg de peso (referência geral, não orientação médica), arredondada em copos. */
function waterCfg() { const { weightKg, cupMl } = state.settings, cups = Math.max(1, Math.round(weightKg * 35 / cupMl)); return { cup: cupMl, cups, goal: cups * cupMl }; }
const waterCupsOf = (k, cfg = waterCfg()) => Math.round((state.water[k] || 0) / cfg.cup);
function setWaterCups(k, n) { commit(s => { if (n <= 0) delete s.water[k]; else s.water[k] = n * s.settings.cupMl; }); }
/* ritmo ideal: distribui a meta entre 07:00 e 23:00 */
/* horário de cada copo (minutos do dia, de 5 em 5): o dia 07:00–23:00 dividido em partes iguais */
const waterSlot = (i, cfg = waterCfg()) => Math.round((420 + (i - 0.5) * 960 / cfg.cups) / 5) * 5;
const hhmm = m => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
function waterPace(at = now(), cfg = waterCfg()) { const m = at.getHours() * 60 + at.getMinutes(); let p = 0; while (p < cfg.cups && waterSlot(p + 1, cfg) <= m) p++; return p; }
/* próximo copo: { t: horário, d: minutos até lá (negativo = atrasado), f: fração do intervalo já passada } ou null se a meta foi batida */
function waterNext(n, at = now(), cfg = waterCfg()) {
  if (n >= cfg.cups) return null;
  const m = at.getHours() * 60 + at.getMinutes(), t = waterSlot(n + 1, cfg), a = n > 0 ? waterSlot(n, cfg) : 420 - 60;
  return { t, d: t - m, f: Math.min(1, Math.max(0, (m - a) / (t - a))) };
}
function setWaterSettings(weightKg, cupMl) { commit(s => { s.settings.weightKg = weightKg; s.settings.cupMl = cupMl; }); }

/* =====================  HABILIDADES  ===================== */
/* O nível sobe conforme as etapas definidas pelo usuário são concluídas. */
const SKILL_LEVELS = ["Iniciante", "Aprendiz", "Intermediário", "Avançado", "Mestre"];
const getSk = id => state.skills.find(k => k.id === id);
function skillInfo(k) {
  const cur = k.steps.filter(t => (t.lvl || "") === (k.stage || "")), total = cur.length, done = cur.filter(t => t.done).length, pct = total ? Math.round(done / total * 100) : 0;
  const lv = !total ? 0 : done === total ? 4 : Math.min(3, Math.floor(pct / 25));
  const si = STAGES.indexOf(k.stage), nextStage = si >= 0 && si < STAGES.length - 1 ? STAGES[si + 1] : null;
  return { total, done, pct, lv, label: k.stage || SKILL_LEVELS[lv], cur, past: k.steps.length - total, next: cur.find(t => !t.done) || null, nextStage, complete: total > 0 && done === total };
}
function addSkill(name, stage = null) { const id = uid("sk"); commit(s => { s.skills.push({ id, name, stage, steps: [], created: iso(now()) }); }); return id; }
function updateSkill(id, name, stage) { commit(s => { const k = s.skills.find(x => x.id === id); if (!k) return; const old = k.stage || ""; k.name = name; k.stage = stage || null; k.steps.forEach(t => { if ((t.lvl || "") === old) t.lvl = stage || ""; }); }); }
function deleteSkill(id) { commit(s => { s.skills = s.skills.filter(k => k.id !== id); }); }
function addStep(id, title, need = 1) { commit(s => { const k = s.skills.find(x => x.id === id); k?.steps.push({ id: uid("st"), title, need: Math.min(20, Math.max(1, Math.floor(need) || 1)), count: 0, done: false, doneAt: null, lvl: k.stage || "" }); }); }
const stepSet = (t, n) => { t.count = Math.max(0, Math.min(t.need, n)); t.done = t.count >= t.need; t.doneAt = t.done ? iso(now()) : null; if (t.done) t.count = t.need; };
function toggleStep(id, stepId) { commit(s => { const t = s.skills.find(x => x.id === id)?.steps.find(x => x.id === stepId); if (t) stepSet(t, t.done ? 0 : t.need); }); }
function bumpStep(id, stepId, d) { commit(s => { const t = s.skills.find(x => x.id === id)?.steps.find(x => x.id === stepId); if (t) stepSet(t, (t.done ? t.need : t.count) + d); }); }
function levelUp(id) { commit(s => { const k = s.skills.find(x => x.id === id); if (!k) return; const i = STAGES.indexOf(k.stage); if (i >= 0 && i < STAGES.length - 1) k.stage = STAGES[i + 1]; }); }
function deleteStep(id, stepId) { commit(s => { const k = s.skills.find(x => x.id === id); if (k) k.steps = k.steps.filter(t => t.id !== stepId); }); }

/* =====================  LEITURA  ===================== */
const getB = id => state.library.books.find(b => b.id === id);
const effFeatured = () => { const r = state.library.books.filter(b => b.status === "reading"); return r.find(b => b.id === state.library.featured) || r[0] || null; };
function logPages(bookId, pages, date = iso(now())) { // registra sessão e avança o livro (uma só fonte: livro.page)
  const b = getB(bookId); if (!b || !(pages > 0)) return { ok: false };
  let add = pages; if (b.total) add = Math.min(pages, b.total - (b.page || 0)); if (add <= 0) return { ok: false, error: "O livro já está na última página." };
  commit(s => { const bb = s.library.books.find(x => x.id === bookId); bb.page = (bb.page || 0) + add; if (bb.status === "next") bb.status = "reading"; s.readingLog.push({ id: uid("rl"), bookId, date, pages: add }); });
  return { ok: true, added: add, finished: !!(b.total && getB(bookId).page >= b.total) };
}
/* Definir a página atual: aumento vira sessão de leitura; redução (correção) remove sessões mais recentes. */
function setBookPage(bookId, page, total, date = iso(now())) {
  commit(s => {
    const b = s.library.books.find(x => x.id === bookId); if (!b) return; const old = b.page || 0; b.total = total; b.page = page;
    if (page === null) return; const delta = page - old;
    if (delta > 0) { s.readingLog.push({ id: uid("rl"), bookId, date, pages: delta }); if (b.status === "next") b.status = "reading"; }
    else if (delta < 0) { let cut = -delta; const mine = s.readingLog.filter(e => e.bookId === bookId).sort((a, c) => c.date.localeCompare(a.date)); for (const e of mine) { if (cut <= 0) break; const t = Math.min(cut, e.pages); e.pages -= t; cut -= t; } s.readingLog = s.readingLog.filter(e => e.pages > 0); }
  });
}
const pagesInRange = (from, to) => state.readingLog.filter(e => e.date >= iso(from) && e.date <= iso(to)).reduce((a, e) => a + e.pages, 0);
const pagesInWeek = ws => pagesInRange(ws, addDays(ws, 6));
const pagesByBook = (from, to) => { const m = {}; state.readingLog.filter(e => e.date >= iso(from) && e.date <= iso(to)).forEach(e => { m[e.bookId] = (m[e.bookId] || 0) + e.pages; }); return m; };
function moveBook(id, to) { commit(s => { const b = s.library.books.find(x => x.id === id); if (!b) return; b.status = to; b.finished = to === "done" ? iso(now()) : null; if (to !== "reading" && s.library.featured === id) s.library.featured = null; }); }
function deleteBook(id) { commit(s => { s.library.books = s.library.books.filter(b => b.id !== id); s.readingLog = s.readingLog.filter(e => e.bookId !== id); if (s.library.featured === id) s.library.featured = null; }); }

/* =====================  REVISÃO SEMANAL  ===================== */
function reviewData(ws, at = now()) {
  const st = weekStats(ws, at), plan = [];
  weekDays(ws).forEach(d => planFor(d, at).list.forEach(a => { if (!a.done && a.status === "late") plan.push({ name: a.name, date: d }); }));
  const goals = goalsOf(ws), end = iso(addDays(ws, 6)), steps = state.skills.reduce((a, k) => a + k.steps.filter(t => t.doneAt && t.doneAt >= iso(ws) && t.doneAt <= end).length, 0);
  return { st, pending: plan, goals, goalsDone: goals.filter(goalDone).length, steps, pages: pagesInWeek(ws),
    booksRead: Object.entries(pagesByBook(ws, addDays(ws, 6))).map(([id, n]) => ({ b: getB(id), n })).filter(x => x.b) };
}
function saveReview(wsIso, q) { commit(s => { s.reviews[wsIso] = { q1: q.q1.trim(), q2: q.q2.trim(), q3: q.q3.trim(), savedAt: new Date().toISOString() }; }); }

/* =====================  HISTÓRICO (Meu Progresso)  ===================== */
/* Primeira data com qualquer registro real; antes disso não há "histórico" e nada é comparado. */
function firstRecord() {
  const d = [];
  Object.keys(state.routine.checks).forEach(k => d.push(k.slice(0, 10))); Object.keys(state.water).forEach(k => d.push(k)); Object.keys(state.habitLog).forEach(k => d.push(k.slice(0, 10)));
  state.readingLog.forEach(e => d.push(e.date)); state.reminders.forEach(r => r.doneAt && d.push(r.doneAt.slice(0, 10)));
  state.goals.forEach(g => g.doneAt && d.push(g.doneAt)); state.skills.forEach(k => k.steps.forEach(t => t.doneAt && d.push(t.doneAt))); state.library.books.forEach(b => b.finished && d.push(b.finished));
  return d.length ? d.sort()[0] : null;
}
