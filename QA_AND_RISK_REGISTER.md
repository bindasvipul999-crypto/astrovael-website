# AstroVeda — Consolidated QA & Risk Register

This document records the scope reviewed in the current static frontend package. It is a test plan and risk register, not a claim that every possible browser/device defect has been eliminated.

## A. Fixed in this package

| Area | Prior/likely issue | Current handling |
|---|---|---|
| Chat input | Input collapsed beside full-width Send button | Explicit flex sizing; visible input; mobile sizing |
| Chat submission | Enter key or blank input behaviour unclear | Form submit handler, Enter works, blank ignored |
| Chat injection | User text inserted as HTML | User message uses `textContent` |
| Birth form | Missing or invalid fields could be saved | Required validation, future DOB check, optional email validation |
| City entry | No suggestion or clear expectation | Curated `datalist` suggestions plus free-text full city/country fallback |
| Birth chart expectation | Form save could be mistaken for a real chart | Clear explanation: no ephemeris/chart engine connected |
| Cloud profile storage | Birth data previously stayed only in localStorage | Supabase authenticated profile writes, explicit consent, RLS; still needs live SMS provider and browser/API testing |
| Modal | Escape/focus behaviour absent | Escape close, focus return, simple tab containment, backdrop close |
| Mobile nav | Menu button was only a toast | Toggle navigation panel and aria-expanded |
| Voice | Unsupported browser API could throw | Feature detection, graceful message, cancel prior speech |
| Service worker | Old cache could persist / stale HTML | Versioned cache, old AstroVeda cache cleanup, network-first navigation |
| Accessibility | Focus indicator and reduced motion missing | Focus-visible styling, reduced-motion media query, dialog labels |
| Legal copy | Preview might be mistaken for production | Privacy and terms disclose Supabase account storage, scripted demo AI and non-production state |

## B. Manual acceptance tests required before sharing broadly

### Desktop (latest Edge and Chrome)
- [ ] Homepage loads without horizontal scroll.
- [ ] Header links scroll to Explore, How it works and Our promise.
- [ ] Create birth chart opens form.
- [ ] Login modal offers Mobile OTP and Email Link; default email link mode is clearly explained.
- [ ] Phone login sends an OTP after SMS provider setup; correct OTP signs in and an incorrect OTP shows an error.
- [ ] Default email magic link reaches a team-authorized test address and redirects back to the allowed AstroVeda site with a signed-in session. Numeric email OTP is only tested after custom SMTP and {{ .Token }} templates are configured.
- [ ] Empty form shows helpful validation.
- [ ] Future DOB is rejected.
- [ ] After email magic-link return, account button changes to My account on the same browser; Gmail in-app browser / other browser behavior is explained.\n- [ ] Type `Sahar` or `सहार` and select Saharanpur / सहारनपुर from bilingual suggestions.\n- [ ] After adding GEOAPIFY_API_KEY, live city suggestions return worldwide city/state/country and selected coordinates/timezone save with the birth profile.\n- [ ] After mobile OTP sign-in, valid test birth details save to the signed-in account and confirmation says they are saved to the account.
- [ ] After adding `GEOAPIFY_API_KEY`, the test birth profile generates a chart; verify its results against an independently generated reference chart.
- [ ] Refresh does not crash if local storage contains malformed JSON (test by setting `astroveda_preview_profile_v1` to `{bad json` in DevTools).
- [ ] Chat input is visible, accepts text, Enter submits, Send submits, blank message does nothing.
- [ ] After adding `OPENAI_API_KEY`, chat receives a live generated response, conversation history persists and the AI usage row is recorded.
- [ ] HTML-like input such as `<img src=x onerror=alert(1)>` appears as text and does not execute.
- [ ] Voice feature works where supported and shows fallback where not.
- [ ] Privacy, Terms and Contact open.
- [ ] Plan buttons do not pretend to take payment.
- [ ] Refresh preserves the authenticated session; account button shows My account.
- [ ] Test that a second authenticated test user cannot read or update the first user’s birth profile.
- [ ] Browser console has no uncaught errors.

### Mobile (real Android Chrome and iPhone Safari)
- [ ] Header menu opens, links work and menu closes after selection.
- [ ] Modals fit viewport and can scroll.
- [ ] Chat input and Send button are both visible without clipping.
- [ ] Keyboard does not cover the input or prevent scrolling.
- [ ] Form fields are usable with native date/time pickers.
- [ ] No horizontal overflow at 320, 360, 390 and 430 CSS-pixel widths.
- [ ] PWA install prompt / Add to Home Screen works on supported browser.
- [ ] Installed PWA launches with correct scope and icon.

### PWA / deployment
- [ ] GitHub Pages build succeeds from `main` / root.
- [ ] Hard refresh serves latest JS and CSS.
- [ ] Service worker activates and old `astroveda-*` cache is removed.
- [ ] Offline fallback loads the cached homepage after the first successful visit.
- [ ] Asset URLs work under the project subpath `/astrovael-website/`.
- [ ] No secrets, API keys, customer data or private files are committed.

## C. Production blockers — not solvable by static HTML/CSS/JS alone

1. **Email OTP delivery**: email OTP UI is implemented; configure token-based Magic Link/OTP and Confirm signup templates. Default Supabase sender is team-only and 2/hour; use custom SMTP for customer addresses.
2. **City autocomplete**: local English/Hindi matches work; add GEOAPIFY_API_KEY and test the authenticated location-suggest Edge Function, Geoapify limits, coordinates and timezone persistence.\n3. **Phone OTP provider**: frontend uses Supabase signInWithOtp and verifyOtp; enable Phone Auth, configure an SMS provider, set rate limits/CAPTCHA and verify delivery. India SMS sending may require TRAI DLT compliance.
4. **Data API exposure**: verify the Data API is enabled and public / required tables are granted for the intended roles.
5. **Kundli validation**: the `kundli-calculate` Edge Function is deployed as beta. Add `GEOAPIFY_API_KEY`, then compare planetary longitudes, ayanamsa, ascendant, houses, nakshatra and dasha dates against trusted reference charts across historical dates and DST zones. Do not claim production accuracy until discrepancies are measured and fixed.
5. **Global city autocomplete**: Geoapify autocomplete proxy is deployed. Confirm quota/abuse limits, attribution/licensing and city-selection accuracy before public use.
6. **Authentication hardening**: use real OTP provider or secure auth; rate limits, abuse protection, expiry, replay protection and account recovery.
7. **AI**: the authenticated `astro-chat` Edge Function is deployed. Add `OPENAI_API_KEY` to Function Secrets, then test valid/invalid JWT, provider failures, rate limits, cost limits and AI disclosure. Never expose provider API keys in browser code.
8. **Wallet/payments**: server ledger, signed webhooks, idempotency, refunds, reconciliation, tax invoices and transparent cancellation/refund policy.
9. **Privacy/security**: consent, data minimisation, encryption, retention, deletion/export, RBAC, audit logs, backups, incident response and legal review.
10. **Reliability**: monitoring, error reporting, uptime checks, load testing, dependency updates and backup restore drills.
11. **Native apps**: separate Android/iOS build, permission disclosures, store policy review and device testing.

## D. Suggested release decision

- **Current status:** Frontend preview / internal testing only.
- **Do not:** accept money, promise predictions, present demo output as personal chart analysis, or collect real customer birth data at scale.
- **Next milestone:** build backend and calculation service, then run a structured test suite with known chart reference cases before beta.


### Guest Mode acceptance tests
- [ ] Anonymous Sign-Ins enabled in Supabase Auth.
- [ ] Fresh private browser opens birth-chart form without email/mobile login.
- [ ] Birth profile consent is still required and profile is saved under the anonymous user ID.
- [ ] Anonymous user can use Geoapify city suggestions and generate a Kundli.
- [ ] Anonymous user can open AI chat without email/mobile login.
- [ ] Exactly three successful guest AI answers are allowed; the fourth is rejected by the server-side quota function.
- [ ] AI provider failure releases the reserved guest question.
- [ ] Anonymous user cannot read another user's profiles, birth profiles, charts or conversations.
- [ ] UI labels the session as Guest Mode and explains that clearing browser data or switching devices loses access.
- [ ] CAPTCHA/Turnstile and guest-to-permanent account linking/merge are completed before paid advertising.


### Chat response style checks
- [ ] Landing-page CTA reads "Try Chat".
- [ ] Chat introduction does not repeat "I am an AI / not human"; the overall website still identifies the product as AI-powered.
- [ ] Replies are normally 50–90 words, maximum 120, concise and directly answer the question.
- [ ] Replies use a short heading, 2–3 brief bullets and one practical takeaway where appropriate.
- [ ] No raw Markdown asterisks or essay-length paragraphs appear in chat bubbles.
- [ ] Beta chart placements are not presented as independently verified facts.


### Five-minute trial acceptance tests
- [ ] Fresh guest chat displays that five minutes start with the first question.
- [ ] First guest AI request creates one server-side trial expiry exactly five minutes after initial claim.
- [ ] Every guest AI request is rejected after server expiry, regardless of browser timer manipulation.
- [ ] Reopening chat returns the same remaining time; it never resets the trial.
- [ ] Guest requests are rate-limited to two-second spacing and a 20-request fair-use ceiling.
- [ ] On expiry, chat composer locks and ₹99 recharge / planned ₹20 bonus are shown as coming soon.
- [ ] No payment is collected until Razorpay orders, signature-verified webhooks, idempotency, ledger and refunds are implemented.

### Razorpay payment acceptance tests
- [ ] Test Mode RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET configured only in Supabase Function Secrets.
- [ ] New order is always server-fixed to ₹99 / 9,900 paise / INR; frontend cannot modify the amount.
- [ ] Guest user links an email to the same Supabase Auth user ID before recharge.
- [ ] Razorpay Checkout opens with the server-created order ID.
- [ ] Checkout signature is verified server-side and payment entity is fetched from Razorpay.
- [ ] Wallet credit occurs only for captured payment with matching order ID, amount and currency.
- [ ] order.paid webhook HMAC uses raw request body and X-Razorpay-Signature.
- [ ] Duplicate x-razorpay-event-id does not create duplicate credits.
- [ ] Each valid payment creates exactly ₹99 top-up + ₹20 bonus ledger entries once.
- [ ] Test authorized-only, failed, cancelled, delayed webhook, retry, duplicate webhook and refund cases.
- [ ] Live Mode is not enabled until paid chat usage tariff and debit logic, refunds and legal review are ready.