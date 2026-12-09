# Optional GA4 integration

**Status: disabled by default; not approved for activation.** No genuine
measurement ID, project-specific GA4 web stream, or Google Admin settings have
been verified. `NEXT_PUBLIC_GA4_MEASUREMENT_ID` is deliberately empty in
`.env.example`. Do not substitute a guessed ID or reuse another project's stream.
No environment/account settings are changed and no manual deployment is performed.

## Scope and safeguards

The client loader runs after hydration, only for a production build on the exact
origin `https://podcast-guest-graph.vercel.app`. Localhost, preview/branch URLs,
other hosts, and HTTP are excluded even if a measurement ID is accidentally set.
Only `/` is allowlisted. New routes need a separate metadata/privacy review;
unknown, API, account, search, person, and other dynamic paths are excluded.

The integration supplies a constant page title, canonical homepage URL, and empty
referrer globally, in configuration, and on its explicit `page_view`. It does not
copy query strings, hashes, document titles/referrers, free text, identities, graph
interactions, or arbitrary path segments into page metadata. The script request
uses `referrerPolicy="no-referrer"`. The loader is deliberately created inside the
effect rather than rendered as a server/preloaded script, so no Google script is
requested before browser host and privacy checks and sanitized defaults.

Navigator/window DNT (`"1"`) and GPC (`true`) prevent loading. These checks are
repeated on pathname changes; if a signal or excluded path is observed after
initialization, the GA disable flag blocks further collection for this stream.
Previously sent data cannot be recalled. No new consent platform is included.
There was no existing analytics, consent UI, or persisted consent state in the
inspected app. Configuring an ID is **not** end-user consent: if prior opt-in is
required, leave tracking disabled until an approved consent gate is connected.
Do not grant analytics consent implicitly via a future consent manager.

Configuration disables the tag's initial automatic page view, Google Signals,
and ad personalization, and defaults ad storage, ad user data, and ad
personalization consent to denied. The app emits one initial explicit page view;
repeated effects and query/hash-only changes do not emit more. Returning to `/`
after a different pathname counts a new visit. The tag is loaded/configured once
per document. Account-side history measurement must also be disabled to avoid
duplicate or unsanitized page views; `send_page_view: false` alone is insufficient.

## Required activation review (owner/Admin)

1. Verify the correct GA4 account/property and a dedicated web stream for this
   project, with URL `https://podcast-guest-graph.vercel.app`. Record ownership and
   copy its genuine measurement ID from **Admin > Data streams > Web stream**.
   Review connected Google tag destinations; do not forward this stream to
   advertising or unrelated properties, or install a second GA/GTM/Vercel
   analytics integration that duplicates collection.
2. In that stream's **Enhanced measurement** settings, disable all optional
   collection: scrolls, outbound clicks, site search, video engagement, file
   downloads, and form interactions. In **Page views > Show advanced settings**,
   disable **Page changes based on browser history events**. Verify the saved
   effective settings; code does not enforce these Admin choices.
3. Keep **Google Signals data collection** off in the property's data collection
   settings. Keep **user-provided data collection** off, including automatic
   detection in the Google tag configuration. Do not send User-ID, user
   properties, email/phone/address, enhanced conversions, or custom dimensions
   containing identity or free text. Review Google tag event settings, event
   modifications, linked products, advertising features, and data sharing.
4. Complete privacy/consent and retention review for the actual audience and
   jurisdictions, update the site's privacy disclosures, and obtain any required
   prior consent before loading. Review cookie lifetime, retention, access,
   regional controls, and applicable account terms with the responsible owner.
   No account terms or legal notices are accepted by this change.
5. Accept and document the residual collection below. Until these steps are
   verified, leave this PR draft and the environment variable unset.

## Limitations: this is not literal page-view-only or zero personal data

GA4 can automatically collect `first_visit`, `session_start`, `user_engagement`,
and session/engagement parameters even when optional Enhanced Measurement is off.
The Google tag can create first-party cookies and pseudonymous client/session
identifiers, and process timestamps, browser/device/language/screen information,
and network/IP-derived geographic information. Google says GA4 does not log or
store individual IP addresses, but receiving/processing network data still
occurs. Code-level page metadata sanitization is not a guarantee that every
Google-managed request contains only those fields or no personal data.

Loading Google's remotely managed code and the actual account settings remain
outside these offline tests. Automatic events may use the last sanitized homepage
metadata; the app does not promise complete route-level reporting. DNT/GPC are
checked at load and pathname changes, not continuously polled. Changes made to
privacy preferences while a tab is open may require a reload. Blocked scripts
are reported in the console without retries or fallback tracking.

## Exact Vercel activation steps (only after approval)

1. Keep the variable absent while this draft is reviewed. After the review above,
   mark ready, obtain code approval, and merge through the normal Git-linked
   workflow; do not deploy manually as part of this task.
2. Open the Vercel project serving `podcast-guest-graph.vercel.app`, then
   **Settings > Environment Variables > Add Environment Variable**. Set
   `NEXT_PUBLIC_GA4_MEASUREMENT_ID` to the verified stream's ID. Select
   **Production only**, not Preview or Development, and save. This value is
   public client configuration, not a secret.
3. Trigger the project's next normal Git-linked production build (for example,
   the next approved commit to its configured production branch). Next.js
   inlines `NEXT_PUBLIC_*` at build time: saving the setting does not activate
   an already-built deployment. Confirm the resulting deployment is assigned
   to the canonical production domain.
4. With authorized production verification, inspect browser network payloads on
   `/` with harmless query/hash test values. Verify the correct stream, canonical
   `page_location`, constant `page_title`, no referrer/query/hash/identity data in
   page metadata, and exactly one explicit `page_view` per intended view.
   Check for unwanted automatic/Enhanced Measurement events and additional tag
   destinations. Verify DNT/GPC browsers, excluded paths, and preview hosts make
   no new GA requests on a fresh page load; review GA4 Realtime/DebugView as
   appropriate. Do not use real sensitive data for this review.
5. If any prerequisite fails, remove the Production variable and produce a new
   normal Git-linked production build. Old open tabs and old deployments are
   not retroactively disabled; follow the owner's incident/consent procedure.

## Evidence and references

The focused Vitest tests use a synthetic ID and mocked browser/script insertion.
They never load Google's library or send Google traffic. They cover default-off,
malformed IDs, exact origin/environment gating, DNT/GPC, route exclusion,
sanitized configuration/events, deduplication, and script failure reporting.
Live GA4 ingestion and Admin behavior remain unverified.

- [Google: manual page views and history measurement](https://developers.google.com/analytics/devguides/collection/ga4/views)
- [Google: configuration fields and their defaults](https://developers.google.com/analytics/devguides/collection/ga4/reference/config)
- [Google: Enhanced measurement](https://support.google.com/analytics/answer/9216061)
- [Google: automatically collected events](https://support.google.com/analytics/answer/9234069)
- [Google: user-provided data collection](https://support.google.com/analytics/answer/14077171)
- [Google: IP processing and geographic/device data](https://support.google.com/analytics/answer/12017362)
