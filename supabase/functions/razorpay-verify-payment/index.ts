import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.120.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://bindasvipul999-crypto.github.io",
  "Vary": "Origin",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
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
function supabaseKeys() {
  const url = Deno.env.get("SUPABASE_URL");
  const publicKey = Deno.env.get("SUPABASE_ANON_KEY") || pickKey(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS"));
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || pickKey(Deno.env.get("SUPABASE_SECRET_KEYS"));
  if (!url || !publicKey || !serviceKey) throw new Error("Supabase server environment is incomplete.");
  return { url, publicKey, serviceKey };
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
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return json({ error: "Please sign in to verify the payment." }, 401);

  let body: { razorpay_order_id?: string; razorpay_payment_id?: string; razorpay_signature?: string };
  try { body = await req.json(); } catch (_) { return json({ error: "Invalid JSON request." }, 400); }

  const orderId = String(body.razorpay_order_id || "");
  const paymentId = String(body.razorpay_payment_id || "");
  const signature = String(body.razorpay_signature || "");
  if (!orderId.startsWith("order_") || !paymentId.startsWith("pay_") || !/^[a-f0-9]{64}$/i.test(signature)) {
    return json({ error: "Invalid Razorpay payment response.", code: "INVALID_PAYMENT_RESPONSE" }, 400);
  }

  const keyId = Deno.env.get("RAZORPAY_KEY_ID");
  const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET");
  if (!keyId || !keySecret) return json({ error: "Razorpay keys are not configured.", code: "RAZORPAY_NOT_CONFIGURED" }, 503);

  let keys: ReturnType<typeof supabaseKeys>;
  try { keys = supabaseKeys(); } catch (error) { return json({ error: error.message }, 500); }

  const userClient = createClient(keys.url, keys.publicKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: authData, error: authError } = await userClient.auth.getUser();
  if (authError || !authData.user) return json({ error: "Your session is invalid." }, 401);
  if (authData.user.is_anonymous === true) return json({ error: "A permanent account is required to recharge.", code: "ACCOUNT_REQUIRED" }, 403);

  const admin = createClient(keys.url, keys.serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: orderRow, error: orderError } = await admin
    .from("payment_orders")
    .select("id, user_id, gateway_order_id, amount_paise, currency, status")
    .eq("gateway", "razorpay")
    .eq("gateway_order_id", orderId)
    .eq("user_id", authData.user.id)
    .maybeSingle();

  if (orderError || !orderRow) return json({ error: "This payment order does not belong to your account.", code: "ORDER_NOT_FOUND" }, 404);
  if (orderRow.amount_paise !== 9900 || orderRow.currency !== "INR") return json({ error: "Payment order amount did not match the Starter Recharge." }, 400);

  const expectedSignature = await hmacSha256Hex(keySecret, orderId + "|" + paymentId);
  if (!constantTimeEqual(expectedSignature.toLowerCase(), signature.toLowerCase())) {
    return json({ error: "Razorpay payment signature verification failed.", code: "SIGNATURE_INVALID" }, 400);
  }

  let payment: any;
  try {
    const response = await fetch("https://api.razorpay.com/v1/payments/" + encodeURIComponent(paymentId), {
      headers: { "Authorization": "Basic " + btoa(keyId + ":" + keySecret) }
    });
    payment = await response.json().catch(() => ({}));
    if (!response.ok) return json({ error: "Razorpay payment status could not be fetched.", code: "PAYMENT_LOOKUP_FAILED" }, 502);
  } catch (_) {
    return json({ error: "Could not confirm the payment with Razorpay. The webhook will also verify it.", code: "PAYMENT_LOOKUP_FAILED" }, 502);
  }

  if (payment.order_id !== orderId || payment.amount !== 9900 || payment.currency !== "INR") {
    return json({ error: "The payment details did not match the order.", code: "PAYMENT_DETAILS_MISMATCH" }, 400);
  }

  if (payment.status !== "captured") {
    return json({
      status: payment.status || "pending",
      message: "Payment is not captured yet. Wallet credits will be added only after Razorpay confirms capture.",
      credited_paise: 0
    }, 202);
  }

  const { data: fulfilled, error: fulfillError } = await admin.rpc("fulfill_razorpay_starter_recharge", {
    p_gateway_order_id: orderId,
    p_gateway_payment_id: paymentId,
    p_amount_paise: 9900,
    p_currency: "INR",
    p_event_id: null,
    p_event_type: null
  });
  if (fulfillError) {
    console.error("AstroVeda payment fulfillment failed:", fulfillError.message);
    return json({ error: "Payment is captured but wallet credit confirmation is pending. Please do not pay again; retry status shortly.", code: "FULFILLMENT_PENDING" }, 503);
  }

  return json({ status: "paid", credited_paise: 11900, paid_paise: 9900, bonus_paise: 2000, fulfillment: fulfilled });
});
