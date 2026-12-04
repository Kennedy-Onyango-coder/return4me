# Admin Recovery Operations workspace — combined batch

**Repository:** `Kennedy-Onyango-coder/return4me`  
**Base:** `main` at `a11a37183c00e1734eaffcedcadc935a24d32bad`  
**Feature branch:** `feat/admin-recovery-workspace-redesign`  
**Scope:** Agent Hub, Found Items, Stranded Items, Lost Reports, Manual Review and Notification Outbox.  
**Status:** Implementation in progress; exact-head CI and browser acceptance pending.

## Confirmed source baseline
- All six destinations already exist in the Admin navigation and have working read/action paths.
- Agent Hub has the complete dashboard-backed directory, search/status filters, detail expansion, on-demand private verification documents, service geography, coordinate repair, approval/suspension and payout-readiness visibility.
- Found Items already has audited withdrawal, reversible archive/restore, review-state transitions, legal-hold/suspected-stolen controls and a Manual Review correction route. Hard deletion is deliberately absent to preserve custody, claim, dispute, payment and audit history.
- Found Items active view previously filtered archived records but did not filter withdrawn listings. This is corrected by separating Active workspace, Archived records, Withdrawn listings and All records.
- Stranded Items remains governed by the server's releasability verdict and its single reasoned, audited release action.
- Lost Reports remains server-paginated and privacy-safe, with county/search/status/archive filters, classification, narrow edit, withdrawal and restore.
- Manual Review now excludes archived/withdrawn records from its active queue and shows counts derived from active flagged records.
- Notification Outbox continues to retry only one eligible message at a time; summary counts explicitly describe the filtered server-returned window.

## Design and functional changes
- Agent Hub quick filters: All, Pending, Active and Suspended, with real counts and no truncation of the full directory.
- Found Items: single-column operational list, status-first summary, distinct active/archive/withdrawn/all views, and immediate removal from the active view after confirmed withdrawal/archive refresh.
- Archive is presented as removal from the active workspace, reversible with the existing audited restore.
- Manual Review: active queue summaries, one-column queue, oldest flagged items first.
- Lost Reports and Notification Outbox: concise page-context summaries with honest pagination/window qualifiers.
- Stranded Items: consistent recovery-workspace surface while retaining server-owned eligibility and audited one-item release.
- Shared responsive visual language, keyboard focus and accessible quick filters.

## Safety
- No hard deletion or bulk deletion of found/lost records or linked financial/custody/audit history.
- Preserve reason capture, actor attribution, audit logging, current Admin-session authorization and existing permission boundaries.
- No change to Owner-only verified-category correction policy.
- No bulk assignment, custody transfer, bulk notification retry, social provider operation, payment/payout/refund operation or automatic provider replay.
- No production database mutation/migration, Render configuration change, live IntaSend call, live social publication or deployment.

## Acceptance
- [ ] TypeScript/lint
- [ ] Focused workspace regression tests
- [ ] Full Vitest suite
- [ ] Production build
- [ ] Chromium keyboard/focus acceptance
- [ ] Responsive and route acceptance
- [ ] Secret guard
- [ ] Inspect browser evidence
- [ ] Record exact workflow run and head SHA before merge
