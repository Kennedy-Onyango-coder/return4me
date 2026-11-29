# Return4me authentication experience upgrade

**Repository:** `Kennedy-Onyango-coder/return4me`
**Base:** `main` at merge commit `31becda6e2f7338e948fa40756dee347a8bec87e`
**Working branch:** `feat/authentication-experience-upgrade`
**Approved direction:** retain passwordless email-OTP authentication for customers and agents; improve administrator password access and recovery without weakening 2FA or role/session checks.

## Scope

- Customer account registration, sign-in, activation, OTP verification and recovery guidance.
- Agent application, email activation, sign-in, OTP verification and recovery guidance.
- Administrator sign-in, password visibility, 2FA step, and secure password recovery/reset.
- Consistent field labels, validation, loading/disabled states, accessible focus/keyboard behavior, responsive layout and clear success/error messaging.
- Preserve the existing distinct credential/session models and all server-side authorization rules.

## Implementation batches

### AUTH-01 — Shared password visibility and administrator access form

- [x] Add an opt-in accessible show/hide control to the shared Input primitive. It only appears for password inputs that explicitly enable it.
- [x] Use a non-submitting button with a changing accessible label, pressed state, 44px interaction target and shared icon sizing.
- [x] Enable password visibility on administrator sign-in.
- [x] Move administrator 2FA enrollment/disable password re-entry fields onto the shared Input primitive and enable visibility there.
- [x] Add source-contract regression tests for the shared visibility behavior.
- [x] Add shared primitive and administrator integration regression tests.
- [x] GitHub Actions quality gate passed on 2026-11-28 (run `46142302963`): dependency install, TypeScript, all 364 test files, production build, Chromium discovery, browser keyboard/focus acceptance, responsive/route acceptance, and committed-secret guard.
- [x] Browser keyboard/focus acceptance and responsive/route acceptance passed with synthetic data; no live provider or production account actions.

**Security boundary:** visibility is local presentation state only. Password values are not copied to URLs, storage, logs or new API requests. The login and re-authentication endpoint payloads remain unchanged.

### AUTH-02 — Customer and agent passwordless recovery UX

- [x] Audited the customer account, agent registration/sign-in, and administrator sign-in/2FA entry points; retained their separate credential and session models.
- [ ] Add clear recovery guidance that explains the passwordless OTP model; do not introduce password fields or pretend these accounts have passwords.
- [x] Add customer and agent OTP resend actions through the existing rate-limited request endpoints; keep verified recipient resolution server-side and retain anti-enumeration responses.
- [ ] Review activation-link retry/reissue support; do not display a resend promise unless a secure endpoint exists.
- [ ] Preserve account-enumeration protections, server-resolved email destinations, OTP attempt ceilings, activation gates and active-agent checks.
- [x] Update customer and agent regression contracts for the new OTP resend path.
- [x] Add regression coverage for resend transport, payload boundaries, busy states and existing OTP behavior.
- [ ] Complete remaining activation/reissue and end-to-end signup journey coverage.

### AUTH-03 — Administrator forgot/reset password

- [ ] Add a unique, per-administrator recovery email address with an explicit verification lifecycle. Do not reuse a global notification mailbox as an individual's identity.
- [ ] Add single-use, high-entropy, hashed, expiring reset tokens and rate-limited request/consume endpoints. Return the same public response whether or not a username/email exists.
- [ ] Require a verified recovery address before issuing a reset. Do not let a password reset bypass 2FA; a reset changes only the password and invalidates existing admin sessions by incrementing `token_version`.
- [ ] Add reset-request, reset-password and verified recovery-email setup UX.
- [ ] Cover token replay, expiry, hashing, rate limits, disabled accounts, 2FA preservation, token-version revocation and non-enumeration with tests.

**Unresolved design prerequisite:** `admin_users` currently has username and password hash but no per-admin email/recovery-address field. The reset flow must not be built around a shared/global notification address. Proposed safe path: each administrator adds a recovery email while signed in, verifies it through a single-use email link, and only then may use forgot-password. Existing accounts without a verified recovery email must be directed to the separately controlled account-recovery procedure until enrollment is complete.

## Acceptance and release

- **AUTH-01/AUTH-02 CI evidence:** final PR-head run `46143189757` passed in full on 2026-11-28; dependency install, TypeScript, all 364 test files, production build, Chromium discovery, browser keyboard/focus audit, responsive/route audit, browser evidence upload and committed-secret guard all passed. The earlier full run `46142302963` also passed.
- **Merge:** PR #19 was squash-merged into `main` as `4eb4902ac44bfd6818df9b4c342f1ad48431f63a` after the green PR-head run. This merge does not complete AUTH-03 or the remaining AUTH-02 signup/activation coverage.
- Source implementation is not independent acceptance.
- All required GitHub Actions gates must pass on the feature branch.
- Browser checks must cover customer, agent and administrator entry points, including direct routes, keyboard use, mobile widths, OTP and activation states.
- No deployment, production account change, real email dispatch or password reset is included in this work.
