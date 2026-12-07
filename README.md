# AstroVeda Experience V2 — Website + PWA preview

## Local preview
Extract the ZIP. Open `index.html` in a browser. For service-worker/PWA testing, run a local server in this folder:
- Windows PowerShell: `py -m http.server 8000`
- macOS/Linux: `python3 -m http.server 8000`
Then visit `http://localhost:8000`.

## Deploy to your existing GitHub repository
1. Open the repository and upload the CONTENTS of this folder to the repository root (not the ZIP and not the parent folder).
2. Ensure `index.html`, `styles.css`, `app.js`, `manifest.webmanifest`, `sw.js` and `assets/` are directly at the repository root.
3. Commit to `main`.
4. Settings → Pages → Deploy from a branch → `main` → `/ (root)` → Save.
5. Wait for the Pages URL shown there, then open it on mobile. On iPhone Safari, Share → Add to Home Screen. On Android Chrome, use Install app / Add to Home screen.

## What this preview includes
Responsive visual redesign, clearer typography and contrast, warm orange + ivory + plum palette, stronger first-screen CTA, chart illustration, feature cards, how-it-works, trust principles, pricing preview, interactive sample forms/chat and PWA manifest/service worker/icons.

## Not production-ready
No real OTP/auth, server, live AI, validated ephemeris/Kundli calculation, real-time AI voice, payments, wallet ledger, admin dashboard, or native Android/iOS package. Demo profile is stored in browser localStorage. Do not collect real customer data or take payments with this preview.

## Production architecture
Next.js + TypeScript; Supabase Auth/Postgres with row-level security; server-side AI gateway; validated ephemeris calculations with timezone/location handling; payment provider with signed webhook and immutable wallet ledger; consent-based realtime voice; admin RBAC and audit logs.

## UX decisions
- First screen states what the product does and offers a clear free next step.
- Strong readable type, restrained type styles, high contrast and scannable sections.
- No fake testimonials, fabricated user counts, fake urgency or dark-pattern payment flows.
- Optional data capture and honest AI disclosure.
- Astrology is interpretive, not guaranteed. Avoid fear-based predictions and high-stakes claims.
