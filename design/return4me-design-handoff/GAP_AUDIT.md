# Return4me: what the mockup doesn't cover yet

Audit of `Kennedy-Onyango-coder/return4me` at `main` commit `48a1b51` against the 10 mockup artboards and the new Social post templates board (5 December 2026).

**How to use this with ChatGPT:** anything listed here has no exact design yet. Until it does, ChatGPT should restyle it with the shared `.r4m-ui` components and tokens (buttons, pills, cards, inputs, tabs, banners) and must not invent new visual patterns. Each item is marked:
- **P1:** used daily or by every customer; design next.
- **P2:** rarer; restyling with shared components is enough for now.

## 1. What the mockup covers

| Artboard | Live route / component | Coverage |
|---|---|---|
| Home | `/` HomeView, HomeMockupSections, HomeMarketplace | Full |
| Browse · I lost something | `/lost` OwnerView | Full |
| Item detail | `/item/:id` PublicItemView, VerificationForm | Full (claim questions) |
| Report a lost item | `/report-lost` LostReportWizard | Full |
| I found something | `/found` FinderView | Full form, partial camera (see 3) |
| Become an agent | `/become-an-agent` BecomeAgentView | Full |
| Sign in · Register | `/sign-in` SignInView | Customers only (see 2) |
| Claimant dashboard | `/account` CustomerDashboard | 3 of 5 live tabs (see 3) |
| Agent portal | `/agent_portal` AgentHub | Approved-agent workspace only (see 3) |
| Admin console | `/console` AdminView | Overview only; 16 sections missing (see 4) |
| Social post templates (new) | services/social.ts, SocialPostGraphicPreview | Full (see 6) |

## 2. Whole pages with no design

| Page | Component | What it has to show | Priority |
|---|---|---|---|
| Agent sign-in (phone + emailed code) | AgentView (`/api/auth/request-otp`, `verify-otp`) | Phone step, code step, resend timer, errors | P1 |
| Admin sign-in + two-step check | AdminView (`admin_pending_2fa`) | Password, 2FA code, lockout and expired-session messages | P1 |
| Finder tracking | `/found/track` FinderTrackingView | Progress milestones; "link revoked" and "tracking unavailable" states | P1 |
| Account activation | `/activate-email` CustomerActivationView | Activating, success, expired link, resend | P2 |
| Agent email activation | `/activate-agent-email` AgentActivationView | Same states for agents | P2 |
| Help centre | `/help` HelpView | FAQ groups, contact routes | P2 |
| Privacy policy and Terms | `/privacy` PrivacyView, `/terms` TermsView | Long-form legal layout, table of contents | P2 |
| Not found and error screens | ErrorBoundary, unknown routes | 404, crash fallback, offline | P2 |

## 3. Sections missing inside designed pages

**Claimant dashboard (`/account`).** The live app has five tabs: Overview, My Lost Reports, My Claims, Notifications, Account & Security. The mockup has five too, but they don't line up:

- **Notifications** (NotificationCentre, 409 lines): the email alert history, read and unread. **P1**
- **Account & Security** (CustomerAccountSecurity): change phone (authorised by email), change email, data-deletion request, sessions. The mockup's "Profile & alerts" only partly covers this. **P1**
- **Claim payment** (ClaimPaymentAction, 485 lines): M-Pesa prompt sent, waiting, paid, failed, refunded. The mockup shows only paid and unpaid. **P1**
- **"Link this claim to your account"** flow, from the email of the same name. **P2**
- **Conflict:** the mockup's "Items you found" tab has no live equivalent, because finders track by private link, not by account. Either drop the tab or treat it as a new feature. That decision is yours, not ChatGPT's.

**Agent portal (`/agent_portal`).**

- **Vetting pending** screen (shown until Admin approves the agent). **P1**
- **Application rejected** panel (AgentRejectionPanel), with the reason and the resubmit route. **P1**
- **Payout destination change pending** state (an Admin must approve a new M-Pesa or bank destination). **P1**
- **"Agent policies and support"** links block. **P2**

**I found something (`/found`).**

- **Live camera** (FoundItemCamera, 501 lines): camera permission prompt, viewfinder, capture, retake, upload progress, "camera blocked" fallback. The mockup has only a "Take a photo" button. **P1**
- **Private progress link** handed to the finder after submitting. The mockup's success screen doesn't show the link or how to save it. **P1**

**Everywhere.** Light/dark appearance control (AppearanceControl). The mockup is light-only; the dark mapping is described in DESIGN_TOKENS.md but no dark artboard exists. **P2**

## 4. Admin console: 16 of 17 sections have no design

The mockup designs the Overview screen and the sidebar. The sidebar also leaves out two whole live groups: **Platform Settings** and **Security & Access**.

| Group | Section | Components | Priority |
|---|---|---|---|
| Finance & Payments | Claims | ClaimsAdministration, ClaimsTable, ClaimsFilters, ClaimDetailPanel, ClaimPaymentState | P1 |
| | Ledger | inside AdminView | P1 |
| | Disputes & Refunds | inside AdminView | P1 |
| | Payout Integrity | PayoutIntegrityHubsTable, PayoutReconciliationPanel, AgentPayoutDestinationChangesPanel | P1 |
| | Payment Webhooks | AdminWebhookDeliveriesPanel | P2 |
| Recovery Operations | Agent Hub | agentDirectory, approval and rejection | P1 |
| | Found Items | inside AdminView | P1 |
| | Stranded Items | stranded/ | P2 |
| | Lost Reports | LostReportsAdministration | P1 |
| | Manual Review | inside AdminView | P1 |
| | Notification Outbox | NotificationOutboxPanel, NotificationOutboxTable | P2 |
| Publishing | Publication Activity | SocialPublicationMonitor | P1 |
| Platform Settings (missing from sidebar) | Categories & Fees | inside AdminView | P1 |
| | Payment Strikes | inside AdminView | P2 |
| Security & Access (missing from sidebar) | Account Security, Administrator management | AdministratorManagementPanel | P2 |
| | Audit Log | AuditLogPanel, AuditLogWindowTable | P2 |

Also not designed:

- The settlement dialogs (SettlementApprovalSummary, SettlementApproveAndPayConfirmation, SettlementPayoutConfirmation).
- The re-authentication prompt in front of money actions.
- Publication Activity's approve, reject, edit, take-down and reconcile actions. These still use the browser's `window.prompt` and `window.confirm` boxes and need proper in-page dialogs with a reason field.

One reusable admin **table + filter bar + detail drawer** pattern would cover about 12 of these sections.

## 5. Non-page surfaces

| Surface | Where | Gap | Priority |
|---|---|---|---|
| Transactional emails | services/emailTemplates.ts (15 builders) | Sign-in code, activation, claim code, secret pickup code, payment received, item handed over, finder item collected, agent payment confirmed, phone and email change, data deletion, admin emails. None designed; they should share one branded email layout. | P1 |
| Link preview image | index.html `og:image` | Every page, including each `/item/:id`, shares the plain logo JPG. Item pages should use the template 1/2 card at 1200×630. | P1 |
| Social post graphic and captions | SocialPostGraphicPreview, socialPostContent.ts | Now designed: see the "Social post templates" board and section 6. | Done |

## 6. Social post template audit

**Today:**
- One 1200×1200 graphic, drawn on a browser canvas in the Admin preview.
- Captions for Facebook, Telegram and X built from one set of privacy-checked facts.
- Only Facebook is enabled; every post needs Admin approval per platform.

The privacy foundations are good: sanitised text, masked clues, no phone numbers, fail-closed approval, and blurred-only document previews. The presentation is the weak part.

**Problems found:**

1. **Live bug: reunited posts show `\n\n` instead of line breaks.** `services/social.ts` lines 1098–1100 and 1298 use `\\n` inside template literals, which outputs a backslash and an "n". Every "notice closed" post published from this path reads `RETURN4ME | NOTICE CLOSED\n\nThe …`. Fix: use `\n`, and add a test that the text contains no backslash.
2. **The reunited graphic reuses the found layout.** It shows a "FOUND PROPERTY" badge and a "Check details securely" footer on a closed listing, and falls back to `return4me.co.ke` because `claimUrl` is null.
3. **Off-brand.** Arial everywhere; `#054F31` green and `#F1D18A` gold instead of `#0B3B26` forest and `#EA7A1C` orange; the logo sits in a white box on green.
4. **Text overflow.** Fields stack at fixed 45px steps from y=370 inside a box that ends at y=792. With item name, description, both clues, date, location, time, holder and reference all present, the text runs to about y=820 and spills over the box edge.
5. **One size only.** No 4:5 feed size (Facebook and Instagram's best-performing shape), no 9:16 story, and no 1200×630 link preview.
6. **No QR code and a long link.** The full `https://return4me.co.ke/?claim=<id>` is printed in 19px text, which is hard to read and impossible to type from a photo.
7. **Captions are form dumps.** Ten or more "Label: value" lines, "Not recorded" filler on X, separate "Date found" and "Time reported" lines, no county or area hashtags, no alt text.
8. **Fragile document detection.** Whether a post is a document is decided by matching words in the category name (`/document|national id|passport|…/`), duplicated twice, instead of using the category's `is_sensitive_document` flag and `public_clue_style`.
9. **Blurred photos of documents are published.** Sensitive documents go out with a low-res blurred photo. That's allowed by the current policy, but it is weaker than the website, which never shows any document photo. The new template uses the patterned lock tile instead.
10. **Coverage gaps.** There is no lost-item post and no roundup. The page can only show one item per post, so there's no way to "carry all items" without flooding followers.

**Recommended template system** (designed on the "Social post templates" board):

- **Same anatomy for every post:** brand bar → status pill → picture (photo, or lock tile for documents) → category eyebrow → title (2-line clamp) → exactly four facts → forest footer with a short `/item/<ref>` link, a QR code and a one-line safety note.
- **Five templates:**
  1. Found item.
  2. Found document: lock tile and masked clues, no photo.
  3. Lost item: inverted peach and orange colours. New; needs an owner opt-in and is for non-sensitive items only.
  4. Reunited: forest background, a found → returned → days-taken timeline and a "report what you lost" call to action.
  5. Weekly county roundup: up to six items, with documents shown as locked tiles. New; scheduled and Admin approved.
- **Three sizes from one layout:** feed 1080×1350, square 1200×1200, story 1080×1920.
- **Captions:**
  - Same structure on every platform: headline, one-sentence summary, two or three key lines, the ask, the safety note, the link with `utm_source`, then county and sub-county hashtags.
  - X stays under 280 characters, Telegram captions under 1,024, and WhatsApp uses `*bold*`.
  - Every image gets alt text.
- **Rendering:** keep the browser canvas, or render the board's HTML server-side with Playwright, so the Admin preview and the published image are pixel-identical. Wait for the brand fonts to load before drawing.
- **Unchanged:** the privacy transforms, the per-platform Admin approval, image hashing and the take-down on handover.

## 7. Suggested order

1. Fix the reunited `\n` bug now. It's a two-line change plus a test, separate from the redesign.
2. Ship templates 1, 2 and 4 with the new graphic and captions, and the item link preview image.
3. Design next: agent and admin sign-in, Finder tracking, Claimant Notifications and Account & Security, claim payment states, live camera, agent vetting and rejection states, then the admin table pattern.
4. Then the shared email layout, help, legal, activation and 404 pages, and the dark-mode artboards.
5. Templates 3 and 5 only after you approve the new publishing features they need.

## 8. Status after the second design pass

All items in sections 2 to 5 now have a design (see `NEW_SCREENS.md`): agent and admin sign-in, finder tracking, live camera, activation, help, privacy and terms, 404 and error screens, Claimant Notifications and Account and Security, claim payment states, agent vetting, rejection and payout change, all 15 admin sections plus settlement and re-auth dialogs, the 13 emails, the link preview image, and dark mode.

Resolved: the "Items you found" tab was removed from the design. Still open: real legal copy, and a dark-mode artboard for every page (only the token mapping and sample components are drawn).


## 9. Admin console redesign pass
Overview rebuilt to the live zones; every section now carries the live functions (filters, detail pages, photos, re-assign, withdraw/archive/restore, reason + re-auth dialogs). See NEW_SCREENS.md.
