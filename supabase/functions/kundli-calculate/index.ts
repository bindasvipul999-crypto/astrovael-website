import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import * as Astronomy from "npm:astronomy-engine@2.1.19";
import tzLookup from "npm:@photostructure/tz-lookup@11.8.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: corsHeaders });
}
function normalizeDegrees(value: number): number {
  return ((value % 360) + 360) % 360;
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
function envKeys() {
  const url = Deno.env.get("SUPABASE_URL");
  const publicKey = Deno.env.get("SUPABASE_ANON_KEY") || pickKey(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS"));
  const secretKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || pickKey(Deno.env.get("SUPABASE_SECRET_KEYS"));
  if (!url || !publicKey || !secretKey) throw new Error("Supabase server environment is incomplete.");
  return { url, publicKey, secretKey };
}
const SIGNS = ["Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"];
const SIGN_SANSKRIT = ["Mesha","Vrishabha","Mithuna","Karka","Simha","Kanya","Tula","Vrischika","Dhanu","Makara","Kumbha","Meena"];
const NAKSHATRAS = [
  "Ashwini","Bharani","Krittika","Rohini","Mrigashira","Ardra","Punarvasu","Pushya","Ashlesha",
  "Magha","Purva Phalguni","Uttara Phalguni","Hasta","Chitra","Swati","Vishakha","Anuradha",
  "Jyeshtha","Mula","Purva Ashadha","Uttara Ashadha","Shravana","Dhanishta","Shatabhisha",
  "Purva Bhadrapada","Uttara Bhadrapada","Revati"
];
const DASHA_LORDS = [
  { lord:"Ketu", years:7 }, { lord:"Venus", years:20 }, { lord:"Sun", years:6 },
  { lord:"Moon", years:10 }, { lord:"Mars", years:7 }, { lord:"Rahu", years:18 },
  { lord:"Jupiter", years:16 }, { lord:"Saturn", years:19 }, { lord:"Mercury", years:17 }
];
const DAY_MS = 86400000;
function zodiac(longitude: number) {
  const signIndex = Math.floor(normalizeDegrees(longitude) / 30);
  const degree = normalizeDegrees(longitude) % 30;
  return {
    sign: SIGNS[signIndex],
    sign_sanskrit: SIGN_SANSKRIT[signIndex],
    sign_index: signIndex,
    degree: Number(degree.toFixed(6)),
    longitude: Number(normalizeDegrees(longitude).toFixed(6))
  };
}
function julianDay(date: Date) {
  return date.getTime() / DAY_MS + 2440587.5;
}
function meanLahiriAyanamsa(date: Date) {
  // IAE mean-Lahiri polynomial, T in Julian centuries from JD 2415020.0.
  const t = (julianDay(date) - 2415020.0) / 36525;
  const arcseconds = 22 * 3600 + 27 * 60 + 37.69 + 5025.64 * t + 1.11 * t * t;
  return arcseconds / 3600;
}
function eclipticLongitude(body: Astronomy.Body, date: Date) {
  const vector = Astronomy.GeoVector(body, date, true);
  return normalizeDegrees(Astronomy.Ecliptic(vector).elon);
}
function getPlanetaryLongitudes(date: Date): Record<string, number> {
  const bodies: Record<string, Astronomy.Body> = {
    Sun: Astronomy.Body.Sun,
    Mercury: Astronomy.Body.Mercury,
    Venus: Astronomy.Body.Venus,
    Mars: Astronomy.Body.Mars,
    Jupiter: Astronomy.Body.Jupiter,
    Saturn: Astronomy.Body.Saturn,
    Uranus: Astronomy.Body.Uranus,
    Neptune: Astronomy.Body.Neptune,
    Pluto: Astronomy.Body.Pluto
  };
  const positions: Record<string, number> = {};
  for (const [name, body] of Object.entries(bodies)) positions[name] = eclipticLongitude(body, date);
  positions.Moon = normalizeDegrees(Astronomy.EclipticGeoMoon(date).lon);
  return positions;
}
function tropicalAscendant(date: Date, latitude: number, longitude: number) {
  const jd = julianDay(date);
  const t = (jd - 2451545.0) / 36525;
  const obliquity = 23.439291111 - 0.013004167 * t - 0.000000164 * t * t + 0.000000504 * t * t * t;
  const localSiderealDegrees = normalizeDegrees(Astronomy.SiderealTime(date) * 15 + longitude);
  const theta = localSiderealDegrees * Math.PI / 180;
  const epsilon = obliquity * Math.PI / 180;
  const phi = latitude * Math.PI / 180;
  const asc = Math.atan2(
    Math.cos(theta),
    -(Math.sin(theta) * Math.cos(epsilon) + Math.tan(phi) * Math.sin(epsilon))
  ) * 180 / Math.PI;
  return normalizeDegrees(asc);
}
function nakshatraFor(longitude: number) {
  const span = 360 / 27;
  const value = normalizeDegrees(longitude);
  const index = Math.min(26, Math.floor(value / span));
  const within = value - index * span;
  return {
    name: NAKSHATRAS[index],
    index: index + 1,
    pada: Math.min(4, Math.floor(within / (span / 4)) + 1),
    lord: DASHA_LORDS[index % 9].lord,
    progress_percent: Number((within / span * 100).toFixed(4))
  };
}
function nodeLongitudes(date: Date) {
  const t = (julianDay(date) - 2451545.0) / 36525;
  const meanNode = normalizeDegrees(125.04452 - 1934.136261 * t + 0.0020708 * t * t + t * t * t / 450000);
  return { Rahu: meanNode, Ketu: normalizeDegrees(meanNode + 180) };
}
function vimshottari(moonLongitude: number, birthDate: Date) {
  const span = 360 / 27;
  const nakshatraIndex = Math.min(26, Math.floor(normalizeDegrees(moonLongitude) / span));
  const firstDashaIndex = nakshatraIndex % 9;
  const fractionElapsed = (normalizeDegrees(moonLongitude) - nakshatraIndex * span) / span;
  const firstBalance = DASHA_LORDS[firstDashaIndex].years * (1 - fractionElapsed);
  let cursor = birthDate.getTime();
  const schedule: Array<{ lord:string; years:number; start:string; end:string }> = [];
  for (let i = 0; i < 9; i++) {
    const item = DASHA_LORDS[(firstDashaIndex + i) % 9];
    const years = i === 0 ? firstBalance : item.years;
    const end = cursor + years * 365.2425 * DAY_MS;
    schedule.push({
      lord: item.lord,
      years: Number(years.toFixed(4)),
      start: new Date(cursor).toISOString(),
      end: new Date(end).toISOString()
    });
    cursor = end;
  }
  const now = Date.now();
  const current = schedule.find((item) => now >= Date.parse(item.start) && now < Date.parse(item.end)) ?? null;
  return {
    method: "Vimshottari Mahadasha; 365.2425-day year; balance from Moon's birth Nakshatra",
    birth_balance_years: Number(firstBalance.toFixed(4)),
    current: current ? { lord: current.lord, start: current.start, end: current.end } : null,
    schedule
  };
}
function zonedParts(timestamp: number, timeZone: string) {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone, year:"numeric", month:"2-digit", day:"2-digit",
    hour:"2-digit", minute:"2-digit", second:"2-digit", hourCycle:"h23"
  });
  const parts = formatter.formatToParts(new Date(timestamp));
  const values: Record<string, number> = {};
  for (const part of parts) if (part.type !== "literal") values[part.type] = Number(part.value);
  return values;
}
function localBirthToUtc(dateText: string, timeText: string, timeZone: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateText) || !/^\d{2}:\d{2}$/.test(timeText)) {
    throw new Error("Birth date or time format is invalid.");
  }
  const [year, month, day] = dateText.split("-").map(Number);
  const [hour, minute] = timeText.split(":").map(Number);
  if (year < 1800 || year > 2200 || month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) {
    throw new Error("Birth date/time is outside the supported calculation range.");
  }
  const wanted = Date.UTC(year, month - 1, day, hour, minute, 0);
  let candidate = wanted;
  for (let i = 0; i < 5; i++) {
    const p = zonedParts(candidate, timeZone);
    const represented = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    candidate += wanted - represented;
  }
  const matches: number[] = [];
  for (let offset = -180; offset <= 180; offset++) {
    const t = candidate + offset * 60000;
    const p = zonedParts(t, timeZone);
    if (p.year === year && p.month === month && p.day === day && p.hour === hour && p.minute === minute && p.second === 0) {
      matches.push(t);
    }
  }
  const unique = [...new Set(matches)];
  if (!unique.length) throw new Error("This local birth time does not exist in the selected timezone (daylight-saving transition). Please check the recorded time.");
  if (unique.length > 1) throw new Error("This local birth time is ambiguous because of a daylight-saving clock change. The correct UTC offset must be confirmed before calculating.");
  return new Date(unique[0]);
}
function calculateChart(date: Date, latitude: number, longitude: number, timezone: string) {
  const ayanamsa = meanLahiriAyanamsa(date);
  const tropical = getPlanetaryLongitudes(date);
  const tropicalAsc = tropicalAscendant(date, latitude, longitude);
  const sidereal: Record<string, number> = {};
  for (const [name, lon] of Object.entries(tropical)) sidereal[name] = normalizeDegrees(lon - ayanamsa);
  const nodes = nodeLongitudes(date);
  sidereal.Rahu = normalizeDegrees(nodes.Rahu - ayanamsa);
  sidereal.Ketu = normalizeDegrees(nodes.Ketu - ayanamsa);

  const ascendantLongitude = normalizeDegrees(tropicalAsc - ayanamsa);
  const ascendantSign = Math.floor(ascendantLongitude / 30);
  const planets = Object.entries(sidereal).map(([name, lon]) => {
    const position = zodiac(lon);
    const previous = eclipticLongitude(
      ({
        Sun:Astronomy.Body.Sun, Moon:Astronomy.Body.Moon, Mercury:Astronomy.Body.Mercury,
        Venus:Astronomy.Body.Venus, Mars:Astronomy.Body.Mars, Jupiter:Astronomy.Body.Jupiter,
        Saturn:Astronomy.Body.Saturn, Uranus:Astronomy.Body.Uranus, Neptune:Astronomy.Body.Neptune,
        Pluto:Astronomy.Body.Pluto
      } as Record<string, Astronomy.Body>)[name] ?? Astronomy.Body.Sun,
      new Date(date.getTime() - DAY_MS)
    );
    const next = eclipticLongitude(
      ({
        Sun:Astronomy.Body.Sun, Moon:Astronomy.Body.Moon, Mercury:Astronomy.Body.Mercury,
        Venus:Astronomy.Body.Venus, Mars:Astronomy.Body.Mars, Jupiter:Astronomy.Body.Jupiter,
        Saturn:Astronomy.Body.Saturn, Uranus:Astronomy.Body.Uranus, Neptune:Astronomy.Body.Neptune,
        Pluto:Astronomy.Body.Pluto
      } as Record<string, Astronomy.Body>)[name] ?? Astronomy.Body.Sun,
      new Date(date.getTime() + DAY_MS)
    );
    const movement = ((next - previous + 540) % 360) - 180;
    return {
      name,
      ...position,
      house: ((position.sign_index - ascendantSign + 12) % 12) + 1,
      retrograde: ["Rahu","Ketu"].includes(name) ? true : movement < 0,
      daily_motion_degrees: Number((movement / 2).toFixed(5))
    };
  });
  const moonNakshatra = nakshatraFor(sidereal.Moon);
  const ascendant = {
    ...zodiac(ascendantLongitude),
    tropical_longitude: Number(tropicalAsc.toFixed(6)),
    method: "Local apparent sidereal time + true obliquity; whole-sign houses"
  };
  const houses = Array.from({ length:12 }, (_, i) => {
    const signIndex = (ascendantSign + i) % 12;
    return { house: i + 1, sign: SIGNS[signIndex], sign_sanskrit: SIGN_SANSKRIT[signIndex] };
  });
  return {
    meta: {
      engine: "Astronomy Engine 2.1.19",
      engine_version: "astroveda-kundli-beta-1",
      zodiac: "sidereal",
      ayanamsa: "Mean Lahiri / Chitrapaksha polynomial from IAE reference formula",
      ayanamsa_degrees: Number(ayanamsa.toFixed(8)),
      node: "Mean lunar node",
      house_system: "Whole-sign",
      time_scale: "UTC",
      timezone,
      accuracy_notice: "Beta calculation. Planetary ephemerides use Astronomy Engine models; ascendant, mean Lahiri approximation and derived Jyotisha conventions require independent reference-chart validation before production claims."
    },
    ascendant,
    moon_nakshatra: { ...moonNakshatra, moon_position: zodiac(sidereal.Moon) },
    planets,
    houses,
    vimshottari: vimshottari(sidereal.Moon, date)
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return json({ error: "Sign in is required.", code:"AUTH_REQUIRED" }, 401);

  let requestBody: { birth_profile_id?: string };
  try { requestBody = await req.json(); }
  catch (_) { return json({ error: "Invalid JSON body." }, 400); }

  const profileId = String(requestBody.birth_profile_id ?? "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(profileId)) {
    return json({ error: "A valid birth profile is required." }, 400);
  }

  let keys: ReturnType<typeof envKeys>;
  try { keys = envKeys(); }
  catch (error) { return json({ error: error.message }, 500); }

  const userClient = createClient(keys.url, keys.publicKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession:false, autoRefreshToken:false }
  });
  const { data: userData, error: authError } = await userClient.auth.getUser();
  if (authError || !userData.user) return json({ error:"Your session is invalid. Please sign in again." }, 401);

  const admin = createClient(keys.url, keys.secretKey, {
    auth: { persistSession:false, autoRefreshToken:false }
  });
  const { data: birthProfile, error: profileError } = await admin
    .from("birth_profiles")
    .select("id,user_id,birth_date,birth_time,birth_city,birth_country,latitude,longitude,timezone_id,consented_at")
    .eq("id", profileId)
    .eq("user_id", userData.user.id)
    .maybeSingle();

  if (profileError || !birthProfile) return json({ error:"Birth profile not found for this account." }, 404);
  if (!birthProfile.consented_at) return json({ error:"Please save the birth profile with consent before generating a Kundli." }, 403);
  if (!birthProfile.birth_time) return json({ error:"Exact birth time is required for Lagna and house calculations." }, 400);

  let latitude = birthProfile.latitude as number | null;
  let longitude = birthProfile.longitude as number | null;
  let timezone = birthProfile.timezone_id as string | null;
  const geoapifyKey = Deno.env.get("GEOAPIFY_API_KEY");

  if (latitude === null || latitude === undefined || longitude === null || longitude === undefined || !timezone) {
    if (!geoapifyKey) return json({
      error:"Location service is not configured. Add GEOAPIFY_API_KEY in Supabase Edge Function Secrets to resolve the birth city accurately.",
      code:"GEOCODING_NOT_CONFIGURED"
    }, 503);
    const normalized = String(birthProfile.birth_city).trim().toLowerCase() + "|" + String(birthProfile.birth_country ?? "").trim().toLowerCase();
    const { data: cached } = await admin.from("location_cache").select("display_name,latitude,longitude,timezone_id,cached_at").eq("normalized_query", normalized).maybeSingle();
    if (cached && Date.now() - Date.parse(cached.cached_at) < 90 * DAY_MS) {
      latitude = cached.latitude;
      longitude = cached.longitude;
      timezone = cached.timezone_id;
    } else {
      const { data: slotGranted, error: slotError } = await admin.rpc("claim_geocode_slot");
      if (slotError) return json({ error:"Location lookup rate limit could not be checked." }, 500);
      if (!slotGranted) return json({ error:"Please wait briefly before retrying location lookup.", code:"GEOCODE_RATE_LIMITED" }, 429);

      const address = [birthProfile.birth_city, birthProfile.birth_country].filter(Boolean).join(", ");
      const url = new URL("https://api.geoapify.com/v1/geocode/search");
      url.searchParams.set("text", address);
      url.searchParams.set("type", "city");
      url.searchParams.set("limit", "3");
      url.searchParams.set("format", "json");
      url.searchParams.set("apiKey", geoapifyKey);
      const response = await fetch(url);
      if (!response.ok) return json({ error:"The location service could not resolve this city right now." }, 502);
      const geo = await response.json();
      const result = geo?.results?.[0];
      if (!result || typeof result.lat !== "number" || typeof result.lon !== "number") {
        return json({ error:"We could not confidently identify this birth city. Please add state and country to the birthplace." }, 422);
      }
      const confidence = Number(result.rank?.confidence_city_level ?? result.rank?.confidence ?? 0);
      if (confidence < 0.55) return json({ error:"The city match is uncertain. Please enter city, state and country more precisely." }, 422);
      latitude = result.lat;
      longitude = result.lon;
      timezone = result.timezone?.name || tzLookup(latitude, longitude);
      if (!timezone) return json({ error:"Could not resolve an IANA timezone for this city." }, 422);
      await admin.from("location_cache").upsert({
        normalized_query: normalized,
        display_name: result.formatted || address,
        latitude, longitude, timezone_id: timezone, cached_at: new Date().toISOString()
      }, { onConflict:"normalized_query" });
    }
  }

  let birthUtc: Date;
  try { birthUtc = localBirthToUtc(birthProfile.birth_date, String(birthProfile.birth_time).slice(0,5), timezone); }
  catch (error) { return json({ error:error.message, code:"BIRTH_TIME_INVALID" }, 422); }

  const chart = calculateChart(birthUtc, latitude, longitude, timezone);
  const { error: updateProfileError } = await admin.from("birth_profiles")
    .update({ latitude, longitude, timezone_id:timezone })
    .eq("id", profileId)
    .eq("user_id", userData.user.id);
  if (updateProfileError) console.error("AstroVeda failed to update the cached birth coordinates:", updateProfileError.message);

  const { data: chartRow, error: chartError } = await admin.from("kundli_charts").insert({
    user_id:userData.user.id,
    birth_profile_id:profileId,
    calculator_version:chart.meta.engine_version,
    ayanamsa:chart.meta.ayanamsa,
    timezone_id:timezone,
    latitude,
    longitude,
    birth_datetime_utc:birthUtc.toISOString(),
    chart_json:chart
  }).select("id,created_at").single();

  if (chartError) {
    console.error("AstroVeda chart persistence failed:", chartError.message);
    return json({ error:"Chart was calculated but could not be saved. Please retry." }, 500);
  }
  return json({
    chart_id:chartRow.id,
    created_at:chartRow.created_at,
    birth_place:birthProfile.birth_city,
    coordinates:{ latitude, longitude },
    birth_datetime_utc:birthUtc.toISOString(),
    chart
  });
});
