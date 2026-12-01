# Agent Dashboard audit and redesign roadmap

**Repository:** `Kennedy-Onyango-coder/return4me`  
**Base:** `main` at `ff48e25dd45e711835786d7cd6e24ec2e8cd1893`  
**Feature branch:** `feat/agent-dashboard-audit-profile-media`  
**Scope:** Agent Dashboard frontend/backend contract audit, signup-photo delivery repair, workspace profile presentation, navigation and operational coverage  
**Status:** Batch 1 (PR #36) and Batch 2 (PR #37) are merged. Batch 3 Admin Agents private-photo delivery is open as PR #38; exact-head CI is running.

## Audit findings

### Signup image delivery — confirmed root cause

1. The signup form reads the business/shop photo and ID-document photo as Data URLs and submits them to `POST /api/auth/verify-otp`.
2. The backend validates the signatures and calls `uploadBase64Image` with the `agent-shops` and `agent-ids` prefixes.
3. With Backblaze/S3 storage configured, `uploadBase64Image` returns the S3 object key (for example, `agent-shops/...`), not a public browser URL. The bucket is expected to remain private.
4. The database correctly persists separate `shop_photo_url` and `id_document_photo_url` fields.
5. The authenticated `GET /api/agents/queue` response used `toAgentQueueSelf`, whose explicit allowlist excluded both photo fields. The frontend therefore had no browser-ready business-photo URL to display.
6. A signed URL helper already exists, but the Agent queue projection did not call it. Returning the raw key to an `img src` would resolve against the web application's own origin and fail; exposing the ID-document URL would also violate the KYC privacy boundary.

**Root cause:** the upload/database path stored a private object key correctly, but the Agent self-profile read path neither generated nor returned a short-lived signed URL for the business photo, and the dashboard had no business-profile photo presentation. This was a missing backend-to-frontend media contract, not evidence that Backblaze upload itself failed.

### Other confirmed mismatches and coverage

- The signup file inputs advertised HEIC, and the general signature validator accepted it, but the storage upload helper supports JPEG, PNG, GIF and WEBP only; ordinary browsers also do not consistently display HEIC. This could turn a seemingly accepted selection into a server upload error or a non-rendering image.
- The ID-document image is correctly stored separately and must remain private. It must not be included in the Agent queue DTO or dashboard image.
- Existing Agent workspace navigation shortcuts point to the Work Queue, Handovers, Earnings and Payout Settings targets. The Payout Settings target is mounted by `AgentView` after the Hub, rather than inside `AgentHub`; the combined rendered page is the correct scope for link validation.
- The current operational UI has controls for assigned drop-off review/verification/rejection, handover viewing/confirmation, earnings display and payout destination settings. These correspond to existing authenticated backend routes; no new authority or financial action is needed for this redesign.
- Backend-only agent fields include KYC references/hash, contact details, precise coordinates/provenance, email-activation timestamp, warnings, rating aggregates and service geography. They are not automatically suitable for the dashboard. Sensitive KYC, raw payout destinations and precise coordinates remain excluded. Ratings should not be displayed until the rating source/meaning and zero-review state are independently validated.
- There is no self-service backend contract for editing business identity/service geography in the inspected Agent API. Do not add frontend edit controls that cannot persist through an authorized server route.

## Implementation on this branch

- Extended the Agent queue self DTO with exactly one media field: `shop_photo_url`, supplied only as a separately resolved browser-safe URL.
- Resolved the signed URL for the authenticated agent's own shop photo in `GET /api/agents/queue`. A missing/unavailable photo degrades to a null URL and does not block operational queues.
- Explicitly kept `id_document_photo_url`, national-ID hash, contact details, coordinates, warnings and other unrelated fields out of the self DTO.
- Added a premium compact Business Profile card to the Agent Hub, showing the shop photo, business name and location. Initials remain visible as the resilient fallback when the photo is missing or fails to load.
- Limited signup image input to JPEG, PNG and WEBP. Added an Agent-signup-specific signature guard so HEIC is rejected with a clear 400 response instead of reaching an uploader that cannot store it or producing a browser image that cannot be displayed consistently.
- Added regression tests for the safe profile projection, signed-photo URL wiring, private ID-document exclusion, browser-supported signup image formats, profile fallback and all four workspace navigation targets.
- No database schema/migration, authentication, role/authorization, item custody, agent assignment, payment, payout, settlement, notification, provider or production configuration changes.

## Acceptance checklist

- [x] Inspect current `main`, the Agent signup flow, database schema, S3 storage helper, Agent queue route/DTO, Agent API client, dashboard component and existing tests.
- [x] Trace signup image from Data URL through object upload and database persistence.
- [x] Identify the missing signed-photo response contract and preserve private ID-document handling.
- [x] Implement owner-scoped business-photo URL projection and dashboard profile presentation.
- [x] Correct the HEIC frontend/backend/storage capability mismatch for Agent signup.
- [x] Add focused regression coverage.
- [x] PR #36 exact-head CI #46447252634 passed; PR #36 squash-merged.
- [x] Batch 2 PR #37 exact-head CI #46450303407 passed (lint/typecheck, tests, build, Chromium keyboard/focus and responsive/route acceptance).
- [x] PR #36 Chromium keyboard/focus and responsive/route acceptance passed as part of exact-head CI.
- [x] Batch 2 Chromium keyboard/focus and responsive/route browser acceptance passed; handover evidence validation regression is covered.
- [ ] Review CI artifact and record exact test counts/workflow SHA.
- [ ] Provide PowerShell pull and local verification commands.
- [x] PR #36 merged after exact-head CI passed and user authorization.
- [x] Batch 2 PR #37 squash-merged as `ff48e25dd45e711835786d7cd6e24ec2e8cd1893` after exact-head CI passed and user authorization.
- [ ] Batch 3 PR #38: merge only after exact-head CI and browser acceptance pass.

## Remaining audit work / guardrails

- Verify image display with an actual private Backblaze B2 object in a non-production test environment; CI mocks cannot prove the user's bucket credentials, object existence, bucket CORS or deployment environment variables.
- Confirm the deployed app has `STORAGE_ENDPOINT`, `STORAGE_BUCKET`, `STORAGE_KEY` and `STORAGE_SECRET` configured consistently with the bucket where signup objects are written. Never request or print secret values in chat.
- Signed photo URLs expire after one hour. The Agent's existing manual queue refresh requests a fresh URL; long-lived dashboard sessions may need a focused refresh-on-expiry enhancement if browser acceptance demonstrates it.
- [x] Audit remaining verification, rejection, handover camera/photo, payout settings and queue loading/error/empty states.
- [x] Found handover evidence picker accepted `image/*`, while backend storage accepts JPEG/PNG/GIF/WEBP only and rejects decoded files over 8MB; frontend had no early validation or FileReader error handling.
- [ ] Continue checking camera capture size, signed-photo expiry refresh and cross-device/browser rendering in a dedicated follow-up. Do not introduce SMS, direct finder/claimant contact, public ID documents, agent self-approval or new payout/settlement actions.
- Passing CI proves source/test acceptance for the exact branch head, not that the deployed Backblaze bucket or production secrets are configured correctly. Production readiness remains unaccepted until the private-object smoke test is completed.


## Batch 3 — Admin Agents verification-photo delivery (PR in progress)

**Branch:** `fix/admin-agent-private-photo-delivery`  
**Base:** `main` at `ff48e25dd45e711835786d7cd6e24ec2e8cd1893`

### Confirmed Admin Dashboard root cause
- The Admin Agents UI correctly fetches verification evidence on demand from `GET /api/admin/agents/:id/documents`; the bulk dashboard intentionally excludes these fields.
- The route passed raw database values through `toAdminSafeAgentDocumentsView`. With private Backblaze/S3 storage those values are object keys, not browser URLs, so both shop-front and ID-document images render as broken links.
- The Admin Agent Documents DTO therefore repeated the same storage-key/browser-URL contract error that was repaired for the Agent self-profile in PR #36.
- The Admin route already has the current-admin-session and admin-role gates; these remain unchanged.

### Batch 3 changes
- Resolve the shop photo and ID-document photo independently into one-hour presigned URLs only when an authorized admin expands one agent.
- Keep the images out of the bulk dashboard response; no cross-agent or all-agent media prefetch.
- Reject raw-key and unsigned storage fallback values rather than returning a broken or potentially public URL.
- Preserve legacy data URIs and explicitly stored HTTP(S) values for development/backward compatibility.
- Change the explicit DTO to accept only resolved media URLs; it no longer copies database object keys.
- Add regression tests for signed-URL projection, raw-key exclusion, and the admin route's signing/authorization contract.

### Safety and acceptance
- ID-document evidence remains private and is exposed only through the existing admin-only on-demand route.
- No database migration, role/permission change, public bucket setting, storage configuration change, notification, assignment, claim, payout or settlement behavior change.
- Exact-head CI, browser acceptance and PR merge are pending.
- A successful CI run does not prove deployed Backblaze credentials/object existence; a private-object smoke test remains a separate deployment acceptance item.
