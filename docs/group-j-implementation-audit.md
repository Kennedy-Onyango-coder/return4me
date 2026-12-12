# Group J — Finder tracking, camera, emails and appearance audit

Base commit: `420f78298cb3146d69cf7a7f1ad1595bd893f5ec`.

## Scope and implementation constraints

Group J covers FinderExtra (private tracking and camera), Emails (transactional templates and social link previews), and DarkMode (token-only appearance mapping).

## Existing live implementation confirmed on main

- `src/components/FinderTrackingView.tsx` already calls the private tracking API with a bearer token read from the URL fragment. The token is held in a ref, not React state or storage. It handles invalid/revoked links, retryable failures, progress milestones, and link revocation. It deliberately avoids claimant identity/contact/evidence data.
- `src/components/customer/FoundItemCamera.tsx` already owns camera acquisition, capability-gated torch/zoom/camera switching, capture preview, retake, and teardown. The component hands a JPEG data URL to its caller and does not own report submission.
- `src/components/AppearanceControl.tsx` is the existing compact Sun/Moon control. It delegates preference state to its parent and respects reduced motion for the icon transition.
- `src/utils/appearancePreference.ts` already supports `light`, `dark`, and `system`; system resolution uses `prefers-color-scheme`, persisted values are validated, and the root receives a resolved `data-theme` marker.
- `src/services/emailTemplates.ts` already provides a shared `renderEmailDocument()` layout and reusable email content helpers. Preserve every template's real data fields when aligning the shared markup.

## Design assets already present

The handoff includes FinderExtra, Emails, and DarkMode reference JSX/HTML and the matching page styles. The app imports the FinderExtra and Emails page styles. The Group J work must compare the complete reference boards and the existing component/template output before changing production markup or tokens.

## Required work before DONE GATE

1. Map every FinderExtra state to the real route and its reachable live API state. Add narrowly scoped `page.route` fixtures only for states that cannot be reached safely in the parity harness; never mask an entire section.
2. Verify camera permission-denied, unavailable-device, captured, and upload lifecycle states against the actual caller and browser permissions. Preserve the single existing report submission path and ensure every camera track is stopped on close/unmount.
3. Inventory all email builders and their required fields. Align them to the 600px shared email layout while preserving dynamic values, escaping, plain-text output, and the existing delivery contract. Verify the item/document/default 1200×630 link-preview outputs; documents must use the lock tile and never expose a photo.
4. Map the DarkMode reference tokens onto the existing semantic token system only. System preference must be the initial choice; saved explicit preference follows it. Do not change layout, spacing, dimensions, or motion.
5. Add the Group J parity mappings, run the board-specific parity command at 1440px and 390px, report measured percentages and heights, then run the complete CI/security/test/build gates.

## Guardrails

- Never expose a private tracking bearer token in logs, state, storage, page copy, or referrers.
- Do not broaden private tracking response data.
- Do not persist camera captures in browser storage or introduce another report POST.
- Do not invent email fields or remove existing template data.
- Do not create a separate image service for link previews.
- Do not change layout or motion as part of DarkMode; map semantic colour tokens only.
- Keep the PR draft until visual parity and all required gates are green.
