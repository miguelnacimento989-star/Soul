/* Estado único do Soul (chave `soul.v2`; antes `lifeos.v2`, copiada automaticamente na primeira abertura e mantida intacta como cópia de segurança).
   - Os dados antigos (`lifeos.*.v1`) são apenas LIDOS na primeira execução; nunca alterados ou apagados.
   - Antes de migrar, uma cópia bruta fica em `soul.backup.v1-premigration` (gravada uma única vez).
   - Cada item carregado é validado (sanitize); itens inválidos são descartados sem quebrar a tela. */

const KEY = "soul.v2", KEY_LEGACY = "lifeos.v2";
const KEY_V1 = { sheet: "lifeos.sheet.v1", library: "lifeos.library.v1", reminders: "lifeos.reminders.v1" };
const BACKUP_PRE = "soul.backup.v1-premigration";

const CATS_L = ["Desenvolvimento Pessoal", "Finanças", "Comunicação", "Diversos"];
const RCATS = ["Pessoal", "Trabalho", "Estudos", "Saúde", "Projetos", "Outros"];

const all = t => [t, t, t, t, t, t, ""];
const defaultRows = () => [
  { id: "h1", time: "07:00 – 08:30", cells: ["Treino (Academia)", "Treino (Academia)", "Descanso", "Treino (Academia)", "Treino (Academia)", "Treino (Academia)", ""] },
  { id: "h2", time: "09:05 – 12:40", cells: all("Trabalho") },
  { id: "h3", time: "12:45 – 14:00", cells: all("Descanso/Almoço") },
  { id: "h4", time: "14:10 – 17:00", cells: all("Trabalho") },
  { id: "h5", time: "17:10 – 17:25", cells: all("Merenda") },
  { id: "h6", time: "17:30 – 18:50", cells: ["Corrida (3-5km)", "Descanso", "Descanso", "Pedalar (10-20km)", "Descanso", "Descanso", ""] },
  { id: "h7", time: "18:50 – 19:10", cells: ["Corrida (3-5km)", "Treino Básico (Casa)", "Descanso", "Pedalar (10-20km)", "Treino Básico (Casa)", "Treino Básico (Casa)", ""] },
  { id: "h8", time: "19:20 – 21:30", cells: all("Trabalho") },
  { id: "h9", time: "21:30 – 22:30", cells: all("Descanso/Jantar") },
  { id: "h10", time: "22:30 – 23:50", cells: all("Leitura (5 pág.)") },
  { id: "h11", time: "00:00 – 07:00", cells: all("Dormir") }
];
const SEED = {
  "Desenvolvimento Pessoal": [["Hábitos Atômicos", "reading"], ["Mais Esperto que o Diabo", "reading"], ["A Coragem de Não Agradar", "next"], ["Nada Pode Me Ferir", "reading"], ["A Sabedoria da Insegurança", "next"]],
  "Finanças": [["Trabalhe Quatro Horas por Semana", "next"], ["Psicologia Financeira", "next"], ["Ponto de Inflexão", "next"], ["Código do Milhão", "next"], ["Segredos da Mente Milionária", "next"]],
  "Comunicação": [["Como Fazer Amigos e Influenciar Pessoas", "next"], ["Como Convencer Alguém em 90 Segundos", "next"], ["As Armas da Persuasão", "next"]],
  "Diversos": [["A Guerra do Fim do Mundo", "next"], ["Comporte-se", "next"]]
};
const seedBooks = () => { let n = 0; return Object.entries(SEED).flatMap(([cat, l]) => l.map(([title, status]) => ({ id: "b" + (++n), title, cat, desc: "", status, page: null, total: null, finished: null }))); };

/* Períodos em que a rotina fica em pausa (sem atividades): antes do início do uso e recesso de 1 a 3 de janeiro de 2027. Editável na aba Rotina. */
const defaultPauses = () => [{ id: "p-inicio", from: "2000-01-01", to: "2026-12-31", label: "Antes do início" }, { id: "p-recesso", from: "2027-01-01", to: "2027-01-03", label: "Recesso" }];
const STAGES = ["Básico", "Intermediário", "Avançado"];
/* Metas fixas de cada semana (editáveis no cartão de metas): cardio 3 vezes, estudar 5 h, ler 30 páginas e beber 45 copos. */
const defaultGoalTpl = () => [{ title: "Cardio", target: 3, unit: "vezes", step: 1, auto: "cardio" }, { title: "Estudar", target: 5, unit: "h", step: 0.5, auto: null }, { title: "Ler", target: 30, unit: "páginas", step: 1, auto: "read" }, { title: "Beber água", target: 45, unit: "copos", step: 1, auto: "water" }];
const defaults = () => ({
  version: 2,
  routine: { rows: defaultRows(), checks: {}, pauses: defaultPauses(), over: {} },
  habits: [],            // {id,name,freq:{type:"daily"|"days"|"weekly",days:[0-6],perWeek:n},rowId|null,created:"AAAA-MM-DD"}
  habitLog: {},          // "AAAA-MM-DD|habitId": true   (só hábitos sem vínculo com a Rotina)
  goalTpl: defaultGoalTpl(),   // metas fixas: viram as metas de cada semana nova (1 vez por semana)
  goalTplWeek: null,
  skTplClean: false,     // limpeza única das etapas de teste nas habilidades prontas
  goals: [],             // metas da semana: {id,title,week:"segunda ISO",target:n,unit:"vezes",step:n,value:n,doneAt}  (máx. 3 por semana)
  skills: [],            // habilidades: {id,name,steps:[{id,title,done,doneAt}],created}
  water: {},             // "AAAA-MM-DD": ml bebidos no dia
  settings: { weightKg: 77, cupMl: 300 }, // meta de água = ~35 ml por kg, arredondada em copos
  priorities: {},        // "AAAA-MM-DD": [{type:"row"|"reminder",id}]  (máx. 3; só referências)
  reviews: {},           // "segunda ISO": {q1,q2,q3,savedAt}
  reminders: [],         // {id,title,desc,cat,prio,due,time,done,doneAt,kind:"task"|"idea",created}
  library: { books: seedBooks(), featured: null },
  readingLog: [],        // {id,bookId,date,pages}  (páginas lidas numa sessão; livro.page é o total atual)
  workouts: []           // treinos: {id,date,kind:"muscle",ex,sets,reps,kg|null} ou {id,date,kind:"cardio",mode,min,km|null}
});

/* ---------- validação por item ---------- */
const isStr = v => typeof v === "string";
const isDate = v => isStr(v) && /^\d{4}-\d{2}-\d{2}$/.test(v);
const r1 = n => Math.round(n * 10) / 10;
const num = (v, min = 0) => (Number.isFinite(+v) && v !== null && v !== "" && +v >= min ? Math.floor(+v) : null);
function sanitize(raw) {
  const d = defaults(), o = raw && typeof raw === "object" ? raw : {};
  const R = o.routine || {};
  const rows = (Array.isArray(R.rows) ? R.rows : []).filter(r => r && isStr(r.id) && isStr(r.time) && /^\d{1,2}:\d{2} – \d{1,2}:\d{2}$/.test(r.time))
    .map(r => ({ id: r.id, time: r.time, cells: Array.from({ length: 7 }, (_, i) => (isStr(r.cells?.[i]) ? r.cells[i] : "")) }));
  const checks = {};
  if (Array.isArray(R.checks)) R.checks.forEach(k => { if (isStr(k)) checks[k] = true; });
  else if (R.checks && typeof R.checks === "object") Object.keys(R.checks).forEach(k => { if (R.checks[k]) checks[k] = true; });
  const pauses = Array.isArray(R.pauses) ? R.pauses.filter(p => p && isStr(p.id) && isDate(p.from) && isDate(p.to) && p.from <= p.to).slice(0, 40)
    .map(p => ({ id: p.id, from: p.from, to: p.to, label: isStr(p.label) && p.label.trim() ? p.label.trim().slice(0, 30) : "Pausa" })) : d.routine.pauses;
  /* atividades de dias específicos (valem só nos dias em pausa, que não seguem o modelo semanal) */
  const over = {}; if (R.over && typeof R.over === "object") Object.keys(R.over).slice(0, 400).forEach(k => { const v = R.over[k]; if (!isDate(k) || !v || typeof v !== "object") return; const m = {}; Object.keys(v).forEach(id => { if (isStr(v[id]) && v[id].trim()) m[id] = v[id].trim().slice(0, 40); }); if (Object.keys(m).length) over[k] = m; });
  const rout = { rows: rows.length ? rows : d.routine.rows, checks, pauses, over };
  const habits = (Array.isArray(o.habits) ? o.habits : []).filter(h => h && isStr(h.id) && isStr(h.name) && h.name.trim()).map(h => {
    const t = ["daily", "days", "weekly"].includes(h.freq?.type) ? h.freq.type : "daily";
    const days = Array.isArray(h.freq?.days) ? [...new Set(h.freq.days.map(Number).filter(x => x >= 0 && x <= 6))].sort() : [];
    return { id: h.id, name: h.name.trim().slice(0, 40), freq: { type: t === "days" && !days.length ? "daily" : t, days, perWeek: Math.min(7, Math.max(1, num(h.freq?.perWeek, 1) || 3)) }, rowId: isStr(h.rowId) ? h.rowId : null, created: isDate(h.created) ? h.created : iso(now()) };
  });
  const log = {}; if (o.habitLog && typeof o.habitLog === "object") Object.keys(o.habitLog).forEach(k => { if (o.habitLog[k] && /^\d{4}-\d{2}-\d{2}\|.+/.test(k)) log[k] = true; });
  const goals = (Array.isArray(o.goals) ? o.goals : []).filter(g => g && isStr(g.id) && isStr(g.title) && g.title.trim() && isDate(g.week)).map(g => {
    const isNew = Number(g.target) > 0; // metas antigas (progresso 0–100%) viram "x de 100 %"
    const target = isNew ? r1(+g.target) : 100, value = isNew ? r1(Math.max(0, +g.value || 0)) : (g.status === "done" ? 100 : Math.min(100, num(g.progress, 0) ?? 0));
    return { id: g.id, title: g.title.trim().slice(0, 60), week: g.week, target, unit: isNew ? (isStr(g.unit) ? g.unit.trim().slice(0, 14) : "") : "%", step: Number(g.step) > 0 ? r1(+g.step) : 1, value, doneAt: isDate(g.doneAt) ? g.doneAt : null, auto: ["water", "workout", "read", "cardio"].includes(g.auto) ? g.auto : null };
  });
  const skills = (Array.isArray(o.skills) ? o.skills : []).filter(k => k && isStr(k.id) && isStr(k.name) && k.name.trim()).map(k => ({
    id: k.id, name: k.name.trim().slice(0, 40), created: isDate(k.created) ? k.created : iso(now()), stage: STAGES.includes(k.stage) ? k.stage : null,
    steps: (Array.isArray(k.steps) ? k.steps : []).filter(t => t && isStr(t.id) && isStr(t.title) && t.title.trim()).map(t => {
      const need = Math.min(20, Math.max(1, Math.floor(+t.need) || 1)), done = Number.isFinite(+t.count) && t.count !== undefined ? Math.floor(+t.count) >= need : !!t.done, count = done ? need : Math.min(need - 1, Math.max(0, Math.floor(+t.count) || 0));
      return { id: t.id, title: t.title.trim().slice(0, 70), need, count, done, doneAt: done && isDate(t.doneAt) ? t.doneAt : null, lvl: STAGES.includes(t.lvl) ? t.lvl : "" }; }) }));
  const water = {}; if (o.water && typeof o.water === "object") Object.keys(o.water).forEach(k => { const v = Math.floor(+o.water[k]); if (isDate(k) && v > 0 && v <= 20000) water[k] = v; });
  const st = o.settings || {}, settings = { weightKg: Number(st.weightKg) >= 30 && Number(st.weightKg) <= 300 ? r1(+st.weightKg) : 77, cupMl: Number(st.cupMl) >= 100 && Number(st.cupMl) <= 1000 ? Math.floor(+st.cupMl) : 300 };
  const pr = {}; if (o.priorities && typeof o.priorities === "object") Object.keys(o.priorities).forEach(k => { if (isDate(k) && Array.isArray(o.priorities[k])) pr[k] = o.priorities[k].filter(p => p && ["row", "reminder"].includes(p.type) && isStr(p.id)).slice(0, 3); });
  const rev = {}; if (o.reviews && typeof o.reviews === "object") Object.keys(o.reviews).forEach(k => { const v = o.reviews[k]; if (isDate(k) && v && typeof v === "object") rev[k] = { q1: isStr(v.q1) ? v.q1 : "", q2: isStr(v.q2) ? v.q2 : "", q3: isStr(v.q3) ? v.q3 : "", savedAt: isStr(v.savedAt) ? v.savedAt : null }; });
  const reminders = (Array.isArray(o.reminders) ? o.reminders : []).filter(r => r && isStr(r.id) && isStr(r.title) && r.title.trim()).map(r => ({
    id: r.id, title: r.title.trim(), desc: isStr(r.desc) ? r.desc : "", cat: RCATS.includes(r.cat) ? r.cat : "Pessoal", prio: ["high", "med", "low"].includes(r.prio) ? r.prio : "med",
    due: isDate(r.due) ? r.due : null, time: isStr(r.time) && /^\d{2}:\d{2}$/.test(r.time) && isDate(r.due) ? r.time : null, done: !!r.done, doneAt: isStr(r.doneAt) ? r.doneAt : null, kind: r.kind === "idea" ? "idea" : "task", created: isStr(r.created) ? r.created : null }));
  const L = o.library || {};
  const books = Array.isArray(L.books) ? L.books.filter(b => b && isStr(b.id) && isStr(b.title)).map(b => {
    const total = num(b.total, 1), page = num(b.page, 0);
    return { id: b.id, title: b.title, author: isStr(b.author) ? b.author.slice(0, 120) : "", cat: isStr(b.cat) ? b.cat : "Diversos", desc: isStr(b.desc) ? b.desc : "", status: ["reading", "next", "done"].includes(b.status) ? b.status : "next",
      page: page !== null && total !== null && page > total ? total : page, total, finished: isDate(b.finished) ? b.finished : null,
      pdf: b.pdf && isStr(b.pdf.name) && Number.isFinite(b.pdf.size) && b.pdf.size > 0 ? { name: b.pdf.name.slice(0, 200), size: b.pdf.size, added: isDate(b.pdf.added) ? b.pdf.added : "" } : null };
  }) : d.library.books;
  const readingLog = (Array.isArray(o.readingLog) ? o.readingLog : []).filter(e => e && isStr(e.id) && isStr(e.bookId) && isDate(e.date) && num(e.pages, 1) !== null).map(e => ({ id: e.id, bookId: e.bookId, date: e.date, pages: num(e.pages, 1) }));
  const workouts = (Array.isArray(o.workouts) ? o.workouts : []).filter(w => w && isStr(w.id) && isDate(w.date) && (w.kind === "muscle" || w.kind === "cardio")).map(w => {
    if (w.kind === "muscle") { const sets = num(w.sets, 1), reps = num(w.reps, 1), kg = Number(w.kg); return isStr(w.ex) && sets !== null && reps !== null ? { id: w.id, date: w.date, kind: "muscle", ex: w.ex.slice(0, 40), sets: Math.min(99, sets), reps: Math.min(999, reps), kg: kg > 0 && kg <= 999 ? Math.round(kg * 2) / 2 : null } : null; }
    const min = num(w.min, 1), km = Number(w.km); return min !== null ? { id: w.id, date: w.date, kind: "cardio", mode: ["run", "bike", "walk", "other"].includes(w.mode) ? w.mode : "other", min: Math.min(1440, min), km: km > 0 && km <= 999 ? r1(km) : null } : null;
  }).filter(Boolean);
  const goalTpl = Array.isArray(o.goalTpl) ? o.goalTpl.filter(t => t && isStr(t.title) && t.title.trim() && Number(t.target) > 0).slice(0, 6).map(t => ({ title: t.title.trim().slice(0, 60), target: r1(+t.target), unit: isStr(t.unit) ? t.unit.trim().slice(0, 14) : "", step: Number(t.step) > 0 ? r1(+t.step) : 1, auto: ["water", "workout", "read", "cardio"].includes(t.auto) ? t.auto : null })) : d.goalTpl;
  return { version: 2, routine: rout, goalTpl, goalTplWeek: isDate(o.goalTplWeek) ? o.goalTplWeek : null, skTplClean: !!o.skTplClean, habits, habitLog: log, goals, skills, water, settings, priorities: pr, reviews: rev, reminders, library: { books, featured: isStr(L.featured) ? L.featured : null }, readingLog, workouts };
}

/* ---------- migração v1 -> v2 (somente leitura do v1) ---------- */
function fromV1() {
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const sheet = read(KEY_V1.sheet), lib = read(KEY_V1.library), rem = read(KEY_V1.reminders);
  if (!sheet && !lib && !rem) return null;
  const raw = {};
  if (sheet && Array.isArray(sheet.rows)) raw.routine = { rows: sheet.rows, checks: Array.isArray(sheet.checks) ? sheet.checks : [] };
  if (lib && Array.isArray(lib.books)) raw.library = { books: lib.books, featured: lib.featured ?? null };
  if (rem && Array.isArray(rem.items)) raw.reminders = rem.items;
  return raw;
}

/* ---------- estado, persistência, assinatura ---------- */
let state = defaults();
const meta = { migrated: false, storageError: false, loadNote: null };
const subs = new Set();
const subscribe = fn => { subs.add(fn); return () => subs.delete(fn); };
const emit = src => subs.forEach(fn => { try { fn(src); } catch (e) { console.error(e); } });
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

function persist() {
  if (meta.demo) return true;   // modo demonstração: nada é gravado
  try { localStorage.setItem(KEY, JSON.stringify(state)); meta.storageError = false; return true; }
  catch (e) { meta.storageError = true; emit("storage-error"); return false; }
}
function load() {
  try { if ((localStorage.getItem(KEY) || localStorage.getItem("lifeos.v2")) && !localStorage.getItem("soul.touched")) markTouched(); } catch {}   // já havia dados antes desta regra: trata como dados reais
  let raw = null, txt = null;
  /* Migração do nome: se ainda não existe soul.v2 mas existe lifeos.v2, COPIA (nunca move nem apaga). Se a cópia falhar, lê direto do antigo. */
  try {
    txt = localStorage.getItem(KEY);
    if (txt === null && localStorage.getItem(KEY_LEGACY) !== null) {
      txt = localStorage.getItem(KEY_LEGACY);
      try { localStorage.setItem(KEY, txt); localStorage.setItem("soul.migrated-from", "lifeos.v2 em " + new Date().toISOString()); } catch {}
    }
  } catch {}
  try { raw = txt === null ? null : JSON.parse(txt); } catch {
    meta.loadNote = "Dados salvos ilegíveis: guardei uma cópia do texto original e iniciei vazio.";
    try { localStorage.setItem(`soul.backup.corrupt-v2.${Date.now()}`, txt || ""); } catch {}
  }
  if (raw) { state = sanitize(raw); return; }
  if (meta.loadNote) { state = defaults(); return; } // não sobrescreve um v2 corrompido sem o usuário saber
  const v1 = fromV1();
  if (v1) {
    try { if (!localStorage.getItem(BACKUP_PRE)) localStorage.setItem(BACKUP_PRE, JSON.stringify({ at: new Date().toISOString(), ...Object.fromEntries(Object.entries(KEY_V1).map(([n, k]) => [n, localStorage.getItem(k)])) })); } catch {}
    state = sanitize({ ...defaults(), ...v1 }); meta.migrated = true;
  } else state = defaults();
  persist();
}
/* Todas as escritas passam por aqui: muta o estado, grava e avisa as telas. */
/* "soul.touched": o usuário já mexeu nos dados neste aparelho (usado pela nuvem para saber se este aparelho é só o exemplo inicial). */
const markTouched = () => { try { localStorage.setItem("soul.touched", "1"); } catch {} };
function commit(fn, src = "local") { fn(state); if (typeof syncAutoGoals === "function") syncAutoGoals(state); markTouched(); const ok = persist(); emit(src); return ok; }
function replaceState(raw) { state = sanitize(raw); markTouched(); const ok = persist(); emit("replace"); return ok; }

/* Outra aba alterou os dados */
addEventListener("storage", e => { if (e.key === KEY && e.newValue && !meta.demo) { try { state = sanitize(JSON.parse(e.newValue)); emit("external"); } catch {} } });

/* Cópia de segurança interna antes de importações (mantém as 3 últimas). */
function snapshotBackup(tag = "manual") {
  try {
    const k = `soul.backup.${tag}.${Date.now()}`; localStorage.setItem(k, JSON.stringify(state));
    const keys = Object.keys(localStorage).filter(x => x.startsWith(`soul.backup.${tag}.`)).sort();
    keys.slice(0, -3).forEach(x => localStorage.removeItem(x)); return k;
  } catch { return null; }
}
