# AstroVeda V2 — UX decisions

1. **Purpose first:** The hero immediately says “Your birth chart. Explained with intelligence.” and describes the product in plain language. This follows homepage usability guidance that users should quickly understand the site’s purpose and primary tasks.
2. **Visual hierarchy:** One dominant headline, one primary CTA, one secondary CTA, then compact trust cues. Avoid competing buttons and oversized decorative text.
3. **Readable contrast:** Body text is dark on warm light surfaces; orange is reserved for emphasis and actions. Target WCAG 2.2 AA contrast: at least 4.5:1 for normal text and 3:1 for large text.
4. **Scannability:** Feature cards use consistent labels, headings, short descriptions and action links.
5. **Progressive onboarding:** A visitor can try chat or a sample before entering profile details. Birth fields are collected only for chart-specific tasks.
6. **Trust and autonomy:** AI is disclosed, astrology is described as interpretive, no fake reviews or fear-based urgency, and paid plans are not falsely presented as active.
7. **Mobile-first:** Responsive grids collapse to one column, CTAs become full-width, and content remains readable at narrow widths.
8. **Monetisation without dark patterns:** Free preview first; future pricing must show total price, billing frequency, renewal, usage limits, cancellation and refund rules before purchase.
9. **Validation:** Test with 5–8 target users before polishing further. Observe whether they can explain the product, find a free first action, and understand what is AI-generated. Then use real analytics and controlled A/B tests rather than assuming colour or layout guarantees conversion.

Research references:
- Nielsen Norman Group, Homepage Design: 5 Fundamental Principles: https://www.nngroup.com/articles/homepage-design-principles/
- Nielsen Norman Group, 113 Design Guidelines for Homepage Usability: https://www.nngroup.com/articles/113-design-guidelines-homepage-usability/
- W3C, WCAG 2.2, Contrast Minimum: https://www.w3.org/TR/WCAG22/
- Baymard Institute, Cart & Checkout UX Research: https://baymard.com/research/checkout-usability
- Android Developers, Accessibility: https://developer.android.com/design/ui/mobile/guides/foundations/accessibility
