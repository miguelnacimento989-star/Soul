/* Modo demonstração: 6 meses de dados fictícios (aleatórios) em todas as abas, só para ver como o Soul fica em uso.
   Fica SÓ na memória: não grava no aparelho, não vai para a nuvem e não mexe nos seus dados reais. Sair (ou recarregar a página) volta ao normal. */
let demoBackup = null;
const inDemo = () => demoBackup !== null;

function genDemo() {
  let seed = (Math.random() * 2 ** 32) >>> 0;
  const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = a => a[Math.floor(rnd() * a.length)], chance = p => rnd() < p;
  const at = now(), today = new Date(at.getFullYear(), at.getMonth(), at.getDate()), tk = iso(today), nm = at.getHours() * 60 + at.getMinutes();
  const start = addDays(today, -182), total = 182, base = defaults();
  const t01 = d => Math.min(1, Math.max(0, (d - start) / (today - start)));   // 0 = 6 meses atrás, 1 = hoje (a rotina melhora com o tempo)
  const out = { version: 2, routine: { rows: base.routine.rows, checks: {}, pauses: [], over: {} }, habits: [], habitLog: {}, goals: [], skills: [], water: {}, settings: { weightKg: 77, cupMl: 300 }, priorities: {}, reviews: {}, reminders: [], library: { books: [], featured: null }, readingLog: [], workouts: [] };

  /* Rotina: conclusões ao longo de 6 meses, melhorando aos poucos */
  for (let i = 0; i <= total; i++) {
    const d = addDays(start, i), k = iso(d), di = dow(d), lvl = 0.55 + 0.33 * t01(d) + (di >= 5 ? -0.08 : 0.02);
    for (const r of base.routine.rows) {
      if (!r.cells[di]) continue;
      if (k === tk) { const e = mins(r.time.split(" – ")[1]); if (e > nm) continue; }
      if (chance(Math.min(0.96, lvl + (/Dormir|Almo/.test(r.cells[di]) ? 0.1 : 0)))) out.routine.checks[`${k}|${r.id}`] = true;
    }
  }

  /* Hábitos */
  const hStart = iso(start);
  out.habits = [
    { id: "dh1", name: "Ler 5 páginas", freq: { type: "daily", days: [], perWeek: 3 }, rowId: "h10", created: hStart },
    { id: "dh2", name: "Beber 2 L de água", freq: { type: "daily", days: [], perWeek: 3 }, rowId: null, created: hStart },
    { id: "dh3", name: "Meditar 10 min", freq: { type: "days", days: [0, 1, 2, 3, 4], perWeek: 3 }, rowId: null, created: hStart },
    { id: "dh4", name: "Estudar inglês", freq: { type: "weekly", days: [], perWeek: 3 }, rowId: null, created: hStart }
  ];
  for (let i = 0; i <= total; i++) {
    const d = addDays(start, i), k = iso(d), p = 0.45 + 0.4 * t01(d), di = dow(d);
    if (chance(p + 0.1)) out.habitLog[`${k}|dh2`] = true;
    if (di <= 4 && chance(p)) out.habitLog[`${k}|dh3`] = true;
    if ([1, 3, 5].includes(di) && chance(p)) out.habitLog[`${k}|dh4`] = true;
  }

  /* Água */
  for (let i = 0; i <= total; i++) { const d = addDays(start, i), k = iso(d); if (k === tk) { out.water[k] = ri(3, 6) * 300; continue; } if (chance(0.93)) out.water[k] = ri(5, 10) * 300 - (chance(0.3) ? 150 : 0); }

  /* Metas semanais (últimas 14 semanas) */
  const wk0 = weekStart(today), GL = [["Correr", "vezes", 3, 1], ["Ler", "páginas", 60, 5], ["Treinar", "vezes", 4, 1], ["Estudar", "horas", 5, 1]];
  for (let w = 13; w >= 0; w--) {
    const ws = addDays(wk0, -7 * w), picks = GL.slice().sort(() => rnd() - .5).slice(0, ri(2, 3));
    picks.forEach(([title, unit, target, step], j) => {
      const val = w === 0 ? Math.floor(target * rnd() * 0.7 / step) * step : (chance(0.6) ? target : Math.floor(target * (0.4 + rnd() * 0.5) / step) * step);
      out.goals.push({ id: `dg${w}-${j}`, title: `${title} ${target} ${unit}`.slice(0, 60), week: iso(ws), target, unit, step, value: val, doneAt: val >= target ? iso(addDays(ws, ri(2, 6) > w * 7 + 6 ? 0 : Math.min(6, ri(2, 6)))) : null });
    });
  }
  out.goals.forEach(g => { if (g.doneAt && g.doneAt > tk) g.doneAt = tk; });

  /* Habilidades */
  const mkSkill = (id, name, steps, doneN) => ({ id, name, created: iso(addDays(start, ri(0, 25))), steps: steps.map((t, i) => { const done = i < doneN; return { id: `${id}s${i}`, title: t, done, doneAt: done ? iso(addDays(start, Math.min(total, 20 + Math.floor((i + 1) * (total - 25) / steps.length) + ri(-6, 6)))) : null }; }) });
  out.skills = [
    mkSkill("dk1", "Direção de moto", ["Estudar a teoria de segurança", "Praticar partida e frenagem", "Curvas em baixa velocidade", "Pilotar em vias tranquilas", "Pilotar com trânsito", "Pilotar na estrada"], 4),
    mkSkill("dk2", "Inglês", ["Vocabulário do dia a dia (500 palavras)", "Entender séries sem legenda", "Conversar 15 min por semana", "Ler um livro em inglês"], 2),
    mkSkill("dk3", "Culinária básica", ["Arroz e feijão perfeitos", "Cinco receitas rápidas", "Cortes e preparo de carnes", "Fazer um jantar para visitas"], 4)
  ];
  out.skills.forEach(s => s.steps.forEach(t => { if (t.doneAt && t.doneAt > tk) t.doneAt = tk; }));

  /* Revisões semanais (domingo): últimas 20 semanas */
  const Q1 = ["Mantive a rotina de treino e a leitura em dia.", "Consegui acordar cedo na maior parte dos dias.", "Fechei as tarefas principais do trabalho.", "Dormi melhor e rendi mais à tarde.", "Foi uma semana corrida, mas cumpri o essencial."];
  const Q2 = ["Deixei a leitura da noite para depois.", "Perdi dois treinos por causa do tempo.", "Me distraí no celular de manhã.", "Atrasei o estudo de inglês.", "Dormi tarde em alguns dias."];
  const Q3 = ["Preparar a roupa de treino na véspera.", "Ler logo depois do jantar.", "Deixar o celular longe ao acordar.", "Reservar 30 min fixos para estudar.", "Planejar a semana no domingo."];
  for (let w = 1; w <= 20; w++) if (chance(0.85)) { const ws = iso(addDays(wk0, -7 * w)); out.reviews[ws] = { q1: pick(Q1), q2: pick(Q2), q3: pick(Q3), savedAt: iso(addDays(addDays(wk0, -7 * w), 6)) + "T20:30:00" }; }

  /* Lembretes */
  const REM = [["Renovar a CNH", "Pessoal", "high", 12], ["Pagar o cartão", "Pessoal", "high", 3], ["Agendar consulta de rotina", "Saúde", "med", 9], ["Enviar relatório mensal", "Trabalho", "high", 2], ["Revisar proposta do cliente", "Trabalho", "med", 5], ["Comprar tênis de corrida", "Pessoal", "low", 20], ["Terminar módulo do curso", "Estudos", "med", 7], ["Organizar documentos", "Projetos", "low", 30], ["Trocar óleo da moto", "Pessoal", "med", 14]];
  REM.forEach(([title, cat, prio, dd], i) => { const due = iso(addDays(today, dd - (i % 3 === 0 ? 4 : 0))); out.reminders.push({ id: `dr${i}`, title, desc: "", cat, prio, due, time: chance(0.4) ? `${pad(ri(8, 18))}:00` : null, done: false, doneAt: null, kind: "task", created: iso(addDays(today, -ri(2, 20))) }); });
  ["Lavar o carro", "Ligar para a família", "Fazer backup das fotos", "Comprar presente de aniversário", "Pagar o IPVA", "Marcar o dentista"].forEach((title, i) => { const dd = iso(addDays(today, -ri(5, 120))); out.reminders.push({ id: `dd${i}`, title, desc: "", cat: pick(RCATS), prio: pick(["high", "med", "low"]), due: dd, time: null, done: true, doneAt: dd + "T10:00:00", kind: "task", created: iso(addDays(today, -ri(10, 130))) }); });
  ["App para registrar treinos", "Plano de viagem de fim de ano", "Estudar investimentos", "Canal sobre produtividade"].forEach((title, i) => out.reminders.push({ id: `di${i}`, title, desc: "", cat: "Projetos", prio: "low", due: null, time: null, done: false, doneAt: null, kind: "idea", created: iso(addDays(today, -ri(3, 90))) }));

  /* Biblioteca e leituras */
  const bks = seedBooks(), TOT = [320, 256, 304, 192, 288, 240, 352, 208, 272, 300, 224, 280, 256, 336, 200, 240];
  bks.forEach((b, i) => { b.total = TOT[i % TOT.length]; b.author = ""; });
  const doneIdx = [0, 3, 5, 6], readIdx = [1, 2, 4];
  bks.forEach((b, i) => { if (doneIdx.includes(i)) { b.status = "done"; b.page = b.total; b.finished = iso(addDays(start, 28 + doneIdx.indexOf(i) * 40 + ri(0, 14))); } else if (readIdx.includes(i)) { b.status = "reading"; b.page = ri(Math.floor(b.total * 0.15), Math.floor(b.total * 0.8)); } else { b.status = "next"; b.page = null; b.total = null; } });
  out.library.books = bks; out.library.featured = bks[readIdx[0]].id;
  let n = 0;
  for (let i = 0; i <= total; i++) { const d = addDays(start, i); if (!chance(0.48 + 0.2 * t01(d))) continue; const act = bks.filter(b => b.status !== "next" && (!b.finished || iso(d) <= b.finished)); if (!act.length) continue; out.readingLog.push({ id: `dl${++n}`, bookId: pick(act).id, date: iso(d), pages: pick([5, 5, 8, 10, 12, 15, 20, 25, 30]) }); }

  /* Treinos: musculação (seg/qua/sex) e cardio (ter/qui/sáb), com carga evoluindo */
  const grp = g => EXLIST.filter(e => e.group === g).map(e => e.id);
  const split = [["Peito", "Ombros"], ["Costas", "Braços"], ["Pernas", "Abdômen"]];
  let m = 0, c = 0;
  for (let i = 0; i <= total; i++) {
    const d = addDays(start, i), di = dow(d), k = iso(d), p = 0.72 + 0.18 * t01(d);
    if ([0, 2, 4].includes(di) && chance(p)) {
      const gs = split[[0, 2, 4].indexOf(di)], pool = gs.flatMap(grp);
      [...new Set(Array.from({ length: ri(3, 5) }, () => pick(pool)))].forEach(ex => out.workouts.push({ id: `dw${++m}`, date: k, kind: "muscle", ex, sets: ri(3, 4), reps: ri(8, 12), kg: chance(0.2) ? null : Math.round((8 + (ex.length % 7) * 4 + t01(d) * 10) * 2) / 2 }));
    } else if ([1, 3, 5].includes(di) && chance(p - 0.05)) {
      const mode = pick(["run", "run", "bike", "walk"]), min = mode === "walk" ? ri(30, 50) : ri(25, 55), sp = mode === "run" ? 9.5 + t01(d) * 1.5 : mode === "bike" ? 18 : 5;
      out.workouts.push({ id: `dc${++c}`, date: k, kind: "cardio", mode, min, km: Math.round(min / 60 * sp * 10) / 10 });
    }
  }
  return sanitize(out);
}

function demoEnter() {
  if (inDemo()) return; demoBackup = state; meta.demo = true;
  state = genDemo(); cancelDraft(); closeModal();
  document.body.classList.add("demo"); $("demo").hidden = false; document.documentElement.classList.remove("gate");
  emit("demo"); toast("Modo demonstração: dados fictícios, nada é salvo");
}
function demoExit() {
  if (!inDemo()) return; state = demoBackup; demoBackup = null; meta.demo = false; cancelDraft(); closeModal();
  document.body.classList.remove("demo"); $("demo").hidden = true;
  emit("demo");
  if (typeof cloudOn === "function" && cloudOn() && !localStorage.getItem("soul.auth") && !localStorage.getItem("soul.guest")) gateShow();
}
actions.demoOn = demoEnter;
actions.demoOff = demoExit;
