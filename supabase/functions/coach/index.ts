// Lift log coach: a thin server-side Claude wrapper.
// Holds the Anthropic key as a secret, checks the caller is signed in, enforces a daily cap per user,
// then streams Claude's reply straight back to the browser (same SSE format as the Anthropic API).
import { createClient } from "npm:@supabase/supabase-js@2";

const KEY = Deno.env.get("ANTHROPIC_API_KEY") ?? "";
const CAP = Number(Deno.env.get("COACH_DAILY_CAP") ?? "20");
const MODEL = Deno.env.get("COACH_MODEL") ?? "claude-sonnet-5-5";
const QUICK_MODEL = Deno.env.get("COACH_QUICK_MODEL") ?? "claude-haiku-5-5";
const ORIGINS = (Deno.env.get("ALLOWED_ORIGINS") ?? "https://nathan-tran2.github.io").split(",").map((s) => s.trim());
const MAX_CHARS = 120_000;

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
const err = (status: number, type: string, message: string, h: Record<string, string>) =>
  new Response(JSON.stringify({ type: "error", error: { type, message } }), { status, headers: { ...h, "content-type": "application/json" } });

Deno.serve(async (req) => {
  const h = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response(null, { headers: h });
  if (req.method !== "POST") return err(405, "invalid_request_error", "POST only", h);
  if (!KEY) return err(500, "api_error", "The coach isn't set up yet (missing ANTHROPIC_API_KEY).", h);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: { user } } = await admin.auth.getUser(token);
  if (!user) return err(401, "authentication_error", "Sign in to use the coach.", h);

  let body: { system?: string; messages?: { role: string; content: string }[]; quick?: boolean; maxTokens?: number };
  try { body = await req.json(); } catch { return err(400, "invalid_request_error", "Body must be JSON.", h); }
  const msgs = Array.isArray(body.messages) ? body.messages : [];
  const valid = msgs.length > 0 && msgs.every((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.length > 0) && msgs[msgs.length - 1].role === "user";
  if (!valid) return err(400, "invalid_request_error", "messages must be user/assistant turns ending on a user turn.", h);
  const size = (body.system ?? "").length + msgs.reduce((n, m) => n + m.content.length, 0);
  if (size > MAX_CHARS) return err(400, "invalid_request_error", "That request is too long.", h);

  const { data: used, error: bumpErr } = await admin.rpc("ai_bump", { p_user: user.id, p_cap: CAP });
  if (bumpErr) return err(500, "api_error", "Couldn't check your daily limit.", h);
  if (used === -1) return err(429, "daily_limit", `You've used all ${CAP} coach requests for today. It resets at midnight Eastern.`, h);

  const upstream = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: body.quick ? QUICK_MODEL : MODEL,
      max_tokens: Math.min(Math.max(Number(body.maxTokens) || 1500, 64), 2000),
      stream: true,
      ...(body.system ? { system: String(body.system) } : {}),
      messages: msgs.map((m) => ({ role: m.role, content: m.content })),
    }),
  });
  if (!upstream.ok || !upstream.body) {
    const text = await upstream.text().catch(() => "");
    return new Response(text || JSON.stringify({ type: "error", error: { type: "api_error", message: "Claude didn't answer." } }), { status: upstream.status || 502, headers: { ...h, "content-type": "application/json" } });
  }
  return new Response(upstream.body, {
    headers: { ...h, "content-type": "text/event-stream", "cache-control": "no-cache", "x-coach-remaining": String(CAP - (used as number)), "x-coach-cap": String(CAP) },
  });
});
