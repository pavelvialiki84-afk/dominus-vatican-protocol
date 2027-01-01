# Website analytics

Current implementation: Google Analytics 4 (GA4), property `properties/569501920`, web stream `G-21H8XM80CX`.

- Loader: `assets/analytics.js`; included on the site's supported public pages.
- Production hostnames only: `dominusbooks.com` and `www.dominusbooks.com`. Localhost and previews do not send analytics.
- No Google Analytics requests are made until the visitor gives affirmative consent. A saved refusal remains respected. Do Not Track and Global Privacy Control disable analytics. Advertising signals are disabled.
- Standard mode sends GA4 page views and the existing first-party funnel events after consent: excerpt visibility/completion and outbound retailer clicks. Retailer clicks are not purchases.
- Outbound retailer events currently distinguish Amazon, Google Play Books, Kobo, bol.com and Author.Today. Purchases completed on external retailer platforms cannot be confirmed by this website unless the retailer supplies an authorised purchase-report integration or callback. Do not create or infer purchase events from outbound clicks.
- GA4 reads standard UTM campaign parameters from the landing URL in normal mode. Use distinct `utm_source`, `utm_medium`, and `utm_campaign` values for each channel/language/campaign. Never put personal information in campaign URLs.

## Isolated QA validation

Use the production site with a QA URL, for example:

`https://dominusbooks.com/?qa=1&utm_source=jarvis&utm_medium=qa&utm_campaign=ga4_validation`

- The QA mode now loads GA4 only after affirmative consent and sends one `dominus_qa_test` event.
- QA mode sets GA4 `debug_mode`, disables automatic `page_view`, and suppresses ordinary page-view/funnel events. It therefore avoids adding a normal page-view or retailer-click to the standard reporting stream.
- The QA event includes `qa_mode=true` and the supplied UTM values as event parameters. Confirm receipt in GA4 DebugView/Realtime and inspect the event parameters. A visit with no consent, a refusal, DNT or GPC must not send the event.
- QA mode is for validating tag delivery and UTM parameter capture. It does not simulate or confirm an external retailer purchase.
- The QA query string is not a secret and must not contain personal data.

## Historical Metricool note

Metricool's previous website integration is not active in the current `assets/analytics.js` implementation. Historical Metricool reports may remain available in the vendor dashboard, but they are not the current source of website measurement. Do not combine historical Metricool totals with GA4 metrics.

## Reporting rules

- Keep page views, sessions, users, retailer clicks, and confirmed retailer sales as separate metrics.
- An absent GA4 event is not proof that no real-world sale occurred.
- Do not report empty or unavailable API results as zero confirmed visitors.
- Exclude internal QA events from campaign performance analysis using the `qa_mode` event parameter.

Rollback: restore the previous version of `assets/analytics.js` and this document from Git history. DNS, mail and retailer links are independent of this integration.
