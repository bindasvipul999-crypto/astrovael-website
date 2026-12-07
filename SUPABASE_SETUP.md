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
