# AstroVeda — Consolidated Launch Candidate (Frontend Preview)

This is an **early integration preview** for AstroVeda. The integration branch adds Supabase phone OTP UI/client wiring and authenticated birth-profile writes. It is not production-ready: SMS provider setup, Data API grants/exposure checks, live AI, verified Kundli calculation, payments, and production security/legal work remain.

## What is included

- Responsive landing page and mobile navigation.
- Accessible modal behaviour: Escape to close, backdrop close, focus restoration and basic keyboard focus containment.
- Birth details form with required-field validation, future-date rejection, optional email validation and safe HTML output.
- Common city suggestions using a browser datalist. This is a curated starter list, not a live geocoding service and not an exhaustive global directory.
- Supabase JavaScript client with phone OTP sign-in and cloud birth-profile persistence (SMS provider setup required).
- Chat composer with visible input, Enter-to-send, max-length guard and safe text rendering.
- Honest demo response labels; no claim that a scripted response is live AI.
- Browser speech-synthesis feature detection and graceful fallback.
- Functional mobile navigation, Privacy, Terms, Contact, and plan preview actions.
- PWA manifest, icons and a service worker with cache versioning, old-cache cleanup, same-origin handling and network-first navigation fallback.
- Keyboard focus styles and reduced-motion support.

## Important boundaries before public customer launch

The following are **not implemented** and must not be advertised as active:
1. Real SMS OTP or secure sign-in.
2. Server-side user accounts, consent records or customer database.
3. Live AI responses and real-time AI voice.
4. Accurate Vedic chart calculations.
5. City geocoding, latitude/longitude lookup, historical timezone and daylight-saving resolution.
6. Kundli components such as Lagna, planetary longitudes, houses, Nakshatra, Dasha, divisional charts or compatibility calculations.
7. Payment gateway, signed payment webhooks, subscriptions, refund/cancellation workflow or server-ledger wallet.
8. Admin dashboard, customer support ticketing, analytics and audit logs.
9. Production legal/privacy review, security testing, backups, monitoring and incident response.
10. Native Android/iOS app store packages.

Do not onboard public customers or accept payments through this preview. The integration branch sends birth details to the signed-in user’s Supabase account only after explicit consent. Keep testing limited to controlled test accounts until SMS delivery, API exposure, RLS behaviour, deletion, privacy and security checks are verified.

## Deploy to the existing GitHub Pages repository

The Supabase browser config in supabase-config.js contains only the project URL and a publishable key. Publishable keys are designed for browser use with RLS; never place a secret/service-role key in frontend files. The pinned SDK is loaded from jsDelivr.

Upload the contents of this folder to the root of the existing repository, replacing files with the same names. Ensure `index.html`, `styles.css`, `app.js`, `manifest.webmanifest`, `sw.js` and `assets/` are at repository root. Commit to `main`; GitHub Pages should publish from `main` and `/(root)`.

After deployment:
- Wait for the Pages build to complete.
- Hard refresh desktop with `Ctrl + F5`.
- If an older service-worker version remains, close all tabs for the site and reopen after a short wait.
- Test the public URL in a private/incognito window and on a real phone.

## Supabase connection added on the integration branch\n\nThe browser client uses the Supabase publishable key only. Never add a secret/service-role key to browser code. Phone OTP calls `signInWithOtp` and `verifyOtp`; it will not send real SMS until Phone Auth and an SMS provider are configured in Supabase Auth. The birth profile form requires sign-in and an explicit consent checkbox, then writes to `profiles` and `birth_profiles` under the user’s RLS policies. The AI chat remains labelled as a scripted demo until a server-side AI provider integration is added.\n\nFor this new project, verify that `public` is enabled in the Data API exposed schemas setting. Supabase has changed defaults for automatically exposing tables, so SQL table grants and RLS alone should not be assumed to expose a table through the REST/Data API.\n\n## Architecture recommended for production

- Frontend: Next.js + TypeScript.
- Authentication/database: Supabase Auth + PostgreSQL with Row Level Security, or equivalent.
- Server: authenticated API routes; AI provider secrets only on server.
- Astrology calculations: validated Swiss Ephemeris or another appropriately licensed/validated ephemeris, plus a maintained city-coordinate and historical timezone source. Define sidereal zodiac, ayanamsa, house system and calculation conventions explicitly.
- Payments: regulated payment provider integration with signature-verified webhooks, idempotency, refunds and immutable server-side transaction ledger. Never credit wallet from frontend callbacks.
- Voice: consent-based speech/real-time voice service with disclosure and usage controls.
- Operations: admin RBAC, audit trails, monitoring, rate limits, backups, abuse controls and support workflows.

## Launch gate

Do not launch paid acquisition or invite customers to submit real birth data until the missing production services, privacy/terms, security review, payment reconciliation and calculation validation are complete.
