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

## 5. Still not included

- Live AI responses or real-time AI voice. The chat remains a clearly labelled scripted demo.
- Validated Kundli/ephemeris calculations, city coordinates or historical timezone resolution.
- Payment gateway, signed payment webhooks, wallet top-ups or subscriptions.
- Admin dashboard, support workflows, audit/reporting and production operations.

The Supabase project is a backend foundation, not a complete production launch.
