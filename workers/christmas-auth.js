/**
 * Christmas map test-code verifier for Cloudflare Workers.
 *
 * Required Worker variables:
 *   CHRISTMAS_TEST_CODE (Secret): set privately with `wrangler secret put CHRISTMAS_TEST_CODE`
 *   ALLOWED_ORIGIN (Variable): exact GitHub Pages origin, e.g. https://gatyaCh.github.io
 *
 * Deploy this file as the Worker entry point. Never commit the test code here.
 */
const corsHeaders = (origin) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Vary": "Origin"
});

function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowedOrigin = env.ALLOWED_ORIGIN || "";
    if (!allowedOrigin || origin !== allowedOrigin) {
      return new Response("Forbidden", { status: 403 });
    }
    const headers = corsHeaders(allowedOrigin);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }
    if (request.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405, headers });
    }
    if (!env.CHRISTMAS_TEST_CODE) {
      return Response.json({ valid: false, error: "not_configured" }, { status: 503, headers });
    }
    let body;
    try { body = await request.json(); }
    catch { return Response.json({ valid: false }, { status: 400, headers }); }
    const supplied = new TextEncoder().encode(String(body?.code || "").trim());
    const expected = new TextEncoder().encode(env.CHRISTMAS_TEST_CODE);
    const valid = constantTimeEqual(supplied, expected);
    return Response.json({ valid }, { status: 200, headers });
  }
};
