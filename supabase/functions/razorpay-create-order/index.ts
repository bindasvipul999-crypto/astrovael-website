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
  } catch (_) {
    return raw;
  }
  return null;
}

function supabaseKeys() {
  const url = Deno.env.get("SUPABASE_URL");
  const publicKey = Deno.env.get("SUPABASE_ANON_KEY") || pickKey(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS"));
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || pickKey(Deno.env.get("SUPABASE_SECRET_KEYS"));
  if (!url || !publicKey || !serviceKey) throw new Error("Supabase server environment is incomplete.");
  return { url, publicKey, serviceKey };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return json({ error: "Please sign in before recharging.", code: "ACCOUNT_REQUIRED" }, 401);
  }

  const keyId = Deno.env.get("RAZORPAY_KEY_ID");
  const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET");
  if (!keyId || !keySecret) {
    return json({ error: "Razorpay is not configured yet. Add the Test Mode Razorpay keys to Supabase Function Secrets.", code: "RAZORPAY_NOT_CONFIGURED" }, 503);
  }

  let keys: ReturnType<typeof supabaseKeys>;
  try {
    keys = supabaseKeys();
  } catch (error) {
    return json({ error: error.message }, 500);
  }

  const userClient = createClient(keys.url, keys.publicKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: authData, error: authError } = await userClient.auth.getUser();
  if (authError || !authData.user) return json({ error: "Your session is invalid. Please sign in again." }, 401);
  if (authData.user.is_anonymous === true) {
    return json({
      error: "Create or sign in to a permanent AstroVeda account before purchasing. Temporary guest data is not transferred to the new account.",
      code: "PERMANENT_ACCOUNT_REQUIRED"
    }, 403);
  }

  const admin = createClient(keys.url, keys.serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  const receipt = "AV" + crypto.randomUUID().replaceAll("-", "").slice(0, 24);
  const orderPayload = {
    amount: 9900,
    currency: "INR",
    receipt,
    notes: {
      product: "AstroVeda Starter Recharge",
      user_id: authData.user.id,
      package_id: "starter_99",
      paid_value_paise: "9900",
      bonus_value_paise: "2000",
      credit_value_paise: "11900"
    }
  };

  let razorpayOrder: any;
  try {
    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        "Authorization": "Basic " + btoa(keyId + ":" + keySecret),
        "Content-Type": "application/json"
      },
      body: JSON.stringify(orderPayload)
    });
    razorpayOrder = await response.json().catch(() => ({}));
    if (!response.ok || !razorpayOrder?.id) {
      console.error("Razorpay order creation failed:", response.status, razorpayOrder?.error?.code);
      const description = razorpayOrder?.error?.description || "Razorpay could not create the payment order.";
      return json({ error: description, code: "RAZORPAY_ORDER_CREATE_FAILED" }, 502);
    }
  } catch (error) {
    console.error("Razorpay order API unavailable:", error);
    return json({ error: "Could not connect to Razorpay. Please try again.", code: "RAZORPAY_NETWORK_ERROR" }, 502);
  }

  const { data: savedOrder, error: saveError } = await admin
    .from("payment_orders")
    .insert({
      user_id: authData.user.id,
      gateway: "razorpay",
      gateway_order_id: razorpayOrder.id,
      amount_paise: 9900,
      currency: "INR",
      status: "pending"
    })
    .select("id")
    .single();

  if (saveError || !savedOrder?.id) {
    console.error("AstroVeda failed to save Razorpay order:", saveError?.message);
    return json({ error: "Payment order could not be saved. Please do not retry payment until support checks the order.", code: "ORDER_PERSIST_FAILED" }, 500);
  }

  return json({
    order_id: razorpayOrder.id,
    payment_order_id: savedOrder.id,
    key_id: keyId,
    amount: 9900,
    currency: "INR",
    name: "AstroVeda",
    description: "Starter Recharge — ₹99 + ₹20 bonus credits",
    prefill: {
      name: authData.user.user_metadata?.display_name || authData.user.user_metadata?.full_name || "",
      email: authData.user.email || "",
      contact: authData.user.phone || ""
    }
  });
});
