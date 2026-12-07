# AstroVeda — Supabase Integration Preview

This is an **early integration preview** for AstroVeda. The integration branch adds Supabase phone OTP UI/client wiring and authenticated birth-profile writes. It is not production-ready: SMS provider setup, Data API grants/exposure checks, live AI, verified Kundli calculation, payments, and production security/legal work remain.

## What is included

- Responsive landing page and mobile navigation.
- Accessible modal behaviour: Escape to close, backdrop close, focus restoration and basic keyboard focus containment.
- Birth details form with required-field validation, future-date rejection, optional email validation and safe HTML output.
- Common city suggestions using a browser datalist. This is a curated starter list, not a live geocoding service and not an exhaustive global directory.
- Supabase JavaScript client with optional login, anonymous guest sessions, bilingual city suggestions, cloud birth-profile persistence and cross-tab session refresh. Guest mode uses a temporary anonymous Auth identity without asking for email or phone. Guest AI chat includes a server-enforced five-minute trial beginning with the first question, with a 20-request fair-use ceiling and two-second request spacing.
- Chat composer with visible input, Enter-to-send, max-length guard and safe text rendering.
- Authenticated OpenAI Responses API Edge Function for AI chat; requires `OPENAI_API_KEY` in Supabase Function Secrets before real responses are available.
- Authenticated beta Kundli calculation Edge Function; requires `GEOAPIFY_API_KEY` and independent chart validation before production use.
- Browser speech-synthesis feature detection and graceful fallback.
- Functional mobile navigation, Privacy, Terms, Contact, and plan preview actions.
- Install App action for supported browsers, iOS Add to Home Screen guidance, PWA manifest, icons and a service worker with cache versioning, old-cache cleanup, same-origin handling and network-first navigation fallback.
- Keyboard focus styles and reduced-motion support.

## Important boundaries before public customer launch

The following are **not active yet** and must not be advertised as available:
1. Guest Mode: anonymous sign-ins must be enabled in Supabase Auth. Guest Kundli and AI Chat can start without collecting email/phone. Guest sessions cannot be recovered across devices or after browser data is cleared.\n2. Actual SMS OTP delivery: the phone sign-in UI and Supabase calls are implemented, but Phone Auth and an SMS provider must be configured and tested.
3. Public-customer email delivery: the initial no-SMTP test uses the default magic-link template for team-authorized addresses only. Customer-facing delivery needs custom SMTP. Numeric email OTP needs custom SMTP and templates using {{ .Token }}.
4. Fully reviewed production privacy, consent, deletion/export, retention and support workflows.
5. Live AI responses are not yet usable until `OPENAI_API_KEY` is added to Supabase Function Secrets; real-time AI voice is not implemented.
6. Kundli beta code is deployed, but it requires `GEOAPIFY_API_KEY` and must pass independent reference-chart validation before production claims.
7. City geocoding and live worldwide city suggestions use the deployed Geoapify proxy; set GEOAPIFY_API_KEY in Supabase Function Secrets. Location accuracy and historical timezone/DST resolution still need independent checks.
8. Kundli components such as Lagna, planetary longitudes, houses, Nakshatra, Dasha, divisional charts or compatibility calculations.
9. Production payment activation, paid-chat usage metering/debits, refunds/cancellation workflow and pricing disclosure. Razorpay Starter Recharge code is present; only Test Mode should be configured during integration.
10. Admin dashboard, customer support ticketing, analytics and audit logs.
11. Production security testing, backups, monitoring and incident response.
12. Native Android/iOS app store packages.

Do not onboard public customers or accept payments through this preview. The integration branch sends birth details to the signed-in user’s Supabase account only after explicit consent. Keep testing limited to controlled test accounts until SMS delivery, API exposure, RLS behaviour, deletion, privacy and security checks are verified.

## Deploy to the existing GitHub Pages repository

The Supabase browser config in supabase-config.js contains only the project URL and a publishable key. Publishable keys are designed for browser use with RLS; never place a secret/service-role key in frontend files. The pinned SDK is loaded from jsDelivr.

Upload the contents of this folder to the root of the existing repository, replacing files with the same names. Ensure `index.html`, `styles.css`, `app.js`, `manifest.webmanifest`, `sw.js` and `assets/` are at repository root. Commit to `main`; GitHub Pages should publish from `main` and `/(root)`.

After deployment:
- Wait for the Pages build to complete.
- Hard refresh desktop with `Ctrl + F5`.
- If an older service-worker version remains, close all tabs for the site and reopen after a short wait.
- Test the public URL in a private/incognito window and on a real phone.

## Supabase connection added on the integration branch

The browser client uses the Supabase publishable key only. Never add a secret/service-role key to browser code. Phone OTP calls `signInWithOtp` and `verifyOtp`; it will not send real SMS until Phone Auth and an SMS provider are configured in Supabase Auth. The birth profile form requires sign-in and an explicit consent checkbox, then writes to `profiles` and `birth_profiles` under the user’s RLS policies. The AI chat remains labelled as a scripted demo until a server-side AI provider integration is added.

The `public` schema is the default exposed schema. This database migration explicitly grants only the required table permissions to `authenticated` (and denies direct admin-role access); RLS then restricts rows by `auth.uid()`. Check that the Data API is enabled and the `profiles`, `birth_profiles`, and other required tables are visible in the Data API/Table settings. Supabase changed defaults for automatic table exposure, so explicit grants matter.

## Architecture recommended for production

- Frontend: Next.js + TypeScript.
- Authentication/database: Supabase Auth + PostgreSQL with Row Level Security, or equivalent.
- Server: authenticated API routes; AI provider secrets only on server.
- Astrology calculations: validated Swiss Ephemeris or another appropriately licensed/validated ephemeris, plus a maintained city-coordinate and historical timezone source. Define sidereal zodiac, ayanamsa, house system and calculation conventions explicitly.
- Payments: regulated payment provider integration with signature-verified webhooks, idempotency, refunds and immutable server-side transaction ledger. Never credit wallet from frontend callbacks.
- Voice: consent-based speech/real-time voice service with disclosure and usage controls.
- Operations: admin RBAC, audit trails, monitoring, rate limits, backups, abuse controls and support workflows.

## Launch gate

Do not launch paid acquisition or invite customers to submit real birth data until the missing production services, privacy/terms, security review, payment reconciliation and calculation validation are complete.

## 14. Razorpay Starter Recharge (Test Mode first)

The payment backend includes:
- razorpay-create-order: authenticated order creation. The amount/package is server-fixed to ₹99 (9,900 paise).
- razorpay-verify-payment: checkout signature verification plus a server-side Razorpay payment lookup. Wallet credits are added only when the payment status is captured.
- razorpay-webhook: public endpoint with HMAC-SHA256 verification of the raw body and event-id idempotency; listens for order.paid.
- fulfill_razorpay_starter_recharge: atomic database fulfillment that marks the order paid and adds two ledger rows: ₹99 paid top-up and ₹20 promotional bonus (₹119 total AstroVeda credits).
- Account modal displays the current balance, and the recharge checkout uses the Razorpay Checkout SDK. Guest users can link an email to the same anonymous Supabase user ID before purchase.

### Before any real-money launch
1. Use Razorpay Test Mode credentials only for development.
2. Add these three server-side Function Secrets: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET.
3. Configure the Test Mode webhook endpoint and subscribe to order.paid.
4. Complete simulated checkout tests, duplicate-webhook tests and refund/cancellation workflow.
5. Define and implement paid chat usage pricing/debit rules. Current integration stores ₹119 credits but deliberately does not spend them yet.
6. Only after the above and legal review, use separate Live Mode keys and Live Mode webhook secret.

No Razorpay key secret or webhook secret belongs in app.js, supabase-config.js, GitHub, or a mobile app package.