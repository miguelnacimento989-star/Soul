/* Inicialização, navegação por hash, cabeçalho e re-renderização. Carregado por último. */
const PAGES = [
  { id: "visao-geral", label: "Visão Geral", short: "Visão", icon: "home" }, { id: "rotina-semanal", label: "Rotina Semanal", short: "Rotina", icon: "cal" },
  { id: "habilidades", label: "Habilidades", short: "Skills", icon: "spark" }, { id: "biblioteca", label: "Biblioteca", short: "Livros", icon: "lib" },
  { id: "lembretes", label: "Lembretes", short: "Tarefas", icon: "tasks" }, { id: "treinos", label: "Treinos", short: "Treinos", icon: "dumbbell" }, { id: "progresso", label: "Meu Progresso", short: "Progresso", icon: "chart" }
];
const RENDER = { "visao-geral": renderOverview, "rotina-semanal": renderRoutine, habilidades: renderSkills, biblioteca: renderLib, lembretes: renderRem, treinos: renderWorkouts, progresso: renderProgress };
const HEAD = {
  "rotina-semanal": ["Rotina semanal", "Seu modelo de semana e o que foi concluído"], habilidades: ["Habilidades", "Etapas claras para evoluir o que importa"],
  biblioteca: ["Biblioteca", "Sua coleção de conhecimento"], lembretes: ["Lembretes", "Organize suas tarefas e ideias"], treinos: ["Treinos", "Musculação e cardio, só com o que você registrou"], progresso: ["Meu progresso", "Como você está evoluindo, com dados reais"]
};
let current = "visao-geral";

function renderNav() {
  $("rail").innerHTML = `<div class="logo" title="Soul · System, Organization, Unity, Life" role="img" aria-label="Soul">${LOGO}</div>` + PAGES.map(p => `<a class="nav" id="nav-${p.id}" href="#${p.id}" data-p="${p.id}" data-label="${p.label}" aria-label="${p.label}">${ic(p.icon)}<span class="nl">${p.short}</span></a>`).join("");
}
function setHeader() {
  const h = current === "visao-geral" ? overviewHeader() : { title: HEAD[current][0], sub: HEAD[current][1], msg: "" };
  $("h1").textContent = h.title; $("date").textContent = h.sub; $("msg").textContent = h.msg; $("msg").hidden = !h.msg; $("hring").hidden = current !== "visao-geral";
}
const focusSel = el => { if (!el || !el.closest?.("main")) return null; const d = el.dataset || {}; if (!(d.a || d.c || d.k)) return null; return "main " + ["a", "c", "k", "id", "d", "i"].filter(k => d[k] !== undefined).map(k => `[data-${k}="${CSS.escape(d[k])}"]`).join(""); };
function renderCurrent() {
  const sel = focusSel(document.activeElement), y = scrollY;
  RENDER[current](); setHeader();
  if (sel) { const el = document.querySelector(sel); if (el && !el.disabled) el.focus({ preventScroll: true }); }
  if (Math.abs(scrollY - y) > 2) scrollTo(0, y);
}
function route() {
  closeModal();
  current = PAGES.some(p => "#" + p.id === location.hash) ? location.hash.slice(1) : PAGES[0].id;
  PAGES.forEach(p => $("p-" + p.id).classList.toggle("on", p.id === current));
  document.querySelectorAll(".nav").forEach(a => a.classList.toggle("on", a.dataset.p === current));
  document.body.dataset.page = current; ovLastNx = null; if (current === "visao-geral") ovReset(); renderCurrent();
}

subscribe(src => {
  if (src === "storage-error") { toast("Não foi possível salvar neste navegador. Exporte um backup (clique na foto).", true); return; }
  if (src === "external" && !isDirty()) cancelDraft();
  renderCurrent(); $("bell").classList.toggle("on", state.reminders.some(r => !r.done && dueRank(r) <= 1));
});
addEventListener("hashchange", () => { route(); scrollTo(0, 0); });
setInterval(() => { if (!modalOpen() && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) renderCurrent(); }, 60000);

/* Foto de perfil: a escolhida neste aparelho (se houver); senão assets/img/avatar.jpg; senão um desenho neutro. */
function applyAvatar() { try { const a = localStorage.getItem("soul.avatar"), el = document.querySelector(".avatar"); if (a && el) el.src = a; } catch {} }
actions.avatarPick = () => $("av-file")?.click();
changes.avatarFile = async el => {
  const f = el.files?.[0]; if (!f) return; el.value = "";
  try {
    const img = new Image(); img.src = URL.createObjectURL(f); await img.decode();
    const s = Math.min(img.width, img.height), c = document.createElement("canvas"); c.width = c.height = 256;
    c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 256, 256); URL.revokeObjectURL(img.src);
    localStorage.setItem("soul.avatar", c.toDataURL("image/jpeg", .85)); cvQueue("up", "@avatar"); applyAvatar(); toast(localStorage.getItem("soul.auth") ? "Foto atualizada" : "Foto atualizada neste aparelho");
  } catch { toast("Não consegui usar essa imagem. Tente um JPG ou PNG.", true); }
};

/* App instalável: o service worker só existe em endereços http(s); abrindo o arquivo direto, nada muda. */
function initPwa() {
  if (!("serviceWorker" in navigator) || !/^https?:$/.test(location.protocol)) return;
  let reloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (reloading) return; reloading = true; location.reload(); });
  navigator.serviceWorker.register("sw.js").then(reg => {
    const offer = w => {
      if (!w || !navigator.serviceWorker.controller || $("upd")) return;
      const b = document.createElement("div"); b.id = "upd"; b.className = "upd"; b.setAttribute("role", "status");
      b.innerHTML = `<span>Nova versão do Soul disponível</span><button class="btn pr sm" id="upd-go">Atualizar</button><button class="x sm" id="upd-x" aria-label="Depois">${ic("close")}</button>`;
      document.body.appendChild(b);
      $("upd-go").onclick = () => w.postMessage({ type: "SKIP_WAITING" }); $("upd-x").onclick = () => b.remove();
    };
    if (reg.waiting) offer(reg.waiting);
    reg.addEventListener("updatefound", () => { const w = reg.installing; w?.addEventListener("statechange", () => { if (w.state === "installed") offer(reg.waiting || w); }); });
    const chk = () => reg.update().catch(() => {}); document.addEventListener("visibilitychange", () => { if (!document.hidden) chk(); }); setInterval(chk, 30 * 60 * 1000);
  }).catch(() => {});
}

(function init() {
  $("capture-ic").innerHTML = ic("plus"); $("bell-ic").innerHTML = ic("bell");
  load(); applyAvatar(); renderNav(); route(); initPwa(); syncInit();
  if (meta.loadNote) toast(meta.loadNote, true);
  else if (meta.migrated) toast("Dados da versão anterior importados. Os originais não foram alterados.");
  coverLoad().then(() => { if (current === "biblioteca" || current === "visao-geral") renderCurrent(); });
})();
