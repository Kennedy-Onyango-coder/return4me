# New screens (second pass): closes the GAP_AUDIT.md gaps

Eight boards, 79 reference states. Port them the same way as the first ten: paste `reference/jsx/<Board>--<state>.tsx`, wire real data, run `design-parity.mjs --only <Board>`.
Every board has a "SCREEN" tab strip at the top. In the live app those tabs do not exist: each tab is a route, step or state of one component. `reference/states.json` maps states to routes.

| Board (slug) | Live route / component | States | GAP_AUDIT item |
|---|---|---|---|
| StaffAuth (staff-auth) | AdminView sign-in and `admin_pending_2fa`; AgentView sign-in | admin-password, admin-2fa, admin-error, admin-locked, admin-expired, agent-phone, agent-code, agent-error | 2: agent sign-in, admin sign-in and 2-step |
| AdminOps (admin-sections) | `/console` sections | overview, claims, claims-settle-dialog, ledger, disputes, dispute-adjudication, payout-integrity, payout-reauth-dialog, webhooks, agent-hub, agent-hub-detail, agent-hub-pending-detail, agent-warn-dialog, found-items, found-item-detail, found-photo-zoom, found-reassign-dialog, found-withdraw-dialog, stranded, lost-reports, lost-classify-dialog, manual-review, manual-review-detail, outbox, categories-fees, categories-form-dialog, payment-strikes, administrators, audit-log | 29: Overview plus all 15 section lists, full-page agent / found-item / manual-review detail views, photo lightbox, and action dialogs |
| ClaimantMore (account-more) | `/account` NotificationCentre, CustomerAccountSecurity, ClaimPaymentAction, link-claim flow | notifications, notifications-empty, security, phone-change, delete-request, pay-sent, pay-waiting, pay-paid, pay-failed, pay-refunded, link-claim | 3: Notifications, Account and Security, claim payment, link claim |
| AgentStates (agent-states) | `/agent_portal` | vetting, rejected, payout-pending, policies | 3: vetting, rejection, payout change, policies |
| FinderExtra (finder-extra) | `/found/track` FinderTrackingView; FoundItemCamera | track-start, track-dropped, track-done, track-revoked, track-unavailable, cam-permission, cam-viewfinder, cam-captured, cam-uploading, cam-blocked | 2 and 3: finder tracking, live camera |
| Support (support) | `/help`, `/privacy`, `/terms`, `/activate-email`, `/activate-agent-email`, unknown routes, ErrorBoundary, offline | help, privacy, terms, activate-loading, activate-success, activate-expired, agent-activated, not-found, crash, offline | 2: help, legal, activation, 404 and error |
| Emails (emails) | services/emailTemplates.ts (15 builders; 13 drawn, the other two admin emails reuse the admin-alert layout), index.html og:image | signin, activate, match, claimcode, pickup, paid, handed, finder, agentpay, phone, email, delete, admin, og-item, og-document, og-default | 5: transactional emails, link preview image |
| DarkMode (dark-mode) | AppearanceControl and the dark tokens | dark, light | 3: everywhere, dark mode |

## Rules specific to these screens

1. **Admin sections use ONE shared table, filter bar and detail drawer.** Build `AdminDataTable`, `AdminFilterBar`, `AdminDetailDrawer` once from the AdminOps markup and feed each section its columns and rows. Do not write 15 different layouts.
2. **Money and access actions** (settle, refund, reverse, change destination, suspend, revoke, fee change, disposal) ask for the password and the 2-step code again, and need a reason of at least 5 characters. Keep the live re-auth and audit calls. The dialogs replace `window.prompt` and `window.confirm`.
3. **The figures in the settlement dialog are samples.** The real amounts, shares and receipts come from the server. Do not hard-code them.
4. **Masking:** claimant names, phone numbers and emails are masked in every admin table exactly as drawn. Never show document numbers or photos of sensitive documents.
5. **Emails:** one shared layout, 600px wide, one button, one note. Use system-safe fonts as fallback (Bricolage Grotesque will not load in most mail apps). Keep every live template's real fields; only the layout changes.
6. **Link preview image:** 1200x630. Documents never show a photo, only the lock tile. Render it from the same HTML as the social post cards, or with Playwright at build or request time. Do not add a new image service.
7. **Legal pages:** the Privacy and Terms boards show LAYOUT ONLY. The body text on the boards is placeholder. Use the published legal text unchanged.
8. **Dark mode:** map tokens only (table on the DarkMode board). No layout, size or motion change. Respect the system setting first, then the saved choice.
9. **Removed:** the claimant "Items you found" tab is deleted from the design (finders track by private link). The dark/light control is the live round Sun/Moon button (AppearanceControl), not a new design.


## Admin console notes (updated)
- **Overview** now follows the live zones: snapshot freshness strip, Needs attention (pending agents, open disputes, flagged items, settlements, unresolved payouts, each with its link), Financial position (8 tiles) and Recent platform activity (5 latest ledger entries, Open ledger).
- **Agent Hub detail**: verification photos, rating, earnings, amount owed, deposit, warnings, items held, approve / reject / warn / suspend / release held items.
- **Found Items detail**: full photos including sensitive ones (admin only, tap to zoom), edit and re-assign hub, flag stolen, legal hold, withdraw, archive, restore. The live app has no hard delete: "delete" is withdraw/archive with history kept, so build it that way.
- **Disputes** show claimant A vs B with refunds to reconcile. **Categories and Fees** keep the fixed 33 / 25 / 42 split (read-only). Money and access actions use the reason field plus password and 2-step dialogs.
- All figures in the mockup are sample data; wire every value to the live endpoints. Keep every existing audit call, pause switch and role guard.
