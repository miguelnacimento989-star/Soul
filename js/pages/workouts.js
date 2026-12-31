/* Treinos — musculação (exercícios, músculos, séries) e cardio (modalidade, tempo, distância).
   Só existe o que o usuário registrou: state.workouts = [{id,date,kind:"muscle",ex,sets,reps,kg|null} | {id,date,kind:"cardio",mode,min,km|null}].
   O catálogo de exercícios abaixo é conteúdo fixo (não são dados do usuário). */

const MUSCLES = {
  chest: ["Peitoral", "Peito", "Empurra os braços à frente e para cima. Dá volume e força à parte da frente do tronco."],
  shoulders: ["Ombros", "Ombros", "Levantam e giram os braços. Ombros fortes dão estabilidade a quase todo exercício de empurrar e puxar."],
  biceps: ["Bíceps", "Braços", "Dobram o cotovelo. Ajudam em tudo o que envolve puxar: costas, remadas e barras."],
  triceps: ["Tríceps", "Braços", "Estendem o cotovelo e formam a maior parte do braço. Entram em todo movimento de empurrar."],
  forearms: ["Antebraços", "Braços", "Sustentam a pegada. Antebraços fortes ajudam a segurar mais peso nos outros exercícios."],
  abs: ["Abdômen", "Abdômen", "Estabilizam o tronco e protegem a coluna. Fazem a ligação de força entre pernas e braços."],
  obliques: ["Oblíquos", "Abdômen", "Giram e inclinam o tronco. Ajudam na postura e no controle do corpo em movimentos laterais."],
  quads: ["Quadríceps", "Pernas", "Estendem o joelho. Sustentam agachar, subir escadas, correr e pedalar."],
  traps: ["Trapézio", "Costas", "Sustentam e movem as escápulas e o pescoço. Ajudam na postura da parte alta das costas."],
  lats: ["Dorsais", "Costas", "Os grandes músculos das costas. Puxam os braços para baixo e para trás e dão a forma em “V” ao tronco."],
  lowback: ["Lombar", "Costas", "Sustentam a coluna na parte baixa. Essenciais para postura e para levantar peso com segurança."],
  glutes: ["Glúteos", "Pernas", "Estendem o quadril. São a principal fonte de força para levantar, saltar e subir."],
  hamstrings: ["Posteriores de coxa", "Pernas", "Dobram o joelho e ajudam o quadril. Equilibram o quadríceps e protegem o joelho."],
  calves: ["Panturrilhas", "Pernas", "Elevam o calcanhar. Importantes para caminhar, correr e saltar."]
};
const TR_GROUPS = ["Peito", "Costas", "Ombros", "Braços", "Pernas", "Abdômen"];
/* [id, nome, grupo, músculos principais, secundários, o que desenvolve] */
const EXLIST = [
  ["supino", "Supino reto", "Peito", "chest", "shoulders,triceps", "Principal exercício de empurrar: desenvolve força e volume do peitoral, com ajuda dos ombros e tríceps."],
  ["supino-inc", "Supino inclinado", "Peito", "chest,shoulders", "triceps", "Dá ênfase à parte de cima do peitoral e aos ombros, ajudando a preencher a região superior do peito."],
  ["crucifixo", "Crucifixo", "Peito", "chest", "shoulders", "Movimento de abrir e fechar os braços. Alonga e isola o peitoral, com pouco trabalho de braço."],
  ["flexao", "Flexão de braço", "Peito", "chest", "shoulders,triceps,abs", "Usa o peso do corpo. Trabalha peito, braços e ainda exige o abdômen para manter o corpo alinhado."],
  ["crossover", "Crossover / peck deck", "Peito", "chest", "shoulders", "Mantém o peitoral sob tensão durante todo o movimento, bom para finalizar o treino de peito."],
  ["puxada", "Puxada frontal", "Costas", "lats", "biceps,traps,forearms", "Puxa a barra até o peito. Desenvolve a largura das costas e prepara para a barra fixa."],
  ["remada-c", "Remada curvada", "Costas", "lats,traps", "biceps,lowback", "Constrói espessura nas costas e fortalece a lombar, que trabalha para manter o tronco firme."],
  ["remada-b", "Remada baixa", "Costas", "lats,traps", "biceps", "Remada sentada com cabo. Trabalha o meio das costas e melhora a postura dos ombros."],
  ["barra", "Barra fixa", "Costas", "lats", "biceps,forearms,abs", "Puxa o próprio peso. Forte para dorsais e pegada, e exige o abdômen firme."],
  ["terra", "Levantamento terra", "Costas", "hamstrings,glutes,lowback", "quads,traps,forearms,lats", "Exercício de corpo inteiro. Desenvolve costas, glúteos e posteriores e ensina a levantar peso do chão."],
  ["encolhimento", "Encolhimento", "Costas", "traps", "forearms", "Eleva os ombros com carga. Foca no trapézio e na pegada."],
  ["hiper", "Extensão lombar", "Costas", "lowback", "glutes,hamstrings", "Fortalece a parte baixa das costas, ajudando na postura e na proteção da coluna."],
  ["desenv", "Desenvolvimento", "Ombros", "shoulders", "triceps,traps", "Empurra o peso acima da cabeça. Principal exercício para força e volume dos ombros."],
  ["lateral", "Elevação lateral", "Ombros", "shoulders", "traps", "Levanta os braços para os lados. Foca na lateral do ombro, que dá largura ao tronco."],
  ["frontal", "Elevação frontal", "Ombros", "shoulders", "chest", "Levanta os braços à frente. Trabalha a parte da frente dos ombros."],
  ["inv", "Crucifixo invertido", "Ombros", "shoulders", "traps,lats", "Abre os braços para trás. Fortalece a parte de trás dos ombros e melhora a postura."],
  ["rosca", "Rosca direta", "Braços", "biceps", "forearms", "O clássico do bíceps. Dobra o cotovelo com carga e desenvolve o volume da frente do braço."],
  ["martelo", "Rosca martelo", "Braços", "biceps,forearms", "", "Rosca com pegada neutra. Trabalha o bíceps e os antebraços ao mesmo tempo."],
  ["testa", "Tríceps testa", "Braços", "triceps", "", "Estende o cotovelo deitado. Isola o tríceps, que é a maior parte do braço."],
  ["corda", "Tríceps na corda", "Braços", "triceps", "forearms", "Empurra a corda para baixo no cabo. Trabalha o tríceps com tensão constante."],
  ["paralelas", "Mergulho nas paralelas", "Braços", "triceps,chest", "shoulders", "Empurra o peso do corpo. Forte para tríceps e parte baixa do peitoral."],
  ["punho", "Rosca de punho", "Braços", "forearms", "", "Fortalece os antebraços e a pegada."],
  ["agacha", "Agachamento", "Pernas", "quads,glutes", "hamstrings,lowback,abs,calves", "Exercício base das pernas. Desenvolve coxas e glúteos e fortalece o tronco para sustentar a carga."],
  ["legpress", "Leg press", "Pernas", "quads,glutes", "hamstrings,calves", "Empurra a plataforma com as pernas. Permite carga alta com o tronco apoiado."],
  ["extensora", "Cadeira extensora", "Pernas", "quads", "", "Estende o joelho sentado. Isola o quadríceps."],
  ["flexora", "Mesa flexora", "Pernas", "hamstrings", "calves", "Dobra o joelho deitado. Isola a parte de trás da coxa."],
  ["stiff", "Stiff", "Pernas", "hamstrings,glutes", "lowback", "Desce o tronco com as pernas quase retas. Alonga e fortalece posteriores e glúteos."],
  ["afundo", "Afundo", "Pernas", "quads,glutes", "hamstrings,calves", "Passada com uma perna de cada vez. Trabalha equilíbrio, coxas e glúteos."],
  ["pelvica", "Elevação pélvica", "Pernas", "glutes", "hamstrings", "Eleva o quadril deitado. Foco direto nos glúteos."],
  ["panturrilha", "Panturrilha em pé", "Pernas", "calves", "", "Eleva o calcanhar com carga. Desenvolve as panturrilhas."],
  ["crunch", "Abdominal", "Abdômen", "abs", "obliques", "Flexiona o tronco. Trabalha a frente do abdômen."],
  ["prancha", "Prancha", "Abdômen", "abs", "obliques,lowback,shoulders", "Mantém o corpo reto parado. Fortalece o tronco inteiro, sem sobrecarregar a coluna."],
  ["rotacao", "Abdominal oblíquo", "Abdômen", "obliques", "abs", "Gira o tronco. Foco nos músculos laterais do abdômen."],
  ["elev-pernas", "Elevação de pernas", "Abdômen", "abs", "obliques,quads", "Levanta as pernas pendurado ou deitado. Trabalha a parte de baixo do abdômen."]
].map(([id, name, group, p, s, desc]) => ({ id, name, group, p: p.split(",").filter(Boolean), s: s.split(",").filter(Boolean), desc }));
const EX = Object.fromEntries(EXLIST.map(e => [e.id, e]));
const TR_MODES = { run: ["Corrida", "run"], bike: ["Pedalada", "bike"], walk: ["Caminhada", "walk"], other: ["Outro", "heart"] };

/* ---------- perfil de ganhos, cardio e silhueta ---------- */
const T_L = new Set(["agacha", "legpress", "terra", "afundo", "stiff"]), T_C = new Set(["supino", "supino-inc", "remada-c", "remada-b", "puxada", "barra", "desenv", "flexao", "paralelas"]);
EXLIST.forEach(e => { e.t = T_L.has(e.id) ? "L" : T_C.has(e.id) ? "C" : (e.group === "Abdômen" || e.id === "hiper") ? "N" : "I"; });
/* Eixos (0 a 3): f força · m massa muscular · g queda de gordura (gasto de energia) · r resistência · o respiração e coração · p postura e estabilidade.
   Valores qualitativos de referência geral para comparar atividades; o resultado real depende de carga, intensidade, alimentação e sono. */
const AXES = [["f", "Força"], ["m", "Massa muscular"], ["g", "Queda de gordura"], ["r", "Resistência"], ["o", "Respiração"], ["p", "Postura"]];
const PROF = { C: { f: 3, m: 3, g: 2, r: 1, o: 1, p: 2 }, L: { f: 3, m: 3, g: 3, r: 1, o: 2, p: 2 }, I: { f: 2, m: 2, g: 1, r: 1, o: 0, p: 1 }, N: { f: 1, m: 1, g: 1, r: 3, o: 1, p: 3 } };
const CM = {
  run: { name: "Corrida", p: ["quads", "hamstrings", "glutes", "calves"], s: ["abs", "obliques", "lowback"], prof: { f: 1, m: 1, g: 3, r: 3, o: 3, p: 1 },
    desc: "Exercício contínuo que exige fôlego e pernas fortes. Melhora a capacidade do coração e dos pulmões, aumenta a resistência e gasta bastante energia." },
  bike: { name: "Pedalada", p: ["quads", "glutes"], s: ["hamstrings", "calves", "abs", "lowback"], prof: { f: 1, m: 1, g: 2, r: 3, o: 3, p: 1 },
    desc: "Cardio de baixo impacto para as articulações. Trabalha coxas e glúteos e melhora a resistência e o fôlego." },
  walk: { name: "Caminhada", p: ["calves", "quads", "glutes"], s: ["hamstrings", "abs", "lowback"], prof: { f: 1, m: 0, g: 1, r: 2, o: 2, p: 1 },
    desc: "Atividade leve e fácil de manter no dia a dia. Ajuda o condicionamento, a circulação e o gasto de energia, com pouco impacto." },
  other: { name: "Outro cardio", p: [], s: [], prof: { f: 0, m: 0, g: 2, r: 2, o: 3, p: 0 }, desc: "Qualquer atividade que eleve a frequência cardíaca por um tempo contínuo." }
};
const trWorks = w => w.kind === "muscle" ? EX[w.ex] : CM[w.mode];
const trProf = w => w.kind === "muscle" ? (EX[w.ex] ? PROF[EX[w.ex].t] : null) : CM[w.mode]?.prof;

/* corpo: metade direita desenhada; a esquerda é o espelho. viewBox 240 × 520 */
const SIL = "M120 60 L128 60 C128 70 130 74 136 78 C150 82 168 84 178 90 C188 94 192 104 190 118 C190 140 188 160 187 178 C188 200 192 230 195 255 C198 265 200 278 198 290 C194 296 186 294 184 286 C182 272 180 262 178 254 C176 232 172 205 169 180 C167 156 165 134 162 116 C160 138 156 162 154 190 C154 212 160 232 162 250 C164 275 162 320 154 352 C150 366 150 380 152 392 C154 420 154 440 148 462 C146 472 146 482 148 494 C150 504 142 510 130 510 C124 510 124 500 126 490 C128 470 126 440 126 420 C124 400 124 384 124 366 C126 330 124 290 121 262 L120 258 Z";
const SH = "M176 90 C188 94 194 106 192 122 C191 134 188 142 184 146 C178 138 170 128 164 118 C164 106 168 96 176 90 Z";
const ARM = "M168 128 C174 126 182 130 186 140 C188 152 187 164 185 174 C178 178 172 176 170 170 C167 156 166 140 168 128 Z";
const FORE = "M170 186 C176 184 184 186 188 192 C190 212 191 232 193 250 C188 256 182 254 180 248 C177 232 173 210 170 186 Z";
const ab = (y1, y2) => `M122 ${y1} H140 Q143 ${y1} 143 ${y1 + 3} V${y2 - 3} Q143 ${y2} 140 ${y2} H122 Z`;
const MP = {
  front: {
    traps: ["M126 70 C140 76 160 82 176 90 C170 98 160 100 150 98 C140 94 130 86 126 70 Z"], shoulders: [SH],
    chest: ["M122 104 C136 98 152 98 164 108 C170 118 168 130 160 138 C148 146 134 146 122 142 Z"],
    abs: [ab(150, 166), ab(170, 187), ab(191, 208), ab(212, 230)],
    obliques: ["M146 152 C152 154 156 158 157 166 C158 186 156 206 153 224 C148 222 146 216 146 208 Z"],
    biceps: [ARM], forearms: [FORE],
    quads: ["M126 264 C140 256 156 258 162 270 C165 298 160 332 152 360 C142 366 132 366 126 360 C122 330 122 292 126 264 Z"],
    calves: ["M130 392 C138 388 148 390 152 398 C154 420 152 440 147 458 C140 460 134 458 132 450 C129 430 128 410 130 392 Z"]
  },
  back: {
    traps: ["M121 66 C134 72 156 80 176 90 C172 104 164 114 152 124 C142 134 130 148 121 166 Z"], shoulders: [SH],
    triceps: [ARM], forearms: [FORE],
    lats: ["M152 128 C162 124 168 130 166 144 C164 166 160 186 154 202 C146 200 136 190 130 176 C136 158 144 140 152 128 Z"],
    lowback: ["M121 172 C130 178 140 188 146 198 L146 222 C138 228 128 230 121 232 Z"],
    glutes: ["M121 236 C136 230 154 232 162 246 C168 262 162 280 148 288 C136 292 126 288 121 280 Z"],
    hamstrings: ["M126 294 C140 290 156 292 162 300 C164 320 160 344 152 364 C142 370 132 370 126 364 C122 340 122 316 126 294 Z"],
    calves: ["M130 388 C138 384 150 386 154 394 C156 416 154 440 148 458 C140 462 134 460 132 452 C128 430 128 408 130 388 Z"]
  }
};
const MIR = 'transform="translate(240 0) scale(-1 1)"';
function bodySvg(view, map, sel) {
  const both = d => `<path d="${d}"/><path d="${d}" ${MIR}/>`;
  const parts = Object.entries(MP[view]).map(([m, ds]) => `<g class="mu ${map[m] || ""} ${sel === m ? "sel" : ""}" data-a="trMuscle" data-id="${m}" role="button" tabindex="0" aria-label="${MUSCLES[m][0]}" aria-pressed="${sel === m}"><title>${MUSCLES[m][0]}</title>${ds.map(both).join("")}</g>`).join("");
  return `<svg viewBox="0 0 240 520" role="img" aria-label="${view === "front" ? "Corpo, vista frontal" : "Corpo, vista traseira"}"><defs><linearGradient id="trg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9462"/><stop offset="1" stop-color="#e84f1d"/></linearGradient><linearGradient id="trb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(255,255,255,.09)"/><stop offset="1" stop-color="rgba(255,255,255,.02)"/></linearGradient></defs>
    <ellipse class="flr" cx="120" cy="512" rx="58" ry="6"/><g class="sil"><ellipse cx="120" cy="36" rx="17" ry="21"/><path d="${SIL}"/><path d="${SIL}" ${MIR}/></g>${parts}</svg>`;
}
function radarSvg(v, empty) {
  const cx = 170, cy = 122, R = 76, pt = (i, k) => { const a = -Math.PI / 2 + i * Math.PI / 3; return [cx + Math.cos(a) * R * k, cy + Math.sin(a) * R * k]; }, f = n => Math.round(n * 10) / 10;
  const poly = k => AXES.map((_, i) => pt(i, k).map(f).join(",")).join(" ");
  const data = AXES.map(([k], i) => pt(i, Math.max(.05, (v[k] || 0) / 3)).map(f));
  const labels = AXES.map(([k, n], i) => { const [x, y] = pt(i, 1.2), c = Math.cos(-Math.PI / 2 + i * Math.PI / 3), s = Math.sin(-Math.PI / 2 + i * Math.PI / 3);
    return `<text x="${f(x)}" y="${f(y + (s > .9 ? 9 : s < -.9 ? -2 : 4))}" text-anchor="${c > .3 ? "start" : c < -.3 ? "end" : "middle"}" class="${(v[k] || 0) >= 2 && !empty ? "hi" : ""}">${n}</text>`; }).join("");
  return `<svg viewBox="0 0 340 250" role="img" aria-label="Áreas estimuladas: ${AXES.map(([k, n]) => `${n} ${v[k] || 0} de 3`).join(", ")}"><g class="rg">${[1 / 3, 2 / 3, 1].map(k => `<polygon points="${poly(k)}"/>`).join("")}${AXES.map((_, i) => `<line x1="${cx}" y1="${cy}" x2="${f(pt(i, 1)[0])}" y2="${f(pt(i, 1)[1])}"/>`).join("")}</g>
    ${empty ? "" : `<polygon class="rd" points="${data.map(p => p.join(",")).join(" ")}"/>${data.map(p => `<circle class="rp" cx="${p[0]}" cy="${p[1]}" r="3"/>`).join("")}`}${labels}</svg>`;
}


/* ---------- dados ---------- */
let trCat = "muscle", trSel = null, trGroup = "Peito", trForm = null;
const trList = (a, b) => state.workouts.filter(w => w.date >= a && w.date <= b);
function trWeek(ws) {
  const list = trList(iso(ws), iso(addDays(ws, 6))), days = {}, musM = {}, musC = {}, pr = { muscle: {}, cardio: {} }; let sets = 0, km = 0, min = 0;
  list.forEach(w => {
    const d = days[w.date] || (days[w.date] = { m: false, c: false }), mus = w.kind === "muscle" ? musM : musC, x = trWorks(w), pf = trProf(w);
    if (w.kind === "muscle") { d.m = true; sets += w.sets; } else { d.c = true; min += w.min; km += w.km || 0; }
    if (x) { x.s.forEach(m => { if (mus[m] !== "p") mus[m] = "s"; }); x.p.forEach(m => { mus[m] = "p"; }); }
    if (pf) AXES.forEach(([k]) => { pr[w.kind][k] = Math.max(pr[w.kind][k] || 0, pf[k]); });
  });
  const ds = Object.values(days);
  return { list, days, musM, musC, pr, sets, km: r1(km), min, mDays: ds.filter(d => d.m).length, cDays: ds.filter(d => d.c).length, any: ds.length };
}
const trFirstWeek = () => state.workouts.length ? weekStart(pd(state.workouts.reduce((a, w) => (w.date < a ? w.date : a), "9999-12-31"))) : null;
const trLast = (pred) => state.workouts.filter(pred).sort((a, b) => b.date.localeCompare(a.date))[0] || null;
const trAgo = k => { const n = Math.round((pd(todayIso()) - pd(k)) / 864e5); return n <= 0 ? "hoje" : n === 1 ? "ontem" : `há ${n} dias`; };
const trDayLabel = (k, at) => k === iso(at) ? "Hoje" : k === iso(addDays(at, -1)) ? "Ontem" : `${DAYS_S[dow(pd(k))]}, ${fmtShort(pd(k))}`;
const trPace = w => { if (!w.km) return ""; const s = Math.round(w.min * 60 / w.km); return ` · ${Math.floor(s / 60)}:${pad(s % 60)}/km`; };
const exName = id => EX[id]?.name || "Exercício";

/* ---------- blocos ---------- */
function WeekCard(at) {
  const ws = weekStart(at), W = trWeek(ws), tk = iso(at), tot = W.mDays + W.cDays;
  const dist = tot ? `<div class="tr-dist"><i class="tm" style="flex:${W.mDays}"></i><i class="tc" style="flex:${W.cDays}"></i></div>` : `<div class="tr-dist"><i class="e"></i></div>`;
  const dayCols = range(ws, 7).map((d, i) => { const k = iso(d), x = W.days[k], fut = k > tk;
    return `<div class="tr-d ${k === tk ? "t" : ""} ${fut ? "f" : ""}" title="${DAYS[i]}${x ? ": " + [x.m ? "musculação" : "", x.c ? "cardio" : ""].filter(Boolean).join(" + ") : ""}"><i class="${x?.m ? "tm" : ""}"></i><i class="${x?.c ? "tc" : ""}"></i><span>${DAY_L[i]}</span></div>`; }).join("");
  return `<section class="card tr-week"><h2>Esta semana<span class="cnt">${weekRange(ws)}</span></h2>
    ${W.any ? `<div class="tr-wk"><div class="tr-big"><b class="num">${W.any}</b><span>${W.any === 1 ? "dia de treino" : "dias de treino"}</span></div>
      <div class="tr-days" role="img" aria-label="Frequência da semana">${dayCols}</div>
      <div class="tr-side">${dist}<div class="tr-leg"><span><i class="tm"></i>Musculação <b class="num">${W.mDays}</b></span><span><i class="tc"></i>Cardio <b class="num">${W.cDays}</b></span></div>
        <div class="tr-tot small muted">${[W.sets ? `${W.sets} séries` : "", W.min ? `${W.min} min de cardio` : "", W.km ? `${fp(W.km)} km` : ""].filter(Boolean).join(" · ")}</div></div></div>`
    : `<div class="empty"><b>Nenhum treino nesta semana</b><span>Registre uma musculação ou um cardio e o resumo aparece aqui.</span><button class="btn pr sm" data-a="trNew">${ic("plus")}Registrar treino</button></div>`}</section>`;
}
const mchips = (arr, cls) => arr.map(m => `<span class="pill ${cls}">${MUSCLES[m][0]}</span>`).join("");
function selData(W) {
  const cardio = trCat === "cardio";
  if (trSel?.t === "e") { const e = EX[trSel.id]; return { map: Object.fromEntries([...e.s.map(m => [m, "s"]), ...e.p.map(m => [m, "p"])]), prof: PROF[e.t] }; }
  if (trSel?.t === "c") { const c = CM[trSel.id]; return { map: Object.fromEntries([...c.s.map(m => [m, "s"]), ...c.p.map(m => [m, "p"])]), prof: c.prof }; }
  if (trSel?.t === "m") return { map: { [trSel.id]: "p" }, prof: null };
  return { map: cardio ? W.musC : W.musM, prof: W.pr[cardio ? "cardio" : "muscle"], week: true };
}
function BodyCard(at) {
  const W = trWeek(weekStart(at)), { map, week } = selData(W), sel = trSel?.t === "m" ? trSel.id : null;
  const P = Object.keys(map).filter(m => map[m] === "p"), S = Object.keys(map).filter(m => map[m] === "s");
  return `<section class="card tr-bodyc"><h2>${week ? "Músculos desta semana" : "Músculos trabalhados"}${trSel ? `<button class="more" data-a="trClear">Ver a semana</button>` : ""}</h2>
    <div class="tr-body"><figure class="tr-fig">${bodySvg("front", map, sel)}<figcaption>Frente</figcaption></figure><figure class="tr-fig">${bodySvg("back", map, sel)}<figcaption>Costas</figcaption></figure></div>
    <div class="tr-names">${P.length ? `<div><span class="tr-nl"><i class="p"></i>Principais</span>${mchips(P, "am")}</div>` : ""}${S.length ? `<div><span class="tr-nl"><i class="s"></i>Secundários</span>${mchips(S, "")}</div>` : ""}
      ${!P.length && !S.length ? `<div class="small dim">${week ? `Nada de ${trCat === "cardio" ? "cardio" : "musculação"} registrado nesta semana.` : "Sem músculo em foco."} Toque no corpo para saber mais.</div>` : ""}</div></section>`;
}
function topAxes(v) { const t = AXES.filter(([k]) => (v[k] || 0) >= 2).sort((a, b) => v[b[0]] - v[a[0]]).map(([, n]) => n); return t.length ? `Mais estimula: <b>${t.join(", ")}</b>.` : "Estímulo leve nas áreas acima."; }
function DetailCard(at) {
  const W = trWeek(weekStart(at)), { prof, week } = selData(W), cardio = trCat === "cardio";
  let head, radar = "";
  if (trSel?.t === "e") {
    const e = EX[trSel.id], last = trLast(w => w.kind === "muscle" && w.ex === e.id);
    head = `<div class="eyebrow">${e.group}</div><h3 class="tr-h">${esc(e.name)}</h3><div class="tr-chips">${mchips(e.p, "am")}${mchips(e.s, "")}</div><p class="tr-desc">${esc(e.desc)}</p>
      <div class="small muted">${last ? `Último registro: <b class="num">${last.sets} × ${last.reps}${last.kg ? ` · ${fp(last.kg)} kg` : ""}</b> ${trAgo(last.date)}` : "Ainda sem registro deste exercício."}</div>
      <div class="acts end"><button class="btn pr sm" data-a="trNew" data-id="${e.id}">${ic("plus")}Registrar este exercício</button></div>`;
  } else if (trSel?.t === "c") {
    const c = CM[trSel.id], last = trLast(w => w.kind === "cardio" && w.mode === trSel.id);
    head = `<div class="eyebrow">Cardio</div><h3 class="tr-h">${c.name}</h3>${c.p.length ? `<div class="tr-chips">${mchips(c.p, "am")}${mchips(c.s, "")}</div>` : ""}<p class="tr-desc">${esc(c.desc)}</p>
      <div class="small muted">${last ? `Último registro: <b class="num">${last.min} min${last.km ? ` · ${fp(last.km)} km` : ""}</b> ${trAgo(last.date)}` : "Ainda sem registro desta modalidade."}</div>
      <div class="acts end"><button class="btn pr sm" data-a="trNewC" data-id="${trSel.id}">${ic("plus")}Registrar ${c.name.toLowerCase()}</button></div>`;
  } else if (trSel?.t === "m") {
    const m = MUSCLES[trSel.id], last = trLast(w => { const x = trWorks(w); return x && x.p.includes(trSel.id); });
    head = `<div class="eyebrow">${m[1]}</div><h3 class="tr-h">${m[0]}</h3><p class="tr-desc">${m[2]}</p>
      <div class="small muted">${last ? `Último treino com foco nele: <b>${trAgo(last.date)}</b> (${esc(last.kind === "muscle" ? exName(last.ex) : CM[last.mode].name)})` : "Ainda sem treino registrado com foco neste músculo."}</div>`;
  } else head = `<div class="eyebrow">Como usar</div><h3 class="tr-h">${cardio ? "Escolha uma modalidade" : "Escolha um músculo ou exercício"}</h3><p class="tr-desc">Toque no corpo ${cardio ? "ou numa modalidade" : "ou numa opção abaixo"} para ver o que é trabalhado e o que melhora. Sem seleção, o módulo mostra o que você treinou nesta semana.</p>`;
  if (prof || week) {
    const v = prof || {}, empty = !prof || !Object.keys(v).length;
    radar = `<div class="tr-radar"><div class="tr-rh">${week ? "Áreas estimuladas esta semana" : "O que isso melhora"}</div>${radarSvg(v, empty)}<div class="small muted tr-rn">${empty ? "Registre treinos para ver quais áreas você estimulou." : topAxes(v)}</div></div>`;
  }
  let sel;
  if (cardio) sel = `<h4 class="hh">Modalidades</h4><div class="tr-exs">${["run", "bike", "walk", "other"].map(k => `<button class="tr-ex ${trSel?.t === "c" && trSel.id === k ? "on" : ""}" data-a="trMode" data-id="${k}">${CM[k].name}</button>`).join("")}</div>`;
  else {
    const grp = trSel?.t === "m" ? MUSCLES[trSel.id][1] : trGroup; let exs = EXLIST.filter(e => e.group === grp);
    if (trSel?.t === "m") exs = EXLIST.filter(e => e.p.includes(trSel.id) || e.s.includes(trSel.id)).sort((a, b) => (b.p.includes(trSel.id) ? 1 : 0) - (a.p.includes(trSel.id) ? 1 : 0));
    sel = `<h4 class="hh">Exercícios</h4><div class="tabs" role="group" aria-label="Grupo muscular">${TR_GROUPS.map(g => `<button class="tab" data-a="trGroup" data-id="${g}" aria-pressed="${grp === g}">${g}</button>`).join("")}</div>
      <div class="tr-exs">${exs.map(e => `<button class="tr-ex ${trSel?.t === "e" && trSel.id === e.id ? "on" : ""}" data-a="trEx" data-id="${e.id}">${esc(e.name)}</button>`).join("")}</div>`;
  }
  return `<section class="card tr-det"><div class="tr-dtop ${radar ? "" : "one"}"><div class="tr-dtxt">${head}</div>${radar}</div>${sel}<div class="tr-disc small dim">Referência geral e qualitativa; o resultado real depende de carga, intensidade, alimentação e sono. Não substitui orientação profissional.</div></section>`;
}

function RecentList(kind, at) {
  const list = state.workouts.filter(w => w.kind === kind).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  if (!list.length) return `<section class="card"><h2>Registros recentes</h2><div class="empty"><b>${kind === "muscle" ? "Nenhuma musculação registrada" : "Nenhum cardio registrado"}</b><span>${kind === "muscle" ? "Registre exercícios com séries e repetições." : "Registre corrida, pedalada ou caminhada com tempo e distância."}</span><button class="btn pr sm" data-a="trNew">${ic("plus")}Registrar</button></div></section>`;
  const groups = []; list.forEach(w => { const g = groups.find(x => x.d === w.date); g ? g.l.push(w) : groups.push({ d: w.date, l: [w] }); });
  const row = w => w.kind === "muscle"
    ? `<button class="tr-row" data-a="trEdit" data-id="${w.id}"><span class="ico">${ic("dumbbell")}</span><span class="tr-rt"><b>${esc(exName(w.ex))}</b><small>${EX[w.ex] ? EX[w.ex].p.map(m => MUSCLES[m][0]).join(", ") : ""}</small></span><span class="tr-rv num">${w.sets} × ${w.reps}${w.kg ? ` · ${fp(w.kg)} kg` : ""}</span></button>`
    : `<button class="tr-row" data-a="trEdit" data-id="${w.id}"><span class="ico">${ic(TR_MODES[w.mode][1])}</span><span class="tr-rt"><b>${TR_MODES[w.mode][0]}</b><small>${w.km ? `${fp(w.km)} km${trPace(w)}` : "sem distância"}</small></span><span class="tr-rv num">${w.min} min</span></button>`;
  return `<section class="card"><h2>Registros recentes<span class="cnt">${list.length} ${list.length === 1 ? "registro" : "registros"}</span></h2>
    ${groups.slice(0, 8).map(g => `<div class="tr-g"><h3>${trDayLabel(g.d, at)}</h3>${g.l.map(row).join("")}</div>`).join("")}${groups.length > 8 ? `<div class="small dim" style="margin-top:8px">Mostrando os 8 dias mais recentes.</div>` : ""}</section>`;
}
function CardioWeek(at) {
  const W = trWeek(weekStart(at)), by = {};
  W.list.filter(w => w.kind === "cardio").forEach(w => { const x = by[w.mode] || (by[w.mode] = { n: 0, min: 0, km: 0 }); x.n++; x.min += w.min; x.km += w.km || 0; });
  const modes = Object.keys(TR_MODES).filter(k => k !== "other" || by.other);
  return `<section class="card"><h2>Cardio da semana<span class="cnt">${W.min ? `${W.min} min${W.km ? ` · ${fp(W.km)} km` : ""}` : "sem registros"}</span></h2>
    <div class="tr-modes">${modes.map(k => { const x = by[k]; return `<div class="tr-mode ${x ? "on" : ""}"><span class="ico">${ic(TR_MODES[k][1])}</span><b>${TR_MODES[k][0]}</b>${x ? `<span class="num">${x.min} min${x.km ? ` · ${fp(r1(x.km))} km` : ""}</span><small class="muted">${x.n} ${x.n === 1 ? "sessão" : "sessões"}</small>` : `<span class="dim">—</span>`}</div>`; }).join("")}</div></section>`;
}
function History(at) {
  const cur = weekStart(at), first = trFirstWeek();
  if (!first) return `<section class="card"><h2>Semanas anteriores</h2><div class="empty"><b>Ainda sem histórico</b><span>O histórico semanal aparece conforme você registra treinos.</span></div></section>`;
  const items = []; for (let i = 7; i >= 0; i--) { const ws = addDays(cur, -7 * i), na = ws < first, W = na ? null : trWeek(ws); items.push({ ws, W, na, cur: i === 0 }); }
  const top = Math.max(3, ...items.map(x => (x.W ? Math.max(x.W.mDays, x.W.cDays) : 0))), bar = n => `<i style="height:${n ? Math.max(6, n / top * 100) : 0}%"></i>`;
  return `<section class="card"><h2>Semanas anteriores<span class="cnt">dias com treino por semana</span></h2>
    <div class="tr-hist">${items.map(({ ws, W, na, cur: c }) => `<div class="tr-hw ${c ? "cur" : ""} ${na ? "na" : ""}" title="${weekRange(ws)}${W ? `: ${W.any} dia(s) · musculação ${W.mDays} · cardio ${W.cDays}${W.sets ? ` · ${W.sets} séries` : ""}${W.km ? ` · ${fp(W.km)} km` : ""}` : ": sem histórico"}">
      <span class="mv num">${W ? W.any : ""}</span><div class="tr-hb">${W ? `<span class="tm">${bar(W.mDays)}</span><span class="tc">${bar(W.cDays)}</span>` : `<span class="n"></span>`}</div><span class="ml">${ws.getDate()}/${ws.getMonth() + 1}</span></div>`).join("")}</div>
    <div class="tr-leg" style="margin-top:12px"><span><i class="tm"></i>Musculação</span><span><i class="tc"></i>Cardio</span></div></section>`;
}

function renderWorkouts() {
  const at = now();
  $("p-treinos").innerHTML = `<div class="tr-top"><div class="tabs" role="group" aria-label="Categoria">
      <button class="tab" data-a="trCat" data-id="muscle" aria-pressed="${trCat === "muscle"}">${ic("dumbbell")} Musculação</button>
      <button class="tab" data-a="trCat" data-id="cardio" aria-pressed="${trCat === "cardio"}">${ic("run")} Cardio</button></div>
      <button class="btn pr sm" data-a="trNew">${ic("plus")}Registrar treino</button></div>
    ${WeekCard(at)}
    <div class="tr-mus">${BodyCard(at)}${DetailCard(at)}</div>
    ${trCat === "muscle" ? RecentList("muscle", at) : `${CardioWeek(at)}${RecentList("cardio", at)}`}
    ${History(at)}`;
}

/* ---------- interação ---------- */
actions.trCat = el => { trCat = el.dataset.id; trSel = null; renderWorkouts(); };
actions.trMuscle = el => { const id = el.dataset.id; trSel = trSel?.t === "m" && trSel.id === id ? null : { t: "m", id }; renderWorkouts(); };
actions.trEx = el => { const e = EX[el.dataset.id]; trSel = trSel?.t === "e" && trSel.id === e.id ? null : { t: "e", id: e.id }; trGroup = e.group; renderWorkouts(); };
actions.trMode = el => { const id = el.dataset.id; if (!el.closest("#tr-mode")) { trSel = trSel?.t === "c" && trSel.id === id ? null : { t: "c", id }; renderWorkouts(); return; } trForm.mode = id; el.parentElement.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b === el))); };
actions.trGroup = el => { trGroup = el.dataset.id; trSel = null; renderWorkouts(); };
actions.trClear = () => { trSel = null; renderWorkouts(); };
actions.trNewC = el => trOpen({ kind: "cardio", date: todayIso(), mode: el.dataset.id, min: null, km: null });

/* ---------- registrar / editar ---------- */
function trOpen(f) {
  trForm = f; const edit = !!f.id, m = f.kind === "muscle";
  const optg = TR_GROUPS.map(g => `<optgroup label="${g}">${EXLIST.filter(e => e.group === g).map(e => `<option value="${e.id}" ${e.id === f.ex ? "selected" : ""}>${esc(e.name)}</option>`).join("")}</optgroup>`).join("");
  openModal(mh(edit ? "Editar registro" : "Registrar treino", edit ? "" : "Rápido: só o essencial") +
    (edit ? "" : `<div class="seg" role="group" aria-label="Tipo"><button data-a="trKind" data-k="muscle" aria-pressed="${m}">Musculação</button><button data-a="trKind" data-k="cardio" aria-pressed="${!m}">Cardio</button></div>`) +
    `<label class="lb">Data<input class="inp" id="tr-date" type="date" value="${f.date}" max="${todayIso()}"></label>` +
    (m ? `<label class="lb">Exercício<select class="inp" id="tr-ex" data-c="trExSel">${optg}</select></label>
      <div class="two"><label class="lb">Séries<input class="inp num" id="tr-sets" inputmode="numeric" maxlength="2" value="${f.sets ?? ""}"></label><label class="lb">Repetições<input class="inp num" id="tr-reps" inputmode="numeric" maxlength="3" value="${f.reps ?? ""}"></label></div>
      <label class="lb">Carga em kg (opcional)<input class="inp num" id="tr-kg" inputmode="decimal" maxlength="6" placeholder="Peso do corpo ou sem carga" value="${f.kg ? fmtN(f.kg) : ""}"></label>`
      : `<div class="lb">Modalidade</div><div class="seg" id="tr-mode">${Object.entries(TR_MODES).map(([k, v]) => `<button data-a="trMode" data-id="${k}" aria-pressed="${k === f.mode}">${v[0]}</button>`).join("")}</div>
      <div class="two"><label class="lb">Duração (min)<input class="inp num" id="tr-min" inputmode="numeric" maxlength="4" value="${f.min ?? ""}"></label><label class="lb">Distância em km (opcional)<input class="inp num" id="tr-km" inputmode="decimal" maxlength="6" value="${f.km ? fmtN(f.km) : ""}"></label></div>`) +
    `<div class="err" id="tr-e" role="alert"></div>
     <div class="acts" id="tr-a"><button class="btn gh" data-a="close">Cancelar</button>${!edit && m ? `<button class="btn" data-a="trSave" data-more="1">Salvar e outro</button>` : ""}<button class="btn pr" data-a="trSave">Salvar</button></div>
     ${edit ? `<div class="acts" id="tr-d1"><button class="btn dg gh" data-a="trDel">${ic("trash")}Excluir registro</button></div><div class="acts" id="tr-d2" hidden><span class="muted" style="align-self:center;flex:2">Excluir este registro?</span><button class="btn" data-a="trDelNo">Não</button><button class="btn pr" data-a="trDelYes">Excluir</button></div>` : ""}`);
}
const trRead = () => { if (!trForm) return; const d = $("tr-date")?.value; if (d) trForm.date = d; };
actions.trNew = el => { const id = el?.dataset?.id; const ex = id && EX[id] ? id : (trSel?.t === "e" ? trSel.id : EXLIST[0].id), last = trLast(w => w.kind === "muscle" && w.ex === ex);
  trOpen({ kind: id ? "muscle" : trCat, date: todayIso(), ex, sets: last?.sets ?? 3, reps: last?.reps ?? 10, kg: last?.kg ?? null, mode: "run", min: null, km: null }); };
actions.trEdit = el => { const w = state.workouts.find(x => x.id === el.dataset.id); if (w) trOpen({ ...w }); };
actions.trKind = el => { trRead(); const f = trForm, k = el.dataset.k; if (f.kind === k) return; trOpen({ ...f, kind: k }); };
changes.trExSel = el => { if (trForm?.id) return; const last = trLast(w => w.kind === "muscle" && w.ex === el.value); $("tr-sets").value = last?.sets ?? 3; $("tr-reps").value = last?.reps ?? 10; $("tr-kg").value = last?.kg ? fmtN(last.kg) : ""; };
actions.trSave = el => {
  const f = trForm, e = $("tr-e"), date = $("tr-date").value, int = (id, lo, hi) => { const v = numIn($(id).value); return Number.isInteger(v) && v >= lo && v <= hi ? v : null; };
  if (!isDate(date) || date > todayIso()) { e.textContent = "Escolha uma data válida (hoje ou antes)."; return; }
  let rec;
  if (f.kind === "muscle") {
    const sets = int("tr-sets", 1, 99), reps = int("tr-reps", 1, 999), kgRaw = $("tr-kg").value.trim(), kg = kgRaw === "" ? null : numIn(kgRaw);
    if (sets === null) { e.textContent = "Informe as séries (1 a 99)."; $("tr-sets").focus(); return; }
    if (reps === null) { e.textContent = "Informe as repetições (1 a 999)."; $("tr-reps").focus(); return; }
    if (kg !== null && !(kg >= 0 && kg <= 999)) { e.textContent = "A carga deve ficar entre 0 e 999 kg."; $("tr-kg").focus(); return; }
    rec = { kind: "muscle", ex: $("tr-ex").value, sets, reps, kg: kg ? Math.round(kg * 2) / 2 : null };
  } else {
    const min = int("tr-min", 1, 1440), kmRaw = $("tr-km").value.trim(), km = kmRaw === "" ? null : numIn(kmRaw);
    if (min === null) { e.textContent = "Informe a duração em minutos."; $("tr-min").focus(); return; }
    if (km !== null && !(km > 0 && km <= 999)) { e.textContent = "A distância deve ser maior que 0 e até 999 km."; $("tr-km").focus(); return; }
    rec = { kind: "cardio", mode: f.mode, min, km: km ? r1(km) : null };
  }
  commit(s => { if (f.id) { const w = s.workouts.find(x => x.id === f.id); if (w) { Object.keys(w).forEach(k => { if (k !== "id") delete w[k]; }); Object.assign(w, { date }, rec); } } else s.workouts.push({ id: uid("w"), date, ...rec }); });
  if (el.dataset.more) { toast("Registrado. Adicione o próximo"); const last = state.workouts[state.workouts.length - 1]; trOpen({ kind: "muscle", date, ex: last.ex, sets: last.sets, reps: last.reps, kg: last.kg }); } else { closeModal(); toast(f.id ? "Registro atualizado" : "Treino registrado"); }
};
actions.trDel = () => { $("tr-d1").hidden = true; $("tr-a").hidden = true; $("tr-d2").hidden = false; };
actions.trDelNo = () => { $("tr-d2").hidden = true; $("tr-d1").hidden = false; $("tr-a").hidden = false; };
actions.trDelYes = () => { const id = trForm.id; commit(s => { s.workouts = s.workouts.filter(x => x.id !== id); }); closeModal(); toast("Registro excluído"); };
