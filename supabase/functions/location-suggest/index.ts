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

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return json({ error: "Sign in is required.", code: "AUTH_REQUIRED" }, 401);
  }

  let body: { query?: string };
  try {
    body = await req.json();
  } catch (_) {
    return json({ error: "Invalid JSON request." }, 400);
  }

  const query = String(body.query ?? "").trim();
  if (query.length < 3 || query.length > 100) {
    return json({ error: "Enter at least 3 characters for a city search." }, 400);
  }

  const url = Deno.env.get("SUPABASE_URL");
  const publicKey = Deno.env.get("SUPABASE_ANON_KEY") ||
    pickKey(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS"));
  if (!url || !publicKey) return json({ error: "Supabase server environment is incomplete." }, 500);

  const userClient = createClient(url, publicKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: userData, error: authError } = await userClient.auth.getUser();
  if (authError || !userData.user) return json({ error: "Your session is invalid. Please sign in again." }, 401);

  const secretKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ||
    pickKey(Deno.env.get("SUPABASE_SECRET_KEYS"));
  if (!secretKey) return json({ error: "Supabase server environment is incomplete." }, 500);

  const admin = createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: allowed, error: rateLimitError } = await admin.rpc("claim_location_suggest_slot", {
    p_user_id: userData.user.id
  });
  if (rateLimitError) return json({ error: "City search rate limit could not be checked." }, 500);
  if (!allowed) return json({ error: "Please wait a moment before searching for another city.", code: "RATE_LIMITED" }, 429);

  const geoapifyKey = Deno.env.get("GEOAPIFY_API_KEY");
  if (!geoapifyKey) {
    return json({
      error: "Live city search is not configured yet. Add GEOAPIFY_API_KEY in Supabase Edge Function Secrets.",
      code: "GEOCODING_NOT_CONFIGURED"
    }, 503);
  }

  const language = /[\u0900-\u097F]/.test(query) ? "hi" : "en";
  const requestUrl = new URL("https://api.geoapify.com/v1/geocode/autocomplete");
  requestUrl.searchParams.set("text", query);
  requestUrl.searchParams.set("type", "city");
  requestUrl.searchParams.set("limit", "7");
  requestUrl.searchParams.set("format", "json");
  requestUrl.searchParams.set("lang", language);
  requestUrl.searchParams.set("apiKey", geoapifyKey);

  try {
    const response = await fetch(requestUrl.toString(), { method: "GET" });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("Geoapify autocomplete request failed:", response.status);
      return json({ error: "City suggestions are temporarily unavailable. Please continue with a full city, state and country name." }, 502);
    }

    const suggestions = (Array.isArray(result.results) ? result.results : [])
      .filter((item: any) => typeof item.lat === "number" && typeof item.lon === "number")
      .map((item: any) => {
        const city = String(item.city || item.name || item.address_line1 || "").trim();
        const state = String(item.state || item.county || "").trim();
        const country = String(item.country || "").trim();
        return {
          city,
          state,
          country,
          label: String(item.formatted || [city, state, country].filter(Boolean).join(", ")),
          latitude: item.lat,
          longitude: item.lon,
          timezone_id: item.timezone?.name || null,
          confidence_city_level: Number(item.rank?.confidence_city_level ?? item.rank?.confidence ?? 0),
          source: "geoapify"
        };
      })
      .filter((item: any) => item.city && item.country);

    return json({ suggestions });
  } catch (error) {
    console.error("Geoapify autocomplete error:", error);
    return json({ error: "Could not reach the location service. Please try again." }, 502);
  }
});
