# My Lost Auto Value | Measurement and consent

## Preview
The existing public GitHub Pages site is a sample-only preview. The privacy banner and settings are functional, but `data-preview="true"` prevents every vendor script from loading. The preview's noindex directive, strict content security policy (connect-src 'none'; form-action 'none'), and sample-only form are unchanged. Consent choices are saved in a separate preview-only browser storage key for 180 days. No sample events are submitted as referrals.

## Production implementation checklist (Adam / DV Optics)
1. Deploy the real secure referral flow and an approved privacy notice; verify consent text against actual processing.
2. Carry over consent.css, consent.js, banner and dialog markup and the footer settings control. Do not copy the preview's sample code or disable its protections in the preview branch.
3. Configure the production script element with `data-preview="false" data-gtm-id="GTM-NRNFRDVF"`. The website must not load any session recording or heatmap service. Microsoft Clarity is excluded from the measurement plan.
4. Align the production Content Security Policy with the exact Google tag endpoints and server-side claim API required. Do not use a wildcard or enable unsafe-inline merely to make a tag work. Do not add the standard unconditional GTM script or noscript iframe, since the custom loader must block Google requests until opt-in.
5. In GTM, configure one Google tag for the dedicated GA4 web measurement ID. Keep ad storage, ad user data and ad personalization denied. Use basic consent mode; configure analytics_storage as required consent for any analytics tags. Do not install separate unconditional Google tags or any session recording tags.
6. Disable GA4 enhanced form interactions, site search and any automatic events that could capture user-entered data. Keep user-provided data collection and advertising features off. Set page_location to a sanitized canonical URL with no query parameters or fragments; report referrer origins only. Do not expose claim values, email, phone, names, accident details, verification codes, identifiers, token values, or API payloads to analytics or dataLayer.
7. Wire the exact event names in the event contract below into the real production form callbacks. The GTM event tag and trigger are saved in the draft workspace, and `generate_lead` is marked as a GA4 key event. Do not publish the container or enable production tracking until the end-to-end checks pass.
8. Verify fresh visit and rejection generate no Google analytics requests/cookies; accept loads only opted-in Google tags; analytics preferences persist; withdrawing analytics prevents further loading; claim flow works with all optional tracking disabled. Check desktop/mobile and Tag Assistant / GA4 DebugView with non-personal test data. Validate URL sanitization and event payloads before launch. No claim records need to be created to test consent.
9. Search Console ownership was verified via DNS. Ricardo reports that the GA4 link is created. Keep the TXT record in place. Confirm account-level Administrator access for the company's designated Google accounts before handing off ownership.

## Production event contract

GTM container: `GTM-NRNFRDVF`; Google Analytics web stream: `G-5C3T53WVLR`. The draft tag `GA4 | Eligibility funnel | Consent required` uses the built-in Event variable and a custom-event trigger named `CE | Approved eligibility milestones | Production host`. The trigger accepts only the six exact names below and requires the hostname `mylostautovalue.com`. The tag requires `analytics_storage` consent and sets `page_location` to the query-free canonical homepage. No form data parameters or user properties are mapped. `generate_lead` is a GA4 key event, with no default monetary value.

| Event | Emit only when |
|---|---|
| `eligibility_start` | The visitor actively begins the real intake journey (once per intake). |
| `eligibility_step_1` | The accident step passes validation and proceeds. |
| `eligibility_step_2` | The vehicle step passes validation and proceeds. |
| `eligibility_step_3` | The contact and permissions step passes validation and proceeds. |
| `email_verified` | The server confirms successful email verification. |
| `generate_lead` | The server confirms a new successful DV Optics production referral. |

Use fixed names for the three completed steps rather than sending a user-controlled step parameter. The production-only consent manager must expose a small helper that checks the current in-memory consent state, preview mode, and GTM load state before pushing the fixed event name. For example, within the existing consent.js closure after the state declarations:

```js
const approvedMilestones = new Set([
  'eligibility_start', 'eligibility_step_1', 'eligibility_step_2',
  'eligibility_step_3', 'email_verified', 'generate_lead'
]);
window.mlavTrackMilestone = (name) => {
  if (preview || !chosen?.analytics || !gtmLoaded ||
      location.hostname !== 'mylostautovalue.com' ||
      !approvedMilestones.has(name)) return;
  window.dataLayer.push({ event: name });
};
```

This is an integration example, not a deployed production callback. Call it only from validated production milestones. Deduplicate repeat/back-navigation milestones per intake and use the backend's new-referral success/idempotency result to ensure `generate_lead` cannot fire on retries or duplicate responses. Do not send events for failed or sample submissions, do not emit prior activities after later consent, and do not store or send a claim ID solely for deduplication. Never push request or response data into dataLayer. Keep the form working even when telemetry is disabled. The preview remains noindex and has no Google tags loaded.

Before publication, verify that the Google tag and event tag send no query string, full referrer path, claim values, verification codes, or other client-provided details. Complete referrer-origin sanitization as needed; inspect outbound payloads using synthetic non-personal test events in an isolated QA stream, not the production reporting stream. Test rejection, acceptance, withdrawal, one-time referral success, errors, and duplicate responses. Publish GTM and remove production noindex only after the secure production deployment and launch approval; never remove noindex on the sample preview.

Reference: https://developers.google.com/tag-platform/security/concepts/consent-mode
