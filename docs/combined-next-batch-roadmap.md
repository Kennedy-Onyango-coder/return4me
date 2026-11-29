# Combined implementation roadmap — Finder location, Agent matching, categories and notifications

**Repository:** `Kennedy-Onyango-coder/return4me`  
**Pull request:** #24 — combined next implementation batch  
**Branch:** `feat/finder-location-routing-categories-email-only`  
**Baseline:** `main` after PR #23 merge (`b062c0151a91c064f081438ee45599a45e77e899`)  
**Status:** Implementation on the feature branch; final CI and independent acceptance still pending. Not merged or production-ready.

## Scope and implementation decisions

### 1. Finder current-location autofill

- The Finder can explicitly tap **Use my current location** on the reporting location step.
- A successful GPS reading is reverse-geocoded to a suggested Kenyan county and sub-county. Reliable readings auto-fill both fields immediately; the Finder does not need a second in-app confirmation.
- The county and sub-county remain editable. The exact found-place description is never overwritten by the device location.
- GPS coordinates are a private Agent-matching hint, not proof of where the item was found. If the item was found elsewhere, the Finder can choose the found area manually and clear the GPS coordinates.
- Geocoder failures, unsupported browsers, denied permission, or unreliable readings degrade to manual entry.
- Browser/OS geolocation permission is controlled by the browser. The application cannot silently bypass the browser's first-use permission prompt; after permission is granted, the same action can run without another prompt.

### 2. Coordinate-based Agent matching

- Matching starts from validated latitude/longitude when supplied.
- Only operationally eligible Agents are candidates; declared county coverage remains an eligibility boundary, and sub-county preference is retained for the straight-line fallback.
- When `GOOGLE_ROUTES_API_KEY` is configured, a bounded shortlist of nearby eligible Agent hubs is ranked by server-side road-network distance. The key remains server-side.
- If route lookup is unavailable or incomplete, matching falls back to deterministic Haversine distance. If no eligible Agent is within the configured assignment radius, the report goes to the manual-assignment queue rather than selecting an arbitrary Agent.
- Public item DTOs exclude latitude and longitude; a regression test pins this privacy boundary.

### 3. Photograph-based category suggestions

- The photo classifier may suggest only an existing active category from the server-provided allow-list.
- Suggestions below the confidence threshold, malformed results, unsupported photos, or unavailable provider configuration produce no suggestion.
- A suggestion never verifies ownership, never performs OCR identity extraction, and never creates a category.
- `GEMINI_API_KEY` is required for the suggestion service. If it is not configured, reporting remains available with manual category selection.

### 4. New-category proposals and governance

- A Finder may submit a report without choosing a category and may suggest a missing category.
- Proposals are normalized and deduplicated. They remain separate from the live category taxonomy.
- Only a privileged Admin or platform Owner session can approve or reject a pending proposal. Rejection requires a reason.
- Approval does not invent fees or policy: the approved name is carried into the existing category-management form, where the normal fee split and review configuration must be set before the category is created.
- Existing category governance and pricing controls remain in force.

### 5. Platform-wide email-only notifications

- Live one-time-code and operational notification producers use verified email destinations.
- SMS environment switches and provider credentials are not supported. Direct legacy SMS adapters fail closed; the durable notification boundary rejects historical SMS event types before writing a new event or invoking a provider.
- Historical SMS event names remain in the catalogue only so old durable records can still be interpreted. They are not live notification routes.
- Existing email idempotency, retry classification, recipient masking and notification audit records are preserved.

## Protected existing controls

- No payment-provider call, collection, settlement, payout, refund or money movement is part of this batch.
- Existing claim, dispute, category-governance and payout authorization rules remain unchanged.
- Exact Finder GPS coordinates remain outside public item views.
- No Finder–claimant private contact channel is introduced.
- No public Agent Portal or customer-facing AI label is introduced.

## Verification and acceptance

| Check | Status |
|---|---|
| Dependency installation | Passed on latest CI attempt |
| TypeScript lint/typecheck | Passed on latest CI attempt |
| Automated tests | Latest completed run: 369 passed, 1 failed due to a stale SDK-name reference in a comment; comment corrected in the next commit, rerun pending |
| Production build | Pending successful test stage |
| Chromium keyboard/focus acceptance | Pending |
| Responsive and route acceptance | Failed on run #381; remediation committed for the missing category-proposals mock and narrow Agent Directory card wrapping. Exact-head rerun pending. |
| Secret scan | Pending |
| Independent product/security acceptance | Pending |
| Merge to `main` | Not authorized / not performed |
| Production deployment | Not authorized / not performed |

The latest completed CI run was #46246142556. Its only remaining test failure was a source assertion that detected an obsolete package-name reference in a comment in the retired SMS adapter. That reference has been removed; the next workflow run must confirm the correction.

### Follow-up browser-audit failure — CI run #381

The corrected source-test run progressed through install, typecheck, automated tests, production build and keyboard/focus acceptance. The remaining responsive/route audit failure was traced to two concrete issues in its uploaded evidence:

- The Admin category-governance screen requested `GET /api/admin/category-proposals?status=all`; the synthetic audit server had no read-only fixture for that endpoint and returned HTTP 501. The audit now returns an empty array for this GET route, matching the UI's array contract. The audit does not submit approval/rejection mutations.
- Agent Directory cards rendered a long payout-verdict badge with `white-space: nowrap`, causing the card's inner content to extend beyond the available width at 320, 360, 390 and 430 px. The card's text column now has explicit `min-width: 0`/responsive width constraints, and the verdict badge can wrap within the card.

Both fixes are committed on the PR branch. CI must rerun against the new head; no claim of a passing responsive audit is made until that run completes.

## Runtime configuration and manual checks still required

1. Configure a valid `GOOGLE_ROUTES_API_KEY` to enable road-distance ranking. Without it, the safe Haversine fallback remains active.
2. Configure `GEMINI_API_KEY` for photo category suggestions. Without it, the Finder continues with manual category selection and can still submit the report.
3. Test the GPS action over HTTPS on a real device. Browser permission prompts are platform-controlled; verify immediate county/sub-county fill, manual correction, and clearing coordinates when the item was found elsewhere.
4. Test the full category proposal cycle with Admin and platform Owner accounts, including rejection reason and category creation with the normal fee configuration.
5. Verify one-time codes and operational messages arrive by email only.

**Release rule:** passing CI is necessary but does not by itself constitute independent acceptance or production authorization.
