/* Utilitários de interface: escape, ícones, ações por data-a, modal com foco preso, toast. */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fp = n => (Math.round(n * 10) / 10).toLocaleString("pt-BR");
const pc = (a, b) => (b ? Math.round(a / b * 100) : 0);

const P = {
  home: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  book: '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19V5M9 7h6"/>',
  bike: '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l4-8h5l3 8M10 8l3 8M9 5h3"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  dumbbell: '<path d="M6 8v8M3 10v4M18 8v8M21 10v4M6 12h12"/>',
  moon: '<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>',
  run: '<circle cx="15" cy="5" r="2"/><path d="M9 21l3-6-3-3 3-4 3 2 3 1M12 15l3 2 1 4"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  car: '<path d="M5 16V11l2-5h10l2 5v5M3 16h18M5 16v3M19 16v3M7 13h.01M17 13h.01"/>',
  utensils: '<path d="M6 3v7a2 2 0 002 2v9M10 3v7a2 2 0 01-2 2M17 21V3c-2 1-3 4-3 8h3"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  music: '<path d="M9 18V6l10-2v12M9 18a3 3 0 11-3-3 3 3 0 013 3zM19 16a3 3 0 11-3-3 3 3 0 013 3z"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 100-8 4 4 0 000 8z"/>',
  coins: '<circle cx="12" cy="12" r="9"/><path d="M14.5 9.5c-.6-.8-1.500-1-2.500-1-1.400 0-2.500.7-2.500 1.800 0 2.500 5 1.200 5 3.700 0 1.100-1.100 1.800-2.500 1.800-1 0-2-.3-2.600-1.100M12 6.500v2M12 15.500v2"/>',
  wrench: '<path d="M14.500 6.500a4 4 0 005 5l-1 1-2-2-8.500 8.500a1.800 1.800 0 01-2.500-2.500L14 8l-2-2z"/>',
  cross: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>',
  code: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>',
  moto: '<circle cx="6" cy="16" r="3.500"/><circle cx="18" cy="16" r="3.500"/><path d="M6 16l4-7h5l3 7M10 9l-1-3H7M14 9l1.500-2H18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  rows: '<rect x="4" y="4" width="16" height="6" rx="2"/><rect x="4" y="14" width="16" height="6" rx="2"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  tasks: '<path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
  lib: '<path d="M4 4h4v16H4zM10 4h4v16h-4zM16.5 5.5l3.8 1-3.3 13.2-3.8-1z"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  chl: '<path d="M15 6l-6 6 6 6"/>',
  chr: '<path d="M9 6l6 6-6 6"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M3 13h18"/>',
  heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 018-2.5A4.5 4.5 0 0120 9c0 6-8 11-8 11z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  repeat: '<path d="M17 3l3 3-3 3M4 11V9a3 3 0 013-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 01-3 3H4"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  pen: '<path d="M4 20l4-1 11-11a2.1 2.1 0 00-3-3L5 16zM14 6l3 3"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  download: '<path d="M12 3v12M7 11l5 5 5-5M4 20h16"/>',
  upload: '<path d="M12 17V5M7 9l5-5 5 5M4 20h16"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z"/>',
  link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3A4 4 0 0011 18.7l1-1"/>',
  bell: '<path d="M6 9a6 6 0 0112 0c0 6 2 7 2 7H4s2-1 2-7M10 20h4"/>',
  drop: '<path d="M12 3s6 6.3 6 10.5a6 6 0 01-12 0C6 9.3 12 3 12 3z"/>',
  medal: '<circle cx="12" cy="15" r="5.5"/><path d="M8.6 10.6L6.6 3h4l1.4 3.8M15.4 10.6L17.4 3h-4L12 6.8"/><path d="M12 12.6l.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2L9.1 14.7l2-.3z"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 01-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 01-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 01-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 010-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 012.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 014 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 012.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 010 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
  note: '<path d="M5 4h14v12l-5 5H5zM14 21v-5h5M8 9h8M8 13h4"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M3 3l18 18M10.6 6.2A9.8 9.8 0 0112 6c6.4 0 10 6 10 6a17 17 0 01-3.2 3.9M6.4 7.7C3.8 9.4 2 12 2 12s3.6 7 10 7c1.7 0 3.2-.4 4.5-1"/>',
  cloud: '<path d="M7 18a4 4 0 01-.6-7.95A6 6 0 0118.2 9.6 4.2 4.2 0 0117.5 18z"/>',
  walk: '<circle cx="13" cy="4.5" r="2"/><path d="M12 8l-2 5 3 3 1 5M10 13l-3 2M12 8l3 3 3 1M13 16l-3 5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>'
};
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.target}</svg>`;
const LOGO = `<svg viewBox="52 42 930 930" aria-hidden="true"><defs><linearGradient id="sgt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8f5c"/><stop offset="1" stop-color="#f0602f"/></linearGradient></defs><rect x="52" y="42" width="930" height="930" rx="250" fill="url(#sgt)"/><path d="M 460 420 C 462 385 490 362 525 362 C 560 362 590 395 625 420 C 665 445 720 465 745 510 C 770 560 760 620 725 665 C 680 725 600 790 490 800 C 430 805 390 770 340 725 C 310 700 285 685 288 670 C 292 650 320 635 345 637 C 385 640 405 670 440 695 C 480 722 540 725 585 700 C 625 676 645 635 642 595 C 640 560 610 535 570 515 C 530 495 460 480 460 420 Z" fill="#1a0e05"/><path d="M 665 385 C 640 385 625 355 600 335 C 570 312 530 300 490 305 C 430 312 390 355 388 410 C 386 470 430 495 480 520 C 520 540 560 565 562 610 C 563 650 540 682 522 682 C 505 682 495 660 470 635 C 430 600 370 580 330 555 C 285 525 270 480 280 430 C 295 320 400 225 540 215 C 640 210 710 270 713 330 C 715 365 690 387 665 385 Z" fill="#1a0e05"/></svg>`;

/* ---- ações: <button data-a="nome" data-id="x"> -> actions.nome(el, event) ---- */
const actions = {}, changes = {};
document.addEventListener("click", e => {
  const el = e.target.closest("[data-a]"); if (!el || el.disabled) return;
  const fn = actions[el.dataset.a]; if (fn) fn(el, e);
});
document.addEventListener("change", e => { const el = e.target.closest("[data-c]"); if (el && changes[el.dataset.c]) changes[el.dataset.c](el, e); });
addEventListener("keydown", e => {
  if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("[role=button][data-a]")) { e.preventDefault(); e.target.click(); }
});

/* ---- toast ---- */
function toast(t, err) {
  const el = $("toast"); el.innerHTML = ic(err ? "close" : "check") + `<span>${esc(t)}</span>`; el.classList.toggle("err", !!err); el.classList.add("on");
  clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove("on"), err ? 4200 : 2400);
}

/* ---- modal (um único contêiner; foco preso; ESC; clique fora) ---- */
let lastFocus = null;
const mh = (title, sub = "") => `<div class="mh"><div><h3 id="mtitle">${esc(title)}</h3>${sub ? `<div class="msub">${esc(sub)}</div>` : ""}</div><button class="x" data-a="close" aria-label="Fechar">${ic("close")}</button></div>`;
function openModal(html, o = {}) {
  lastFocus = document.activeElement; const md = $("md");
  md.removeAttribute("data-sync"); md.className = "md" + (o.wide ? " wide" : ""); md.setAttribute("aria-labelledby", "mtitle"); md.innerHTML = html;
  $("ov").classList.add("on"); document.body.classList.add("lock");
  if (matchMedia("(pointer:coarse)").matches) { md.tabIndex = -1; md.focus({ preventScroll: true }); }   // celular: não abre o teclado sozinho (ele empurrava a janela para fora da tela)
  else (md.querySelector("[autofocus]") || md.querySelector("input:not([type=hidden]),textarea,select,button:not(.x)") || md.querySelector("button"))?.focus();
}
/* Teclado do celular: a janela acompanha a área realmente visível (visualViewport) e o campo em foco é trazido para dentro dela. */
(function vvFit() {
  const vv = window.visualViewport, root = document.documentElement; if (!vv) return;
  const fit = () => { root.style.setProperty("--vvh", vv.height + "px"); root.style.setProperty("--vvt", vv.offsetTop + "px"); };
  vv.addEventListener("resize", fit); vv.addEventListener("scroll", fit); fit();
  document.addEventListener("focusin", e => {
    const t = e.target; if (!t.matches?.("input,textarea,select") || !t.closest("#md")) return;
    setTimeout(() => { const md = $("md"), r = t.getBoundingClientRect(), m = md.getBoundingClientRect(); if (r.bottom > m.bottom - 12 || r.top < m.top + 12) md.scrollTop += r.top - m.top - m.height / 3; }, 320);
  });
})();
function closeModal() {
  if (!$("ov").classList.contains("on")) return;
  $("ov").classList.remove("on"); document.body.classList.remove("lock"); lastFocus?.focus?.(); lastFocus = null;
}
const modalOpen = () => $("ov").classList.contains("on");
actions.close = () => closeModal();
document.addEventListener("click", e => { if (e.target.id === "ov") closeModal(); });
addEventListener("keydown", e => {
  if (!modalOpen()) return;
  if (e.key === "Escape") { closeModal(); return; }
  if (e.key !== "Tab") return;
  const f = [...$("md").querySelectorAll("button:not([disabled]),input:not([disabled]),textarea,select,[tabindex]:not([tabindex='-1'])")].filter(x => x.offsetParent !== null);
  if (!f.length) return; const a = f[0], z = f[f.length - 1];
  if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
});

/* anel de progresso reutilizável */
function ring(p, size = 64, sw = 7, label = true) {
  const r = (size - sw) / 2, c = 2 * Math.PI * r, off = c * (1 - Math.min(100, Math.max(0, p)) / 100);
  return `<span class="ring" style="width:${size}px;height:${size}px"><svg viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="rt" stroke-width="${sw}"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="rv" stroke-width="${sw}" stroke-dasharray="${c}" stroke-dashoffset="${off}"/></svg>${label ? `<b>${Math.round(p)}%</b>` : ""}</span>`;
}
