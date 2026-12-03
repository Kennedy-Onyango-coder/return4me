// Claims Administration permission boundary (Phase 6E).
//
// WHY THIS IS NOT A DATABASE-BACKED ROLE/PERMISSION SYSTEM
// -------------------------------------------------------
// docs/ROLE_SEPARATION_PLAN.md establishes, and the code confirms, that this
// repository has exactly ONE admin role (`req.user?.role === 'admin'`) and no
// permissions column anywhere. That document is explicit that introducing
// privilege TIERS is a product decision (which route belongs to which tier,
// what happens to the existing seeded admin, how the console reorganises) and
// must not be guessed at by an engineer.
//
// So this module does the smallest thing that is genuinely useful and creates
// no new product decisions:
//
//   * NAMED permissions, so a route can declare what it needs;
//   * ENFORCED server-side by requireAdminPermission();
//   * resolved from the AUTHENTICATED identity only — never from the request
//     body, query string or a client-supplied header;
//   * today the single `admin` role holds every claims permission, which is
//     exactly the documented flat model (so no admin loses access and no
//     schema migration is required).
//
// The resolver below is the ONE seam a future tier/grant list plugs into: when
// product sign-off arrives, `ADMIN_ROLE_GRANTS` (or a DB-backed grant lookup)
// changes and every already-enforced route starts honouring it. Nothing else
// in the Claims Administration surface needs to change.
//
// WHY `claims.manage` IS DELIBERATELY ABSENT
// ------------------------------------------
// Phase 6E adds no claim MUTATION endpoint (lifecycle mutations remain the
// exclusive province of transitionClaimStatus()/the existing admin actions).
// Defining a mutation permission that nothing enforces would be exactly the
// "fake permission" the phase brief forbids, so it is not defined. It belongs
// with the first mutation endpoint, whenever that is built.

export const ADMIN_PERMISSIONS = {
  /** Read the Claims Administration list (bounded, filtered, masked). */
  CLAIMS_READ: 'claims.read',
  /** Read one claim's operational detail record. */
  CLAIMS_DETAIL: 'claims.detail',
  /** Record a durable, queryable administrator approval for a claim in the
   *  settlement review window. Approval does not change claim status and is a
   *  separate, explicitly-authorized decision from payout initiation. */
  CLAIMS_SETTLEMENT_APPROVE: 'claims.settlement_approve',
  /** Initiate the actual payout for a claim that has durable approval, is
   *  inside its settle_at deadline, and is not payout-paused or on hold.
   *  Requires durable approval already recorded in the database. */
  CLAIMS_SETTLEMENT_INITIATE: 'claims.settlement_initiate',
  /**
   * PHASE 1 (payout readiness) — PROPOSE an audited repair of one stranded
   * payout leg. Proposing changes NO money and NO ledger state: it records a
   * 24-hour, evidence-backed proposal that a DIFFERENT administrator must
   * confirm.
   *
   * GRANTED TO NO ROLE. See ADMIN_ROLE_GRANTS below — deliberately absent.
   */
  CLAIMS_PAYOUT_REPAIR_PROPOSE: 'claims.payout_repair_propose',
  /**
   * PHASE 1 (payout readiness) — CONFIRM someone else's payout repair
   * proposal. This is the only permission that can release a `failed` +
   * `rejected` leg back to `pending` + `not_submitted`.
   *
   * GRANTED TO NO ROLE. See ADMIN_ROLE_GRANTS below — deliberately absent.
   */
  CLAIMS_PAYOUT_REPAIR_CONFIRM: 'claims.payout_repair_confirm',
  /** Exceptional one-Admin attestation after independently checking the IntaSend merchant dashboard. */
  CLAIMS_PAYOUT_MANUAL_VERIFY: 'claims.payout_manual_verify',
  /**
   * GATE C / STAGE C2 — read the read-only webhook-delivery log.
   *
   * A DIAGNOSTIC read: it exposes what this application told the payment
   * provider (status, HTTP code, refusal code, retryability) and whether the
   * underlying payment session was later resolved. It exposes no payload, no
   * phone number and no money, and it grants no ability to retry, replay or
   * resolve anything — the route it guards is GET-only.
   *
   * GRANTED to `admin` (see ADMIN_ROLE_GRANTS): the flat single-role model
   * documented in docs/ROLE_SEPARATION_PLAN.md, so this is a NAMED declaration of
   * what the existing administrator reads rather than a new privilege tier, and
   * no administrator loses access. Narrowing it later is a one-line change here.
   */
  PAYMENTS_WEBHOOK_READ: 'payments.webhook_read',
} as const;

export type AdminPermission = (typeof ADMIN_PERMISSIONS)[keyof typeof ADMIN_PERMISSIONS];

/**
 * Role -> granted permissions. Deliberately in-code: the repository has no
 * permissions storage, and adding one is a product/schema decision (see the
 * module comment). `admin_pending_2fa` and every non-admin role are absent by
 * construction, so they grant nothing.
 */
const ADMIN_ROLE_GRANTS: Record<string, readonly string[]> = {
  admin: [ADMIN_PERMISSIONS.CLAIMS_READ, ADMIN_PERMISSIONS.CLAIMS_DETAIL, ADMIN_PERMISSIONS.CLAIMS_SETTLEMENT_APPROVE, ADMIN_PERMISSIONS.CLAIMS_SETTLEMENT_INITIATE, ADMIN_PERMISSIONS.CLAIMS_PAYOUT_MANUAL_VERIFY, ADMIN_PERMISSIONS.PAYMENTS_WEBHOOK_READ],
  // PHASE 1 (payout readiness) — INTENTIONALLY ABSENT:
  //   claims.payout_repair_propose
  //   claims.payout_repair_confirm
  //
  // The two permissions are DEFINED above so the routes can declare them and
  // enforce them, but they are granted to NO role — not `admin`, not `owner`,
  // not an agent, not any future role by default. Widening this map is a
  // separate, explicitly reviewed authorization decision (which administrator
  // identity may release a payout leg, and how proposer/confirmer separation is
  // staffed). Until that decision exists, both endpoints answer 403 for every
  // caller, including the existing seeded administrator, and no repair can be
  // proposed or confirmed through the API at all.
  //
  // This is the "denied by default" requirement expressed in the ONLY place
  // that resolves permissions, so there is no second table to forget.
};

/** Permissions held by this authenticated principal. Unknown roles hold none. */
export function permissionsForAdminUser(user: any): readonly string[] {
  const role = typeof user?.role === 'string' ? user.role : '';
  return ADMIN_ROLE_GRANTS[role] ?? [];
}

export function adminHasPermission(user: any, permission: string): boolean {
  return permissionsForAdminUser(user).includes(permission);
}

/**
 * Express middleware factory. Denies with 403 using the repository's existing
 * 403 body (`{ error: 'Access denied.' }`, identical to every other admin
 * route) so the console's error handling needs no special case.
 *
 * Checks `role === 'admin'` as well: a token whose role is not `admin` (e.g.
 * `admin_pending_2fa`, or a customer/agent token) must never satisfy a claims
 * permission, independent of what the grant table says.
 *
 * 403 (not 404) is correct here: the caller IS authenticated, they simply are
 * not authorized. The repository does not use 404-masking on admin routes.
 */
export function requireAdminPermission(permission: string) {
  return function adminPermissionGuard(req: any, res: any, next: any) {
    if (req.user?.role !== 'admin' || !adminHasPermission(req.user, permission)) {
      return res.status(403).json({ error: 'Access denied.' });
    }
    return next();
  };
}
