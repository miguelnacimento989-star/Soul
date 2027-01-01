/* Service worker do Soul. Muda VERSION a cada publicação: o navegador troca o cache e avisa o app ("Nova versão disponível"). */
const VERSION = "2027-01-01.1241";
const CACHE = "soul-app-" + VERSION, FONTS = "soul-fonts";
const CORE = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "assets/logo.svg",
  "assets/icons/apple-touch-icon.png",
  "assets/icons/favicon-32.png",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/icon-maskable-512.png",
  "css/base.css",
  "css/components.css",
  "css/mobile.css",
  "css/pages.css",
  "css/tokens.css",
  "js/core/dates.js",
  "js/core/store.js",
  "js/core/covers.js",
  "js/core/config.js",
  "js/core/ui.js",
  "js/core/domain.js",
  "js/pages/overview.js",
  "js/pages/routine.js",
  "js/pages/skills.js",
  "js/pages/library.js",
  "js/pages/reminders.js",
  "js/pages/workouts.js",
  "js/core/demo.js",
  "js/pages/progress.js",
  "js/components/dialogs.js",
  "js/core/sync.js",
  "js/main.js"
];

self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE))); });   // sem skipWaiting: o usuário escolhe quando atualizar
self.addEventListener("activate", e => { e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("soul-app-") && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()); });
self.addEventListener("message", e => { if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting(); });

self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    /* arquivos do app: rede primeiro (sempre a versão nova quando online), cache quando offline */
    e.respondWith((async () => {
      try { const res = await fetch(r); if (res.ok) { const c = await caches.open(CACHE); c.put(r, res.clone()); } return res; }
      catch { return (await caches.match(r, { ignoreSearch: true })) || (r.mode === "navigate" ? await caches.match("index.html") : Response.error()); }
    })());
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    /* fontes: usa a cópia guardada e atualiza em segundo plano */
    e.respondWith((async () => {
      const c = await caches.open(FONTS), hit = await c.match(r);
      const net = fetch(r).then(res => { if (res.ok || res.type === "opaque") c.put(r, res.clone()); return res; }).catch(() => null);
      return hit || (await net) || Response.error();
    })());
  }
});
