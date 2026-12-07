/* AstroVeda Supabase browser client
 * Safe to publish only with a Supabase publishable key and RLS enabled.
 * Never put a Supabase secret/service-role key in this file.
 */
(() => {
  "use strict";

  const config = window.ASTROVEDA_SUPABASE_CONFIG || {};
  const url = config.url || "https://dzmdmkovziytgixdbygt.supabase.co";
  const publishableKey = config.publishableKey || "";

  if (!window.supabase || typeof window.supabase.createClient !== "function") {
    console.error("AstroVeda: Supabase JS SDK did not load.");
    window.astrovedaSupabase = null;
    return;
  }

  if (!publishableKey) {
    console.warn("AstroVeda: Add the Supabase publishable key in ASTROVEDA_SUPABASE_CONFIG to enable cloud features.");
    window.astrovedaSupabase = null;
    return;
  }

  window.astrovedaSupabase = window.supabase.createClient(url, publishableKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true
    }
  });
})();
