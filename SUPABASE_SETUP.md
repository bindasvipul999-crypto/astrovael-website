# AstroVeda — Supabase setup checklist

Project reference: `dzmdmkovziytgixdbygt`  
Project URL: `https://dzmdmkovziytgixdbygt.supabase.co`  
Region: Mumbai (`ap-south-1`)

## 1. Verify the browser client configuration

The repository now contains:
- `supabase-config.js`: project URL and **publishable** key only.
- `supabase-client.js`: creates the browser client.
- `index.html`: loads the pinned Supabase JS SDK before `app.js`.

A publishable key is intended to be visible in browser code when Row Level Security (RLS) is enabled. Never place a Supabase secret key or legacy service-role key in a browser file, GitHub Pages, or the public repository.

## 2. Enable mobile OTP

In the Supabase Dashboard:

1. Open **Authentication → Providers → Phone**.
2. Enable phone sign-in.
3. Select and configure a supported SMS provider in the provider settings. Enter the provider credentials and sender configuration there, not in website JavaScript.
4. Configure the OTP message/template and verify the provider's delivery requirements.
5. Configure appropriate OTP rate limits and CAPTCHA/abuse protection before public testing.

Phone OTP will not send an SMS until a real SMS provider is configured. SMS delivery can incur third-party charges. Supabase notes that some countries have additional requirements, including India's TRAI DLT rules; confirm the current requirements with the selected SMS provider before sending production traffic.

The UI accepts 10-digit Indian mobile numbers and normalizes them to `+91`. Other numbers must be entered in international format.

## 3. Check the Data API access surface

In **Integrations → Data API**:

1. Confirm the Data API is enabled.
2. Confirm `public` is listed in **Exposed schemas**.
3. Confirm the app's required tables are enabled/visible in the Data API table access settings.

The project database has explicit grants for the required authenticated operations. RLS remains the row-level boundary; grants and RLS solve different parts of API access.

## 4. Test using controlled accounts

1. Open the deployed test site in a private/incognito browser window.
2. Sign in with a test mobile number and verify the OTP.
3. Open **Create free birth chart**, complete the birth details and tick the consent checkbox.
4. Confirm the profile is saved and remains available after refresh/sign-in.
5. Test a second test user and confirm it cannot read or update the first user's birth profile.
6. Test logout, invalid OTP, expired OTP, malformed fields and SMS provider errors.

Do not use customer birth information or onboard public users until these checks pass and privacy, deletion, security, and legal requirements are reviewed.

## 5. Current backend status

- `astro-chat` is deployed and requires `OPENAI_API_KEY` before it can call the OpenAI Responses API. It uses `gpt-6-luna` by default; AI API usage is billed separately by OpenAI.
- `kundli-calculate` is deployed as a beta endpoint and requires `GEOAPIFY_API_KEY` to resolve cities that do not already have cached coordinates/timezones. It calculates with Astronomy Engine, mean Lahiri approximation, mean lunar node and whole-sign houses. Independently validate all outputs before production claims.
- Real-time AI voice is not yet implemented.
- Payment gateway, signed payment webhooks, wallet top-ups or subscriptions.
- Admin dashboard, support workflows, audit/reporting and production operations.

The Supabase project is a backend foundation, not a complete production launch.


## 6. Live AI chat and Kundli beta functions

Two authenticated Edge Functions are deployed to this Supabase project:
- `astro-chat` — OpenAI Responses API; verifies the caller and conversation owner, reads the latest chat context, writes assistant replies to the message history, and records AI usage.
- `kundli-calculate` — resolves a saved birth city, calculates a beta sidereal chart, then writes it to `kundli_charts`. Chart reads are restricted to the owning authenticated user.

Add these secrets in **Project → Edge Functions → Secrets** (or open the [Edge Function Secrets page](https://supabase.com/dashboard/project/dzmdmkovziytgixdbygt/functions/secrets)):

| Secret key | Value |
|---|---|
| `OPENAI_API_KEY` | Your own OpenAI API key from the OpenAI developer platform |
| `GEOAPIFY_API_KEY` | Your Geoapify geocoding API key |

Optional:
- `OPENAI_MODEL` — defaults to `gpt-6-luna` in the AI function.

Never paste these secrets into GitHub, `supabase-config.js`, website JavaScript, or this chat. Add them only to the Supabase secrets page and click Save. New secrets are available to Edge Functions without redeploying.

The current Kundli engine is marked **beta**, using Astronomy Engine 2.1.19, an IAE mean-Lahiri polynomial approximation, mean lunar node and whole-sign houses. It must be checked against independently calculated reference charts before claiming production precision. Birth-time daylight-saving gaps or ambiguous repeated times are rejected rather than guessed. Location lookup uses Geoapify; the free API plan currently advertises 3,000 requests/day, subject to its current terms and attribution requirements.

## 7. Phone OTP setup and no-cost test numbers

Supabase currently requires Phone provider enablement **and** an SMS provider configuration. Supported provider paths include Twilio, MessageBird, and Vonage; TextLocal is community-supported. India sending can have TRAI DLT requirements and SMS charges.

For a safe, no-SMS test after the provider is configured:
- Open **Authentication → Sign In / Providers → Phone**.
- Find **Test Phone Numbers and OTPs**.
- Add a test pair in international digits without plus or spaces, e.g. `919876543210=123456`.
- Set a validity date and Save.
- Use only a phone number you control, with a fixed test OTP that is not used elsewhere. This skips actual SMS delivery for that configured test number.

The site’s code still needs an end-to-end browser test with a test number after these settings are saved. For Twilio, choose either Twilio Verify (create a Verify Service in Twilio and select Twilio Verify in Supabase) or Programmable Messaging (use the Account SID, Auth Token, and a sender number / Messaging Service shown in the Supabase Phone provider form). Supabase currently recommends Twilio Verify for dedicated OTP workflows. Confirm India delivery and DLT requirements before real sends.

## 8. Dual-channel customer login: Mobile OTP + Email OTP

The website login modal offers Mobile OTP and Email Link choices. The default email template sends a magic link, not a numeric code. A customer can switch to the other delivery method if one channel is unavailable.

### Email OTP test (no custom SMTP yet)

Supabase Email Auth / Email OTP is enabled by default. However, the built-in Supabase email sender:
- Sends only to email addresses in the Supabase organization/project team.
- Is currently limited to 2 emails per hour.
- Is best-effort and not meant for public customers.

For a first test, use an email address already on the Supabase project team. The current website shows a check-your-email message and expects the user to click the default sign-in link. Public Gmail/customer addresses require custom SMTP.

### Make Supabase send a numeric email OTP

Open Authentication → Email Templates and edit both Magic Link (or Magic Link / OTP) and Confirm signup templates. Use the `{{ .Token }}` variable rather than only `{{ .ConfirmationURL }}`. Example:

```html
<h2>AstroVeda sign-in code</h2>
<p>Your AstroVeda verification code is <strong>{{ .Token }}</strong>.</p>
<p>This code expires according to the Email OTP expiry setting. Do not share it with anyone.</p>
```

Keep email confirmations enabled for customer sign-up. The client calls `signInWithOtp({ email })` and verifies with `verifyOtp({ email, token, type: "email" })`.

### Public-customer email SMTP using Resend

Resend currently lists a free transactional-email tier with up to 3,000 emails/month and 100/day. The free plan also supports three verified domains. A sending domain that you own/control is still required; if you do not already own an AstroVeda domain, buying one is a separate cost.

1. Create a Resend account: https://resend.com/signup
2. Add a sending domain you own, then publish the DNS records Resend provides for SPF/DKIM and verify the domain.
3. Create a Resend API key for SMTP use.
4. In Supabase Project Settings → Auth → SMTP Settings (or the Authentication SMTP settings page), enable Custom SMTP and enter:
   - Host: `smtp.resend.com`
   - Port: `465` (SSL) or `587` (STARTTLS)
   - Username: `resend`
   - Password: your Resend API key
   - Sender email: a verified address on your domain, such as `no-reply@auth.your-domain`
   - Sender name: `AstroVeda`
5. Save and test an OTP to an email address you control.

Do not paste the Resend API key into GitHub or the browser. Put it only in the protected SMTP password setting.

### Important account-linking note

The current login choices create or access accounts by their chosen identifier. If the same person first registers with a phone number and later signs in with a different email address, Supabase may treat those as separate user accounts unless those identities are explicitly linked. For this first test, use one chosen identifier consistently per test account. Account linking can be added as a separate verified flow before public launch.

## 9. Twilio's free trial and the preferred OTP setup

Twilio currently offers a 30-day trial without a credit card, with 100 SMS units and 40 Verify verifications. India appears in Twilio's trial-supported country list, but trial SMS/voice is limited to the sign-up country; recipients must be verified, with a maximum of five verified recipients. Trial messaging templates are restricted.

For OTP testing, prefer Twilio Verify rather than generic Programmable Messaging:
1. In Twilio Console, open Verify → Services and create a Verification Service.
2. Copy the Verify Service SID (starts with `VA`).
3. In Supabase Authentication → Sign In / Providers → Phone, choose Twilio Verify in the SMS provider dropdown if available.
4. Paste the Verify Service SID in its dedicated field and Save.

Do not enter a `VA...` Verify Service SID into the generic Twilio fields expecting an Account SID, Auth Token and Messaging Service SID. If using generic Twilio Programmable Messaging instead, those generic fields need the corresponding Twilio credentials and sender/Messaging Service configuration.

Trial-only recipients and templates mean this is for controlled testing, not public customer traffic. After the trial or when its free units are exhausted, paid SMS usage applies. India carrier/DLT requirements still need review.

### Temporary no-SMTP magic-link test: URL setup

1. Open Authentication → URL Configuration.
2. Set Site URL to the actual deployed AstroVeda website HTTPS URL.
3. Under Redirect URLs, add the deployed site URL with a wildcard for its paths, e.g. `https://YOUR-SITE-DOMAIN/**`.
4. Save.

The current frontend passes the current page URL as `emailRedirectTo`. That URL must match the Redirect URLs allow-list. Copy the actual website URL from the browser address bar; do not use the placeholder literally.

The default template cannot be edited on this page until Custom SMTP is configured. Do not paste an OTP body into the preview. Numeric email OTP is a later step: after custom SMTP is configured, edit both Magic Link/OTP and Confirm Signup templates to include `{{ .Token }}`.

## Exact GitHub Pages URL for this repository

Use these exact values in Authentication → URL Configuration:

- Site URL: `https://bindasvipul999-crypto.github.io/astrovael-website/`
- Redirect URL: `https://bindasvipul999-crypto.github.io/astrovael-website/`

Do not include tracking query parameters such as `?utm_source=chatgpt.com`. The frontend now deliberately removes query parameters when constructing the email redirect. The current app is hosted at a repository subpath; keep `/astrovael-website/` in both entries.


## 10. Bilingual city autocomplete and location lookup

The birth profile form now includes:
- Local English/Hindi city aliases for common Indian cities, including Saharanpur / सहारनपुर.
- A secure `location-suggest` Edge Function that proxies Geoapify's City Autocomplete API after the user has signed in.
- The selected suggestion stores the canonical city, state, country, latitude, longitude and IANA timezone in the user's birth profile when those values are returned. Live lookup is debounced and rate-limited to one request per signed-in user every 600 milliseconds.
- If live geocoding is not configured or unavailable, local suggestions continue to work and users can type a full city, state and country.

### Configure Geoapify (free plan)

1. Open https://myprojects.geoapify.com/ and sign in.
2. Click **Create project** and name it `AstroVeda`.
3. Geoapify creates the first API key automatically. Open the project → **API Keys** → copy the key for your server-side geocoding project.
4. Open the AstroVeda Supabase Edge Function Secrets page: https://supabase.com/dashboard/project/dzmdmkovziytgixdbygt/functions/secrets
5. Add one secret:
   - Key: `GEOAPIFY_API_KEY`
   - Value: paste the Geoapify API key
6. Click **Save**.

Do not put the Geoapify key in `app.js`, `supabase-config.js`, GitHub or this chat. The location-suggest and kundli-calculate Edge Functions read the secret server-side. Supabase applies new Function Secrets immediately; no redeploy is required for a secret-only change.

Geoapify currently documents a free plan with up to 3,000 geocoding requests/day and no credit card required. The free plan can be used commercially when Geoapify and OpenStreetMap attribution requirements are met. Review current terms and usage in your Geoapify project before launch.

### Test autocomplete

1. Sign in to AstroVeda.
2. Open Create free birth chart.
3. In Birth city / country, type `Sahar` or `सहार`.
4. Choose the Saharanpur suggestion. It should display the English city, state, India and its Hindi alias on the local result.
5. Try another city that is not in the local directory after adding the key; Geoapify's worldwide city suggestions should then appear.
6. Save the birth profile again. If a live Geoapify result was selected, its coordinates and timezone are saved with the profile.

### Test account state after email sign-in

The app now subscribes to Supabase Auth changes before loading the current session and re-checks the session when the tab is focused, shown or restored from another tab. The "Log in" header button should change to "My account".

A magic-link session is stored per browser origin and browser storage profile. If Gmail opens the link inside its own in-app browser or a different browser, the original AstroVeda tab may not share that session. In Gmail's link menu choose **Open in Chrome** (Android) or **Open in Safari** (iPhone), and use the same browser where AstroVeda login was started. Return to the AstroVeda tab and refresh.


## 11. Optional login: Guest Mode

AstroVeda now uses Supabase Anonymous Auth for visitors who want to try the product without entering email or mobile OTP. The frontend calls `auth.signInAnonymously()` only when a visitor opens the birth-chart form or AI chat. Existing signed-in users continue using their permanent account.

### One-time Supabase Dashboard setting

1. Open https://supabase.com/dashboard/project/dzmdmkovziytgixdbygt/auth/providers
2. Under Authentication → Sign In / Providers, find **Anonymous Sign-Ins** (it may appear under the Anonymous provider section).
3. Switch **Enable Anonymous Sign-Ins** ON.
4. Save changes.

### Guest behaviour

- Birth details are saved to the user's temporary anonymous Auth identity after the existing explicit consent checkbox is checked.
- Guest Kundli calculation uses the same owner-scoped birth-profile and chart endpoints. Anonymous users still use the `authenticated` database role and RLS restricts access to their own `auth.uid()` rows.
- Guest AI chat allows a maximum of **3 successful AI questions per anonymous session**. The backend enforces the limit atomically in `guest_chat_usage`; it is not only a browser-side counter.
- If the OpenAI provider fails before returning a response, the reserved guest question is released.
- Guest sessions cannot be recovered after clearing site/browser data, signing out, or switching to another device. A guest-to-permanent account linking/merge flow is not included in this first Guest Mode release.
- Anonymous sign-in is subject to Supabase abuse controls. Enable CAPTCHA/Cloudflare Turnstile before public ad campaigns and review signup rate limits. Do not run paid acquisition until CAPTCHA, deletion/retention policy and guest-account conversion have been tested.

### Test

1. Enable Anonymous Sign-Ins in Supabase Auth.
2. Open the public AstroVeda website in a fresh Incognito/Private browser window.
3. Click **Create Free Kundli — No Login**. The app should create a temporary guest session silently; no email/mobile field should appear.
4. Save birth details with consent and generate the Kundli.
5. Click **Try AI Chat — No Login**. It should open without OTP and show three free questions in the guest session.
6. Submit a question. After a successful answer, the remaining counter should reduce. The fourth attempt should be blocked server-side.
7. Close and reopen the same browser without clearing its site data; the same guest session should remain.
8. Clear site data or use another browser only after accepting that the guest data will not be recoverable.


## 12. Installable app (PWA)

AstroVeda now exposes an **Install App** action in supported browsers. On Android/desktop browsers that fire `beforeinstallprompt`, the button opens the native install prompt. On iPhone/iPad Safari it explains Add to Home Screen steps. The site already includes a web app manifest, 192/512 PNG icons, and a service worker.

This is the fastest app-like distribution path for the current 1–2 day MVP. It is not a native APK or Play Store listing. A Google Play Android package can be produced later as a Trusted Web Activity (TWA) using Bubblewrap and Digital Asset Links. Play Store release and billing-policy compliance remain separate tasks.


## 13. Five-minute Guest Chat trial

The Guest Chat experience now uses a server-side five-minute trial instead of a three-question cap.

- The timer begins on the first guest question submission.
- Supabase stores `started_at` and `expires_at` in `public.guest_chat_trials`.
- The `astro-chat` Edge Function checks the expiry before accepting each guest prompt.
- Reopening Chat asks the backend for the current trial status; it does not reset the timer.
- A 20-request fair-use ceiling and minimum two-second spacing are enforced server-side.
- After expiry, the UI shows the ₹99 Starter Recharge concept with a planned ₹20 bonus, clearly marked **Coming soon**. No payment is accepted until Razorpay order creation and signed webhook verification are implemented.

### Test the timer
1. Open AstroVeda in a fresh private browser session.
2. Start Guest Chat. It should say the timer starts with your first question.
3. Send one question. The server creates the five-minute trial and the UI countdown begins from the server expiry.
4. Close and reopen Chat in the same browser. Remaining time should continue rather than reset.
5. Wait until the timer expires. The composer should lock and the ₹99 recharge panel should appear.
6. The recharge panel must clearly state payments are not live yet and must not collect money.

## 15. Razorpay Starter Recharge — Test Mode setup

The integration has been deployed, but no Razorpay credentials have been supplied to the backend yet. Do not enable Live Mode at this stage.

### A. Generate Razorpay Test Mode API keys
1. Sign in to the Razorpay Dashboard.
2. Switch the Dashboard mode to Test Mode.
3. Open Account & Settings → API Keys (under Website and app settings).
4. Click Generate Key.
5. Copy both the Test Mode Key ID (usually begins rzp_test_) and Key Secret. Save them securely; the full secret may only be shown at generation time.

### B. Add three Supabase Function Secrets
Open https://supabase.com/dashboard/project/dzmdmkovziytgixdbygt/functions/secrets and add:

| Secret name | Value |
|---|---|
| RAZORPAY_KEY_ID | Test Mode Key ID |
| RAZORPAY_KEY_SECRET | Test Mode Key Secret |
| RAZORPAY_WEBHOOK_SECRET | A webhook secret you choose in Razorpay's webhook setup; use the exact same value in both places |

Save the secrets. Do not send keys in chat, email, screenshots, GitHub, browser code or the iOS/Android package.

### C. Register the Razorpay Test Mode webhook
Webhook URL:

https://dzmdmkovziytgixdbygt.supabase.co/functions/v1/razorpay-webhook

1. In Razorpay Test Mode, open Account & Settings → Webhooks.
2. Choose Add New Webhook.
3. Paste the URL above.
4. Enter the webhook secret. It must exactly match the Supabase secret RAZORPAY_WEBHOOK_SECRET.
5. Subscribe to the order.paid event.
6. Save.

The webhook function is deployed with JWT verification disabled because Razorpay does not send a Supabase user JWT; it verifies Razorpay's X-Razorpay-Signature HMAC-SHA256 header against the raw request body before processing any event.

### D. Test Mode checkout acceptance
1. Open AstroVeda in Safari/Chrome and create a guest session.
2. Let the 5-minute timer start with the first AI question.
3. When the free trial ends, choose Continue to recharge.
4. Enter an email and click the Supabase email verification link in the same browser to convert the guest session. The Supabase user ID stays the same, preserving the guest chart/chat.
5. Open My Account → Recharge ₹99 · Get ₹20 bonus.
6. Complete a Razorpay Test Mode payment using Razorpay's test payment instruments.
7. Verify the payment is marked paid and the wallet ledger shows two distinct entries: ₹99 top-up + ₹20 bonus.
8. Deliver the same order.paid webhook twice (or use Razorpay's resend/test tools). The wallet must not be credited twice.
9. Confirm a failed/authorized-only payment does not credit the wallet.

### Current launch boundary
- ₹99 is the customer payment amount (9,900 paise).
- ₹20 is a promotional, non-cash-withdrawable AstroVeda credit (2,000 paise); total wallet credit is ₹119.
- Credits are attached to a permanent account. Guest users must first verify an email; linking the identity preserves the same Supabase user ID.
- Paid chat price per minute / per session is not set yet. The integration therefore does not debit or unlock unlimited AI chat from the wallet. Finalise the tariff and implement server-side wallet debit before accepting Live Mode payments.
- Refund handling, chargebacks, receipts/tax invoice details, payment reconciliation, privacy/terms and legal review remain launch gates.

### Edge Functions

| Function | JWT requirement | Purpose |
|---|---:|---|
| razorpay-create-order | Required | Fixed ₹99 order creation for signed-in permanent users |
| razorpay-verify-payment | Required | Checkout signature and captured-payment verification |
| razorpay-webhook | Disabled | Public Razorpay webhook; HMAC signature verification is mandatory inside the function |