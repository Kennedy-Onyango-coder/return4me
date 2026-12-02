# Found-item reporting journey — audit and improvement roadmap

**Scope:** The complete public “I Found Something” journey, including photo capture/upload, optional classification, document OCR, item details, county/sub-county and exact location, optional device location for agent matching, mandatory finder phone/email contact, private tracking link, review, submission, server persistence, agent assignment and confirmation.

**Baseline:** `main` at `a33f266f393d4dac822fc5ba5a2922e547bcdc8a` (2026-11-29; FJ-01 merged in PR #22). Work branch: `audit/found-item-journey-ocr-ux`.

## Product and engineering standards

- Plain, professional Return4me interface; no AI-themed visual treatments, generated-looking copy, decorative gradients or chat-like UI.
- English-only customer experience.
- Keep found-item photographs mandatory; category optional; item name required; county, valid sub-county, exact found place and finder Kenyan M-Pesa phone and email required; no Finder account or registration is offered.
- Camera/GPS permissions are requested only after the Finder's explicit action.
- Device coordinates support agent matching only; they do not replace the user-selected found location.
- OCR is an assistive suggestion, never identity/authenticity/ownership verification. Never invent a name, number or category when OCR is unavailable or uncertain.
- Do not transmit ordinary-item photos for document OCR. Preserve privacy-safe hashing/masking, private photo storage, category sensitivity, active-agent eligibility, manual reassignment, rate limits, and server-side validation.
- Preserve one deliberate report submission path and protect against duplicate requests.

## Audit findings at baseline

- The flow already has five guided stages and stage-level validation, review/edit affordances, a dedicated camera surface, GPS confirmation and one report POST.
- OCR fallback returned `documentType: 'national-id'` when no provider was available. This could create a false category suggestion despite no extraction.
- OCR provider responses were not normalized against an allowed category set or bounded confidence range.
- Every selected photo triggered OCR before the Finder's category choice could suppress document extraction.
- Upload used `image/*` and `FileReader.onloadend` without file-size/type, read-error or interrupted-read handling.
- The OCR endpoint's missing-photo error was Swahili in an English-only product.
- GitHub CI for the preceding footer merge was still running when this audit began; it is tracked separately and must not be conflated with this work.

## Batch FJ-01 — OCR correctness and photo intake safeguards

**Status:** Implemented on the work branch; verification pending.

### FJ-02A — Finder contact policy correction

- Removed all account-creation controls, account terms and registration payload fields from the Finder journey.
- Made M-Pesa phone and email mandatory in the five-stage UI and review.
- Added client and server validation for Kenyan mobile format and email format; server normalizes the phone to E.164 and email to lowercase before persistence.
- Report creation remains one operation; there is no account-creation side effect to fail after saving the item.
- FJ-02B private tracking is merged in PR #29 (merge commit `d1821c073c8c2476b157255563a7e4ab9a56dcd6`). Exact-head PR CI run #442 passed; the post-merge `main` CI run #443 is being tracked separately. Independent browser review and non-production email delivery remain acceptance gates.

- OCR fallback now reports unavailable with null extracted fields rather than inventing a national-ID classification.
- Provider output is normalized: only known document/item types are accepted, text is trimmed and bounded, confidence is clamped to 0–1, and malformed/empty provider output is treated as unavailable.
- OCR is skipped for categories explicitly marked non-sensitive; changing to a non-sensitive category aborts the browser request and clears document extraction fields.
- Photo upload is restricted to JPEG/PNG/WEBP, capped at 12 MB (below the 20 MB JSON request limit), resets the input so the same file can be reselected, and reports read/type/size failures.
- OCR abort controllers are cleaned up on replacement and unmount.
- OCR endpoint missing-photo error is now English.

**Verification evidence:** Pending GitHub Actions. Provider connectivity and OCR accuracy on representative real documents cannot be established by unit tests alone; they require configured provider secrets and controlled sample-image testing.

## Product decision confirmed by owner

- Finder reporting is account-free. Do not ask the Finder to register, set a password, accept account terms or activate an account.
- A Kenyan M-Pesa phone number and email address are both mandatory. The phone supports reward/payment contact only; all report confirmations, progress updates and notifications are delivered by email. Return4me sends no SMS notifications.
- Issue a private tracking link after a successful report and make it available to the Finder and their email. Use an opaque, high-entropy bearer token stored only as a hash, with expiry/revocation and rate-limited status reads. Never use the public item ID as the secret. The tracking view must be Finder-safe and must not expose claimant identity/contact, Finder PII, sensitive OCR or internal admin notes.

## Batch FJ-02B — Private Finder tracking

**Status:** Merged in PR #29; exact-head CI passed (run #442). Independent browser review and configured non-production email delivery remain pending.

- Generates an opaque 256-bit base64url bearer token. Only its SHA-256 digest is stored; the digest has a partial unique index. The raw token is not persisted or logged.
- Sets a 90-day expiry and supports revocation. The public drop-off code remains an identifier and is never accepted as an authorization credential.
- Delivers the private link to the required Finder email through the email-only `FINDER_REPORT_TRACKING_LINK` notification event. It is marked non-retryable because the secret cannot be reconstructed from the stored digest. A mail failure does not undo a saved report; the success screen displays the private link immediately and accurately explains that email delivery is being attempted asynchronously.
- Uses `/found/track#<token>`: the credential is in the URL fragment, not the path or query. The client reads it into a ref and sends it only in an Authorization bearer header; it is not placed in route state or browser storage. The page is noindex and token-bearing for canonical-route handling.
- Adds a rate-limited read-only progress endpoint and a rate-limited revoke endpoint. Responses are private/no-store and set a no-referrer policy. The strict allow-list timeline includes report received, agent assigned, handover, owner claim and resolution; it excludes Finder/claimant contacts, agent identity, exact location, photos, OCR, security answers and internal notes.
- Adds token, email-template, notification-policy, HTTP boundary, rate-limit, expiry/revocation, route/noindex and client credential-handling regression tests.

**Acceptance evidence:** PR #29 exact-head GitHub Actions run #442 passed. Post-merge `main` workflow #443 is being tracked. No production database migration, live provider delivery or deployment is claimed or authorised. Independent browser review remains a separate acceptance gate.

## Batch FJ-02C — Camera and location interaction hardening

**Status:** Implementation in progress on `feat/finder-journey-accessibility-fj02c`.

- The camera is a true keyboard-operable modal: focus moves into it on open, Tab/Shift+Tab remain inside, Escape closes it, and focus returns to the exact opener after close. Existing camera stream teardown remains the close/unmount path.
- The GPS action now clears its loading state in a `finally` path and reports a safe manual-entry fallback if the browser location API throws, rather than leaving the control stuck loading.
- Corrected stale Finder journey comments that described email as optional; the shipped form and validation require both phone and email.
- Remaining audit gates: review the duplicate item-name/title inputs and category-sensitive description rules; verify all five stages, photo upload failure paths, county/sub-county dependency, review/edit flow, narrow-screen layout and screen-reader announcements in browser automation. Do not change required business fields or tracking-token boundaries without evidence and regression coverage.

**Acceptance evidence:** Pending GitHub Actions on the exact PR head and independent browser review. No production side effects or deployment.

## Next batches

- **FJ-02C — Form and interaction audit:** inspect all five stages, camera lifecycle, validation, GPS, county/sub-county dependency, mandatory phone/email contact, review/edit, keyboard/screen-reader and narrow-screen behaviour. Remove any remaining Finder account-creation prompts. Keep the Finder journey anonymous and account-free; do not alter the FJ-02B tracking-token boundary.
- **FJ-03 — End-to-end server and persistence audit:** exercise OCR and report routes, validation ordering, rate limiting, emergency pause, category sensitivity, photo signature validation, upload/storage failure handling, persistence, agent assignment/manual queue, notifications and response contracts. No real money movement or production side effects.
- **FJ-04 — Regression and browser coverage:** add deterministic tests for file intake, OCR normalization/unavailable/fallback paths, category-sensitive scan gating, duplicate submissions, and real browser journey where the repository harness permits.
- **Acceptance:** GitHub CI green on the exact PR head; independent visual review on mobile/tablet/desktop and light/dark; configured OCR smoke test with approved non-production sample images. Production release is not authorised by this roadmap.


## Combined Finder location, dispatch, category and notification batch (in progress)

- Finder GPS action is labelled **Use my current location**. After the browser supplies a valid location and reverse-geocoding returns a candidate, county and sub-county are applied immediately; both selectors remain manually editable. Exact found-place text is not overwritten because the device may be elsewhere than the place where the item was found. Browser-native location permission remains controlled by the browser/operating system.
- Agent dispatch continues to require eligible, verified operational Agents and validated coordinates. When `GOOGLE_ROUTES_API_KEY` is configured, a bounded shortlist of nearby eligible hubs is ranked by Google Routes driving distance; any incomplete/failed route set falls back to the full deterministic Haversine ranking. County/sub-county remain eligibility filters, not a substitute for GPS.
- Photograph classification is a separate optional, classification-only Gemini call. It can suggest only an existing active category; low-confidence or unavailable results do not block the report. Sensitive-document OCR remains a separate path.
- A Finder may enter an unlisted category name. It is stored as a deduplicated pending proposal, never inserted into the live category table. Admin/Owner review is audited and one-way. Approval opens the existing category form so the fee split, sensitivity and review policy are explicitly configured before the category becomes selectable; rejection requires a reason.
- SMS delivery is disabled at the gateway and notification boundary. All new notifications must use email; historical SMS event definitions remain only for old-row interpretation.

**Acceptance remains pending** until the integrated CI, migration checks, Finder/browser acceptance and the new proposal/classification/routing/email regression tests pass. Road routing additionally requires the server-side Google Routes key to be configured to use real road distance; without it, Haversine fallback is deliberate and disclosed.


## Smart Finder reporting — FD-01 to FD-06 (approved 2026-12-02)

**Work branch:** `feat/finder-smart-item-reporting`  
**Base:** `main` at `ee36bbbc90e34fe6b5020bab1f91983f46a931a7`  
**Status:** Implementation in progress on the draft PR. No merge, production migration or deployment authorised.

### Owner-approved product decisions

- Every uploaded found-item photo receives a category proposal from the existing active-category allow-list.
- Document OCR is separate from general classification and runs only when the Finder explicitly selects a sensitive-document category or the classifier proposes one marked sensitive.
- Names and document/reference numbers are editable, require explicit Finder review when extracted, and are never treated as proof of identity, authenticity or ownership.
- Category proposals are suggestions only. The Finder can select/correct the item type; the assigned Agent remains responsible for final physical verification and operational category confirmation.
- Document, academic-record and electronic-item forms show relevant fields rather than one generic set of questions.
- The Finder must never see AI terminology, AI badges, robot/chatbot imagery, generated-looking visual treatments or AI-branded notifications. Use existing Return4me components, typography, colour and plain-language status text only.
- Recognition/OCR failure must not block manual reporting.
- Sensitive personal identifiers must not appear in public listings, email notifications, analytics or logs. A Finder-confirmed document number may be sent transiently to the report API for the existing HMAC-SHA256 matching path; only the digest is persisted, never the plaintext.

### Audit findings

- The OCR service and `POST /api/items/analyze` route already exist, with Gemini/Groq provider fallback, image signature checks and bounded extraction output.
- The Finder previously copied extracted name/number into component state but did not render editable inputs for those values or require explicit review.
- The Finder previously did not call the existing `POST /api/items/suggest-category` endpoint immediately after photo selection. The report endpoint already performed a category suggestion during submission and stored `suggested_category_id` plus confidence; this is retained as a server-side fallback.
- The existing item schema has suggestion fields but no structured general-purpose item-attributes field. This must be added with an idempotent migration and integrated into persistence and operational views before category-specific attributes can be considered complete.
- Live provider credentials/connectivity and extraction accuracy remain unverified; source inspection and unit tests cannot establish production provider health.

### Combined group 1 — FD-01, FD-02 and FD-03

**Status:** Source changes implemented; combined exact-head CI passed at `4a008e2e0613fd4cfe1d3770fdc9637e1bca1a89` (run `46879194502`).

- [x] Finder calls the allow-listed category suggestion endpoint after photo selection for every item.
- [x] Category suggestion is non-blocking and guarded against stale responses when photos are replaced or removed.
- [x] Added an editable item-type selector so the Finder can correct the proposed category.
- [x] Sensitive-document OCR is triggered separately for an explicitly selected or suggested sensitive category; ordinary categories do not invoke the document OCR endpoint.
- [x] Added editable name-on-document and document/reference-number fields, plus an explicit review checkbox when extracted values are present.
- [x] Added conditional academic-document and electronics attributes to the Identify stage.
- [x] Updated source-level tests for the revised Finder experience.
- [x] Structured item-attribute persistence, active-category validation and Agent/Admin operational presentation are implemented in group 2; raw document identifiers remain transient and are not persisted.
- [ ] Verify all existing Finder form contracts, full TypeScript/test/build workflow and browser acceptance: pending.
- [ ] Controlled non-production OCR provider smoke tests using approved sample documents: pending.

### Combined group 2 — FD-04, FD-05 and FD-06

**Status:** Source implementation complete; exact-head CI passed. Independent acceptance, disposable PostgreSQL migration verification and live provider checks remain pending.

- [x] Attempt allow-listed category detection immediately after every photo selection and again at report submission as a server-side fallback; low-confidence/unavailable results never block manual reporting.
- [x] Store the model's category proposal separately from the Finder's explicitly selected/corrected category. Validate the Finder's selection against active categories on the server; the Agent remains the final physical verifier.
- [x] Centralise academic-record and electronics field profiles by canonical category ID rather than matching display-name text in JSX.
- [x] Add idempotent JSONB persistence for a strict non-sensitive item-attribute allow-list, with trimming, length bounds and issue-year validation.
- [x] Keep extracted holder names transient. Submit a document number only after explicit Finder confirmation and persist only its HMAC-SHA256 digest in `document_number_hash`; never persist plaintext.
- [x] Show saved non-sensitive item attributes and category provenance in the assigned Agent workflow and Admin item review surface.
- [x] Add unit/source-contract coverage for attribute validation, category profiles, persistence boundaries and neutral UI wording.
- [x] Combined exact-head CI passed: TypeScript/lint, all tests, build, keyboard/focus browser checks, responsive/route browser checks, browser evidence upload and secret scan.
- [ ] Inspect the additive migration on a disposable PostgreSQL database and perform independent manual browser/accessibility review.
- [ ] Run OCR/classification provider smoke tests only in non-production with approved synthetic/sample documents; live provider credentials/connectivity remain unverified.

### Acceptance and release gates

- [x] Exact-head CI green at `4a008e2e0613fd4cfe1d3770fdc9637e1bca1a89` (run `46879194502`): lint/typecheck, 400 test files, 6,979 passed / 10 skipped, production build, browser keyboard/focus and responsive/route acceptance, evidence upload and secret scan.
- [ ] Disposable PostgreSQL migration execution and manual provider smoke tests remain pending.
- Manual visual review confirms the existing Return4me brand and no AI-styled UI or notifications.
- No category proposal silently becomes an authoritative verified category.
- No raw document identifier is publicly exposed or persisted; confirmed document numbers are stored only as the existing HMAC-SHA256 digest.
- Provider failure, malformed image, low confidence, timeout and manual correction all preserve the ability to report.
- Source implementation, independent acceptance and production readiness must be recorded separately. Production deployment remains unauthorised.


### Latest group 2 implementation evidence (2026-12-02)

- Branch head before final CI: `b04079f751587b742858e804799c27804a455345` (subsequent CI/test commits may advance it).
- Added `items.item_attributes` JSONB with an additive `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` migration and a strict server-side normalizer.
- Added `finder_selected_category_id` separately from `suggested_category_id`; inactive or unknown Finder selections are rejected before photo upload or item creation.
- Added canonical academic/electronics category profiles; item attributes are presented in the Agent queue/verification panel and Admin item review.
- Extracted holder names remain transient; confirmed document numbers are HMAC-SHA256 hashed and only the digest is persisted. The report route continues writing NULL to legacy plaintext OCR columns.
- Exact-head CI for the combined work is pending. No production migration, deployment, provider smoke test or live data action was performed.


### Document identifier handling clarification

- A Finder-confirmed document number is sent to the report API only after the explicit review checkbox is checked. The server validates length/control characters and document-category context, applies the existing `hashDocument()` HMAC-SHA256 function, and persists only `document_number_hash`.
- Raw document numbers are never written to `ocr_extracted_number`, `document_name_fuzzy`, audit logs, emails, analytics or public DTOs. Extracted holder names remain in the Finder's transient review state and are not submitted.


### Exact-head CI acceptance evidence (2026-12-02)

- **Passed commit:** `4a008e2e0613fd4cfe1d3770fdc9637e1bca1a89`
- **Workflow:** [CI run 46879194502](https://github.com/Kennedy-Onyango-coder/return4me/actions/runs/46879194502)
- Dependency installation and TypeScript/lint: PASS.
- Tests: **400/400 files passed; 6,979 passed, 10 skipped**.
- Frontend/server production build: PASS.
- Headless browser keyboard/focus acceptance: PASS.
- Responsive and route acceptance with synthetic API data: PASS.
- Browser evidence upload and committed-secret guard: PASS.
- The workflow uses synthetic data; it does not establish live Gemini/Groq credentials, OCR accuracy, or production provider availability. No production DB migration or deployment was performed.
- PR #54 remains draft. Merge and production release are not authorised by this task.


## Consolidated Smart Finder repair batch — FD-01R to FD-06R

**Status:** The FD-01R–FD-06R repair batch in PR #55 was merged to `main` at `bf1d68a7bbaf3a47389672eec7b2f60ce1e739c1`. The follow-on end-to-end closure is being implemented on `feat/finder-agent-admin-social-e2e` as one integrated batch; acceptance gates remain separate from source completion.

### Repair scope

- **FD-01R OCR service:** complete provider configuration audit, Gemini primary/Groq fallback, bounded provider timeouts, response validation, MIME contract alignment and deterministic provider/failure tests; perform controlled non-production sample-image checks.
- **FD-02R document review:** editable document type, holder name and reference number; explicit review/confirmation for all extracted document details.
- **FD-03R dynamic forms:** validate the form-profile resolver against the complete active category catalogue, including newly-added and unknown categories.
- **FD-04R classification:** active-category allow-list, provider fallback, explicit confidence thresholds and manual fallback for low-confidence/unavailable results.
- **FD-05R privacy/persistence:** require a resolved sensitive-document category before accepting a confirmed document number; exclude unique device serial numbers unless separately approved; verify persistence and Agent/Admin-only access.
- **FD-06R acceptance:** disposable PostgreSQL migration tests, security/regression tests, accessibility checks and real-browser acceptance.

### Initial repairs in this batch

- [x] Added a bounded timeout setting to Gemini requests and Groq fetch requests; default 20 seconds, clamped to 5–60 seconds.
- [x] Added Groq fallback for image category classification using the same active-category allow-list and confidence normalizer.
- [x] Corrected OCR route image-format wording to match actual JPEG/PNG/WEBP signature support; HEIC is not accepted by this endpoint.
- [x] Made document-number hashing fail closed when no validated sensitive-document category is resolved.
- [x] Added an editable document-type field to the Finder's transient review interface.
- [x] Removed unique serial-number values from the persisted item-attribute allow-list and Finder payload/UI.
- [ ] Validate all active category IDs and dynamic forms; add catalogue-driven tests.
- [ ] Complete document-type/category correction mapping and review-state coverage.
- [ ] Verify Agent/Admin-only attribute exposure and public DTO exclusion with route-level tests.
- [ ] Run exact-head CI, disposable PostgreSQL migration tests, independent browser/accessibility review and controlled provider smoke tests.

### Acceptance and release status

- Prior exact-head CI: PR #54 head `65ecc0ab6e02dd44795ba4c746f93fe9f5e069a7`, run `46881379100`, all job steps passed.
- Source implementation and independent acceptance remain separate. No production migration, deployment, live user-data action or payment action is authorised.
- Preserve the original Return4me logo, colours, typography and existing components. No AI labels, badges, robot imagery, AI-styled surfaces or AI-branded notifications.


## Finder → Agent → Admin → Claimant → Social publication trace (follow-on batch)

### Data and permission flow

1. **Finder report**
   - Finder's editable document type is submitted only after explicit review and persisted as `reported_document_type`; it is labelled unverified.
   - Finder holder name remains in the Finder session. Confirmed document numbers are HMAC-SHA-256 hashed; new report writes do not persist the plaintext number or OCR name.
   - Finder-selected category and photo-suggested category remain separate fields. Suggestion confidence is retained for internal Agent/Admin review.
   - Non-sensitive item attributes use the allow-list; serial numbers, IMEI and document identifiers are excluded.

2. **Agent queue and physical verification**
   - Agent queue responses now use an explicit allow-list projection rather than spreading database rows. Finder contacts, raw OCR identity, document hashes, tracking tokens, GPS and financial fields are not sent to the Agent browser.
   - Agent sees the item name, unverified document type, Finder category, photo suggestion, confidence and safe item attributes.
   - Agent identity fields start blank and must be read from the physical document. The verification service stores the Agent-verified document number as the same HMAC, stores only pre-masked non-reversible public clues, clears legacy OCR plaintext on successful verification, and records identity-change audit values as HMACs.
   - Agent-verified category remains distinct from the Finder-selected and photo-suggested categories.

3. **Admin review**
   - Admin item DTO now includes item name, reported document type, category provenance, confidence, safe item attributes and a boolean indicating whether an identifier hash exists. It does not expose raw Finder OCR identity, document hashes or full document numbers.
   - Admin manual-review document number/name fields are optional and transient; server persists only the HMAC and masked name clue. A manual review cannot silently overwrite an Agent-verified category.
   - Admin/Owner category proposal workflow remains: Finder/Agent propose → Admin/Owner review → priced category creation → Agent refreshes the active category list on opening verification.

4. **Claimant/public view**
   - Public and claimant-safe item views expose a non-sensitive Finder item name only for non-sensitive items. Sensitive document names, document type, item attributes, document hashes and private identity values remain excluded.
   - Claimants continue to use verified category, item-specific locked fee, claim status, payment and handover controls; Finder and Agent operational fields are not copied into claimant DTOs.

5. **Social publishing**
   - Normal publication remains triggered by Agent confirmation of drop-off into custody.
   - If publication was correctly held because Admin review was pending, the Admin release path now re-enters the same fail-closed, idempotent publisher after the hold is cleared and the item is already Agent-verified/in custody.
   - The social service still enforces the global pause, verified category, locked fee, dispute/hold rules, safe public clues and idempotent per-platform records. Admin's Social Publication Monitor remains the operational review/retry surface.

### Source changes in the follow-on batch

- [x] Added `reported_document_type` and pre-masked verified document clue storage to Drizzle schema, runtime additive DDL and SQL bootstrap schema.
- [x] Passed the Finder-reviewed document type to persistence and the Agent/Admin operational views.
- [x] Added explicit Agent queue and Admin item DTOs; removed legacy serial-number exposure from Agent/Admin item attribute displays.
- [x] Added Admin category provenance, confidence and safe item attribute visibility.
- [x] Changed Agent verification to blank identity inputs, require physical inspection, hash verified numbers, retain only masked public clues and clear raw OCR identity fields.
- [x] Changed Admin manual review to hash document numbers, retain only masked name clues and leave plaintext OCR columns NULL on new review writes.
- [x] Added a tested Admin-review release predicate so a previously held, Agent-verified item can resume social publication.
- [x] Exposed the Finder's non-sensitive item name in claimant discovery/tracking views without exposing sensitive item attributes.
- [ ] Add and execute a controlled legacy-data scrub for historical plaintext OCR/verified document values; do not run it against production without a separately approved backup and migration window.
- [ ] Run exact-head CI, disposable PostgreSQL migration tests, security tests, accessibility and real-browser acceptance.
- [ ] Run controlled non-production Gemini/Groq OCR and classification samples; no production provider calls or live user data.

### Acceptance and release boundary

Source changes are not independent acceptance. PR #56 remains subject to full workflow, exact-head test/build, disposable database, browser, accessibility, security and controlled provider checks. No production migration, deployment, social-account live test, payment action or live-data operation is authorised by this source batch.


### Controlled legacy identifier scrub (prepared, not executed)

A dry-run-first script is available at `scripts/migrate-legacy-document-identifiers.ts`. It clears legacy OCR plaintext fields and the legacy verified document-number column, converts physically verified legacy numbers and identity audit values to the shared HMAC, preserves already-confirmed Finder hashes, and derives only masked public clues from physically verified values.

- Dry run: `npm run migrate:legacy-document-identifiers`
- Apply only after a verified database backup, explicit `DOC_HASH_SALT` configuration and a separately approved maintenance window: `npm run migrate:legacy-document-identifiers -- --apply`
- The script requires a real PostgreSQL `DATABASE_URL` even for dry-run, refuses apply without an explicit `DOC_HASH_SALT`, prints counts only (never identity values), and runs updates in a transaction.
- Set `DOC_HASH_SALT` to the exact same secret currently used to create existing document hashes; do not rotate it as part of this scrub.
- **Not executed.** No production or live database has been touched by this source change.


### Claimant matching and social retry closure

- [x] The non-sensitive Finder item name contributes to lost-report text corroboration, appears on claimant possible-match cards, and is shown in the authenticated Customer Dashboard claim summary. Sensitive-document labels are excluded from matching and customer display.
- [x] Finder-entered structured attributes (brand/model/colour/institution/qualification) remain visible only to Agent/Admin and are deliberately excluded from automated matching until an Agent-verified version exists.
- [x] Global social publishing pause now creates idempotent retryable rows for each platform instead of silently skipping the notice. The Admin Social Publication Monitor can see the deferred attempt and the existing retry sweep can resume it after the pause is lifted.
- [x] Social retries now refuse items not in Agent custody, still flagged for Admin review, or not physically verified. Missing Admin-priced fee/category is deferred for retry after configuration; rejected items are permanently blocked.
- [x] The same durable pause/retry behaviour is applied to the later reunited notice, preserving the complete item lifecycle.


### Owner-authorized verified-category correction — identified gap

The end-to-end audit confirmed that there is currently **no dedicated Owner-only verified-category correction endpoint or screen**. The manual Admin review path now refuses to overwrite an Agent-verified category, preserving the physical-verification and fee-lock integrity. The Admin UI states that a correction screen is not yet available instead of implying one exists.

This remains a deliberate acceptance blocker: a future correction workflow must be Owner-authorized, reason-required, audited, re-lock the category fee/split safely, and define what happens when claims or payments already exist. It must not be implemented as a silent category field update.
