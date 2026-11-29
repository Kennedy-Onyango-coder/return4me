# Return4me — “I Lost Something” journey roadmap

**Repository:** `Kennedy-Onyango-coder/return4me`  
**Base:** `main`  
**Audit branch:** `feat/lost-something-journey-audit`  
**Audit baseline:** `430023b56f7796ab85fdd40738e8490d7c012a41`  
**Scope:** Homepage “I Lost Something” hand-off, customer authentication, lost-report wizard, API/persistence, possible matches, privacy, notifications and responsive/accessibility acceptance.

## Status

- [x] Confirm the homepage H-02 work is merged; its Lost Something action is an entry point, not the full reporting workflow.
- [x] Inspect the public route and signed-out/signed-in entry states.
- [x] Inspect the existing four-step lost-report wizard and its validation/payload.
- [x] Inspect the lost-report API's authentication, ownership, validation and rate-limit boundaries.
- [x] Inspect the shared GPS/reverse-geocoding helper and canonical Kenya county/sub-county data use.
- [x] Inspect existing lost-report tests and privacy boundaries.
- [ ] Verify email notification behaviour end-to-end (event, recipient resolution, delivery, retries and no SMS).
- [ ] Verify all mobile/tablet/desktop states in a real browser and with keyboard/screen-reader checks.
- [ ] Obtain user approval for the proposed L-02 implementation scope.
- [ ] Implement L-02 and run focused plus full CI checks.
- [ ] Independent acceptance and local Windows verification.

## L-01 — Source audit

### Existing journey (confirmed in source)

1. Homepage marketplace exposes the **I Lost Something** action and routes into the dedicated `/report-lost` public entry.
2. `ReportLostView` checks `GET /api/customer/me`. It fails closed while the session is unknown or the request fails.
3. A signed-out visitor sees an explanation that reports are private and must sign in. The existing `/account?next=...` authentication boundary returns the visitor to the reporting page.
4. A signed-in visitor is shown the existing `LostReportsSection` with `startInWizard`; there is one shared reporting form, not a duplicate form.
5. `LostReportWizard` has four steps: item name/category, identifying details, where/when, and review.
6. Successful submission calls `POST /api/lost-reports`; the section returns to the customer's own report list, refreshes it and requests possible matches.
7. Possible matches are returned by the authenticated, owner-scoped matches endpoint. The customer must still use the existing found-item detail and claim journey; a possible match is not proof of ownership.

### Strengths to preserve

- Lost reporting is customer-session authenticated; the server does not trust a client-supplied customer ID.
- Creation and reads are rate-limited/owner-scoped. A report belonging to another customer is indistinguishable from a missing report.
- Lost reports are not publicly discoverable. The public homepage does not expose lost-report rows or private descriptions.
- The server validates item name, canonical county/sub-county pairing, location text, time window, optional attributes and any supplied category.
- A missing category is valid and is stored as unclassified; an invalid or inactive supplied category is rejected.
- Document/serial numbers are hashed server-side and never returned to the customer or written as plaintext.
- The four-step wizard revalidates before submission, provides field-level errors and focus handling, and has a grouped editable review step.
- The shared location helper validates coordinates and accuracy, treats reverse-geocoded geography as advisory, and preserves manual entry when GPS/geocoding fails.
- The lost-report schema deliberately does not persist raw GPS coordinates. Keep this data-minimisation boundary unless a separately justified and approved use is established.
- Lost-report photos are optional at the server boundary; do not make them mandatory.

### Findings to address or verify

**L1 — Optional lost-item photo is not available in the customer wizard.**  
The lost-report API and database support nullable `photoUrl/photo_url`, but `LostReportWizard` has no photo field and its create payload does not include one. This is a user-facing capability gap, not a server requirement. Any implementation must use the approved private-upload pipeline (file signature/type and size validation, malware scanning, metadata stripping, private storage and owner-only preview/deletion); do not accept an arbitrary client-supplied storage URL or expose the image publicly.

**L2 — Location detection requires a second confirmation and is not applied as an immediate prefill.**  
The lost-report wizard calls `detectBrowserLocation()`, stores a suggestion, then requires the user to press “Use this location” before county/sub-county are filled. Manual selection remains available. The browser may still show its own geolocation permission prompt; the site cannot bypass browser permission controls. Review whether the desired one-tap action should apply a validated county/sub-county suggestion immediately while clearly allowing manual correction. Do not treat GPS as proof of an administrative boundary.

**L3 — The lost-report location field asks for an “Exact place”.**  
The server requires `locationArea` and stores it as free text; the current form wording may encourage a home address or overly precise personal location. Improve the customer guidance to request an area/neighbourhood and a useful public landmark, and explicitly tell people not to enter a home/unit number or another sensitive address. Keep the required server contract unless a separately approved API/schema change is made.

**L4 — Unclassified reports cannot produce possible matches yet.**  
The category is optional and the wizard says an unknown category can be classified later. The matches endpoint intentionally returns no candidates for an unclassified report. Make this consequence clear in the form/review/success state, and verify that the Admin classification workflow is operational; do not imply that matching has started when the report remains unclassified.

**L5 — No draft recovery is evident in the wizard.**  
The form state is held in React component state. A refresh, tab close or navigation away before submission loses entered details. Assess a safe, privacy-conscious draft recovery approach. Do not persist document/serial numbers, precise location or other sensitive fields in browser storage.

**L6 — Email notification path needs an end-to-end audit.**  
The lost-report creation handler persists the report and returns a minimal acknowledgement. The route itself does not dispatch a lost-report email. Trace the full notification event/producers and confirm whether a customer receives an email after submission or when possible matches become available. The product requirement is email-only: no SMS fallback, SMS provider call, or misleading “message sent” state. If no suitable email event exists, propose it as a separately tested implementation item.

**L7 — Submission feedback needs full journey verification.**  
The section refreshes the private report list and fetches matches after creation. Verify that the new report/reference is clearly acknowledged, that errors preserve the customer's entered data, and that a failed match lookup is distinguishable from a failed report creation.

### Explicit non-goals and safety boundaries

- Do not publish lost reports or add an anonymous lost-report listing/search endpoint.
- Do not expose reporter identity, contact details, document hashes/numbers, private descriptions, GPS coordinates or private photos to finders or the public.
- Do not add SMS notifications.
- Do not create a parallel report form or bypass the existing customer authentication boundary.
- Do not promise recovery or treat a candidate as proof of ownership.
- Do not change claim, payment, payout, agent-custody or production behaviour as part of this journey work.
- Preserve the official Return4me logo, existing brand assets and established visual system.

## Proposed L-02 implementation sequence (approval required)

1. **L-02A — Entry/authentication and journey continuity:** polish the signed-out explanation and return path; test refresh, expired session, back/cancel and sign-in completion.
2. **L-02B — Item details and optional photo:** improve field guidance and add an optional photo only through the secure private upload pipeline.
3. **L-02C — Location and time:** improve one-tap location prefill with explicit manual override; make area/neighbourhood guidance privacy-safe; preserve canonical county/sub-county validation and local-time correctness.
4. **L-02D — Review, submission and recovery:** improve review clarity, preserve entered values on recoverable errors, add safe draft recovery if approved, and make unclassified-report consequences clear.
5. **L-02E — Email-only notifications:** complete the notification trace, add only the missing email events with idempotency/retry and recipient-isolation tests, and prove there is no SMS dispatch.
6. **L-02F — Acceptance:** focused tests, full Vitest, TypeScript lint, production build, browser keyboard/focus and responsive audits, then independent manual review.

Related source and test surfaces include:
- `src/components/ReportLostView.tsx`
- `src/components/customer/LostReportsSection.tsx`
- `src/components/customer/LostReportWizard.tsx`
- `src/services/lostReportsApi.ts`
- `src/services/browserLocation.ts`
- `src/routes/lostReports.ts`
- `src/config/kenyaCounties.ts` and `src/config/kenyaAdministrativeUnits.ts`
- `src/__tests__/lostReportRoutes.test.ts`
- `src/__tests__/lostReportWizardUx04.test.ts`
- `src/components/customer/__tests__/lostReportUxBoundary.test.ts`
- `src/services/__tests__/browserLocation.test.ts`

## Acceptance evidence

At L-01 audit creation, no application source, database schema, migration, notification behaviour or production setting has been changed. This is an audit record only. No tests or CI run are claimed for this documentation-only commit. L-02 implementation, test results, CI run IDs, merge and local verification will be recorded here as they occur.


## L-02 — integrated implementation progress

**Implementation branch:** `feat/lost-something-journey-audit`  
**Current head:** `dc053f05094f306b3d630a209171c595aa4648fd`  
**Pull request:** [#26](https://github.com/Kennedy-Onyango-coder/return4me/pull/26) (draft; not merged)  
**CI:** [Run #403](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46290699701) — in progress at the time of this update.

### Implemented in source

- [x] One-tap location action applies validated county and sub-county suggestions after the browser returns a result.
- [x] County/sub-county remain editable; a conflicting manually selected county is preserved.
- [x] GPS coordinates are not included in the lost-report payload or browser draft.
- [x] Replace the customer-facing “Exact place” field with “Area or neighbourhood”; the guidance explicitly discourages home, apartment and unit addresses.
- [x] Four-hour sessionStorage draft recovery for a strict allow-list: item name, category, brand, model, colour, material, county and sub-county.
- [x] Private notes, distinctive marks, document/serial numbers, exact location, landmark and time window are excluded from browser storage.
- [x] Unclassified-report consequences are explained in the category hint, review step and submission confirmation.
- [x] Add `LOST_REPORT_SUBMITTED` as an email-only transactional event, resolved to the authenticated account's verified email and keyed idempotently by report reference.
- [x] Email delivery failure does not reverse or fail report creation; no SMS producer is introduced.
- [x] Add focused wizard, email-template and notification-policy/delivery tests.

### Explicitly blocked / not implemented

- [ ] **Optional lost-report photo upload, private preview and deletion.** Existing storage supports S3-compatible uploads, but the repository does not currently provide an integrated malware scanner or a complete owner-only private-photo lifecycle for lost reports. A raw client URL, public upload key or unscanned file would weaken the existing privacy model. Do not enable the photo control until a malware scanner is configured, metadata stripping is implemented and verified, uploads use private object keys, previews are owner-authorized and expiring, and owner deletion is supported with orphan cleanup.
- [ ] End-to-end browser testing of the one-tap GPS action on HTTPS with permission granted, denied and unavailable.
- [ ] Verify Resend delivery using a verified test account in a controlled environment; CI uses capture adapters and must not send real mail.
- [ ] Full CI result and any fixes.
- [ ] Local Windows verification and real-device responsive/accessibility review.
- [ ] Independent acceptance and merge approval.

### Verification boundary

The GitHub CI run above is still in progress. Focused test source has been added, but no passing test/build result is claimed yet. No local Windows test has been run by the user. No production environment, storage bucket, email provider or other external service was changed or called by this implementation.


---

## L-02 — final implementation and merge record (2026-11-29)

**Status:** Source implementation merged to `main`; independent/manual acceptance remains pending.  
**Implementation PR:** [#26](https://github.com/Kennedy-Onyango-coder/return4me/pull/26) — merged by squash.  
**Implementation head tested:** `f99f03c3315b08f64740040b1a8f66cee263e472`  
**Merge commit on main:** `7af171f015be9ddd3eace28c50357b2e53ad115c`  
**CI:** [Run #420](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46291629299) — completed successfully against the exact PR head.

### Acceptance evidence — CI run #420

- [x] Dependency installation from lockfile completed.
- [x] TypeScript check (`npm run lint`) passed.
- [x] Vitest: **371 test files passed; 6,800 tests passed; 10 skipped; 0 failed**.
- [x] Frontend and server production build passed.
- [x] Headless Chromium keyboard/focus acceptance passed.
- [x] Responsive and route acceptance passed.
- [x] Browser audit evidence uploaded by workflow.
- [x] Secret guard passed.
- [x] PR #26 marked ready for review and merged into `main` only after CI success.

### Delivered scope

- [x] One-tap browser location action applies validated county/sub-county suggestions immediately; users can still edit or manually select the values.
- [x] Privacy-safe “Area or neighbourhood” wording and guidance against home/apartment/unit addresses.
- [x] Four-hour tab-scoped draft recovery with an explicit allow-list of basic item fields; sensitive details, exact location and GPS are excluded.
- [x] Clear explanation of unclassified-report limitations in the reporting and confirmation flow.
- [x] Idempotent email-only lost-report submission confirmation to the authenticated account's verified email; no SMS producer; email failure does not undo report creation.
- [x] Focused wizard, email template and notification tests.

### Remaining risks / pending work

- [ ] **Draft account isolation hardening:** current recovery is tab-scoped and TTL-limited, but it is not yet bound to an authenticated customer identity. Clear the draft on logout/account switch or scope it to the authenticated account before treating recovery as fully accepted.
- [ ] **Optional lost-report photos remain disabled.** No integrated malware scanner or complete owner-authorized private preview/deletion lifecycle is configured. Do not enable photo uploads until scanning, metadata stripping, private object storage, expiring owner-authorized preview and deletion/orphan cleanup are implemented and tested.
- [ ] Real Resend delivery verification with a controlled verified test account; CI uses capture adapters and does not establish live provider delivery.
- [ ] Local Windows pull/test/build verification by the user.
- [ ] Real-device GPS permission, denied/unavailable, responsive and accessibility acceptance.
- [ ] Independent product/security acceptance.

### Release boundary

This was a GitHub source merge only. No Render service, Backblaze bucket, email provider, database production migration or production deployment was changed or verified. A passing CI run is not independent acceptance and does not establish production readiness.


---

## L-03 — lost-report account isolation and receipt-email recovery

**Branch:** `fix/lost-report-draft-isolation-email-retry`  
**Base at start:** `main` at `f3b4747f79567500d3407ea7782d28a667b2abfb`  
**Status:** Implementation committed to the feature branch; CI and review pending.

### Implemented

- [x] Replace the shared unscoped draft key with a customer-scoped sessionStorage key derived only from the authenticated `GET /api/customer/me` response.
- [x] Do not read or migrate the legacy unscoped draft key; remove it when the authenticated account is resolved.
- [x] Do not persist until an authenticated customer id is confirmed. The live form remains usable if browser storage or the identity lookup is unavailable.
- [x] Re-check the authenticated identity when the tab regains focus. If the account changes, clear the previous account's draft before loading the new account's draft.
- [x] Dispatch a customer-session-ended browser event on explicit logout so the open wizard clears its scoped draft immediately.
- [x] Upgrade `LOST_REPORT_SUBMITTED` to reconstructable under N9. The retry resolver reloads the report by its reference, then resolves the report owner's current verified email from the customer record.
- [x] Keep the retry email restricted to item name and report reference; no location, landmark, private description, document hash, contact details or GPS are reconstructed.
- [x] Fail closed when the report/customer is missing, the account is inactive, or the email is absent/unverified.
- [x] Add focused tests for the new retry registry entry and safe message reconstruction.

### Verification and remaining work

- [ ] GitHub Actions for this branch — pending.
- [ ] Verify account-scoped draft restore, logout cleanup and cross-account switching in a real browser.
- [ ] Verify actual Resend acceptance using a controlled verified test account; CI uses capture providers only.
- [ ] Local Windows verification and real-device acceptance.
- [ ] Optional lost-report photos remain disabled until scanning, metadata stripping, private storage and owner-authorized preview/deletion are complete.

### Safety boundary

No SMS event or producer is introduced. No production service, database migration, Backblaze bucket, email provider or deployment is changed. CI success will establish automated checks only, not live email delivery or independent production acceptance.


### L-03 CI correction log

- [x] CI run [#426](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46294406587) reached the full suite: **370 files passed, 1 failed; 6,800 tests passed, 10 skipped**. Typecheck passed. The sole failure was an existing architecture guard requiring the wizard component itself not to call `fetch()`.
- [x] Corrected the architecture boundary by moving `GET /api/customer/me` into the React-free `src/services/customerSessionApi.ts` helper; the wizard now consumes only `getAuthenticatedCustomerId()`.
- [x] Added unit coverage for valid identity, unauthenticated response, malformed response and network failure.
- [x] Added a stale-request sequence guard so overlapping focus/initial identity checks cannot let an older response overwrite the latest session identity.
- [x] Updated the database method documentation to reflect its trusted notification-retry consumer; customer-facing routes remain owner-scoped.
- [ ] Rerun full CI against the latest PR head; no passing result is claimed yet.
