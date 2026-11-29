# Found-item reporting journey — audit and improvement roadmap

**Scope:** The complete public “I Found Something” journey, including photo capture/upload, optional classification, document OCR, item details, county/sub-county and exact location, optional device location for agent matching, mandatory finder phone/email contact, private tracking link, review, submission, server persistence, agent assignment and confirmation.

**Baseline:** `main` at `4a133b94d9522d953ea26b89396dbf21f6825c8a` (2026-11-29). Work branch: `audit/found-item-journey-ocr-ux`.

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

- OCR fallback now reports unavailable with null extracted fields rather than inventing a national-ID classification.
- Provider output is normalized: only known document/item types are accepted, text is trimmed and bounded, confidence is clamped to 0–1, and malformed/empty provider output is treated as unavailable.
- OCR is skipped for categories explicitly marked non-sensitive; changing to a non-sensitive category aborts the browser request and clears document extraction fields.
- Photo upload is restricted to JPEG/PNG/WEBP, capped at 12 MB (below the 20 MB JSON request limit), resets the input so the same file can be reselected, and reports read/type/size failures.
- OCR abort controllers are cleaned up on replacement and unmount.
- OCR endpoint missing-photo error is now English.

**Verification evidence:** Pending GitHub Actions. Provider connectivity and OCR accuracy on representative real documents cannot be established by unit tests alone; they require configured provider secrets and controlled sample-image testing.

## Product decision confirmed by owner

- Finder reporting is account-free. Do not ask the Finder to register, set a password, accept account terms or activate an account.
- A Kenyan M-Pesa phone number and email address are both mandatory. The phone supports reward/payment contact and SMS; email supports confirmation and progress updates.
- Issue a private tracking link after a successful report and make it available to the Finder and their email. Use an opaque, high-entropy bearer token stored only as a hash, with expiry/revocation and rate-limited status reads. Never use the public item ID as the secret. The tracking view must be Finder-safe and must not expose claimant identity/contact, Finder PII, sensitive OCR or internal admin notes.

## Next batches

- **FJ-02 — Form and interaction audit:** inspect all five stages, camera lifecycle, validation, GPS, county/sub-county dependency, mandatory phone/email contact, review/edit, keyboard/screen-reader and narrow-screen behaviour. Remove every Finder account-creation prompt; the Finder journey is anonymous and account-free. Require a valid Kenyan M-Pesa mobile number and valid email on both client and server. Deliver a private, unguessable tracking link after report persistence and send it to the supplied email; never use the public item/drop-off ID as an authorization secret. The link must reveal only Finder-safe progress and never claimant or contact PII.
- **FJ-03 — End-to-end server and persistence audit:** exercise OCR and report routes, validation ordering, rate limiting, emergency pause, category sensitivity, photo signature validation, upload/storage failure handling, persistence, agent assignment/manual queue, notifications and response contracts. No real money movement or production side effects.
- **FJ-04 — Regression and browser coverage:** add deterministic tests for file intake, OCR normalization/unavailable/fallback paths, category-sensitive scan gating, duplicate submissions, and real browser journey where the repository harness permits.
- **Acceptance:** GitHub CI green on the exact PR head; independent visual review on mobile/tablet/desktop and light/dark; configured OCR smoke test with approved non-production sample images. Production release is not authorised by this roadmap.
