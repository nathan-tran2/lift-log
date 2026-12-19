/* Lift log backend for the GitHub Pages version: Supabase accounts (Google or email link),
   private per-user storage, photo/video uploads, and the coach server function.
   It gives app.js the same tiny interface the Claude artifact runtime does (claude.use("db"), claude.use("user")),
   so app.js runs unchanged in both places. */
(function () {
  const C = window.LIFTLOG_CONFIG || {};
  if (window.claude && window.claude.use) return; // running inside Claude: the real runtime handles everything
  window.LIFTLOG_DEFAULT_GOALS = C.defaultGoals || "";
  window.LIFTLOG_BW_GOAL = null;
  if (!C.supabaseUrl || !C.supabaseAnonKey || !window.supabase) {
    window.LIFTLOG_LOCAL_MSG = "Accounts aren't set up on this copy yet, so workouts save in this browser only.";
    return;
  }
  const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" } });
  window.LIFTLOG_SB = sb;
  window.LIFTLOG_LOCAL_MSG = "You're not signed in, so workouts save in this browser only. Sign in from Help › Account to sync them.";
  let user = null, decided = false, resolveUser;
  const userP = new Promise((r) => (resolveUser = r)); // resolves with a user, or null for guest mode

  /* ---------- db adapter: one row per document in public.docs ---------- */
  const cache = new Map(), subs = [];
  const parent = (p) => p.slice(0, p.lastIndexOf("/"));
  const under = (p) => { const out = []; for (const [k, v] of cache) { if (k.startsWith(p + "/") && !k.slice(p.length + 1).includes("/")) out.push({ id: k.slice(p.length + 1), data: () => v }); } return out; };
  const emit = (p) => subs.filter((s) => s[0] === p).forEach(([q, cb]) => { try { cb({ docs: under(q) }); } catch (e) { console.error(e); } });
  const emitAll = () => [...new Set(subs.map((s) => s[0]))].forEach(emit);
  let loaded = null;
  async function loadAll() {
    const rows = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb.from("docs").select("path,data").range(from, from + 999);
      if (error) throw error;
      rows.push(...data);
      if (data.length < 1000) break;
    }
    cache.clear();
    rows.forEach((r) => cache.set(r.path, r.data));
  }
  const db = {
    doc: (path) => ({
      set: async (v) => { const { error } = await sb.from("docs").upsert({ user_id: user.id, path, data: v, updated_at: new Date().toISOString() }); if (error) throw error; cache.set(path, v); emit(parent(path)); },
      delete: async () => { const { error } = await sb.from("docs").delete().eq("path", path); if (error) throw error; cache.delete(path); emit(parent(path)); },
    }),
    collection: (p) => ({ onSnapshot: (cb, err) => { subs.push([p, cb]); (loaded || Promise.resolve()).then(() => cb({ docs: under(p) })).catch((e) => err && err(e)); } }),
  };
  // Pick up changes made on another device when you come back to the tab.
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && user) loadAll().then(emitAll).catch(() => {}); });

  /* ---------- photo and video uploads: private "media" bucket, one folder per user ---------- */
  const urlCache = new Map();
  const media = {
    kind: "supabase", limit: 50 * 1024 * 1024,
    async upload(file) {
      const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "bin";
      const path = `${user.id}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await sb.storage.from("media").upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw error;
      return { ref: "sb:" + path, type: file.type };
    },
    async url(ref, fresh) {
      if (!ref.startsWith("sb:")) return null;
      const hit = urlCache.get(ref); if (!fresh && hit && hit.exp > Date.now()) return hit.url;
      const { data, error } = await sb.storage.from("media").createSignedUrl(ref.slice(3), 3600);
      if (error) return null;
      urlCache.set(ref, { url: data.signedUrl, exp: Date.now() + 3300e3 });
      return data.signedUrl;
    },
    // Deletes the stored file. The app only calls this once no workout still links to the clip.
    async remove(ref) {
      if (!ref.startsWith("sb:")) return false;
      const { error } = await sb.storage.from("media").remove([ref.slice(3)]);
      if (error) throw error;
      urlCache.delete(ref);
      return true;
    },
  };

  /* ---------- the runtime shim app.js talks to ---------- */
  window.claude = {
    __shim: true, __gate: true,
    use: async (name) => {
      const u = await userP;
      if (!u) return null;
      if (name === "db") { loaded = loaded || loadAll(); await loaded; return db; }
      if (name === "user") return { id: async () => u.id };
      return null;
    },
  };

  /* ---------- coach server function for ClaudeClient's "proxy" backend ---------- */
  const proxy = {
    url: C.coachUrl || C.supabaseUrl.replace(/\/$/, "") + "/functions/v1/coach",
    ready: () => !!user,
    headers: async () => { const { data } = await sb.auth.getSession(); return { Authorization: "Bearer " + (data.session ? data.session.access_token : ""), apikey: C.supabaseAnonKey }; },
  };
  window.LIFTLOG_PROXY = proxy; // ClaudeClient picks this up as its "proxy" backend once you are signed in

  /* ---------- account API for the app's Account panel ---------- */
  window.LIFTLOG_ACCOUNT = {
    get user() { return user; },
    signOut: async () => { await sb.auth.signOut(); location.reload(); },
    signIn: () => showGate(true),
  };

  function finish(u) {
    if (decided) return;
    decided = true; user = u || null;
    if (user) window.LIFTLOG_MEDIA = media;
    resolveUser(user);
    hideGate();
    window.dispatchEvent(new Event("liftlog-auth"));
  }


  /* ---------- Google sign-in: Google's own button, verified by Supabase with the client ID (no client secret needed) ---------- */
  function loadGis() {
    if (window.google && google.accounts && google.accounts.id) return Promise.resolve();
    return new Promise((res, rej) => { const sc = document.createElement("script"); sc.src = "https://accounts.google.com/gsi/client"; sc.async = true; sc.onload = res; sc.onerror = rej; document.head.append(sc); });
  }
  async function renderGoogle(box, msg) {
    if (!C.googleClientId) { box.remove(); return; }
    try {
      await loadGis();
      const raw = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
      const hashed = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw))), (b) => b.toString(16).padStart(2, "0")).join("");
      google.accounts.id.initialize({
        client_id: C.googleClientId, nonce: hashed, use_fedcm_for_button: true,
        callback: async ({ credential }) => {
          msg.textContent = "Signing you in…";
          const { error } = await sb.auth.signInWithIdToken({ provider: "google", token: credential, nonce: raw });
          if (error) msg.textContent = "Google sign-in didn't work: " + error.message;
        },
      });
      google.accounts.id.renderButton(box, { theme: "outline", size: "large", text: "continue_with", shape: "pill", width: Math.min(360, box.clientWidth || 360) });
    } catch (e) { box.textContent = ""; msg.textContent = "Google sign-in couldn't load here. Use the email link instead."; }
  }

  /* ---------- sign-in screen ---------- */
  let gate = null;
  function showGate(again) {
    if (gate) { gate.hidden = false; return; }
    const css = document.createElement("style");
    css.textContent = `.authg{position:fixed;inset:0;z-index:50;display:grid;place-items:center;padding:20px;background:color-mix(in srgb,var(--bg,#f3f1ec) 92%,transparent);-webkit-backdrop-filter:saturate(1.4) blur(14px);backdrop-filter:saturate(1.4) blur(14px)}
.authg .box{width:100%;max-width:420px;background:var(--card,#fff);color:var(--ink,#16171a);border:1px solid var(--line,#e2dfd8);border-radius:20px;padding:24px;box-shadow:0 12px 40px rgba(0,0,0,.18)}
.authg h2{margin:0;font:700 34px/1.1 var(--font,Inter,system-ui,sans-serif);letter-spacing:-.035em}.authg p{margin:6px 0 16px;color:var(--mute,#5c6068)}
.authg button,.authg input{width:100%;min-height:50px;border-radius:999px;font:600 16px var(--font,Inter,system-ui,sans-serif)}
.authg .g{display:flex;align-items:center;justify-content:center;gap:10px;border:1.5px solid var(--line,#e2dfd8);background:var(--card,#fff);color:var(--ink,#16171a)}
.authg .gwrap{display:flex;justify-content:center;min-height:44px}
.authg .or{display:flex;align-items:center;gap:10px;margin:14px 0;color:var(--mute,#5c6068);font-size:14px}.authg .or::before,.authg .or::after{content:"";flex:1;height:1px;background:var(--line,#e2dfd8)}
.authg input{border:1px solid var(--line,#e2dfd8);background:var(--card2,#f3f1ec);border-radius:14px;color:var(--ink,#16171a);padding:0 14px;font-weight:400;margin-bottom:8px}
.authg .em{border:0;background:#0071E3;color:#fff}.authg .guest{margin-top:12px;border:1px solid var(--line,#e2dfd8);background:none;color:var(--mute,#5c6068)}
.authg .msg{min-height:22px;margin:10px 0 0;font-size:14px;color:var(--ink,#16171a)}`;
    document.head.append(css);
    gate = document.createElement("div");
    gate.className = "authg"; gate.setAttribute("role", "dialog"); gate.setAttribute("aria-modal", "true"); gate.setAttribute("aria-labelledby", "authTitle");
    gate.innerHTML = `<div class="box"><h2 id="authTitle">Lift log</h2><p>Sign in to save your workouts, photos and videos to your account and use the AI coach on any device.</p>
<div id="gbtn" class="gwrap" role="group" aria-label="Sign in with Google"></div>
<div class="or">or</div><label for="authEmail" class="visually-hidden">Email</label><input id="authEmail" type="email" autocomplete="email" placeholder="you@example.com"><button class="em" id="authEmailGo" type="button">Email me a sign-in link</button>
<button class="guest" id="authGuest" type="button">${again ? "Not now" : "Continue without an account"}</button><p class="msg" id="authMsg" role="status"></p></div>`;
    document.body.append(gate);
    const redirectTo = location.origin + location.pathname;
    renderGoogle(gate.querySelector("#gbtn"), gate.querySelector("#authMsg"));
    gate.querySelector("#authEmailGo").onclick = async () => {
      const em = gate.querySelector("#authEmail").value.trim(), msg = gate.querySelector("#authMsg");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { msg.textContent = "Enter a valid email."; return; }
      const { error } = await sb.auth.signInWithOtp({ email: em, options: { emailRedirectTo: redirectTo } });
      msg.textContent = error ? "Couldn't send the link: " + error.message : "Check your email for the sign-in link. You can close this tab.";
    };
    gate.querySelector("#authEmail").addEventListener("keydown", (e) => { if (e.key === "Enter") gate.querySelector("#authEmailGo").click(); });
    gate.querySelector("#authGuest").onclick = () => { if (decided) { hideGate(); return; } try { sessionStorage.setItem("liftlog.guest", "1"); } catch (e) {} finish(null); };
    setTimeout(() => gate.querySelector("#authEmail").focus(), 30);
  }
  function hideGate() { if (gate) gate.hidden = true; }

  sb.auth.onAuthStateChange((evt, session) => {
    if (session && session.user) {
      if (!decided) finish(session.user);
      else if (!user || user.id !== session.user.id) location.reload(); // signed in after choosing guest: reload into the account
    }
  });
  sb.auth.getSession().then(({ data }) => {
    if (data.session && data.session.user) finish(data.session.user);
    else { let g = false; try { g = sessionStorage.getItem("liftlog.guest") === "1"; } catch (e) {} if (g) finish(null); else if (document.body) showGate(); else addEventListener("DOMContentLoaded", () => showGate()); }
  });
})();
