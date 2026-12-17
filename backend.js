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
    async url(ref) {
      if (!ref.startsWith("sb:")) return null;
      const hit = urlCache.get(ref); if (hit && hit.exp > Date.now()) return hit.url;
      const { data, error } = await sb.storage.from("media").createSignedUrl(ref.slice(3), 3600);
      if (error) return null;
      urlCache.set(ref, { url: data.signedUrl, exp: Date.now() + 3300e3 });
      return data.signedUrl;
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

  /* ---------- sign-in screen ---------- */
  let gate = null;
  function showGate(again) {
    if (gate) { gate.hidden = false; return; }
    const css = document.createElement("style");
    css.textContent = `.authg{position:fixed;inset:0;z-index:50;display:grid;place-items:center;padding:20px;background:color-mix(in srgb,var(--bg,#f3f1ec) 92%,transparent);backdrop-filter:blur(6px)}
.authg .box{width:100%;max-width:420px;background:var(--card,#fff);color:var(--ink,#16171a);border:1px solid var(--line,#e2dfd8);border-radius:20px;padding:24px;box-shadow:0 12px 40px rgba(0,0,0,.18)}
.authg h2{margin:0;font:700 34px/1.1 "Barlow Condensed","Atkinson Hyperlegible",sans-serif}.authg p{margin:6px 0 16px;color:var(--mute,#5c6068)}
.authg button,.authg input{width:100%;min-height:50px;border-radius:12px;font:600 16px "Atkinson Hyperlegible",system-ui,sans-serif}
.authg .g{display:flex;align-items:center;justify-content:center;gap:10px;border:1.5px solid var(--line,#e2dfd8);background:var(--card,#fff);color:var(--ink,#16171a)}
.authg .or{display:flex;align-items:center;gap:10px;margin:14px 0;color:var(--mute,#5c6068);font-size:14px}.authg .or::before,.authg .or::after{content:"";flex:1;height:1px;background:var(--line,#e2dfd8)}
.authg input{border:1.5px solid var(--line,#e2dfd8);background:var(--bg,#f3f1ec);color:var(--ink,#16171a);padding:0 14px;font-weight:400;margin-bottom:8px}
.authg .em{border:0;background:var(--ink,#16171a);color:var(--bg,#f3f1ec)}.authg .guest{margin-top:12px;border:1.5px dashed var(--line,#e2dfd8);background:none;color:var(--mute,#5c6068)}
.authg .msg{min-height:22px;margin:10px 0 0;font-size:14px;color:var(--ink,#16171a)}`;
    document.head.append(css);
    gate = document.createElement("div");
    gate.className = "authg"; gate.setAttribute("role", "dialog"); gate.setAttribute("aria-modal", "true"); gate.setAttribute("aria-labelledby", "authTitle");
    gate.innerHTML = `<div class="box"><h2 id="authTitle">Lift log</h2><p>Sign in to save your workouts, photos and videos to your account and use the AI coach on any device.</p>
<button class="g" id="authGoogle" type="button"><svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.8c4.3-4 6.9-9.9 6.9-17.2z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.8-5.8l-7.4-5.8c-2.1 1.4-4.8 2.2-8.4 2.2-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>Continue with Google</button>
<div class="or">or</div><label for="authEmail" class="visually-hidden">Email</label><input id="authEmail" type="email" autocomplete="email" placeholder="you@example.com"><button class="em" id="authEmailGo" type="button">Email me a sign-in link</button>
<button class="guest" id="authGuest" type="button">${again ? "Not now" : "Continue without an account"}</button><p class="msg" id="authMsg" role="status"></p></div>`;
    document.body.append(gate);
    const redirectTo = location.origin + location.pathname;
    gate.querySelector("#authGoogle").onclick = async () => { const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo } }); if (error) gate.querySelector("#authMsg").textContent = "Google sign-in isn't available right now: " + error.message; };
    gate.querySelector("#authEmailGo").onclick = async () => {
      const em = gate.querySelector("#authEmail").value.trim(), msg = gate.querySelector("#authMsg");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { msg.textContent = "Enter a valid email."; return; }
      const { error } = await sb.auth.signInWithOtp({ email: em, options: { emailRedirectTo: redirectTo } });
      msg.textContent = error ? "Couldn't send the link: " + error.message : "Check your email for the sign-in link. You can close this tab.";
    };
    gate.querySelector("#authEmail").addEventListener("keydown", (e) => { if (e.key === "Enter") gate.querySelector("#authEmailGo").click(); });
    gate.querySelector("#authGuest").onclick = () => { if (decided) { hideGate(); return; } try { sessionStorage.setItem("liftlog.guest", "1"); } catch (e) {} finish(null); };
    setTimeout(() => gate.querySelector("#authGoogle").focus(), 30);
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
