/* Conta e sincronização (Supabase por REST, sem bibliotecas).
   Local primeiro: o app sempre funciona sem internet. A nuvem é uma cópia única do estado inteiro que segue você entre aparelhos.
   - Envio: depois de cada alteração (1,5 s), com "gravação condicional": só grava se a nuvem ainda for a versão que este aparelho viu.
   - Busca: ao abrir, ao voltar para o app, ao reconectar e a cada minuto com o app visível.
   - Nunca sobrescreve em silêncio: se os dois lados mudaram, pergunta. Antes de trocar o estado local por outro, guarda uma cópia. */
const AUTH_K = "soul.auth", SYNC_K = "soul.sync";
const jget = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const cloudOn = () => !!(typeof CLOUD !== "undefined" && CLOUD.url && CLOUD.key);
let auth = jget(AUTH_K, null), syn = jget(SYNC_K, { baseAt: null, dirty: false, lastOk: null });
let syncSt = "off", syncMsg = "", pushT = null, busy = false, again = false, ver = 0, pending = null, pendingKind = "conflict";

class HttpErr extends Error { constructor(status, body) { super(`HTTP ${status}`); this.status = status; this.body = body || ""; } }
/* "Só o exemplo": o aparelho local é inicial se o usuário nunca alterou nada; a nuvem é inicial se for igual ao exemplo (ids e datas de criação aleatórios não contam). */
const normS = d => JSON.stringify(sanitize(d), (k, v) => (k === "id" || k === "created" ? undefined : v));
const syncPristine = d => normS(d) === normS(defaults());
const localPristine = () => { try { return !localStorage.getItem("soul.touched"); } catch { return false; } };
const hhmm2 = iso8 => { const d = new Date(iso8); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };

/* ---------- estado visível (ícone no topo e tela de conta) ---------- */
const SY_TXT = { off: "Entrar para sincronizar", busy: "Sincronizando…", ok: "Sincronizado", offline: "Sem internet: suas mudanças ficam guardadas e sobem quando voltar", err: "Não foi possível sincronizar", auth: "A sessão expirou: entre de novo", conflict: "Escolha qual versão manter" };
function setSync(s, msg = "") {
  syncSt = s; syncMsg = msg;
  const b = $("sync-b"); if (b) { b.dataset.s = s; b.title = "Nuvem · " + syncLabel(); }
  const el = $("sy-st"); if (el) el.textContent = syncLabel();
}
const syncLabel = () => syncMsg || (syncSt === "ok" && syn.lastOk ? `Sincronizado às ${hhmm2(syn.lastOk)}` : SY_TXT[syncSt]);

/* ---------- acesso à API ---------- */
function saveAuth(j) {
  auth = { access: j.access_token, refresh: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000, uid: j.user?.id || auth?.uid, email: j.user?.email || auth?.email };
  jset(AUTH_K, auth);
}
async function refreshAuth() {
  if (!auth?.refresh) return false;
  try {
    const r = await fetch(`${CLOUD.url}/auth/v1/token?grant_type=refresh_token`, { method: "POST", headers: { apikey: CLOUD.key, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: auth.refresh }) });
    if (r.ok) { saveAuth(await r.json()); return true; }
    if ([400, 401, 403].includes(r.status)) { setSync("auth"); }
  } catch {}
  return false;
}
async function sbFetch(path, o = {}, retry = true) {
  if (auth && auth.exp - Date.now() < 60000) await refreshAuth();
  const h = { apikey: CLOUD.key, "Content-Type": "application/json", ...(o.headers || {}) };
  if (auth) h.Authorization = "Bearer " + auth.access;
  const r = await fetch(CLOUD.url + path, { ...o, headers: h });   // falha de rede lança TypeError
  if (r.status === 401 && auth && retry && await refreshAuth()) return sbFetch(path, o, false);
  return r;
}
const must = async r => { if (!r.ok) throw new HttpErr(r.status, await r.text().catch(() => "")); return r.json(); };
const encq = encodeURIComponent;
async function getRemote(full) { const a = await must(await sbFetch(`/rest/v1/app_state?select=${full ? "data,updated_at" : "updated_at"}&user_id=eq.${auth.uid}`)); return a[0] || null; }
async function createRemote() {
  const r = await sbFetch("/rest/v1/app_state", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({ user_id: auth.uid, data: state }) });
  if (r.status === 409) return null; const a = await must(r); return a[0].updated_at;
}
async function patchRemote(base) {
  const a = await must(await sbFetch(`/rest/v1/app_state?user_id=eq.${auth.uid}&updated_at=eq.${encq(base)}`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ data: state }) }));
  return a[0]?.updated_at || null;   // vazio = a nuvem mudou desde a última vez que este aparelho a viu
}

/* ---------- ciclo de sincronização ---------- */
const blocked = () => !document.documentElement.classList.contains("gate") && ((modalOpen() && $("md").dataset.sync !== "1") || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || ""));
const later = () => setTimeout(() => syncNow("later"), 8000);
function markOk(updatedAt, v0) {
  syn = { baseAt: updatedAt, dirty: v0 !== ver, lastOk: new Date().toISOString() }; jset(SYNC_K, syn);
  setSync("ok"); if (syn.dirty) schedulePush(); filesSoon();
}
function applyRemote(rem) {
  if (!localPristine()) snapshotBackup("pre-sync");
  state = sanitize(rem.data); markTouched(); persist();
  syn = { baseAt: rem.updated_at, dirty: false, lastOk: new Date().toISOString() }; jset(SYNC_K, syn);
  setSync("ok"); emit("cloud");
  if (typeof applyGoalTpl === "function") applyGoalTpl();
  if (typeof skTplCleanOnce === "function") skTplCleanOnce();   // dados novos da nuvem: garante as metas fixas da semana
}
async function pushLocal(base, v0) {
  const ua = base === null ? await createRemote() : await patchRemote(base);
  if (ua) { markOk(ua, v0); return true; }
  return false;
}
async function syncNow(reason = "auto") {
  if (!auth || !cloudOn() || meta.demo) return;
  if (syncSt === "conflict" && pending) return;   // aguardando a escolha do usuário
  if (busy) { again = true; return; }
  busy = true; clearTimeout(pushT); if (syncSt !== "conflict") setSync("busy");
  try {
    const v0 = ver, light = await getRemote(false);
    if (light && syn.baseAt && light.updated_at === syn.baseAt) {
      if (syn.dirty) { if (!(await pushLocal(syn.baseAt, v0))) await decide(await getRemote(true), v0); }
      else { setSync("ok"); filesSoon(); }
    } else await decide(light ? await getRemote(true) : null, v0);
  } catch (e) { syncFail(e); }
  finally { busy = false; if (again) { again = false; schedulePush(); } }
}
async function decide(rem, v0) {
  if (!rem) { syn.baseAt = null; if (!(await pushLocal(null, v0))) setSync("err", "A nuvem já tem dados. Tente sincronizar de novo."); return; }
  const lp = localPristine(), rp = syncPristine(rem.data);
  if (!syn.baseAt && normS(rem.data) === normS(state)) { markOk(rem.updated_at, v0); return; }   // já são iguais
  if (!syn.baseAt) {   // primeira vez neste aparelho
    if (rp && lp) { markOk(rem.updated_at, v0); return; }
    if (rp) { if (!(await pushLocal(rem.updated_at, v0))) setSync("err", "A nuvem mudou durante o envio. Tente de novo."); return; }
    if (lp) { if (blocked()) return later(); applyRemote(rem); return; }
    return ask("first", rem);
  }
  if (rem.updated_at !== syn.baseAt) {   // outro aparelho gravou
    if (!syn.dirty) { if (blocked()) return later(); applyRemote(rem); return; }
    return ask("conflict", rem);
  }
  if (syn.dirty) { if (!(await pushLocal(rem.updated_at, v0))) setSync("err", "A nuvem mudou durante o envio. Tente de novo."); }
}
function syncFail(e) {
  if (e instanceof TypeError || !navigator.onLine) { setSync("offline"); setTimeout(() => syncNow("retry"), 30000); return; }
  if (e instanceof HttpErr && /42501|permission denied/i.test(e.body)) { setSync("err", "O banco ainda não liberou o acesso. Rode o final do arquivo supabase-setup.sql."); return; }
  if (e instanceof HttpErr && [401, 403].includes(e.status)) { setSync("auth"); return; }
  console.error(e); setSync("err", "Erro ao sincronizar (" + (e.status || "rede") + "). Seus dados continuam salvos neste aparelho.");
}
function schedulePush() { if (!auth || !cloudOn()) return; clearTimeout(pushT); pushT = setTimeout(() => syncNow("push"), 1500); }

/* alterações locais marcam "não enviado"; importar também conta como alteração do usuário */
subscribe(src => {
  if (!auth || !cloudOn() || meta.demo || ["cloud", "storage-error", "external", "demo"].includes(src)) return;
  ver++; syn.dirty = true; jset(SYNC_K, syn); if (!busy && syncSt !== "conflict") setSync(navigator.onLine ? "busy" : "offline"); schedulePush();
});

/* ---------- perguntas ao usuário (nunca sobrescreve em silêncio) ---------- */
function ask(kind, rem) {
  pending = rem; pendingKind = kind; setSync("conflict");
  const first = kind === "first";
  openModal(mh(first ? "Já existem dados na nuvem" : "Mudanças nos dois lugares", first ? "Este aparelho e a nuvem têm informações diferentes" : "Outro aparelho gravou enquanto você alterava este") +
    `<p class="hint" style="margin-top:6px">${first ? "Escolha qual versão vira a principal." : "Escolha qual versão manter."} Nada é apagado sem cópia: a versão que perder fica guardada (neste aparelho ou no histórico da nuvem).</p>
     <div class="acts" style="flex-direction:column"><button class="btn pr" data-a="syCloud">Usar a da nuvem</button><button class="btn" data-a="syLocal">Manter a deste aparelho</button></div>`);
  $("md").dataset.sync = "1";
}
actions.syCloud = () => { if (!pending) return; applyRemote(pending); pending = null; closeModal(); toast("Dados da nuvem carregados. Uma cópia do que havia aqui foi guardada."); };
actions.syLocal = async () => {
  if (!pending) return; syn.baseAt = pending.updated_at; syn.dirty = true; jset(SYNC_K, syn); pending = null; closeModal(); setSync("busy");
  await syncNow("keep-local"); if (syncSt === "ok") toast("Versão deste aparelho enviada. A anterior ficou no histórico da nuvem.");
};

/* ---------- tela de conta ---------- */
actions.syncOpen = () => {
  if (syncSt === "conflict" && pending) return ask(pendingKind, pending);
  if (!auth) {
    openModal(mh("Entrar na nuvem", "Para usar o Soul no PC e no celular") +
      `<label class="lb">E-mail<input class="inp" id="sy-e" type="email" autocomplete="username" inputmode="email" autocapitalize="off" autofocus></label>
       <label class="lb">Senha<input class="inp" id="sy-p" type="password" autocomplete="current-password"></label>
       <div class="err" id="sy-err" role="alert"></div>
       <p class="hint">Use o e-mail e a senha da conta que você criou no Supabase. O cadastro está fechado a outras pessoas. Seus dados continuam funcionando sem internet.</p>
       <div class="acts"><button class="btn gh" data-a="close">Agora não</button><button class="btn pr" data-a="syLogin" id="sy-go">Entrar</button></div>`);
  } else {
    openModal(mh("Conta e sincronização", auth.email || "") +
      `<div class="sy-box"><span class="sy-dot"></span><div><b id="sy-st">${esc(syncLabel())}</b><div class="small muted">${syn.dirty ? "Há mudanças ainda não enviadas." : "Tudo enviado."}</div></div></div>
       <div class="acts"><button class="btn pr" data-a="syNow">Sincronizar agora</button><button class="btn" data-a="syHist">Versões anteriores</button></div>
       <div class="acts" id="sy-o"><button class="btn dg gh" data-a="syOut">Sair da conta neste aparelho</button></div>
       <div class="acts" id="sy-oc" hidden><span class="muted" style="align-self:center;flex:2">Sair? Os dados ficam neste aparelho.</span><button class="btn" data-a="syOutNo">Não</button><button class="btn pr" data-a="syOutYes">Sair</button></div>`);
  }
  $("md").dataset.sync = "1";
};
actions.syLogin = async () => {
  const e = $("sy-e").value.trim(), p = $("sy-p").value, err = $("sy-err"), go = $("sy-go");
  if (!e || !p) { err.textContent = "Informe o e-mail e a senha."; return; }
  go.disabled = true; err.textContent = "";
  try {
    const r = await fetch(`${CLOUD.url}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: CLOUD.key, "Content-Type": "application/json" }, body: JSON.stringify({ email: e, password: p }) });
    if (!r.ok) { err.textContent = r.status === 400 ? "E-mail ou senha incorretos." : "Não foi possível entrar (" + r.status + ")."; go.disabled = false; return; }
    saveAuth(await r.json()); syn = { baseAt: null, dirty: false, lastOk: null }; jset(SYNC_K, syn); closeModal(); toast("Conectado"); syncNow("login");
  } catch { err.textContent = "Sem conexão com a internet."; go.disabled = false; }
};
addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "sy-p") actions.syLogin(); });
actions.syNow = () => { syncNow("manual"); };
actions.syOut = () => { $("sy-o").hidden = true; $("sy-oc").hidden = false; };
actions.syOutNo = () => { $("sy-oc").hidden = true; $("sy-o").hidden = false; };
actions.syOutYes = () => {
  try { if (auth) sbFetch("/auth/v1/logout", { method: "POST" }, false).catch(() => {}); } catch {}
  auth = null; pending = null; localStorage.removeItem(AUTH_K); localStorage.removeItem("soul.cvknown"); syn = { baseAt: null, dirty: false, lastOk: null }; jset(SYNC_K, syn); clearTimeout(pushT);
  localStorage.removeItem("soul.guest"); setSync("off"); closeModal(); gateShow(); toast("Você saiu. Os dados continuam neste aparelho.");
};
actions.syHist = async () => {
  openModal(mh("Versões anteriores", "Cópias automáticas guardadas na nuvem") + `<div id="sy-h" class="small muted">Carregando…</div><div class="acts end"><button class="btn gh" data-a="syncOpen">Voltar</button></div>`); $("md").dataset.sync = "1";
  try {
    const a = await must(await sbFetch("/rest/v1/app_state_history?select=id,saved_at&order=id.desc&limit=12"));
    $("sy-h").innerHTML = a.length ? `<div class="pick" style="max-height:320px">${a.map(x => `<label style="cursor:default"><span><b>${fmtBR(iso(new Date(x.saved_at)))} às ${hhmm2(x.saved_at)}</b></span><button class="btn sm" data-a="syRestore" data-id="${x.id}">Restaurar</button></label>`).join("")}</div>` : "Ainda não há versões anteriores. Elas aparecem conforme você usa o app.";
  } catch (e) { $("sy-h").textContent = "Não foi possível carregar o histórico agora."; }
};
actions.syRestore = async el => {
  el.disabled = true;
  try {
    const a = await must(await sbFetch(`/rest/v1/app_state_history?select=data&id=eq.${+el.dataset.id}`)); if (!a[0]) throw new Error("vazio");
    snapshotBackup("pre-restore"); replaceState(a[0].data); closeModal(); toast("Versão restaurada. A atual ficou guardada nas cópias.");
  } catch { el.disabled = false; toast("Não consegui restaurar essa versão.", true); }
};

/* ---------- arquivos: capas e foto de perfil (pasta privada "soul-files/<id do usuário>/") ----------
   Local primeiro: o arquivo é gravado no aparelho e só depois entra na fila (soul.cvq). Só sai da fila quando o envio dá certo. */
const SF = "/storage/v1/object/soul-files/", SFA = "/storage/v1/object/authenticated/soul-files/";
let fbusy = false, fagain = false, ft = null;
const qGet = () => jget("soul.cvq", { up: [], del: [] });
const qDrop = (k, id) => { const q = qGet(); q[k] = (q[k] || []).filter(x => x !== id); jset("soul.cvq", q); };
const known = () => new Set(jget("soul.cvknown", []));
const setKnown = st => jset("soul.cvknown", [...st]);
const okId = id => /^[\w-]+$/.test(id);
const sfOk = async r => { if (!r.ok) throw new HttpErr(r.status, await r.text().catch(() => "")); return r; };
async function sfList(prefix) { return must(await sbFetch("/storage/v1/object/list/soul-files", { method: "POST", body: JSON.stringify({ prefix, limit: 1000, offset: 0 }) })); }
const filesSoon = () => { if (!auth || !cloudOn()) return; clearTimeout(ft); ft = setTimeout(filesSync, 1200); };
addEventListener("soul-files", filesSoon);
async function filesSync() {
  if (!auth || !cloudOn() || meta.demo || (syncSt !== "ok" && syncSt !== "busy")) return;
  if (fbusy) { fagain = true; return; }
  fbusy = true; let changed = false;
  try {
    const base = auth.uid + "/", kn = known();
    const remote = new Map((await sfList(base + "covers")).filter(x => x.id && okId(x.name)).map(x => [x.name, x]));
    const av = (await sfList(auth.uid)).find(x => x.name === "avatar.jpg");
    let q = qGet();
    for (const id of [...q.del]) {   // apagar na nuvem
      if (id === "@avatar") { qDrop("del", id); continue; }
      if (okId(id)) await sfOk(await sbFetch(SF + base + "covers/" + id, { method: "DELETE" }));
      kn.delete(id); remote.delete(id); qDrop("del", id);
    }
    const books = new Set((state.library?.books || []).map(b => b.id));
    q = qGet();
    for (const id of [...q.up]) {    // enviar o que mudou aqui
      if (id === "@avatar") continue;
      if (!okId(id)) { qDrop("up", id); continue; }
      const blob = await coverBlob(id); if (!blob) { qDrop("up", id); continue; }
      await sfOk(await sbFetch(SF + base + "covers/" + id, { method: "POST", headers: { "Content-Type": blob.type || "image/jpeg", "x-upsert": "true" }, body: blob }));
      kn.add(id); remote.set(id, { name: id }); qDrop("up", id);
    }
    q = qGet(); const queued = new Set([...q.up, ...q.del]);
    for (const id of Object.keys(coverUrls)) {   // conferir diferenças
      if (remote.has(id) || queued.has(id) || !okId(id) || !books.has(id)) continue;
      if (kn.has(id)) { await coverDelete(id, true); kn.delete(id); changed = true; continue; }   // foi apagada em outro aparelho
      const blob = await coverBlob(id); if (!blob) continue;
      await sfOk(await sbFetch(SF + base + "covers/" + id, { method: "POST", headers: { "Content-Type": blob.type || "image/jpeg", "x-upsert": "true" }, body: blob }));
      kn.add(id);
    }
    for (const id of remote.keys()) {
      if (coverUrls[id] || queued.has(id) || !books.has(id)) continue;
      const r = await sfOk(await sbFetch(SFA + base + "covers/" + id)); const b = await r.blob();
      if (b.size && await coverSave(id, b, true)) { kn.add(id); changed = true; }
    }
    setKnown(kn);
    /* foto de perfil: a mais recente vence */
    const at = localStorage.getItem("soul.avatar.at"), local = localStorage.getItem("soul.avatar"); q = qGet();
    if (q.up.includes("@avatar") && local) {
      const blob = await (await fetch(local)).blob();
      await sfOk(await sbFetch(SF + base + "avatar.jpg", { method: "POST", headers: { "Content-Type": "image/jpeg", "x-upsert": "true" }, body: blob }));
      qDrop("up", "@avatar");
      const a2 = (await sfList(auth.uid)).find(x => x.name === "avatar.jpg"); if (a2?.updated_at) localStorage.setItem("soul.avatar.at", a2.updated_at);
    } else if (av && (!local || !at || new Date(av.updated_at) > new Date(at))) {
      const b = await (await sfOk(await sbFetch(SFA + base + "avatar.jpg"))).blob();
      const url = await new Promise(res => { const f = new FileReader(); f.onload = () => res(f.result); f.readAsDataURL(b); });
      if (b.size && String(url).startsWith("data:image")) { localStorage.setItem("soul.avatar", url); localStorage.setItem("soul.avatar.at", av.updated_at || new Date().toISOString()); applyAvatar(); }
    } else if (!av && local && !at) {
      const blob = await (await fetch(local)).blob();   // primeiro login: sobe a foto que já estava aqui
      await sfOk(await sbFetch(SF + base + "avatar.jpg", { method: "POST", headers: { "Content-Type": "image/jpeg", "x-upsert": "true" }, body: blob }));
      const a2 = (await sfList(auth.uid)).find(x => x.name === "avatar.jpg"); if (a2?.updated_at) localStorage.setItem("soul.avatar.at", a2.updated_at);
    }
    if (changed) emit("cloud");
  } catch (e) {
    if (e instanceof HttpErr && /bucket not found/i.test(e.body)) setSync("err", "A pasta de arquivos ainda não existe na nuvem. Rode o final do supabase-setup.sql.");
    else if (!(e instanceof TypeError)) console.error(e);
    if (!(e instanceof TypeError) && !(e instanceof HttpErr && /bucket not found/i.test(e.body))) setSync("ok", "Dados sincronizados, mas alguns arquivos ainda não subiram. Vou tentar de novo.");
    ft = setTimeout(filesSync, 60000);
  } finally { fbusy = false; if (fagain) { fagain = false; filesSoon(); } }
}
async function coverBlob(id) {
  if (!coverUrls[id]) return null;
  try { return await (await fetch(coverUrls[id])).blob(); } catch { return null; }
}

/* ---------- tela de acesso (aparelho novo) ---------- */
const gateShow = () => { document.documentElement.classList.add("gate"); const e = $("gt-email"); if (e) { e.value = ""; $("gt-pass").value = ""; $("gt-err").textContent = ""; setTimeout(() => e.focus(), 60); } };
const gateHide = () => document.documentElement.classList.remove("gate");
async function gateLogin() {
  const e = $("gt-email").value.trim(), p = $("gt-pass").value, err = $("gt-err"), go = $("gt-go");
  if (!e || !p) { err.textContent = "Informe o e-mail e a senha."; return; }
  go.disabled = true; go.textContent = "Entrando…"; err.textContent = "";
  try {
    const r = await fetch(`${CLOUD.url}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: CLOUD.key, "Content-Type": "application/json" }, body: JSON.stringify({ email: e, password: p }) });
    if (!r.ok) { err.textContent = r.status === 400 ? "E-mail ou senha incorretos." : "Não foi possível entrar (" + r.status + ")."; go.disabled = false; go.textContent = "Entrar"; return; }
    saveAuth(await r.json()); localStorage.removeItem("soul.guest"); syn = { baseAt: null, dirty: false, lastOk: null }; jset(SYNC_K, syn);
    $("gt-pass").value = ""; go.textContent = "Carregando seus dados…";
    await Promise.race([syncNow("login"), new Promise(res => setTimeout(res, 15000))]);   // abre já com os dados da nuvem; se demorar, entra mesmo assim
    gateHide(); go.disabled = false; go.textContent = "Entrar";
  } catch { err.textContent = "Sem conexão com a internet."; go.disabled = false; go.textContent = "Entrar"; }
}
actions.gateEye = () => { const p = $("gt-pass"), show = p.type === "password"; p.type = show ? "text" : "password"; $("gt-eye").innerHTML = ic(show ? "eyeoff" : "eye"); $("gt-eye").setAttribute("aria-label", show ? "Ocultar senha" : "Mostrar senha"); };
actions.gateDemo = () => { gateHide(); demoEnter(); };
actions.gateGuest = () => { localStorage.setItem("soul.guest", "1"); gateHide(); };
$("gt-form")?.addEventListener("submit", ev => { ev.preventDefault(); gateLogin(); });

/* ---------- início ---------- */
function syncInit() {
  const b = $("sync-b"); if (!cloudOn()) { gateHide(); if (b) b.hidden = true; return; }
  $("gt-logo").innerHTML = LOGO.replace(/sgt/g, "sgt-g");   // id único: ids repetidos quebravam o gradiente do logo do menu $("gt-eye").innerHTML = ic("eye");
  if (document.documentElement.classList.contains("gate")) setTimeout(() => $("gt-email")?.focus(), 80);
  $("sync-ic").innerHTML = ic("cloud");
  setSync(auth ? "busy" : "off");
  if (auth) syncNow("start");
  document.addEventListener("visibilitychange", () => { if (!document.hidden) syncNow("focus"); });
  addEventListener("online", () => syncNow("online")); addEventListener("offline", () => { if (auth) setSync("offline"); });
  setInterval(() => { if (!document.hidden && auth && !blocked()) syncNow("poll"); }, 60000);
}
