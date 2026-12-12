# Group H remainder — Administrators, Audit Log and Publication Activity

Base: `main` at `462901236d0eb4e5eb2ad8d16296673f5314a40c` (Group G merge commit).
Branch: `group-h-remainder-admin-security-audit-publication`.

## Scope lock

This continuation ports only the remaining Group H surfaces:
- Administrators / Security and Access.
- Audit Log, including its bounded filters and export behaviour.
- Publication Activity and its state/dialog variants, including the global publication pause state.

The implementation must retain the existing second-administrator provisioning flow, audit reads and export semantics, publication pause controls, and publish/reject/takedown operations. Every protected publication decision must retain its reason (minimum five characters), password and 2-step re-authentication, plus its existing audit write. No hard delete is introduced.

## Initial live-source audit

| Surface | Existing live source | Existing behaviour to preserve |
|---|---|---|
| Administrators | `src/components/admin/security/AdministratorManagementPanel.tsx` | One-time second-admin provisioning via the existing authenticated service; server closes the gate; credentials cleared after response; no session minted for the created admin. |
| Audit Log | `src/components/admin/audit/AuditLogPanel.tsx`, `AuditLogWindowTable.tsx` | Read-only bounded server window, validated action filter, explicit Apply/Clear/Refresh, abort + request sequencing, stale-data preservation, no write controls. |
| Publication Activity | `src/components/admin/social/SocialPublicationMonitor.tsx` | Bounded/filterable publication list, privacy-safe preview endpoint, per-platform approval/rejection, immutable review snapshot, retry and existing server-authorized transitions. |

## Reference acceptance sources

- `reference/jsx/AdminOps--administrators.tsx`
- `reference/jsx/AdminOps--audit-log.tsx`
- `reference/jsx/Admin--default.tsx`
- `reference/jsx/Admin--publishing-paused.tsx`
- `reference/states.json`
- `NEW_SCREENS.md` and `CLINE_PROMPT_NEW_SCREENS.md`

Reference files are read-only. Use their structure, exact labels, layout and responsive behaviour; replace sample values only with authoritative live DTO data. Do not fabricate counts, identities, audit entries, publication outcomes or security state.

## Non-negotiable boundaries

- No endpoint, request-body, auth, 2FA, role, permission, rate-limit, audit or publication policy weakening.
- No production configuration, migration, deployment or payment/payout policy changes.
- Keep the Admin role boundary and all current server checks.
- Replace browser prompt/confirm interactions with accessible drawn dialogs without bypassing existing server re-authentication or audit calls.
- No hard delete. Preserve history.
- Add test-only parity fixtures only through `design/return4me-design-handoff/tools/parity.config.mjs`; never change production behaviour to make a fixture pass.
- Report every state at 1440px and 390px, including pixel-difference percentages and reference/live heights. Record computed motion and reduced-motion results.
- Run full lint, build, test suite, security/dependency audit, browser acceptance and previously passing board regressions before merge.

## Work plan

1. Finish the detailed state-by-state audit and map each drawn control to an existing live handler/API.
2. Port Administrators and Security/Access without changing the one-time provisioning contract.
3. Port Audit Log and export using only existing read/export capabilities.
4. Port Publication Activity, pause/resume, publish/reject/takedown and re-auth dialogs.
5. Add state fixtures, interaction tests, visual parity measurements and motion checks.
6. Stop with a draft PR and evidence report; do not merge until all required gates pass.


## Additional gaps confirmed against the live implementation

- The Audit Log panel currently exposes the bounded read/filter/refresh flow but has no CSV export control. Any export added here must export only the currently loaded, server-approved safe window; it must not claim to export the complete historical trail or bypass the server window.
- Publication Activity currently calls `window.prompt` / `window.confirm` for approval, rejection, edit, takedown and reconciliation. The approval/rejection/edit/takedown routes inspected in `src/server.ts` enforce the Admin role, current session and reason where applicable, but do not currently enforce password + 2-step re-authentication. A client-only password/code dialog would be cosmetic and unsafe. The implementation must add server-side verification and tests before those fields are presented as a real security gate; credentials must never be logged or persisted.
- The existing audit read is strictly bounded and read-only. The UI must keep the server's actual window/filters authoritative and export only fields already exposed by the safe DTO.
- The global pause/resume controls live in the Admin console overview state and must continue to use the existing server-backed pause operation. Do not substitute local-only toggle state.
