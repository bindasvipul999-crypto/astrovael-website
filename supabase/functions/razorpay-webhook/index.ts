import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.120.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://bindasvipul999-crypto.github.io",
  "Vary": "Origin",
  "Content-Type": "application/json"
};
function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: corsHeaders });
}
function pickKey(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed === "string") return parsed;
    if (parsed && typeof parsed === "object") {
      const value = parsed.default ?? Object.values(parsed).find((item) => typeof item === "string");
      return typeof value === "string" ? value : null;
    }
  } catch (_) { return raw; }
  return null;
}
async function hmacSha256Hex(secret: string, message: string) {
  const cryptoKey = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(signature), byte => byte.toString(16).padStart(2, "0")).join("");
}
function constantTimeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return mismatch === 0;
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const webhookSecret = Deno.env.get("RAZORPAY_WEBHOOK_SECRET");
  if (!webhookSecret) return json({ error: "Webhook secret is not configured." }, 503);

  const signature = req.headers.get("X-Razorpay-Signature") || "";
  const eventId = req.headers.get("x-razorpay-event-id") || "";
  const rawBody = await req.text();
  if (!signature || !/^[a-f0-9]{64}$/i.test(signature) || !eventId) {
    return json({ error: "Missing webhook signature or event id." }, 400);
  }

  const expected = await hmacSha256Hex(webhookSecret, rawBody);
  if (!constantTimeEqual(expected.toLowerCase(), signature.toLowerCase())) {
    return json({ error: "Invalid Razorpay webhook signature." }, 401);
  }

  let event: any;
  try { event = JSON.parse(rawBody); } catch (_) { return json({ error: "Invalid webhook JSON." }, 400); }

  if (event.event !== "order.paid") return json({ status: "ignored", event: event.event || "unknown" }, 200);

  const orderId = event.payload?.order?.entity?.id;
  const payment = event.payload?.payment?.entity;
  if (!orderId || !payment?.id || payment.order_id !== orderId || payment.amount !== 9900 ||
      payment.currency !== "INR" || payment.status !== "captured") {
    return json({ error: "Razorpay order.paid payload did not match the Starter Recharge." }, 400);
  }

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ||
    pickKey(Deno.env.get("SUPABASE_SECRET_KEYS"));
  if (!url || !serviceKey) return json({ error: "Supabase server environment is incomplete." }, 500);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.rpc("fulfill_razorpay_starter_recharge", {
    p_gateway_order_id: orderId,
    p_gateway_payment_id: payment.id,
    p_amount_paise: payment.amount,
    p_currency: payment.currency,
    p_event_id: eventId,
    p_event_type: event.event
  });
  if (error) {
    console.error("Razorpay webhook fulfillment failed:", error.message);
    return json({ error: "Payment fulfillment failed. Razorpay may retry this event." }, 500);
  }

  return json({ status: "processed", result: data }, 200);
});
