/* Datas sempre locais (nunca toISOString). `now()` aceita relógio fixo para testes: window.__NOW = "2026-12-14T10:00:00". */
const pad = n => String(n).padStart(2, "0");
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pd = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const weekStart = d => addDays(d, -((d.getDay() + 6) % 7));
const dow = d => (d.getDay() + 6) % 7; // 0 = segunda
const mins = s => { const [h, m] = s.split(":"); return +h * 60 + +m; };
const now = () => (typeof window !== "undefined" && window.__NOW ? new Date(window.__NOW) : new Date());
const todayIso = () => iso(now());
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const DAYS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
const DAYS_S = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const DAY_L = ["S", "T", "Q", "Q", "S", "S", "D"];
const fmtShort = d => `${d.getDate()} ${d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")}`;
const fmtBR = s => { const [y, m, d] = s.split("-"); return `${d}/${m}/${y}`; };
const weekRange = ws => `${fmtShort(ws)} – ${fmtShort(addDays(ws, 6))}`;
const monthName = (y, m) => cap(new Date(y, m, 1).toLocaleDateString("pt-BR", { month: "long" }));
const range = (from, n) => Array.from({ length: n }, (_, i) => addDays(from, i));
