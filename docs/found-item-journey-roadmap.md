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
- Private progress tracking is specified below but not yet implemented; do not claim the link is available until its token, route, email delivery and expiry/revocation tests are complete.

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

## Next batches

- **FJ-02B — Private Finder tracking:** implement a high-entropy, opaque tracking token; store only a cryptographic hash; rate-limit the read-only status endpoint; add expiry and revocation; deliver the link to the mandatory Finder email and show it after report save. The page must expose only safe progress milestones (report received, agent assignment, handover, owner claim, resolution) and must never expose claimant identity/contact, Finder PII, sensitive OCR or internal admin notes. Never use the public item/drop-off ID as an authorization secret.
- **FJ-02C — Form and interaction audit:** inspect all five stages, camera lifecycle, validation, GPS, county/sub-county dependency, mandatory phone/email contact, review/edit, keyboard/screen-reader and narrow-screen behaviour. Remove every Finder account-creation prompt; the Finder journey is anonymous and account-free. Require a valid Kenyan M-Pesa mobile number and valid email on both client and server. Deliver a private, unguessable tracking link after report persistence and send it to the supplied email; never use the public item/drop-off ID as an authorization secret. The link must reveal only Finder-safe progress and never claimant or contact PII.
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
