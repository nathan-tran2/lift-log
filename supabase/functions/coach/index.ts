// Lift log coach: a thin server-side Claude wrapper.
// Holds the Anthropic key as a secret, checks the caller is signed in, and enforces two daily limits:
//   - a per-user request cap (COACH_DAILY_CAP, default 20), and
//   - a site-wide spending cap across all users (COACH_SITE_DAILY_CENTS, default 200 = $2.00/day).
// Each request reserves its worst-case cost up front, streams Claude's reply straight back to the browser
// (same SSE format as the Anthropic API), then settles the reservation to the real token cost.
// {"peek": true} returns today's remaining requests without calling Claude.
// Usage tables are service-role only; the browser never reads them directly.
// Until the ai_site_usage migration is applied, it falls back to the per-user cap alone (ai_bump).
import { createClient } from "npm:@supabase/supabase-js@2";

const KEY = Deno.env.get("ANTHROPIC_API_KEY") ?? "";
const CAP = Number(Deno.env.get("COACH_DAILY_CAP") ?? "20");
const SITE_CENTS = Number(Deno.env.get("COACH_SITE_DAILY_CENTS") ?? "200");
const MODEL = Deno.env.get("COACH_MODEL") ?? "claude-sonnet-5-5";
const QUICK_MODEL = Deno.env.get("COACH_QUICK_MODEL") ?? "claude-haiku-5-5";
const ORIGINS = (Deno.env.get("ALLOWED_ORIGINS") ?? "https://nathan-tran2.github.io").split(",").map((s) => s.trim());
const MAX_CHARS = 120_000;
const MAX_OUT = 2000;
const MAX_TURNS = 24;

// USD per million tokens [input, output]. Unknown models are priced like Opus so the cap errs high.
const PRICES: Record<string, [number, number]> = {
  "claude-sonnet-5-5": [2, 10],
  "claude-haiku-5-5": [0.1, 0.5],
  "claude-opus-5-5": [4, 20],
};
const priceOf = (m: string) => PRICES[m] ?? [4, 20];
const cents = (m: string, inTok: number, outTok: number) => { const [pi, po] = priceOf(m); return (inTok * pi + outTok * po) / 1e4; };
// Real cost from a usage block: cache writes bill at 1.25x input, cache reads at 0.1x.
const usageCents = (m: string, u: { in: number; write: number; read: number; out: number }) => {
  const [pi, po] = priceOf(m);
  return (u.in * pi + u.write * pi * 1.25 + u.read * pi * 0.1 + u.out * po) / 1e4;
};

function cors(origin: string | null) {
  const ok = origin && ORIGINS.includes(origin) ? origin : ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": ok,
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Expose-Headers": "x-coach-remaining, x-coach-cap",
    "Vary": "Origin",
  };
}
const etDay = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
const json = (status: number, data: unknown, h: Record<string, string>) =>
  new Response(JSON.stringify(data), { status, headers: { ...h, "content-type": "application/json" } });
const err = (status: number, type: string, message: string, h: Record<string, string>) =>
  json(status, { type: "error", error: { type, message } }, h);

Deno.serve(async (req) => {
  const h = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response(null, { headers: h });
  if (req.method !== "POST") return err(405, "invalid_request_error", "POST only", h);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: { user } } = await admin.auth.getUser(token);
  if (!user) return err(401, "authentication_error", "Sign in to use the coach.", h);

  let body: { peek?: boolean; system?: string; messages?: { role: string; content: string }[]; quick?: boolean; maxTokens?: number };
  try { body = await req.json(); } catch { return err(400, "invalid_request_error", "Body must be JSON.", h); }
  if (!body || typeof body !== "object") return err(400, "invalid_request_error", "Body must be a JSON object.", h);

  // A typical request (~8k tokens in, up to 2k out on the main model) decides whether the site budget is still open.
  const typical = Math.ceil(cents(MODEL, 8000, MAX_OUT) * 10000) / 10000;
  if (body.peek) {
    const day = etDay();
    const { data: u, error: uErr } = await admin.from("ai_usage").select("count").eq("user_id", user.id).eq("day", day).maybeSingle();
    if (uErr) return err(500, "api_error", "Couldn't check your daily limit.", h);
    const { data: site, error: sErr } = await admin.from("ai_site_usage").select("cents").eq("day", day).maybeSingle();
    const siteOpen = sErr ? true : Number(site?.cents ?? 0) + typical <= SITE_CENTS;
    return json(200, { remaining: Math.max(0, CAP - Number(u?.count ?? 0)), cap: CAP, siteOpen, ready: !!KEY }, h);
  }
  if (!KEY) return err(500, "api_error", "The coach isn't set up yet (missing ANTHROPIC_API_KEY).", h);

  const msgs = Array.isArray(body.messages) ? body.messages : [];
  const valid = msgs.length > 0 && msgs.length <= MAX_TURNS && (body.system === undefined || typeof body.system === "string") && msgs.every((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.length > 0) && msgs[msgs.length - 1].role === "user";
  if (!valid) return err(400, "invalid_request_error", "messages must be user/assistant turns ending on a user turn.", h);
  const size = (body.system ?? "").length + msgs.reduce((n, m) => n + m.content.length, 0);
  if (size > MAX_CHARS) return err(400, "invalid_request_error", "That request is too long.", h);

  const model = body.quick ? QUICK_MODEL : MODEL;
  const maxOut = Math.min(Math.max(Number(body.maxTokens) || 1500, 64), MAX_OUT);
  // Worst case: 2 characters per token for the prompt (JSON and numbers tokenize densely), plus every allowed output token.
  const est = Math.ceil(cents(model, Math.ceil(size / 2) + 50, maxOut) * 10000) / 10000;

  let { data: r, error: resErr } = await admin.rpc("ai_reserve", { p_user: user.id, p_cap: CAP, p_est: est, p_site_cap: SITE_CENTS });
  let metered = true;
  if (resErr && resErr.code === "PGRST202") {
    // ai_reserve isn't installed yet: per-user cap only, no site budget.
    const b = await admin.rpc("ai_bump", { p_user: user.id, p_cap: CAP });
    if (b.error) return err(500, "api_error", "Couldn't check your daily limit.", h);
    r = b.data === -1 ? { ok: false, reason: "user" } : { ok: true, used: b.data, day: etDay() };
    resErr = null;
    metered = false;
  }
  if (resErr || !r) return err(500, "api_error", "Couldn't check your daily limit.", h);
  if (!r.ok && r.reason === "user") return err(429, "daily_limit", `You've used all ${CAP} coach requests for today. They reset at midnight Eastern.`, h);
  if (!r.ok) return err(429, "site_limit", "The coach has reached today's overall budget, so it's paused until midnight Eastern.", h);
  const day: string = r.day;
  const settle = (delta: number, refund = false) => !metered ? Promise.resolve() :
    admin.rpc("ai_settle", { p_user: user.id, p_day: day, p_delta: delta, p_refund: refund }).then(() => {}, () => {});

  let upstream: Response;
  try {
    upstream = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model,
        max_tokens: maxOut,
        stream: true,
        ...(body.system ? { system: String(body.system) } : {}),
        messages: msgs.map((m) => ({ role: m.role, content: m.content })),
      }),
    });
  } catch {
    // A network error doesn't prove Claude never ran the request, so keep the money reserved but give the user their request back.
    await settle(0, true);
    return err(502, "api_error", "Couldn't reach Claude. Try again.", h);
  }
  if (!upstream.ok || !upstream.body) {
    await settle(-est, true); // Anthropic didn't bill a failed request, so give the request and the budget back.
    const text = await upstream.text().catch(() => "");
    return new Response(text || JSON.stringify({ type: "error", error: { type: "api_error", message: "Claude didn't answer." } }), { status: upstream.status || 502, headers: { ...h, "content-type": "application/json" } });
  }

  // Pass the stream through untouched while reading the token counts, then settle to the real cost.
  const dec = new TextDecoder();
  let buf = "", done = false;
  const use = { in: -1, write: 0, read: 0, out: 0 };
  const meter = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, ctl) {
      ctl.enqueue(chunk);
      buf += dec.decode(chunk, { stream: true });
      let i;
      while ((i = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, i).trim();
        buf = buf.slice(i + 1);
        if (!line.startsWith("data:")) continue;
        try {
          const ev = JSON.parse(line.slice(5));
          if (ev.type === "message_stop") done = true;
          const u = ev.type === "message_start" ? ev.message?.usage : ev.type === "message_delta" ? ev.usage : null;
          if (u) { // counters are cumulative: keep the largest value seen, never add
            if (typeof u.input_tokens === "number") use.in = Math.max(use.in, u.input_tokens);
            if (typeof u.cache_creation_input_tokens === "number") use.write = Math.max(use.write, u.cache_creation_input_tokens);
            if (typeof u.cache_read_input_tokens === "number") use.read = Math.max(use.read, u.cache_read_input_tokens);
            if (typeof u.output_tokens === "number") use.out = Math.max(use.out, u.output_tokens);
          }
        } catch { /* not JSON; ignore */ }
      }
    },
    async flush() {
      // Settle only a finished message. A stream that broke or ended on an error event keeps the worst-case reservation.
      if (done && use.in >= 0) await settle(usageCents(model, use) - est);
    },
  });
  return new Response(upstream.body.pipeThrough(meter), {
    headers: { ...h, "content-type": "text/event-stream", "cache-control": "no-cache", "x-coach-remaining": String(Math.max(0, CAP - Number(r.used))), "x-coach-cap": String(CAP) },
  });
});
