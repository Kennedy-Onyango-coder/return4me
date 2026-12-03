import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import https from 'https';
import { fileURLToPath } from 'url';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import rateLimit from 'express-rate-limit';
import { createServer as createViteServer } from 'vite';
import { db, FoundItem, Claim, Agent, Dispute, LedgerEntry, ProvisionAdminError, ItemAssignmentRefusedError, ItemAssignmentOutcome } from './db/database';
import { pool, ensureSchemaUpToDate, isDatabaseConnectionError } from './db/index';
import { AuthService, authenticateJWT, generateToken, verifyToken, toE164Kenyan, hashCode, timingSafeEqualHex, maskPhoneForLog, isAgentActionable, isAdminSessionCurrent, resolveAgentByPhone } from './services/auth';
// Administrative 2FA hardening — authenticated encryption of the admin TOTP
// secret at rest, and the single-use recovery-code primitives.
import { encryptTOTPSecret, decryptTOTPSecret, assertTotpEncryptionKeyConfigured } from './services/totpCrypto';
import { generateRecoveryCodes, hashRecoveryCode, verifyRecoveryCode } from './services/totpRecoveryCodes';
import { AgentMatchingService, geocodeAddress } from './services/agent';
// BATCH B — the two halves of the assignment lifecycle that were missing:
//   matchPendingItemsForOperationalAgent() runs the REAL matcher over the manual
//   queue at the moment an agent becomes operational,
//   notifyAgentAssignedToItem() tells the agent, the finder and any live claimant.
// Both are invoked only from the agent lifecycle points below.
import { matchPendingItemsForOperationalAgent } from './services/agentAutoAssignment';
import { notifyAgentAssignedToItem, notifyAgentUnassignedFromItem } from './services/agentAssignmentNotifications';
// STAGE 3B-3 — the TWO pure policies the manual assignment routes ask rather than
// restating: which item statuses may be assigned or unassigned (the custody
// rule, also enforced inside the data layer's transaction), and what a valid
// administrator reason is. Neither reads a database, so both are unit-tested
// without booting this file.
import {
  describeManualAssignmentRefusal,
  describeManualUnassignmentRefusal,
} from './config/itemAgentAssignmentPolicy';
import { validateAdminAssignmentReason } from './config/adminAssignmentReasonPolicy';
import { geocodeReverse } from './services/geocoding/index.ts';
import {
  renderSendPaymentReceivedEmail,
  renderSendAgentPaymentConfirmedEmail,
  renderSendAdminTransactionLogEmail,
} from './services/email';
// N5 â€” the canonical notification boundary. Both account-activation emails now
// go through it, so each send is recorded in notification_events before it
// happens. Nothing else is migrated in N5; N6/N7/N8/N9 own the remaining
// call sites.
import { NotificationService, buildNotificationIdempotencyKey } from './services/notificationService';
import { newEmailOtpIssuanceId, sendEmailOtp, emailOtpRecipientIsSafe, EMAIL_OTP_UNAVAILABLE_MESSAGE } from './services/emailOtp';
import { smsRateLimit } from './services/smsRateLimit';
// BATCH 1 CORRECTION A — the payout preflight in executeClaimSettlement() must
// ask the SAME two predicates the payout service composes for its simulation
// branch (isPayoutSimulationRequired = "no usable credentials, this would be
// simulated" and isPaymentSimulationEnvironment = "simulation is permitted
// here"), and render the observed NODE_ENV with the same fail-closed helper. One
// simulation policy, evaluated at two seams - never two policies.
import { PaymentService, isDisbursementWalletConfigured, isPlaceholderKey, isPayoutSimulationRequired, isPaymentSimulationEnvironment, describeNodeEnvForRefusal, reconcileWebhookAmount } from './services/payments';
// BATCH 2 — the ONE wallet-routing decision. The settlement executor calls the
// same resolver the payout request seam calls, so a payout wallet that equals
// the declared collection wallet is refused BEFORE any durable marker is
// written, exactly like a missing wallet ID.
import { resolveConfiguredPayoutWalletRouting, describePayoutWalletRoutingForAudit } from './config/walletRouting';
import {
  describeNodeEnvForStartup,
  describeDisbursementWalletForStartup,
  describeSettlementWalletForStartup,
  describeCollectionWalletForStartup,
  describeWalletRoutingGuardForStartup,
} from './config/startupDiagnostics';
// PHASE 3 — one stable reason code and one actionable operator message for every
// settlement refusal, plus the read-only readiness policy the console reuses.
import {
  classifyUnresolvedPayoutRow,
  describeSettlementRefusal,
  settlementRefusalBody,
  type SettlementRefusalCode,
} from './config/settlementRefusal';
import { evaluateSettlementReadiness } from './config/settlementReadiness';
import { SETTLEMENT_DISPUTE_WINDOW_MS, SETTLEMENT_SWEEP_INTERVAL_MS, SETTLEMENT_DISPUTE_WINDOW_LABEL, isAutomaticSettlementCandidate } from './config/settlementPolicy';
// BATCH 3 — the pure rule that compares WHAT was approved with WHAT is about to
// be paid (total + payout ledger rows).
import {
  compareSettlementAuthorization,
  type SettlementAuthorizationVerdict,
} from './config/settlementAuthorizationSnapshot';
// GATE 2 (post-Batch-4) — the read-only description of the approval on file, so
// the Admin Console can show the approved total and the covered payout rows.
// It reads the SAME persisted columns the gate above compares; it decides nothing.
import {
  describeSettlementApproval,
  formatPersistedCurrencyAmount,
} from './config/settlementApprovalDisplay';
import { OcrService } from './services/ocr';
import { getSignedPhotoUrl, uploadBase64Image } from './services/storage';
import { SocialService } from './services/social';
import { shouldResumeFoundItemPublicationAfterAdminReview } from './services/socialPublicationEligibility';
// The ONE authoritative pricing-mode contract (MODE 1 flat override vs MODE 2
// Recovery Fee Engine) and the ONE "what does a new item lock" resolver. The
// admin category route uses them to state — and to audit — which mode a saved
// category is actually in, and what a new item will be charged as a result.
import {
  computeRecoveryFee,
  resolveCategoryPricingMode,
  resolveItemLockedPricing,
} from './services/feeEngine';
import { validateVerificationAnswers, toAgentVerificationEvidence, isAnswerValidationFailure, compareVerificationAnswers } from './services/verificationValidation';
// BATCH 1 (E) — the settlement payout snapshot/format/drift rules live in one
// pure module so the audit trail's CONTENT is decidable by a test, and so a
// destination is never written to the log unmasked.
import {
  buildSettlementPayoutPlan,
  formatSettlementPayoutPlanForAudit,
  settlementDestinationFacts,
  describeSettlementDestinationDrift,
  type SettlementPayoutLeg,
} from './services/settlementPayoutAudit';
// BATCH 1.1 — the ledger-integrity rule for a payout attempt (amount + booked
// destination) is pure and lives here, for the same reason: the executor must
// be able to ASK a testable "does this attempt pay what the ledger booked?"
// instead of re-deriving the answer beside the provider call.
import { resolveSettlementPayoutIntegrity } from './config/settlementPayoutIntegrity';
import {
  CUSTOMER_SESSION_COOKIE,
  CUSTOMER_SESSION_TTL_MS,
  CUSTOMER_OTP_TTL_MS,
  CUSTOMER_OTP_MAX_ATTEMPTS,
  CUSTOMER_OTP_RESEND_MS,
  // N3 â€” email activation gate.
  CUSTOMER_ACTIVATION_TTL_MS,
  // N4 â€” agent email activation. Shares the activation URL conventions and the
  // 24h lifetime, but is a SEPARATE builder and a separate endpoint: an agent
  // link and a customer link mean different things and must never be
  // interchangeable.
  AGENT_ACTIVATION_TTL_MS,
  buildAgentActivationUrl,
  buildAgentActivationEmailHtml,
  buildCustomerActivationUrl,
  buildCustomerActivationEmailHtml,
  customerOtpLastSent,
  toSafeCustomer,
  generateCustomerOtp,
  generateSecureId,
  setCustomerSessionCookie,
  clearCustomerSessionCookie,
  requireCustomerAuth,
  // Phase 7C.3 / F11 â€” optional (non-terminating) session resolution and the
  // additive post-verification journey link. See services/customerAuth.ts.
  resolveOptionalCustomer,
  linkVerifiedClaimToCustomer,
} from './services/customerAuth';
// BATCH 3 - in-app customer notification producers for the authoritative claim
// and payment transitions in this file. In-app only: no delivery, no provider.
import {
  producePaymentReceived,
  produceClaimAutoRejectedFirstPayment,
  produceClaimComplete,
  produceRefundComplete,
} from './services/claimNotificationProducers';

// Phase 7C.7 (R1): isPickupEligibleClaimStatus is the canonical pickup-eligibility
// predicate introduced by Phase 7C.5. /api/claims/lookup now gates its agent
// disclosure with it so that route cannot drift from routes/publicItems.ts.
import { INACTIVE_CLAIM_STATUSES, isPickupEligibleClaimStatus, CLAIM_UNAVAILABLE_MESSAGE, canRecoverExpiredClaimPayment } from './config/claimStatuses';
// E3A - the ONE payout retry-eligibility rule. The settlement executor must not
// re-derive "is this payout safe to send?" locally: it asks this predicate,
// which is also what the data layer's unresolved-payout query uses.
import { isPayoutSubmittable, isPayoutConfirmable } from './config/payoutOutcomes';
import { normalizePayoutRecipientForEvidence, payoutAmountToCents } from './config/payoutEvidence';
// BATCH 1 — the phone-only payout destination policy. Like isPayoutSubmittable
// above, the executor must not re-derive this rule locally: it asks the ONE
// pure predicate, which is exhaustively unit-tested without booting this file.
// It answers a FORMAT/METHOD question only — it does not verify phone
// ownership, M-Pesa registration or provider eligibility.
// B1 — the SAME module also supplies the registration contract: the one method
// string a registration may store, and the pure normaliser that resolves a typed
// destination to its canonical `254XXXXXXXXX` form. Registration therefore
// accepts exactly what the executor will pay, decided by one implementation
// rather than by a second rule written beside the form.
import {
  resolvePayoutBatchEligibility,
  describePayoutDestinationRefusal,
  PERSONAL_MPESA_PAYOUT_METHOD,
  normalizePersonalMpesaPhoneDestination,
  // ADM-007 — the ONE destination masker. The pending-settlement projection
  // below publishes each payout leg's destination only through this function,
  // so an operator can confirm WHO is about to be paid without a full number
  // ever entering the dashboard payload, a screenshot or a browser cache.
  maskPayoutDestinationForLog,
} from './config/payoutDestinations';
// BATCH 1 — the payout-batch verification path (authoritative provider lookup +
// exact transaction-to-leg matching + CAS-guarded confirmation). Imported by
// name so the webhook route receives it as an INJECTED dependency rather than
// re-deriving any of it, and so its behaviour is exercised by tests that never
// boot this file.
import { reconcilePayoutBatchStatus } from './services/payoutReconciliation';
import { PayoutReconciliationScheduler } from './services/payoutReconciliationScheduler';
import { toOwnerSafeAgentView, toOwnerSafeClaimView, toOwnerSafeItemView } from './services/ownerSafeViews';
// Phase 7B: the shared public (unauthenticated) item read model. getRoughArea
// moved here from this file so the public search route and the new public
// item-detail route cannot drift apart in how they coarsen an agent address.
import { toPublicItemView, getRoughArea } from './services/publicItemView';
import { toAdminSafeAgentView, toAdminSafeItemView, toAdminSafeDisputeView, toAdminSafeAgentDocumentsView, toAdminSafeLedgerEntry, toAdminSafeAuditLog, toAdminSafeAuditLogWindow } from './services/adminSafeViews';
import { registerCustomerClaimRoutes } from './routes/customerClaims';
// Batch 1: the customer notification USER layer. Registered separately from
// server.ts for the same reason as the other route modules â€” this file boots the
// application at import time and cannot be imported by a test.
import { registerCustomerNotificationRoutes } from './routes/customerNotifications';
// Batch 2: customer account data and session security (H9, H10, G1, G2, G3).
// Registered separately for the same reason as the other route modules â€” this
// file boots the application at import time and cannot be imported by a test.
import { registerCustomerAccountRoutes } from './routes/customerAccount';
import { registerAdminDisputeRoutes } from './routes/adminDisputes';
// PHASE 16.1 BATCH 1A â€” the public category list and the admin category-creation
// action, extracted so the admin-create â†’ GET /api/categories propagation chain
// can be exercised over real HTTP (same pattern as routes/adminDisputes.ts).
import { registerPublicCategoryRoutes, registerAdminCategoryRoutes } from './routes/categories';
import { registerAdminClaimRoutes } from './routes/adminClaims';
// PHASE 1 (payout readiness) — the two dual-controlled payout repair endpoints.
// Registered explicitly (never by a wildcard) so their permission guards are
// visible at the registration site. Both permissions are granted to NO role.
import { registerAdminPayoutRepairRoutes } from './routes/adminPayoutRepair';
// D-2B-B — the settlement approval/initiation endpoints live here (not in the
// deliberately read-only routes/adminClaims.ts) because they are mutations and
// because their executor, executeClaimSettlement(), is defined in this module.
// The permission guard is reused so the actions are permissioned exactly like
// the claims read routes.
import { ADMIN_PERMISSIONS, requireAdminPermission } from './services/adminPermissions';
import { registerAdminLostReportRoutes } from './routes/adminLostReports';
// GATE C / STAGE C2 — the read-only webhook-delivery log. A separate module for
// the same reason as every other admin read: an HTTP integration test can mount
// the REAL handler behind the REAL authenticateJWT, requireCurrentAdminSession and
// payments.webhook_read guard chain.
import { registerAdminWebhookDeliveryRoutes } from './routes/adminWebhookDeliveries';
import { registerPublicItemRoutes } from './routes/publicItems';
// Phase 9A: the customer lost-item reporting routes. Registered the same way as
// the customer-claim routes below so an HTTP test can mount the real handlers.
import { registerLostReportRoutes } from './routes/lostReports';
// The canonical document-number hasher. Moved out of this file verbatim in
// Phase 9A so the found-item report route (which also hashes identifiers) and
// the new lost-item report route share ONE implementation instead of drifting
// copies. Behaviour is unchanged â€” see services/documentHash.ts.
import { hashDocument } from './services/documentHash';
// PHASE 9D: the found-item county input rule (required + canonical, never
// inferred). Extracted so the rule is unit-testable rather than trapped in the
// handler â€” the same pattern routes/lostReports.ts uses. It delegates to the
// ONE canonical resolver (`resolveCountyName` in config/kenyaCounties.ts), so
// this file needs no county list and no second implementation.
import { resolveFoundCountyInput, FOUND_COUNTY_MESSAGES, itemMatchesCanonicalCounty } from './services/foundItemCounty';
// PHASE 16.1 (GEO-16-01): the ONE canonical county resolver, reused by the
// public county search filter and the admin lost-report county filter. This
// file keeps no county list and no alias table of its own.
import { resolveCountyName } from './config/kenyaCounties';
import { resolveAdministrativeUnitId } from './config/kenyaAdministrativeUnits';
// STAGE 3B-6A/B/D — the ONE geography vocabulary for agent service-area
// correction, stranded-item classification and the manual-assignment county
// check. Pure modules: no database handle, no geocoder, no boundary data.
import {
  assessAssignmentGeography,
  describeGeographyLabel,
  validateAgentGeographyCorrection,
  OUT_OF_COUNTY_ASSIGNMENT_ACKNOWLEDGEMENT_MESSAGE,
  type AssignmentGeographyAssessment,
} from './services/agentGeography';
import {
  summariseStrandedItems,
  describeStrandedItemsHeadline,
} from './services/agentStrandedItems';
// STAGE 3B-6B — the console-wide stranded-item queue. A pure classifier over
// rows this server reads: it decides nothing itself, it asks the shared
// eligibility (isAgentActionable) and custody
// (describeManualUnassignmentRefusal) predicates, and it writes nothing.
import {
  buildStrandedItemsQueue,
  toStrandedQueueAgent,
  type StrandedQueueAgent,
} from './services/strandedItemsQueue';
// P14A (P14-05): the ONE authoritative vocabulary for
// `categories.public_clue_style`. The admin category routes validate against
// this list instead of re-typing it, so the console can configure the masking
// policy the public-recognition service actually implements.
import { isPublicClueStyle, PUBLIC_CLUE_STYLES } from './services/publicRecognition';
// PHASE 16.1 BATCH 1 (CAT-01 / CAT-07 / CAT-19): the ONE category input rule.
// Validates a category id against the LIVE `db.getCategories()` list before any
// write or search filter (so an unknown id is a controlled 400, never a
// foreign-key 500) and parses the numeric Recovery Fee Engine fields an admin
// may configure. This file keeps no category list of its own.
import {
  CATEGORY_MESSAGES,
  resolveCategoryId,
  parseCategoryNumber,
} from './services/categoryValidation';
// PHASE 16.1 BATCH 2 (CAT-09): the PUBLIC category DTO. `GET /api/categories` is
// unauthenticated, so it serves an explicit whitelist of the fields the public
// UX actually reads â€” never the raw configuration row. The admin console keeps
// the complete record over `GET /api/admin/categories`.
//
// PHASE 16.1 BATCH 1A: that DTO (like `validateCategoryIdFormat` above) is now
// applied by the category routes in routes/categories.ts, which were extracted so
// the admin-create â†’ public-read propagation chain can be exercised over real
// HTTP â€” so server.ts no longer imports them directly.
// PHASE 9D: the ONE coordinate validator (finite + in-range, explicit
// null-handling so a valid 0 is not discarded).
import { normalizeCoordinateInput } from './services/coordinates';
// P2-A1: isValidImageSignature and maskName moved here from module-local
// definitions in this file, so the extracted Finder report routes and the
// routes that still use them inline share ONE implementation.
import { isValidImageSignature, isBrowserDisplayableImageSignature, maskName } from './services/imageSignature';
// P2-A1: the Finder report / photo-analyze routes were extracted verbatim so
// they can be mounted for real HTTP integration testing (server.ts calls
// startServer() at import time and cannot be imported by a test).
import { registerFinderReportRoutes } from './routes/finderReport';
import { registerFinderTrackingRoutes } from './routes/finderTracking';
// P2-A2: the public discovery search route was extracted verbatim so it can be
// mounted for real HTTP integration testing.
import { registerPublicSearchRoutes } from './routes/publicSearch';
// P2-A3.1: claim submission and the claim OTP pair were extracted verbatim so
// they can be mounted for real HTTP integration testing.
import { registerClaimRoutes } from './routes/claims';
import { registerClaimPaymentRoutes } from './routes/claimPayments';
// P2-A3.3: the IntaSend collection webhook was extracted verbatim so it can be
// mounted for real HTTP integration testing. processClaimPaymentConfirmed and
// sendServerError are INJECTED, not moved or duplicated: the payment-confirmation
// logic is shared with the dev-only simulator below and must stay a single
// implementation.
// COLLECTION FAILURE RECONCILIATION. The webhook route delegates every
// non-COMPLETE collection event here; THIS file supplies the real payment
// session store, the authoritative provider lookup, the ONE canonical
// confirmation function and the audit sink. The route therefore keeps no
// financial logic of its own, and the decision table is unit-testable without a
// database or a network (see services/collectionFailureReconciliation.ts).
import { reconcileCollectionFailureEvent as reconcileCollectionFailure } from './services/collectionFailureReconciliation';
import { registerWebhookRoutes } from './routes/webhooks';
// GATE C / STAGE C2 — durable, read-only webhook-delivery records. The recorder is
// composed HERE and injected into the webhook route, which is the same pattern the
// route already uses for every financial dependency. It cannot change what a
// provider is told: every method swallows its own failure, so a broken record
// leaves the delivery unreconciled in the log and never alters the response.
import { createWebhookDeliveryLog } from './services/webhookDeliveryLog';
// P2-A3.4A: the four Agent physical item-handling routes were extracted verbatim
// into routes/agentOps.ts so they can be mounted for real HTTP integration
// testing. confirm-viewing and confirm-handover deliberately remain inline.
import { registerAgentOperationalRoutes } from './routes/agentOps';
// AGENT DASHBOARD BATCH 2 — payout destination settings and the admin review
// workflow. Deliberately a SEPARATE module: agentOps.ts owns exactly six
// registrations and a test pins that count, and this feature is a different
// concern (money destination, verification, admin approval).
import { registerAgentPayoutSettingsRoutes } from './routes/agentPayoutSettings';
import { claimStatusPollLimiter, paymentSessionStatusLimiter } from './config/claimStatusPollLimiter';
// Server-authoritative payment timing policy. The claim-level window is 24
// HOURS (the product requirement) and is deliberately distinct from the short
// per-attempt STK session window — see config/paymentWindows.ts for why the two
// must never be collapsed back into one number.
import { hasClaimPaymentWindowElapsed } from './config/paymentWindows';
// THE ONE payment-reconciliation SELECTION predicate, shared with the on-demand
// payment-session status route (routes/claimPayments.ts) so the two recovery
// entry points can never drift apart on which sessions are worth a provider
// lookup. It is a selection decision only: every selected session is still
// authorised by processClaimPaymentConfirmed's own gates and the atomic CAS.
import { isPaymentReconciliationEligible } from './config/paymentReconciliation';
// GATE C / STAGE C1 - the payment-confirmation OUTCOME CONTRACT.
//
// `processClaimPaymentConfirmed` used to return `string | null`, where `null`
// meant eleven different refusals, so the IntaSend callback route had no way to
// distinguish "already reconciled" from "provider unavailable" from "amount
// mismatch" and acknowledged all of them as success. It now returns the closed
// union below, and this is the only vocabulary any caller uses.
import {
  alreadyReconciledPaymentConfirmation,
  describePaymentConfirmationOutcome,
  isReconciledPaymentConfirmation,
  pickupCodeFromOutcome,
  reconciledPaymentConfirmation,
  refusePaymentConfirmation,
  type PaymentConfirmationOutcome,
} from './config/paymentConfirmationOutcome';
// PHASE 10 (F-1): the ONE server-port resolver. This file previously hardcoded
// the listen port and ignored the environment, which breaks port-injecting
// container platforms (see config/serverPort.ts for the full reasoning).
import { resolveServerPort } from './config/serverPort';
// PHASE 10 (F-5): the ONE Sentry-DSN acceptability policy. Shared with the
// browser bundle (main.tsx) so "is Sentry actually configured?" has a single
// implementation instead of two drifting copies.
import { isSentryDsnUsable, sentryDsnProblem, sentryDsnProblemLabel } from './config/sentryDsn';
// Phase 12: containment-checked resolution of /src/* sourcemap requests (see the
// module's own documentation for the traversal defect it replaces).
import { resolveContainedSourcePath } from './utils/safeStaticPath';
// BATCH S1: the request-log redactor. The [HTTP] logger below logs the request
// URL, and activation links carry a one-time credential in the query string
// (?token=...), so what may be written to the log is decided in ONE pure place
// (see the module's own documentation for the defect and the matching rules).
import { redactRequestUrlForLog } from './utils/safeRequestLog';
// BATCH 1 / P2 (SEO): the P1 page-request planner and the pure head injector
// that writes its plan into the document. Both are dependency-free, so the
// production HTML path gains no database read, no network call and no state.
import { planPageRequest } from './utils/publicRoutes';
import { metadataForPath } from './utils/seoMetadata';
import {
  applySeoHead,
  notFoundDocument,
  NOINDEX_ROBOTS_DIRECTIVE,
  type SeoHeadPlan,
} from './utils/seoHead';
// PHASE 10 (F-2): the escrow-holdings aggregate. The admin "Escrow Funds Held"
// card previously displayed a claim COUNT where a monetary total belongs.
import { computeEscrowFundsHeld, computeMoneyInFlight, computeUnresolvedPayouts } from './services/escrowFunds';
// PROGRAMME 1 / WS1 + WS2 + WS5: the payout-integrity verdicts. PURE, and it
// re-uses the settlement executor's own resolvePayoutLegEligibility(), so the
// console's 'this hub cannot be paid' verdict and the executor's refusal can
// never disagree. It returns MASKED destinations only, and it reads the agent
// rows already loaded by the dashboard route below — no new query.
import { computeAgentPendingEarnings, countAgentPayoutIneligible, resolveAgentPayoutEligibility } from './services/agentPayoutEligibility';
// PROGRAMME 1 / WS4: the bounded-window contract for GET /api/admin/audit-logs.
// The window size is the SERVER's decision (a request outside it is refused, not
// clamped), which is why the rule lives in config rather than in the route.
import { readAuditLogWindowRequest } from './config/auditLogWindow';
// N3 note: the activation email reuses the EXISTING EmailService (its provider
// adapter under services/notificationProviders.ts), whose `send()` already fails
// closed in production â€” it returns false when Resend has no usable credentials
// and true only on real provider acceptance (or the explicit dev/sandbox
// outbox). That boolean is the signal the activation gate depends on, so no new
// mailer is introduced.
// PHASE 10 (F-4): the dev payment-simulation gate, extracted so it is testable.
// This predicate was private to this file, which cannot be imported by a test
// (it boots the application on import), so the gate that protects a
// money-faking endpoint had no regression coverage at all. The logic is
// unchanged â€” see config/devPaymentSimulation.ts.
import {
  resolveDevPaymentSimulationEnabled,
  resolveSimulatedAttemptReference,
} from './config/devPaymentSimulation';
import { getAdminNotificationEmail } from './config/adminNotificationEmail';
import { assertEmailTransportConfiguration } from './config/emailConfig';
import {
  runNotificationRetrySweep,
  retryNotificationEvent,
  isRetryableEventType,
  RETRYABLE_EVENT_TYPES,
} from './services/notificationRetry';
import bcrypt from 'bcryptjs';
import * as Sentry from '@sentry/node';
import * as OTPAuth from 'otpauth';

// TLS COMPATIBILITY FIX: some external APIs we call (notably Africa's Talking's
// AWS-hosted SMS endpoint) issue a mid-handshake TLS renegotiation that Node.js's
// bundled OpenSSL can fail on with "EPROTO ... wrong version number", even though
// the exact same connection succeeds via curl or other TLS stacks (e.g. Windows
// SChannel). Forcing TLS 1.2 avoids this specific renegotiation behavior. This is
// applied process-wide and automatically on every boot, so it does not depend on
// remembering to set NODE_OPTIONS manually in each terminal session.
https.globalAgent.options.minVersion = 'TLSv1.2';
https.globalAgent.options.maxVersion = 'TLSv1.2';

// Load main .env
dotenv.config();

// Fall back to .env.example ONLY in non-production environments if required variables are missing
if (process.env.NODE_ENV !== 'production') {
  if (!process.env.JWT_SECRET || !process.env.DOC_HASH_SALT) {
    const fallbackPath = path.resolve(process.cwd(), '.env.example');
    if (fs.existsSync(fallbackPath)) {
      dotenv.config({ path: fallbackPath });
    }
  }
}

function scrubPii(obj: any): any {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) {
    return obj.map(scrubPii);
  }
  const result = { ...obj };
  const piiKeys = ['nationalid', 'national_id', 'phone', 'email', 'password', 'passcode', 'signature', 'token', 'secret', 'key'];
  for (const key of Object.keys(result)) {
    if (piiKeys.some(pii => key.toLowerCase().includes(pii))) {
      result[key] = '[REDACTED]';
    } else if (typeof result[key] === 'object') {
      result[key] = scrubPii(result[key]);
    }
  }
  return result;
}

// toOwnerSafeAgentView / toOwnerSafeClaimView / toOwnerSafeItemView were moved
// VERBATIM to services/ownerSafeViews.ts in Phase 2 so the customer dashboard
// reuses the exact same masking rules rather than keeping a second copy of
// security-relevant logic. They are imported above.

// Hand-built (never `.spread`) DTO for a payment session returned to the owner
// flow. Contains ONLY the fields the owner payment UI needs and safe-to-show
// operational status â€” never the provider secret, never raw provider internals.
// payer_phone is returned (it is the user's own number, entered this session,
// and the UI must show which number received the prompt); it is NOT the claim's
// owner_phone unless the user chose the same number.
// SC-9: single source of truth for "may the fake-payment endpoint run here?".
//
// Deliberately stricter than the general dev-convenience gate. This endpoint
// writes an AUTHORITATIVE payment confirmation (claims.status -> escrow_held and
// claims.paid_at), so it must not be reachable merely because NODE_ENV is not
// 'production' (an unset NODE_ENV is the classic configuration mistake), and it
// must not share a flag with a non-money feature like OTP bypass. All three
// conditions are required, and boot() refuses to start in production if the
// money-specific flag is set at all.
function isDevPaymentSimulationEnabled(): boolean {
  // PHASE 10 (F-4): the logic now lives in config/devPaymentSimulation.ts so it
  // can be unit-tested (this module cannot be imported by a test). The three
  // process.env reads â€” and therefore the gate's behaviour â€” are unchanged; this
  // wrapper exists only so every existing call site in this file keeps working
  // untouched.
  return resolveDevPaymentSimulationEnabled(
    process.env.NODE_ENV,
    process.env.ALLOW_MOCK_OTP_BYPASS,
    process.env.ENABLE_DEV_PAYMENT_SIMULATION,
  );
}


function checkSecret(name: string, val: string | undefined, minLen: number = 32) {
  if (!val) {
    throw new Error(`FATAL: ${name} environment variable is missing. The app refuses to boot.`);
  }
  if (val.length < minLen) {
    throw new Error(`FATAL: ${name} must be at least ${minLen} characters long. The app refuses to boot.`);
  }
  if (
    val.includes('REPLACE_WITH') ||
    val.includes('PLACEHOLDER') ||
    val === 'REPLACE_WITH_STRONG_RANDOM_VALUE_MIN_32_CHARS'
  ) {
    throw new Error(`FATAL: ${name} is configured with a default placeholder value. For production security, please configure a real high-entropy secret.`);
  }
}

// Enforce strict secrets checking at startup ONLY in production
//
// P2-A4: this whole block was module-level. It is a STARTUP guard, and it now
// lives in assertBootSecrets() below, which startServer() calls before anything
// else. The `else` branch (development warnings) is NOT part of the boot
// contract â€” it is advisory logging, so it runs on import exactly as before.
if (process.env.NODE_ENV === 'production') {
  // Intentionally empty here; see assertBootSecrets().
} else {
  const warnSecret = (name: string, val: string | undefined) => {
    if (!val) {
      console.warn(`WARNING: ${name} environment variable is missing in development.`);
    } else if (
      val.length < 32 ||
      val.includes('REPLACE_WITH') ||
      val.includes('PLACEHOLDER') ||
      val === 'REPLACE_WITH_STRONG_RANDOM_VALUE_MIN_32_CHARS'
    ) {
      console.warn(`WARNING: ${name} is using a default placeholder or short value in development. Please configure a real high-entropy secret in production.`);
    }
  };
  warnSecret('JWT_SECRET', process.env.JWT_SECRET);
  warnSecret('DOC_HASH_SALT', process.env.DOC_HASH_SALT);
}

const realEnvExists = fs.existsSync(path.resolve(process.cwd(), '.env'));

// Initialize Sentry early
//
// PHASE 10 (F-5): the previous guard below only rejected an empty value and the
// literal substring 'REPLACE_WITH', and the success line was printed purely
// because Sentry.init() had not thrown. Sentry.init() does NOT throw on an
// unusable DSN â€” it logs its own "Invalid Sentry Dsn" warning and returns â€” so
// the application announced error tracking as live while no event could ever be
// delivered, which is worse than not having it at all.
//
// The acceptability policy now lives in config/sentryDsn.ts (the same module the
// browser bundle uses). The messages state exactly what was established: that
// the DSN passed the application's own configuration policy and that
// Sentry.init() ran. They deliberately do NOT claim the provider accepted the
// DSN â€” verifying that needs network I/O, which this boot path does not perform.
const sentryDsnBackend = process.env.SENTRY_DSN_BACKEND;
const sentryBackendDsnProblem = sentryDsnProblem(sentryDsnBackend);
// Kept as a boolean with this exact name: the Express error handler registration
// near app.listen() is gated on it.
const isSentryBackendEnabled = isSentryDsnUsable(sentryDsnBackend);

if (isSentryBackendEnabled) {
  try {
    Sentry.init({
      dsn: sentryDsnBackend,
      tracesSampleRate: 1.0,
      beforeSend(event) {
        // Redact any PII from request body, context, or breadcrumbs
        if (event.request && event.request.data) {
          try {
            if (typeof event.request.data === 'string') {
              let parsed = JSON.parse(event.request.data);
              parsed = scrubPii(parsed);
              event.request.data = JSON.stringify(parsed);
            } else if (typeof event.request.data === 'object') {
              event.request.data = scrubPii(event.request.data);
            }
          } catch (e) {}
        }
        return event;
      }
    });
    console.log('[SENTRY] Backend error tracking initialised with a configured, well-formed DSN (PII scrubbing active). Provider-side delivery is not verified at boot.');
  } catch (err) {
    // Initialisation itself failed. Report that â€” never success.
    console.error('[SENTRY ERROR] Failed to initialize Sentry:', err);
  }
} else {
  // A non-null problem is guaranteed here (isSentryDsnUsable was false), and
  // `?? 'missing'` keeps the type narrow without a non-null assertion.
  console.log(`[SENTRY] Backend error tracking is DISABLED â€” Sentry DSN is ${sentryDsnProblemLabel(sentryBackendDsnProblem ?? 'missing')}. No error events will be sent.`);
}


// Startup environment configuration log
console.log('================================================================');
console.log('                   RETURN4ME ENVIRONMENT CHECK                  ');
console.log('================================================================');
console.log(`.env File Detected:      ${realEnvExists ? '[OK] Yes' : '[MISSING] No (Using default fallback process envs/example)'}`);
// PHASE 4 — the OBSERVED environment, not an assumption. Every enforcement
// statement below is conditional on this exact value.
console.log(`NODE_ENV:                ${describeNodeEnvForStartup(process.env)}`);
console.log(`DATABASE_URL:            ${process.env.DATABASE_URL ? '[SET] Present' : '[MISSING] Missing'}`);
console.log(`JWT_SECRET:              ${process.env.JWT_SECRET ? '[SET] Present' : '[MISSING] Missing'}`);
console.log(`DOC_HASH_SALT:           ${process.env.DOC_HASH_SALT ? '[SET] Present' : '[MISSING] Missing'}`);
console.log(`ADMIN_PASSCODE:          ${process.env.ADMIN_PASSCODE ? '[SET] Present' : '[MISSING] Missing'}`);
console.log(`INTASEND_PUBLISHABLE:    ${process.env.INTASEND_PUBLISHABLE_KEY ? '[SET] Present' : '[MISSING] Missing'}`);
console.log(`INTASEND_SECRET:         ${process.env.INTASEND_SECRET_KEY ? '[SET] Present' : '[MISSING] Missing'}`);
// PHASE 4 — the disbursement wallet is reported by CONFIGURATION and by
// ENFORCEMENT separately, and only its last four characters are shown. Outside
// production a value is declared but never enforced or sent to a sandbox
// provider, so it is NOT reported as "OK".
console.log(`INTASEND_WALLET_ID:      ${describeDisbursementWalletForStartup(process.env)}`);
// The optional settlement-wallet identity (declaration only; routes nothing).
const bootWalletRouting = resolveConfiguredPayoutWalletRouting();
console.log(`INTASEND_SETTLEMENT_WALLET: ${describeSettlementWalletForStartup(process.env)}`);
// PHASE 5 — OPTIONAL COLLECTION-WALLET SELECTOR (default off, production only).
// Configuration and effect are reported separately, and only the masked tail is
// ever printed. Provider support for wallet_id on the STK endpoint is an
// account-owner confirmation, not something this banner can verify.
console.log(`INTASEND_COLLECTION_WALLET: ${describeCollectionWalletForStartup(process.env)}`);
console.log(`WALLET ROUTING GUARD:    ${describeWalletRoutingGuardForStartup(bootWalletRouting, process.env)}`);
if (bootWalletRouting.code === 'payout_wallet_is_settlement_wallet') {
  console.warn('WALLET ROUTING: [ENFORCED REFUSAL] INTASEND_DISBURSEMENT_WALLET_ID equals INTASEND_SETTLEMENT_WALLET_ID. In production every payout initiation will refuse until the two wallet IDs differ.');
}
console.log(`ALLOW_MOCK_OTP_BYPASS:   ${process.env.ALLOW_MOCK_OTP_BYPASS === 'true' ? '[WARNING] ENABLED (Insecure)' : '[OK] Disabled'}`);
console.log(`GEMINI_API_KEY:          ${process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY' ? '[OK] Configured (Real OCR Active)' : '[WARNING] Missing or placeholder'}`);
console.log(`GROQ_API_KEY:            ${process.env.GROQ_API_KEY && process.env.GROQ_API_KEY !== 'MY_GROQ_API_KEY' ? '[OK] Configured (Secondary OCR Active)' : '[WARNING] Missing or placeholder'}`);
console.log('================================================================');
console.log('Database pool created, SSL enabled');
console.log('================================================================');

// Startup check for real Gemini API key in a freshly-cloned/example state
const geminiKey = process.env.GEMINI_API_KEY || '';
const isRealGoogleKey = /^(AQ\.[A-Za-z0-9_-]+|AIzaSy[A-Za-z0-9_-]+)$/.test(geminiKey);
const isFreshlyCloned = !realEnvExists ||
  process.env.JWT_SECRET === "REPLACE_WITH_STRONG_RANDOM_VALUE_MIN_32_CHARS" ||
  process.env.ADMIN_PASSCODE === "REPLACE_WITH_STRONG_PASSCODE_MIN_12_CHARS" ||
  process.env.DOC_HASH_SALT === "REPLACE_WITH_STRONG_RANDOM_VALUE_MIN_32_CHARS" ||
  process.env.INTASEND_PUBLISHABLE_KEY === "REPLACE_WITH_INTASEND_PUBLISHABLE_KEY" ||
  process.env.INTASEND_SECRET_KEY === "REPLACE_WITH_INTASEND_SECRET_KEY" ||
  // BATCH 1B: the documented disbursement-wallet placeholder counts as a
  // still-unconfigured marker too. Both production payout gates reject it (they
  // share isDisbursementWalletConfigured() in services/payments.ts), so a
  // deployment that copied .env.example is detected as freshly cloned here.
  process.env.INTASEND_DISBURSEMENT_WALLET_ID === "REPLACE_WITH_KES_WORKING_WALLET_ID";

if (isRealGoogleKey && isFreshlyCloned) {
  console.warn("\n!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!");
  console.warn("[WARNING]  SECURITY WARNING: REAL GOOGLE API KEY DETECTED IN UNCONFIGURED STATE!");
  console.warn("Your GEMINI_API_KEY format matches a real Google API key (starts with 'AQ.' or 'AIzaSy').");
  console.warn("However, the application appears to be running in an unconfigured, freshly-cloned,");
  console.warn("or example fallback state where standard security placeholders are still active.");
  console.warn("Please ensure you do NOT commit your real API keys or secrets to public repositories");
  console.warn("or .env.example. Use a secure, untracked .env file for secrets instead.");
  console.warn("!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!\n");
}

// Enforce strict presence and safety of secrets at startup.
//
// P2-A4: this block used to run at MODULE IMPORT. That is a boot guard being
// executed as an import side effect, which is why importing this file under the
// test runner threw "FATAL: ... refuses to boot" before a single assertion ran â€”
// the test environment deliberately blanks provider credentials (see
// setup.testEnv.ts, which exists to stop the suite dispatching real SMS).
//
// These checks belong to STARTUP, as their own comment says. They now run as
// the FIRST statement of startServer(), i.e. before the schema migration,
// before the admin seed and before app.listen() â€” so a production deployment
// with missing secrets still refuses to serve traffic, exactly as before.
// The only behavioural difference is that merely importing the module no longer
// aborts the process.
function assertBootSecrets() {
  // Platform-wide policy: all notifications are delivered by email; SMS is disabled.
  console.log('[BOOT] SMS delivery is disabled by platform policy. All notifications use email.');

  // P2-A4: the production-only strict block used to run at MODULE IMPORT. It is
  // a STARTUP guard, so it now runs from the boot path like the rest of this
  // function. Under test NODE_ENV is 'test', so it never fired there anyway â€”
  // but leaving boot policy in the import path meant a production-mode import
  // could abort a process that only wanted the app object.
  if (process.env.NODE_ENV === 'production') {
    checkSecret('JWT_SECRET', process.env.JWT_SECRET, 32);
    checkSecret('DOC_HASH_SALT', process.env.DOC_HASH_SALT, 32);
    // Administrative 2FA hardening: TOTP secrets are encrypted at rest with
    // AES-256-GCM, so a production deployment MUST supply a valid 32-byte
    // TOTP_ENCRYPTION_KEY. Without it the server could neither stage a new
    // enrollment nor decrypt an existing one; failing closed here (with a
    // secret-free error) is safer than booting into an admin-2FA-broken state.
    // Non-production is a no-op (a deterministic key is derived from JWT_SECRET).
    assertTotpEncryptionKeyConfigured();
    if (!process.env.ADMIN_PASSCODE || process.env.ADMIN_PASSCODE === '4114' || process.env.ADMIN_PASSCODE === '1234') {
      throw new Error('FATAL: In production mode, ADMIN_PASSCODE must be configured and cannot use weak default codes like 4114 or 1234.');
    }
    if (process.env.ALLOW_MOCK_OTP_BYPASS === 'true') {
      throw new Error('FATAL: ALLOW_MOCK_OTP_BYPASS is set to true in production mode. This is extremely insecure and is strictly forbidden.');
    }
    // SC-9: the dev payment simulator moves a claim to escrow_held with NO real
    // money. It must never be reachable in a production configuration, and a
    // deployment that sets its flag by mistake must fail loudly at boot rather
    // than serve a fake payment endpoint.
    if (process.env.ENABLE_DEV_PAYMENT_SIMULATION === 'true') {
      throw new Error('FATAL: ENABLE_DEV_PAYMENT_SIMULATION is set to true in production mode. This endpoint fabricates payment confirmation without any real transfer and is strictly forbidden in production.');
    }
    // IntaSend placeholder checks remain mandatory for real payment safety.
    // Notification delivery is email-only and has no SMS provider dependency.
    if (isPlaceholderKey(process.env.INTASEND_PUBLISHABLE_KEY) || isPlaceholderKey(process.env.INTASEND_SECRET_KEY)) {
      throw new Error('FATAL: INTASEND_PUBLISHABLE_KEY / INTASEND_SECRET_KEY are missing or still placeholder values in production mode. Without real keys, all M-Pesa payments would be silently simulated as successful with no real money moving. The app refuses to boot.');
    }
    if (isPlaceholderKey(process.env.INTASEND_WEBHOOK_CHALLENGE)) {
      throw new Error('FATAL: INTASEND_WEBHOOK_CHALLENGE is missing or still a placeholder value in production mode. Without it, IntaSend collection webhooks cannot be authenticated (the current IntaSend contract authenticates with the configured challenge, not an HMAC signature), and the app refuses to boot rather than accept unverified payment confirmations.');
    }

  }

  // Presence checks that apply in EVERY environment (not just production), so a
  // misconfigured deployment cannot start at all.
  if (!process.env.JWT_SECRET) {
    throw new Error('FATAL: JWT_SECRET environment variable is missing. The app refuses to boot.');
  }
  if (process.env.JWT_SECRET.length < 32) {
    throw new Error('FATAL: JWT_SECRET must be at least 32 characters long. The app refuses to boot.');
  }
  if (!process.env.DOC_HASH_SALT) {
    throw new Error('FATAL: DOC_HASH_SALT environment variable is missing. The app refuses to boot.');
  }
  if (!process.env.ADMIN_PASSCODE) {
    throw new Error('FATAL: ADMIN_PASSCODE environment variable is missing. The app refuses to boot.');
  }
  if (process.env.ADMIN_PASSCODE.length < 12) {
    throw new Error('FATAL: ADMIN_PASSCODE must be at least 12 characters long. The app refuses to boot.');
  }
  if (!process.env.INTASEND_PUBLISHABLE_KEY) {
    throw new Error('FATAL: INTASEND_PUBLISHABLE_KEY environment variable is missing. The app refuses to boot.');
  }
  if (!process.env.INTASEND_SECRET_KEY) {
    throw new Error('FATAL: INTASEND_SECRET_KEY environment variable is missing. The app refuses to boot.');
  }


  // TRANSACTIONAL EMAIL (Resend). This is the SAME rule the sender applies,
  // called from the same boot path as the secret assertions above.
  //
  // PRODUCTION: throws without a usable RESEND_API_KEY. There is no console
  // outbox in production (the transport fails closed), so a deployment without
  // a provider would serve traffic while unable to send ANY transactional
  // email — not the activation link that verifies an account, not the payment
  // confirmation that releases an item from an agent. Refusing to start is
  // strictly safer than appearing healthy while silently unable to complete
  // those flows, and this is exactly what the missing-secret checks above do.
  //
  // NON-PRODUCTION: never throws — it warns, because the dev/test transport has
  // a deliberate console outbox, which makes an unconfigured machine fully
  // workable. A resolvable-but-risky configuration (Resend's shared sandbox
  // sender, or no Reply-To) warns in BOTH modes instead of throwing: it can
  // still deliver, and a staging operator is allowed to choose it.
  //
  // Deliberately NOT re-implemented here: the definition of "usable key" lives
  // in config/emailConfig.ts and is shared with the transport, because a guard
  // that accepts what the sender rejects (or vice versa) is how a deployment
  // ends up "validated" against a rule nothing follows.
  assertEmailTransportConfiguration();
}

// PHASE 10 (F-1): the listen port is now configuration-driven.
//
// This was `const PORT = 3000;` â€” a hardcoded constant that ignored the
// environment entirely. Managed container platforms (Cloud Run, which
// .env.example's own comments describe this app as targeting) inject PORT and
// route traffic and health checks to the port they assigned, so a server that
// ignores it can report a successful boot while receiving no traffic at all.
//
// An ABSENT PORT keeps the long-standing 3000 default, so local development is
// unchanged. An INVALID PORT also falls back to 3000 â€” a typo in an environment
// variable must never be the reason the service is down â€” but the rejection is
// reported below rather than swallowed, because a silently ignored
// misconfiguration is exactly what this phase removes. Port 0 is rejected
// deliberately; see config/serverPort.ts.
const serverPortResolution = resolveServerPort(process.env.PORT);
const PORT = serverPortResolution.port;

if (serverPortResolution.source === 'env') {
  console.log(`[CONFIG] Server port ${PORT} resolved from the PORT environment variable.`);
} else if (serverPortResolution.rejectedRawValue !== null) {
  console.warn(
    `[CONFIG] WARNING: PORT was set to "${serverPortResolution.rejectedRawValue}", which is not a valid TCP port (a whole number from 1 to 65535). ` +
    `Falling back to the default port ${PORT}. Fix PORT in the deployment environment; the value provided was ignored.`
  );
} else {
  console.log(`[CONFIG] PORT is not set; using the default server port ${PORT}.`);
}

// The handover review period defaults to 30 minutes and can be adjusted
// with RETURN4ME_SETTLEMENT_REVIEW_WINDOW_MINUTES. The chosen duration is
// captured in each claim's settle_at deadline; existing claims are unchanged.
const DISPUTE_WINDOW_MS = SETTLEMENT_DISPUTE_WINDOW_MS;

// Rate Limiters Configuration
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'production' ? 1000 : 10000, // 1000 in prod, 10000 in dev/testing
  standardHeaders: true,
  legacyHeaders: false,
  validate: false,
  message: { error: 'Too many requests, please try again later.' }
});

const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per 15 minutes per IP
  standardHeaders: true,
  legacyHeaders: false,
  validate: false,
  message: { error: 'Too many administrator sign-in attempts. Please wait 15 minutes and try again.' }
});

// Administrative 2FA hardening. Bounded attempts for the security-sensitive 2FA
// management endpoints (setup / confirm / disable). Each requires a
// password re-check and/or a valid code, so without a ceiling a stolen admin
// session could brute-force the 6-digit confirm code or the account password.
// Same express-rate-limit approach as the existing admin login limiter. The
// login-time second factor (verify-2fa, both TOTP and recovery code) reuses
// adminLoginLimiter above rather than duplicating a bucket.
const adminTwoFactorLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 attempts per 15 minutes per IP
  standardHeaders: true,
  legacyHeaders: false,
  validate: false,
  message: { error: 'Too many 2FA management attempts. Please wait 15 minutes and try again.' }
});

// D-2B-B BATCH 4 — settlement payout confirmation hardening.
//
// BATCH 1 (D) — THE BUCKET IS NOW THE ADMINISTRATOR, NOT THE IP ADDRESS.
//
// Three administrative routes can submit a real payout
// (settlement/approve-and-pay, settlement/initiate and the legacy
// release-settlement). Each re-verifies the signed-in administrator's PASSWORD
// before it records or submits anything, so without a ceiling a stolen admin
// session could brute-force the account password through them. But a bucket
// keyed by IP address punishes the wrong principal: every administrator behind
// one office NAT or one reverse-proxy address shares a single 10-attempt budget,
// so one careless operator (or one attacker) can lock out every legitimate
// administrator on that network.
//
// The key is therefore the AUTHENTICATED administrator's username, taken from
// the verified token (never from the request body), and `skipSuccessfulRequests`
// means only FAILED confirmations consume the budget: ten wrong passwords in
// fifteen minutes for ONE account, while everyone else is untouched. The
// fallback to the user id (and only then the address) keeps the limiter
// fail-closed if a future token shape omits the username.
//
// The ceiling is deliberately the same 10/15min as adminTwoFactorLimiter — a
// password re-check is a password re-check — but a DISTINCT bucket, so a burst
// of payout confirmations cannot consume the 2FA-management budget.
const SETTLEMENT_PAYOUT_MAX_PASSWORD_LENGTH = 200;

const adminSettlementPayoutLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 WRONG PASSWORD confirmations per administrator per 15 minutes
  standardHeaders: true,
  legacyHeaders: false,
  validate: false,
  // A correct password is not an attack: the request is counted when it arrives
  // and released again when it succeeds.
  skipSuccessfulRequests: true,
  // ...and ONLY a rejected credential counts. `skipSuccessfulRequests` alone
  // treats every reply >= 400 as a failure, which would let an operator's
  // legitimate work exhaust the budget: a 409 "settle_at has not elapsed" or a
  // 500 "provider not confirmed" are refusals of the PAYOUT, not wrong passwords,
  // and an operator retrying a failed payout must not be locked out of the
  // password check. A brute-forcer, by contrast, always gets 401.
  requestWasSuccessful: (_req: any, res: any) => res.statusCode !== 401,
  keyGenerator: (req: any) =>
    `settlement-payout:${String(
      req.user?.username ?? req.user?.userId ?? req.ip ?? 'unknown',
    ).toLowerCase()}`,
  message: { error: 'Too many failed settlement payout confirmations. Please wait 15 minutes and try again.' }
});

/**
 * BATCH 1 (D) — THE ONE SERVER-SIDE RE-AUTHENTICATION CHECK FOR A PAYOUT.
 *
 * "The person behind the session, not merely whoever holds its token." Every
 * route that can submit a real payout calls exactly this, against the
 * AUTHENTICATED administrator's own stored bcrypt hash — never a hash supplied
 * by the request, never a session flag.
 *
 * Returns `null` when the password is correct, otherwise the exact refusal the
 * route should send. All failures are RETURNED rather than thrown, so the three
 * payout routes cannot answer differently:
 *   400 `password_required`  — no password in the body
 *   400 `password_too_long`  — over SETTLEMENT_PAYOUT_MAX_PASSWORD_LENGTH
 *   404 `admin_not_found`    — the token names an account that no longer exists
 *   401 `password_incorrect` — bcrypt mismatch
 *
 * The supplied value is used for the comparison and nowhere else: it is never
 * logged, echoed, buffered into an audit row or persisted. The length ceiling
 * exists because bcrypt silently ignores everything past 72 BYTES, so an
 * unbounded field would let a caller submit a megabyte of input and would make
 * "long password" behaviour unreportable.
 */
type AdminPayoutReauthenticationFailure = {
  status: number;
  body: { error: string; code: string };
};

async function checkAdminPayoutReauthentication(
  req: any,
  password: unknown,
): Promise<AdminPayoutReauthenticationFailure | null> {
  if (typeof password !== 'string' || password.length === 0) {
    return {
      status: 400,
      body: { error: 'Your password is required to confirm this payout.', code: 'password_required' },
    };
  }
  if (password.length > SETTLEMENT_PAYOUT_MAX_PASSWORD_LENGTH) {
    return {
      status: 400,
      body: {
        error: `Your password must be at most ${SETTLEMENT_PAYOUT_MAX_PASSWORD_LENGTH} characters.`,
        code: 'password_too_long',
      },
    };
  }
  const admin = await db.getAdminByUsername(req.user?.username || '');
  if (!admin) {
    return { status: 404, body: { error: 'Administrator not found.', code: 'admin_not_found' } };
  }
  const passwordMatches = await bcrypt.compare(password, admin.password_hash);
  if (!passwordMatches) {
    return { status: 401, body: { error: 'Incorrect password.', code: 'password_incorrect' } };
  }
  return null;
}

/**
 * PHASE 3 — map the route's existing reason strings to the one stable catalog.
 * The strings stay in the response for compatibility; the catalog adds the
 * actionable message and next action.
 */
function settlementRouteReasonCode(reason: string): SettlementRefusalCode {
  if (reason === 'claim_not_found') return 'claim_not_found';
  if (reason === 'settlement_already_in_flight') return 'settlement_already_in_flight';
  if (reason.startsWith('not_in_pending_settlement:')) return 'claim_not_pending_settlement';
  if (reason === 'no_durable_approval') return 'durable_approval_missing';
  if (reason === 'settle_at_not_elapsed') return 'settlement_window_open';
  if (reason === 'release_lock_lost') return 'release_lock_lost';
  return 'internal_error';
}

const otpIpLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  validate: false,
  message: { error: 'Too many OTP requests from this address. Please wait a moment.' }
});

// Defense-in-depth backstop, independent of client IP entirely. The IP-based
// limiter above relies on `trust proxy` matching the real number of reverse
// proxy hops in front of this server (see the trust-proxy config below) â€” if
// that assumption is ever wrong for a given deployment (no reverse proxy, a
// misconfigured one, or an extra hop such as a CDN in front of it), a client
// can trivially defeat IP-based limiting by sending a different fake
// X-Forwarded-For value on every request. Since each OTP send costs real
// money (an email dispatch) and can be aimed at any address the platform holds,
// not just the attacker's own, this global cap ensures there is still a hard
// ceiling on total OTP sends platform-wide even if the per-IP limiter is bypassed.
const otpGlobalLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: process.env.NODE_ENV === 'production' ? 60 : 1000,
  standardHeaders: true,
  legacyHeaders: false,
  validate: false,
  keyGenerator: () => 'global-otp-bucket',
  message: { error: 'The system is currently receiving too many OTP requests. Please try again in a few minutes.' }
});

const otpPhoneLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  validate: false,
  keyGenerator: (req) => {
    return req.body.phone ? String(req.body.phone).trim() : req.ip || 'unknown-ip';
  },
  message: { error: 'This number has reached its OTP request limit. Please wait 5 minutes.' }
});

// P0: POST /api/claims/:id/request-otp used to require only a claim ID â€”
// no phone parameter at all â€” and was gated solely by otpIpLimiter (5/5min
// per IP) and otpGlobalLimiter (a system-wide bucket). Neither is keyed to
// the specific claim being targeted, so an attacker who found or guessed a
// claim ID (the same 900k-combination numeric space documented elsewhere
// in this file) could repeatedly trigger real OTP emails to that
// claim's real registered owner_phone â€” a harassment/cost-abuse vector
// against a third party who never initiated anything â€” bounded only by a
// generous IP-wide budget that resets every 5 minutes and doesn't stop an
// attacker who simply rotates IPs. Keyed on the claim ID itself (from the
// URL param, always present) rather than IP, so the limit follows the
// target claim regardless of how many different IPs an attacker uses.
const otpClaimLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  validate: false,
  keyGenerator: (req) => `claim-otp:${req.params.id || 'unknown-claim'}`,
  message: { error: 'This claim has reached its OTP request limit recently. Please wait a few minutes.' }
});

const reportLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  validate: false,
  message: { error: 'You have submitted too many reports recently. Please wait before reporting again.' }
});

// /api/items/analyze triggers a real, paid Gemini/Groq vision-API call per
// request and is reachable unauthenticated â€” before any item report even
// exists, unlike /api/items/report which shares this same 10/15min cap.
// Without its own limiter it only inherited generalLimiter's 1000/15min
// per IP, which is nowhere near tight enough for a per-call-billed
// external API: an attacker (or one spread across a handful of IPs) could
// burn through the OCR budget for free with zero friction. Capped to match
// reportLimiter's rate.
const ocrAnalyzeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  validate: false,
  message: { error: 'Too many image analysis attempts. Please wait before trying again.' }
});

const otpVerifyLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 5, // 5 attempts per 5 minutes per phone/claim/IP
  standardHeaders: true,
  legacyHeaders: false,
  validate: false,
  keyGenerator: (req) => {
    return req.body.phone ? String(req.body.phone).trim() : (req.params.id ? String(req.params.id) : req.ip || 'unknown-ip');
  },
  message: { error: 'Too many OTP verification attempts. Please wait.' }
});

// Claim IDs are 6-digit numeric codes (CLM-100000..CLM-999999 â€” see
// generateUniqueClaimId below), a space of under 900,000 values. `/pay`,
// `/lookup`, and `/status` all accept a bare claim ID from an unauthenticated
// caller (owners have no login), and generalLimiter's 1000 req/15min per IP
// is nowhere near tight enough to stop that space being brute-forced â€”
// worst case for `/pay` specifically, a guessed ID sitting in
// 'pending_payment' with no `phone` supplied lets an attacker trigger a real
// M-Pesa STK push to an uninvolved third party's phone with no proof of
// ownership at all (see the SECURITY comment on that route). Keyed by IP so
// it doesn't block the legitimate owner retrying their own claim, and kept
// tight since a real owner only ever needs a handful of calls per claim.
const claimGuessLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  validate: false,
  message: { error: 'Too many claim requests from this connection recently. Please wait a few minutes.' }
});

// Customer account auth (register/login) is fully unauthenticated and each
// request can trigger a real, billable OTP email aimed at an address the
// platform holds. customerAuthLimiter is the per-connection cap; otpGlobalLimiter
// (applied on the two OTP-sending routes below) is the IP-independent
// platform-wide ceiling â€” the same defense-in-depth pair the claim OTP route
// (/api/claims/:id/request-otp) already uses, so a per-IP bypass cannot turn
// this into an unbounded email-cost/abuse vector. The verify endpoints reuse
// the existing tighter otpVerifyLimiter below.
const customerAuthLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: process.env.NODE_ENV === 'production' ? 10 : 1000,
  standardHeaders: true,
  legacyHeaders: false,
  validate: false,
  message: { error: 'Too many account attempts. Please wait a few minutes.' }
});

// ACTIVE AGENT AUTHORIZATION: authenticateJWT only proves a token was
// validly signed and hasn't expired â€” it says nothing about whether the
// Agent it names is still allowed to act *right now*. Before this
// middleware existed, every Agent operational route (verify-item,
// confirm-dropoff, reject-dropoff, confirm-viewing, confirm-handover) only
// ever checked `req.user?.role === 'agent'` â€” trusting the JWT claim alone
// â€” while a single unrelated route (GET /api/agents/queue) separately
// re-verified `agent.status === 'active'` against the live Agent record.
// That meant a suspended or still-pending Agent whose JWT happened to still
// have hours of validity left (this codebase has no per-request session
// expiry shorter than the token's own lifetime) could keep performing every
// one of those operations right up until the token's natural expiry,
// regardless of being suspended in the interim. This middleware is the
// single choke point: re-loads the Agent from the DB on every request,
// confirms it still exists, and confirms status === 'active', denying
// (403) otherwise. Mount it directly after authenticateJWT on every Agent
// operational route. Attaches the freshly-loaded, known-active Agent record
// to req.activeAgent so route handlers that need it don't have to
// re-query.
function requireActiveAgent(req: Request, res: Response, next: NextFunction) {
  if (req.user?.role !== 'agent' || !req.user.agentId) {
    return res.status(403).json({ code: 'AGENT_NOT_APPROVED', error: 'Access denied. This is not an approved Return4me Agent.' });
  }
  db.getAgent(req.user.agentId)
    .then(agent => {
      if (!agent) {
        return res.status(403).json({ code: 'AGENT_NOT_FOUND', error: 'Access denied. This is not an approved Return4me Agent.' });
      }
      // AW batch — distinguish the specific inactive states with a typed `code`
      // so the dashboard can say "your application is pending" versus "your
      // account is suspended" instead of one misleading "Agent unavailable"
      // message. Order matters: pending and suspended are specific; anything
      // else that fails isAgentActionable (e.g. approved but unverified email)
      // is deliberately generic and never reads as a pending approval.
      if (agent.status === 'pending') {
        return res.status(403).json({ code: 'AGENT_PENDING_APPROVAL', error: 'Your agent application is still under review. You will be able to access your hub once an administrator approves it.' });
      }
      if (agent.status === 'suspended') {
        return res.status(403).json({ code: 'AGENT_SUSPENDED', error: 'Your agent account has been suspended. Contact Return4me support for assistance.' });
      }
      if (!isAgentActionable(agent)) {
        return res.status(403).json({ code: 'AGENT_INACTIVE', error: 'Your agent account is not active.' });
      }
      req.activeAgent = agent;
      next();
    })
    .catch(err => {
      console.error('[requireActiveAgent] Failed to verify Agent status:', err);
      res.status(500).json({ error: 'Could not verify your Agent account.' });
    });
}

// Express type augmentation for req.activeAgent, set by requireActiveAgent
// above once it has confirmed the Agent named in the JWT is real and
// currently active â€” lets route handlers use the already-verified record
// instead of re-querying it.
declare global {
  namespace Express {
    interface Request {
      activeAgent?: Agent;
    }
  }
}

// ADMIN SESSION REVOCATION: same class of gap as requireActiveAgent above,
// for admin sessions. authenticateJWT alone only proves a token was
// validly signed and hasn't expired â€” an admin JWT stayed fully usable for
// its entire remaining lifetime (currently 4h) even after is_active was
// set to false, because is_active was only ever checked at login and at
// 2FA verification, never on the ~24 subsequent privileged requests a
// session actually makes. Re-checks both is_active and token_version
// against the live admin_users record on every request via
// isAdminSessionCurrent() (services/auth.ts) â€” a mismatch on either means
// something security-sensitive happened to this account since the token
// was issued, and the token is rejected regardless of remaining expiry.
// Mount directly after authenticateJWT on every admin route, in addition
// to (not instead of) each route's own `role !== 'admin'` check.
function requireCurrentAdminSession(req: Request, res: Response, next: NextFunction) {
  const user = req.user;
  if (
    !user ||
    (user.role !== 'admin' && user.role !== 'owner') ||
    !user.username
  ) {
    // Claimant-owner tokens do not carry a privileged admin username and
    // therefore cannot cross the platform Owner/Admin governance boundary.
    // Privileged tokens with missing/stale tokenVersion continue to the DB
    // check below and are rejected by isAdminSessionCurrent.
    return next();
  }
  db.getAdminByUsername(user.username)
    .then(admin => {
      if (!isAdminSessionCurrent(admin, user.tokenVersion)) {
        return res.status(401).json({ error: 'Your admin session has been revoked. Please log in again.' });
      }
      next();
    })
    .catch(err => {
      console.error('[requireCurrentAdminSession] Failed to verify admin session:', err);
      res.status(500).json({ error: 'Could not verify your session.' });
    });
}

// P1: error disclosure. Every one of this file's ~50 generic
// `catch (e: any) { res.status(500).json({ error: e.message }) }` blocks
// used to hand the caught exception's raw .message straight to the
// client â€” meaning a Postgres constraint violation ("duplicate key value
// violates unique constraint \"items_pkey\""), a filesystem path, a
// third-party provider's raw API error body, or any other unexpected
// internal detail could reach an end user verbatim, since these catch
// blocks are specifically the "something unexpected happened" path (not
// the ~400-level explicit validation checks throughout this file, which
// already return safe, intentional bilingual messages BEFORE ever
// reaching a catch block, and are untouched by this fix). In production,
// this always logs the full error server-side and returns a generic,
// safe message instead of the raw one; in development the raw message is
// still shown, matching this codebase's established pattern of being
// stricter in production than in dev (see storage.ts, payments.ts,
// social.ts's own fail-closed-in-production guards for the same shape of
// tradeoff elsewhere in this file).
function sendServerError(res: Response, error: any, context: string) {
  console.error(`[${context}]`, error);
  if (process.env.NODE_ENV === 'production') {
    res.status(500).json({ error: 'A server error occurred. Please try again later.' });
  } else {
    res.status(500).json({ error: error?.message || String(error) });
  }
}

// ---------------------------------------------------------------------------
// STAGE 3B-3 — THE REFUSAL BODIES FOR A MANUAL ASSIGNMENT CHANGE.
//
// WHY CONSTANTS RATHER THAN `error.message`: this file never echoes a caught
// error's message into a response body (see src/__tests__/errorDisclosure.test.ts,
// which enforces it mechanically). The detailed, human-readable reason for a
// custody refusal is produced by the PURE POLICY before any write is attempted
// and returned from there; a refusal that surfaces from the data layer instead
// can only mean the item changed state concurrently, for which "reload and try
// again" is both the safe and the honest answer.
// ---------------------------------------------------------------------------
const ITEM_CUSTODY_CONFLICT_MESSAGE =
  'This item changed state while the change was being saved. Reload the item and try again.';
const ITEM_HOLDER_CHANGED_MESSAGE =
  'The assigned agent changed while this request was being saved. Reload the item and try again.';
const ITEM_NO_CURRENT_HOLDER_MESSAGE =
  'This item has no assigned agent, so there is nothing to remove.';
const ITEM_ASSIGNMENT_REFUSED_MESSAGE =
  'The assignment change could not be recorded. Reload the item and try again.';

async function seedAdminUser() {
  try {
    const isEmpty = await db.isAdminTableEmpty();
    if (isEmpty) {
      const username = process.env.ADMIN_INITIAL_USERNAME;
      const password = process.env.ADMIN_INITIAL_PASSWORD;

      if (!username || !password) {
        console.warn('[ADMIN SEED WARNING] admin_users table is empty, but ADMIN_INITIAL_USERNAME or ADMIN_INITIAL_PASSWORD env vars are missing. Cannot seed first admin.');
        return;
      }

      const salt = await bcrypt.genSalt(12);
      const hash = await bcrypt.hash(password, salt);
      const id = 'ADM-' + Math.random().toString(36).substring(2, 11).toUpperCase();

      await db.createAdminUser(id, username, hash, 'First Administrator');
      console.log('================================================================');
      console.log(`[ADMIN SEED SUCCESS] Initial admin account created successfully!`);
      console.log(`Username: ${username}`);
      console.log('================================================================');
    }
  } catch (error) {
    console.error('[ADMIN SEED ERROR] Failed to seed initial admin user:', error);
  }
}

// ---------------------------------------------------------------------------
// CUSTOMER ACCOUNT AUTHENTICATION
// ---------------------------------------------------------------------------
// A customer account is a persistent identity/session, deliberately SEPARATE
// from claim ownership evidence (owner_phone, owner_id_proof_url, ...).
// Nothing here reads or mutates claims, payments, escrow, refunds or strikes.
// The raw session token exists only in the client's HttpOnly cookie; the
// server stores only its hash, and every protected request resolves the
// customer from that hash â€” a browser can never supply its own
// customerId/phone/name and be trusted.
//
// The cookie handling, helpers and the requireCustomerAuth middleware were
// moved VERBATIM to services/customerAuth.ts in Phase 2. Two reasons:
//   1. The customer claim routes now live in routes/customerClaims.ts, and
//      they need the exact same middleware â€” importing server.ts from another
//      module is impossible because this file calls startServer() at import
//      time.
//   2. The HTTP integration tests must exercise the REAL middleware; they can
//      import services/customerAuth.ts and mount a real Express app without
//      booting the whole application (Vite middleware, sweeps, listeners).
// Behaviour is unchanged: same cookie flags, same hash-only lookup, same
// revocation/expiry/live-status checks.


async function startServer() {
  // P2-A4: the startup secret assertions moved here from module scope. This is
  // the first statement, so a deployment missing a secret still fails before the
  // schema migration, before the admin seed and before the socket opens.
  assertBootSecrets();

  // Run schema synchronization checks to prevent DB drift crashes.
  // ensureSchemaUpToDate() itself throws in production if any migration
  // statement genuinely failed (see its implementation) â€” that must be
  // fatal here too, not swallowed into a log line. Continuing to serve
  // traffic against a database that doesn't match what the application
  // code assumes is worse than refusing to start.
  try {
    await ensureSchemaUpToDate(pool);
  } catch (err) {
    console.error('================================================================');
    console.error('         RETURN4ME SCHEMA MIGRATION FATAL ERROR                 ');
    console.error('================================================================');
    console.error('Failed to sync database schema on startup:', err);
    if (process.env.NODE_ENV === 'production') {
      console.error('Refusing to start in production with an unverified database schema.');
      console.error('================================================================');
      process.exit(1);
    }
    console.error('Continuing in non-production environment despite the migration error.');
    console.error('================================================================');
  }

  // Sync categories and updated fee schedule on start
  await db.syncDefaultCategories().catch(err => console.error('Failed to sync categories on startup:', err));

  // Seed the initial admin account if needed
  await seedAdminUser();


  // FIX 2 & FIX 4: Verification and raw diagnostic logging
  try {
    const categories = await db.getCategories();
    
    // Fix 2: Integrity check
    const incompleteCategories: Array<{ id: string; missing: string[]; is_admin_modified: boolean }> = [];
    for (const cat of categories) {
      const missingFields: string[] = [];
      if (!cat.name_en || cat.name_en.trim() === '') {
        missingFields.push('name_en');
      }
      if (!cat.name_sw || cat.name_sw.trim() === '') {
        missingFields.push('name_sw');
      }
      const feeNum = Number(cat.total_fee);
      if (isNaN(feeNum) || feeNum <= 0) {
        missingFields.push('total_fee');
      }
      
      if (missingFields.length > 0) {
        incompleteCategories.push({ id: cat.id, missing: missingFields, is_admin_modified: !!cat.is_admin_modified });
      }
    }
    
    if (incompleteCategories.length > 0) {
      console.error('================================================================');
      console.error('          RETURN4ME CATEGORIES INTEGRITY CHECK FAILED           ');
      console.error('================================================================');
      console.error(`Incomplete categories detected: ${incompleteCategories.length} items`);
      for (const item of incompleteCategories) {
        const typeStr = item.is_admin_modified ? 'Admin Modified' : 'Default';
        console.error(` - Category ID: "${item.id}" (${typeStr}) is missing or invalid: ${item.missing.join(', ')}`);
      }
      console.error('================================================================');
    } else {
      console.log('[DATABASE ENGINE] Categories integrity check: ALL OK [OK]');
    }

  } catch (err) {
    console.error('Failed to perform category verification checks on startup:', err);
  }

  const app = await createApp();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[RETURN4ME SERVER] Running on http://0.0.0.0:${PORT}`);
    // Read-only payout status fallback. Start it only in production (or when
    // explicitly enabled for a controlled environment) so tests and ordinary
    // local development never make provider requests.
    if (process.env.NODE_ENV === 'production' || process.env.RENDER_SERVICE_ID || process.env.ENABLE_PAYOUT_RECONCILIATION_SCHEDULER === 'true') {
      const payoutStatusScheduler = new PayoutReconciliationScheduler({
        listUnresolvedPayouts: () => db.getUnresolvedPayouts(),
        reconcile: (trackingId: string) => reconcilePayoutBatchStatus(trackingId),
      }, {
        onError: (error) => console.error('[PAYOUT RECONCILIATION SWEEP] Status lookup failed:', error),
      });
      payoutStatusScheduler.start();
    }
    // Start background sweep for payment window expiry every 60 seconds
    setInterval(expireStaleClaims, 60000);
    // Start the approved-settlement executor immediately, then every minute.
    // Its database CAS is the cross-instance lock; disputed, unapproved, held,
    // paused, changed-recipient and unresolved-provider claims remain blocked.
    void releaseDueSettlements();
    setInterval(releaseDueSettlements, SETTLEMENT_SWEEP_INTERVAL_MS);
    // Start background sweep for retryable social-publication failures every 5 minutes
    setInterval(socialRetrySweep, 5 * 60 * 1000);
    // Start background sweep for expired handover-evidence photos once a day
    // (multi-year retention window â€” no need to check more often)
    setInterval(handoverEvidenceRetentionSweep, 24 * 60 * 60 * 1000);
    // N9: retry of failed, RECONSTRUCTABLE notifications every 5 minutes.
    // Safe across multiple instances because the claim is a database
    // compare-and-swap, not an in-process lock â€” see claimDueNotificationRetries.
    setInterval(notificationRetrySweep, 5 * 60 * 1000);
    // Durable payment reconciliation every 60 seconds: recovers a completed
    // M-Pesa payment whose webhook was missed or delayed, without depending on
    // the claimant's browser being open. It runs the ONE canonical confirmation
    // path (attached to the app by createApp - see reconcilePendingPaymentSessions).
    const reconcileSweep = (app as any).__reconcilePendingPaymentSessions;
    if (typeof reconcileSweep === 'function') {
      setInterval(reconcileSweep, 60 * 1000);
    }

  });
}

// ===========================================================================
// BATCH 1 / P2 (SEO) - THE PRODUCTION PAGE RESPONDER.
// ===========================================================================
// WHY THIS EXISTS
// The SPA catch-all below used to answer EVERY extensionless path with the same
// 200 document: the built index.html, whose head declares
// `<meta name="robots" content="index, follow">` and
// `<link rel="canonical" href="https://return4me.co.ke/">`. One response
// therefore told a crawler that `/console`, `/agent_portal`,
// `/activate-email?token=...` and a mistyped path are all the homepage, and are
// all indexable: a typo was indistinguishable from a real page, and a private
// screen was advertised as indexable.
//
// planPageRequest() (utils/publicRoutes.ts, P1) decides what a request path IS.
// The two functions here are the only other pieces - read the template, write
// the plan into its head - and nothing from the planner is duplicated here.
//
// TEMPLATE SAFETY: index.html and dist/index.html are READ and never written,
// replaced or temporarily overwritten. applySeoHead() is a pure transformation
// of an in-memory string, so no request can corrupt a deployment and the server
// never produces a build artifact.
//
// FAIL CLOSED: if the template is unreadable, or its expected robots/canonical
// markers are absent, the response is served noindex with NO canonical rather
// than with a canonical nobody verified. Each failure is logged ONCE, and the
// request path and query are deliberately excluded from that log line - the
// query string of an activation URL is a credential.
// ===========================================================================

/** The in-memory template cache: the build output is read at most once. */
let seoHeadTemplate: { distPath: string; html: string } | null = null;
/** One-shot log guards, so a broken build cannot flood the log per request. */
let seoHeadTemplateFailureLogged = false;
let seoHeadMarkersFailureLogged = false;

/** Read (and cache) the built SPA shell, or null when it cannot be read. */
function loadSeoHeadTemplate(distPath: string): string | null {
  if (seoHeadTemplate && seoHeadTemplate.distPath === distPath) return seoHeadTemplate.html;
  try {
    const html = fs.readFileSync(path.join(distPath, 'index.html'), 'utf8');
    seoHeadTemplate = { distPath, html };
    return html;
  } catch (err) {
    if (!seoHeadTemplateFailureLogged) {
      seoHeadTemplateFailureLogged = true;
      console.error('[SEO] Unable to read the built index.html for head injection:', err instanceof Error ? err.message : err);
    }
    return null;
  }
}

/**
 * Answer a page request with the built SPA shell carrying the plan's canonical
 * path and robots directive. HEAD needs no special case: Express/Node answer it
 * with the status and headers of the equivalent GET and no body.
 *
 * `X-Robots-Tag` is written ONLY when the response really is noindex - never
 * `index, follow` for every page. The HTML meta tag already says `index,
 * follow` where that is true, and a blanket header would override the correct
 * directive of every private page.
 */
function sendPlannedPage(res: Response, plan: SeoHeadPlan, distPath: string): void {
  const template = loadSeoHeadTemplate(distPath);
  if (template === null) {
    // No template means no head to correct. Fail closed rather than serve a 200
    // whose head nobody verified.
    res.status(404);
    res.setHeader('X-Robots-Tag', NOINDEX_ROBOTS_DIRECTIVE);
    res.type('html').send(notFoundDocument());
    return;
  }

  // Route-specific title/description/OG tags. Kept out of the planner because
  // the planner only decides indexability; this is presentation metadata and
  // falls back to the template's defaults when a path has no entry.
  const metadata = metadataForPath(plan.canonicalPath);
  const planWithMetadata = metadata ? { ...plan, ...metadata } : plan;
  const { html, headMarkersRecognised } = applySeoHead(template, planWithMetadata);
  if (!headMarkersRecognised) {
    if (!seoHeadMarkersFailureLogged) {
      seoHeadMarkersFailureLogged = true;
      console.error('[SEO] The built index.html is missing the expected robots/canonical head markers; serving noindex, nofollow with no canonical until the frontend is rebuilt.');
    }
    res.setHeader('X-Robots-Tag', NOINDEX_ROBOTS_DIRECTIVE);
  } else if (plan.noindex) {
    res.setHeader('X-Robots-Tag', NOINDEX_ROBOTS_DIRECTIVE);
  }

  res.type('html').send(html);
}

// P2-A4 - APPLICATION CONSTRUCTION SEPARATED FROM LISTENING.
//
// Everything above `return app;` below is byte-for-byte the body that used to
// live inside startServer(), from `express()` through the final JSON API error
// handler. It is NOT rewritten, reordered or "improved" - it is the same
// middleware and the same route registrations, in the same order, on the same
// single Express app. startServer() now simply awaits this, then listens.
//
// WHY: startServer() was invoked unconditionally at import, so the file opened
// a listening socket (and started four background sweeps) the moment anything
// imported it. That is why no runtime HTTP test could ever mount the real app.
// With this seam, a test can `await createApp()` and exercise the REAL routes
// and REAL middleware without a socket, a Vite server or a sweep ever running.
//
// NOTE the function is async because the non-production branch installs Vite
// as middleware (`await createViteServer(...)`). That is preserved exactly.
async function createApp() {
  const app = express();

  // Intercept all 500 database connection errors and return 503 with the requested bilingual message
  app.use((req, res, next) => {
    const originalStatus = res.status;
    res.status = function(statusCode: number) {
      if (statusCode === 500) {
        const originalJson = res.json;
        res.json = function(body: any) {
          const errorMsg = body?.error || body?.message || String(body);
          if (isDatabaseConnectionError(errorMsg)) {
            originalStatus.call(res, 503);
            return originalJson.call(res, {
              error: "Service temporarily unavailable. Please try again shortly."
            });
          }
          return originalJson.call(res, body);
        };
        const originalSend = res.send;
        res.send = function(body: any) {
          const errorMsg = typeof body === 'string' ? body : (body?.error || body?.message || String(body));
          if (isDatabaseConnectionError(errorMsg)) {
            originalStatus.call(res, 503);
            res.setHeader('Content-Type', 'application/json');
            return originalSend.call(res, JSON.stringify({
              error: "Service temporarily unavailable. Please try again shortly."
            }));
          }
          return originalSend.call(res, body);
        };
      }
      originalStatus.call(res, statusCode);
      return res;
    };
    next();
  });

  // Enable trust proxy for Cloud Run/Container hosting environment
  app.set('trust proxy', 1);

  // Increase payload size for base64 camera photo uploads
  app.use(express.json({ limit: '20mb' }));
  app.use(express.urlencoded({ limit: '20mb', extended: true }));

  // CORS & Security Headers Middleware (Self-contained)
  app.use((req, res, next) => {
    const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:3000';
    res.header('Access-Control-Allow-Origin', corsOrigin);
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    
    // Baseline security headers
    res.header('X-Content-Type-Options', 'nosniff');
    res.header('X-Frame-Options', 'SAMEORIGIN');
    res.header('Referrer-Policy', 'strict-origin-when-cross-origin');
    
    if (process.env.NODE_ENV === 'production') {
      res.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
      res.header('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self' https:; frame-ancestors 'none';");
    } else {
      res.header('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self' https:;");
    }

    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });

  // 0. HEALTH CHECK (Uptime and DB connection monitor, not rate limited)
  app.get('/api/health', async (req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({
        status: 'ok',
        db: 'connected',
        timestamp: new Date().toISOString()
      });
    } catch (err: any) {
      // PHASE 12 â€” REPRODUCED DEFECT: this used to include
      // `error: err.message || String(err)` in the response body. /api/health is
      // unauthenticated, deliberately exempt from the global limiter, and this is
      // its "the database is unreachable" branch â€” i.e. the one moment a raw pg
      // error is most likely to contain infrastructure detail. MEASURED with the
      // real pg client against an unreachable local port:
      //   connect ECONNREFUSED 127.0.0.1:5599
      // (i.e. host and port), and other pg failure modes name the USER
      // ("password authentication failed for user \"...\""), the DATABASE, or the
      // internal hostname ("getaddrinfo ENOTFOUND ..."). That is exactly the class
      // of leak sendServerError() was introduced to eliminate everywhere else in
      // this file, and the tripwire test that guards it only matched the
      // single-line `res.status(500).json({ error: e.message` shape, so this
      // multi-line 503 slipped through. No client reads this field (verified: no
      // source file fetches /api/health), so the field is removed rather than
      // reworded â€” a health probe only needs status/db, and the full error is
      // already logged above.
      console.error('[HEALTHCHECK ERROR] Database connection check failed:', err);
      res.status(503).json({
        status: 'error',
        db: 'disconnected',
        timestamp: new Date().toISOString()
      });
    }
  });

  // Apply general limiter on all /api routes
  app.use('/api', generalLimiter);

  // Simple Request Logger
  app.use((req, res, next) => {
    // BATCH S1 - THE RAW req.url IS NO LONGER LOGGED.
    //
    // This middleware runs before every route and before the static/SPA
    // handlers, so it sees every request. Activation emails link to
    // /activate-email?token=<32 random bytes> (and /activate-agent-email
    // likewise), and the activation page is reached by an ordinary GET of that
    // URL - so logging req.url verbatim wrote a LIVE, single-use credential into
    // the application log every time a user clicked a link in their inbox.
    //
    // The redactor replaces the VALUE of every credential-looking parameter
    // (token, secret, code, pin, password, session, authorization, signature,
    // key, claim, ...) with [REDACTED], leaves the path and every harmless
    // diagnostic parameter intact, never decodes a value (so no CRLF can be
    // injected into a log line), and caps the line at 512 characters. See
    // utils/safeRequestLog.ts for the matching rules and their documented
    // limitations.
    const redactedUrl = redactRequestUrlForLog(req.url);
    // Sanitize log to prevent regex-based log parsers from falsely flagging ErrorBoundary component requests as errors.
    // Deliberately applied AFTER redaction, so this existing behaviour is
    // preserved exactly (the replace only ever shortens the string, so the
    // 512-character bound still holds).
    const safeUrl = redactedUrl.replace(/ErrorBoundary/gi, 'ErrBoundary');
    console.log(`[HTTP] ${req.method} ${safeUrl}`);
    next();
  });

  // ==========================================================================
  // BATCH S1 - THE LEGACY `/?claim=<itemId>` LINK, ANSWERED BEFORE STATIC FILES.
  // ==========================================================================
  // social.ts has ALREADY published https://return4me.co.ke/?claim=<itemId>, and
  // P1's planner (utils/publicRoutes.ts) turns exactly that form into the 301
  // those links need. Until now the plan was unreachable over HTTP: in
  // production `express.static(dist)` resolves '/' to dist/index.html and answers
  // the request BEFORE the catch-all that consults the planner, so a published
  // link was handed the SPA shell with a 200 instead of being redirected
  // (measured - see src/__tests__/seoPageIntegrationP2.test.ts).
  //
  // This route is the smallest placement that works in BOTH serving modes: after
  // the request logger above (so the request is still logged) and before the Vite
  // middleware / express.static below, matching only the exact path '/'.
  //
  // It is NOT a second routing authority. planPageRequest() stays the only
  // decision-maker: the path is passed as the literal '/', the query is passed in
  // exactly the shape the catch-all passes it, and only a `redirect` plan is
  // carried out, using the planner's OWN status and location (which never contain
  // a raw request value). Every other outcome - including an absent, empty or
  // malformed ?claim= - calls next() and leaves the existing handlers untouched,
  // so plain '/' requests, static assets, the SPA shell, the real 404s and the
  // JSON /api 404 all behave exactly as before.
  //
  // Nothing here authenticates, mutates state or moves money: the parameter only
  // selects a PUBLIC item URL (the same page /item/<id> already serves) and is
  // never read as authorisation to claim anything.
  app.get('/', (req, res, next) => {
    const queryIndex = req.url.indexOf('?');
    const plan = planPageRequest('/', queryIndex === -1 ? '' : req.url.slice(queryIndex));
    if (plan.kind === 'redirect') {
      return res.redirect(plan.status, plan.location);
    }
    return next();
  });

  /**
   * The request's User-Agent, normalised for storage (BATCH 2 / H9-a).
   *
   * Reads the header and nothing else: it never trusts a body or query value,
   * because a caller-supplied device string would let a customer label their own
   * session arbitrarily. Returns null when absent so the column stays NULL rather
   * than recording an empty string as if it were a real device.
   *
   * The stored value is truncated to the column width in createCustomerSession,
   * and is never returned to the customer â€” see routes/customerAccount.ts, which
   * projects it into a short device label.
   */
  function readCustomerUserAgent(req: any): string | null {
    const raw = req?.headers?.['user-agent'];
    const value = Array.isArray(raw) ? raw[0] : raw;
    return typeof value === 'string' && value.length > 0 ? value : null;
  }

  // --- CUSTOMER ACCOUNT ROUTES ---
  // Persistent customer identity/session, separate from claim ownership.
  //   Registration: name + phone -> OTP -> verify -> customer + session
  //   Login:        phone -> OTP -> verify -> session
  // Responses are deliberately generic so an arbitrary phone cannot be probed
  // to learn whether it is already registered.

  app.post('/api/customer/register', customerAuthLimiter, otpGlobalLimiter, async (req, res) => {
    // N3 â€” EMAIL ACTIVATION GATE.
    //
    // CHANGED FROM THE SMS FLOW: registration no longer generates, persists or
    // sends a registration OTP and never calls sendCodeViaSms / Africa's
    // Talking. The account is created INACTIVE and the customer receives one
    // activation email instead. No session is issued here â€” activation is the
    // only path that can create one.
    //
    // Unchanged: name/phone validation, E.164 normalization, the throttle, and
    // the deliberately generic success shape that cannot be used to probe
    // whether a phone or email already exists.
    try {
      const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
      const rawPhone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
      const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim() : '';

      if (fullName.length < 2 || fullName.length > 120) {
        return res.status(400).json({ error: 'Please enter your full name.' });
      }
      const phone = toE164Kenyan(rawPhone);
      if (!/^\+254\d{9}$/.test(phone)) {
        return res.status(400).json({ error: 'Enter a valid Kenyan phone number.' });
      }
      // Normalization is deliberately minimal â€” trim + lowercase â€” so the
      // partial unique index compares case-insensitively without inventing
      // canonicalization rules the rest of the product does not share.
      const email = rawEmail.toLowerCase();
      if (rawEmail.length === 0 || rawEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: 'Enter a valid email address.' });
      }

      const throttleKey = phone + ':registration';
      if (Date.now() - (customerOtpLastSent.get(throttleKey) || 0) < CUSTOMER_OTP_RESEND_MS) {
        return res.status(429).json({ error: 'Please wait before requesting another code.' });
      }

      // A phone that already has an account must not silently attach the new
      // email to it, and must not be distinguishable from any other refusal.
      const existingPhone = await db.getCustomerByPhone(phone);
      if (existingPhone) {
        return res.status(409).json({ error: 'This account already exists.' });
      }
      const existingEmail = await db.getCustomerByEmail(email);
      if (existingEmail) {
        return res.status(409).json({ error: 'This email address is already in use.' });
      }

      // The account exists but is INACTIVE and unverifiable: it cannot obtain a
      // session, and `activateCustomerAccount` is the only writer of 'active'.
      let customer;
      try {
        customer = await db.createCustomerPendingActivation(
          generateSecureId('CUS'),
          fullName,
          phone,
          email
        );
      } catch (e: any) {
        // 23505 = the partial unique index rejected a duplicate email. Reported
        // as the same conflict as the pre-check, never as an internal error.
        if (e && (e as any).code === '23505') {
          return res.status(409).json({ error: 'This email address is already in use.' });
        }
        throw e;
      }
      customerOtpLastSent.set(throttleKey, Date.now());

      // 32 random bytes from the CSPRNG. The plaintext exists ONLY here and
      // inside the emailed link: never persisted, logged or returned.
      const rawToken = crypto.randomBytes(32).toString('hex');
      await db.createAccountActivationToken(
        generateSecureId('ACT'),
        'customer',
        customer.id,
        'email_activation',
        hashCode(rawToken),
        new Date(Date.now() + CUSTOMER_ACTIVATION_TTL_MS)
      );

      // N5 â€” this send is now behind the canonical notification boundary, so the
      // attempt is recorded durably (and deduplicated) before it happens. The
      // rendered body is produced by a CALLBACK, not passed as a string, so the
      // live activation link cannot reach the notification_events row: the only
      // recipient-derived value written is the masked `recipient_reference`.
      //
      // The acceptance semantics are deliberately UNCHANGED from N3: the boolean
      // this used to receive is now `accepted`, and everything downstream of it
      // â€” the 503, the audit entry, the account remaining inactive â€” behaves
      // exactly as before.
      const customerActivationNotification = await NotificationService.notify({
        eventType: 'CUSTOMER_EMAIL_ACTIVATION',
        recipient: email,
        // Derived from the ACCOUNT, not the address or the clock, so re-running
        // this branch for the same customer cannot create a second event.
        idempotencyKey: buildNotificationIdempotencyKey('CUSTOMER_EMAIL_ACTIVATION', customer.id),
        render: () => ({
          subject: 'Activate your Return4me account',
          body: buildCustomerActivationEmailHtml(fullName, buildCustomerActivationUrl(rawToken)),
        }),
      });
      const emailAccepted = customerActivationNotification.accepted;

      // EMAIL FAILURE MODE (N3): the account row and the token both already
      // exist, so the account is NOT active and NO session exists. The token
      // stays valid until its 24h expiry, so a later activation can still
      // succeed; until then the customer simply cannot sign in. We do not
      // delete the token or invent a queue here â€” resend is a later batch.
      if (!emailAccepted) {
        await db.logAudit(
          'SYSTEM',
          'CUSTOMER_ACTIVATION_EMAIL_FAILED',
          `Customer ${customer.id} created pending activation; the activation email was not accepted by the provider. Account remains INACTIVE, no session issued.`
        );
        return res.status(503).json({
          error: 'We could not send the activation email. Please try again later.'
        });
      }

      await db.logAudit(
        'SYSTEM',
        'CUSTOMER_ACTIVATION_EMAIL_SENT',
        `Customer ${customer.id} registered and is pending email activation. No session issued.`
      );

      // Generic on purpose â€” never reveals whether this phone or email exists.
      return res.json({
        success: true,
        message: 'Account created. Check your email for a link to activate it.'
      });
    } catch (e: any) {
      return sendServerError(res, e, 'CUSTOMER_REGISTER_ERROR');
    }
  });

  app.post('/api/customer/activate', customerAuthLimiter, otpVerifyLimiter, async (req, res) => {
    // N3 â€” redeem an emailed activation token.
    //
    // REPLACES the old SMS-based /api/customer/register/verify. Order is
    // deliberate:
    //   hash -> look up -> validate purpose/type -> CONSUME (atomic) -> activate
    //   -> ONLY THEN create the session.
    // The session is created last on purpose: a failure anywhere earlier must
    // leave the caller unauthenticated.
    try {
      const rawToken = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
      if (!rawToken || rawToken.length < 32 || rawToken.length > 128) {
        return res.status(400).json({ error: 'The activation link is invalid or has expired.' });
      }

      const token = await db.getAccountActivationTokenByHash(hashCode(rawToken));
      // ONE generic failure for every reason below â€” unknown hash, wrong
      // account type, wrong purpose, already consumed, expired. The response
      // must not distinguish them, or it becomes a token oracle.
      const GENERIC = { error: 'The activation link is invalid or has expired.' };
      if (!token) return res.status(400).json(GENERIC);
      if (token.account_type !== 'customer' || token.purpose !== 'email_activation') {
        return res.status(400).json(GENERIC);
      }
      if (token.consumed_at) return res.status(400).json(GENERIC);
      if (new Date(token.expires_at).getTime() < Date.now()) return res.status(400).json(GENERIC);

      // Atomic: the guard is in the UPDATE's WHERE clause, so two concurrent
      // redemptions of this token produce exactly one success.
      const consumed = await db.consumeAccountActivationToken(token.id);
      if (!consumed) return res.status(400).json(GENERIC);

      // One statement: verify the email AND flip to active, only from the
      // pre-activation state. A grandfathered account can never pass this.
      const activated = await db.activateCustomerAccount(token.account_id);
      if (!activated) return res.status(400).json(GENERIC);

      const customer = await db.getCustomerById(token.account_id);
      if (!customer) return res.status(400).json(GENERIC);

      await db.logAudit(
        'SYSTEM',
        'CUSTOMER_ACTIVATED',
        `Customer ${customer.id} activated their email and may now authenticate.`
      );

      // Only now â€” after activation has actually committed â€” is a session
      // issued. The plaintext session token is hashed before storage and never
      // appears in a response body or log.
      const rawSession = crypto.randomBytes(32).toString('hex');
      // BATCH 2 (H9-a): record the device so the customer can later see and
      // revoke this session. Optional and additive â€” authentication is unchanged.
      await db.createCustomerSession(
        generateSecureId('CSES'),
        customer.id,
        hashCode(rawSession),
        new Date(Date.now() + CUSTOMER_SESSION_TTL_MS),
        readCustomerUserAgent(req),
      );
      setCustomerSessionCookie(res, rawSession);
      return res.json({ success: true, customer: toSafeCustomer(customer) });
    } catch (e: any) {
      return sendServerError(res, e, 'CUSTOMER_ACTIVATE_ERROR');
    }
  });

  // --- N4: AGENT EMAIL ACTIVATION ---
  //
  // Path is '/api/agents/...' to match the established agent route convention
  // (all agent routes are plural: /api/agents/queue, /api/agents/verify-item),
  // and it is deliberately NOT a parallel to '/api/customer/activate' by
  // accident of shape: the two endpoints differ in what they are allowed to
  // change. The customer one activates an ACCOUNT; this one verifies an ADDRESS
  // and must leave the approval axis untouched.
  //
  // Step order is identical to the customer endpoint and is the whole point:
  //   hash -> look up -> validate type/purpose/expiry/consumption
  //         -> CONSUME (atomic) -> set email_verified_at -> read back
  // NO session is issued here, unlike the customer endpoint. An agent proves
  // they own a mailbox; that is not the same as being approved to operate, and
  // the only thing that grants operational authority remains
  // requireActiveAgent re-evaluating isAgentActionable() on every protected
  // request.
  app.post('/api/agents/activate', customerAuthLimiter, otpVerifyLimiter, async (req, res) => {
    try {
      const rawToken = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
      // Length bounds reject obvious garbage before touching the database. The
      // real work is done by the lookup: a 64-hex token cannot be guessed.
      if (!rawToken || rawToken.length < 32 || rawToken.length > 128) {
        return res.status(400).json({ error: 'The activation link is invalid or has expired.' });
      }

      const token = await db.getAccountActivationTokenByHash(hashCode(rawToken));
      // ONE generic failure for every reason below â€” unknown hash, wrong account
      // type, wrong purpose, already consumed, expired. The response must not
      // distinguish them, or this endpoint becomes a token oracle that can be
      // used to probe which tokens exist.
      const GENERIC = { error: 'The activation link is invalid or has expired.' };
      if (!token) return res.status(400).json(GENERIC);
      // ACCOUNT-TYPE AND PURPOSE ISOLATION. A customer token presented here, or
      // a token minted for some other purpose, is refused outright. The check is
      // on the row's own columns, never inferred from the id, so a token can
      // only ever act on the account type it was issued for.
      if (token.account_type !== 'agent' || token.purpose !== 'email_activation') {
        return res.status(400).json(GENERIC);
      }
      if (token.consumed_at) return res.status(400).json(GENERIC);
      if (new Date(token.expires_at).getTime() < Date.now()) return res.status(400).json(GENERIC);

      // The agent must exist. Checked BEFORE consuming so a token pointing at a
      // deleted agent is not burned â€” the lookup is by the token's own
      // account_id, so the agent this acts on can only ever be the agent the
      // token was issued to. That is the wrong-agent protection: there is no
      // request-supplied agent id anywhere in this handler to be confused with.
      const agent = await db.getAgent(token.account_id);
      if (!agent) return res.status(400).json(GENERIC);

      // Atomic: the guard is in the UPDATE's WHERE clause, so two concurrent
      // redemptions of this token produce exactly one success and exactly one
      // failed response.
      const consumed = await db.consumeAccountActivationToken(token.id);
      if (!consumed) return res.status(400).json(GENERIC);

      // Sets email_verified_at ONLY. `status` is untouched, by construction:
      // a 'pending' agent stays 'pending' and a 'suspended' agent stays
      // 'suspended'. Email verification cannot buy business approval.
      const verified = await db.verifyAgentEmail(agent.id);
      if (!verified) return res.status(400).json(GENERIC);

      const updated = await db.getAgent(agent.id);
      if (!updated) return res.status(400).json(GENERIC);

      await db.logAudit(
        'SYSTEM',
        'AGENT_EMAIL_VERIFIED',
        `Agent ${updated.id} verified their email. Approval status is unchanged (${updated.status}); no session issued.`
      );

      // BATCH B — PATH 2 OF 3 TO "OPERATIONAL". An already-approved agent whose
      // new email address was still unverified fails isAgentActionable(), so they
      // could not be matched to anything. This verification can be the exact
      // moment they become operational, and the manual queue is re-checked here
      // for the same reason it is re-checked on approval: the items waiting in it
      // were waiting for a moment like this one.
      //
      // Runs AFTER the audit line, and cannot fail the response: the matcher never
      // throws and never reports an error to this caller.
      if (isAgentActionable(updated)) {
        await matchPendingItemsForOperationalAgent(updated.id);
      }

      // N4 â€” the response reports BOTH axes so the frontend can say something
      // true, and issues NO session. `operational` is exactly the server's own
      // isAgentActionable() verdict, not a client-side guess, so the UI can
      // never claim more access than the authorization layer would grant.
      return res.json({
        success: true,
        agent: {
          id: updated.id,
          businessName: updated.business_name,
          status: updated.status,
          emailVerified: true,
        },
        // Still 'pending'? Then the applicant is verified but NOT approved, and
        // the UI must keep saying so rather than sending them to the Agent Hub.
        operational: isAgentActionable(updated),
        message: updated.status === 'active'
          ? 'Your email is verified. You can continue.'
          : 'Your email is verified. Your application is still awaiting administrator approval.',
      });
    } catch (e: any) {
      return sendServerError(res, e, 'AGENT_ACTIVATE_ERROR');
    }
  });

  app.post('/api/customer/login', customerAuthLimiter, otpGlobalLimiter, smsRateLimit(), async (req, res) => {
    try {
      const rawPhone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
      const phone = toE164Kenyan(rawPhone);
      if (!/^\+254\d{9}$/.test(phone)) {
        return res.status(400).json({ error: 'Enter a valid Kenyan phone number.' });
      }

      const customer = await db.getCustomerByPhone(phone);
      // Only a genuinely registered, active account WITH A VERIFIED EMAIL gets a
      // code — but the response is identical either way, so this cannot be used
      // to discover whether an arbitrary number is registered. Login NEVER
      // creates an account (an unknown phone cannot be turned into a takeover).
      //
      // E1 — EMAIL DESTINATION, RESOLVED SERVER-SIDE. The recipient is
      // `customer.email` read from the authoritative row; nothing the browser
      // supplies is ever used as a destination. A legacy account with no email
      // (or an unverified one) simply receives no code — fail closed — and the
      // generic response below tells it, without telling anyone ELSE anything,
      // that email verification is the thing to do next.
      if (customer && customer.status === 'active' && customer.email && customer.email_verified_at) {
        const throttleKey = phone + ':login';
        if (Date.now() - (customerOtpLastSent.get(throttleKey) || 0) >= CUSTOMER_OTP_RESEND_MS) {
          const code = generateCustomerOtp();
          // The OTP row's own id is the logical identity of this notification, so
          // it becomes the idempotency-key component. A genuine resend mints a
          // NEW row and therefore a NEW key; a retry of THIS issuance dedupes.
          // The id is opaque and secret-free, so it is safe in a stored key.
          const customerOtpId = generateSecureId('COTP');
          await db.createCustomerOtp(
            customerOtpId,
            phone,
            'login',
            hashCode(code),
            new Date(Date.now() + CUSTOMER_OTP_TTL_MS),
            customer.id
          );
          customerOtpLastSent.set(throttleKey, Date.now());
          // E1: routed through the email OTP seam, which records a durable
          // notification_events row and never persists the code. The result is
          // deliberately ignored, exactly as before — the anti-enumeration
          // response below is returned whether or not a code was sent, so the
          // endpoint cannot be used to probe which numbers are registered.
          await sendEmailOtp({
            eventType: 'CUSTOMER_LOGIN_OTP_EMAIL',
            recipient: customer.email,
            issuanceId: customerOtpId,
            code,
            purpose: 'customer_login',
            actorUserId: customer.id,
          }).catch((e) => console.error('[CUSTOMER_LOGIN_OTP_EMAIL_ERROR]', e));
        }
      }

      return res.json({
        success: true,
        message: 'If this account has a verified email address, a sign-in code has been sent to it. Otherwise, verify your email address first.'
      });
    } catch (e: any) {
      return sendServerError(res, e, 'CUSTOMER_LOGIN_ERROR');
    }
  });

  app.post('/api/customer/login/verify', customerAuthLimiter, otpVerifyLimiter, async (req, res) => {
    try {
      const rawPhone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
      const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
      const phone = toE164Kenyan(rawPhone);
      if (!/^\+254\d{9}$/.test(phone) || !/^\d{6}$/.test(code)) {
        return res.status(400).json({ error: 'The code is invalid or has expired.' });
      }

      const otp = await db.getActiveCustomerOtp(phone, 'login');
      if (!otp) {
        return res.status(400).json({ error: 'The code is invalid or has expired.' });
      }
      if (new Date(otp.expires_at).getTime() < Date.now()) {
        await db.consumeCustomerOtp(otp.id);
        return res.status(400).json({ error: 'The code is invalid or has expired.' });
      }
      if ((otp.attempt_count || 0) >= CUSTOMER_OTP_MAX_ATTEMPTS) {
        return res.status(429).json({ error: 'Too many attempts. Request a new code.' });
      }
      if (!timingSafeEqualHex(otp.code_hash, hashCode(code))) {
        await db.incrementCustomerOtpAttempts(otp.id, CUSTOMER_OTP_MAX_ATTEMPTS);
        return res.status(400).json({ error: 'The code is invalid or has expired.' });
      }
      const consumed = await db.consumeCustomerOtp(otp.id);
      if (!consumed) {
        return res.status(400).json({ error: 'The code is invalid or has expired.' });
      }

      // The server â€” never the browser â€” determines which customer owns this
      // phone. A login code can never create an account.
      const customer = await db.getCustomerByPhone(phone);
      if (!customer) {
        return res.status(400).json({ error: 'The code is invalid or has expired.' });
      }
      if (customer.status !== 'active') {
        return res.status(403).json({ error: 'This account is not active.', status: customer.status });
      }
      // N3 â€” ACTIVATION GATE AT LOGIN.
      //
      // A customer created by the N3 registration flow sits at
      // status = 'pending_activation' and is already rejected by the check
      // above, so this is a second, independent barrier rather than the only
      // one: it also refuses any account that somehow reached 'active' while
      // its email is still unverified.
      //
      // GRANDFATHERING: every pre-N3 account has email_verified_at = NULL, so
      // the guard is deliberately conditioned on the account HAVING an email.
      // An account with no email is a legacy account and must keep working â€”
      // requiring legacy users to activate would lock out every existing
      // customer, which is exactly what the grandfathering decision forbids.
      if (customer.email && !customer.email_verified_at) {
        return res.status(403).json({ error: 'Your account is not activated yet. Please check your email.' });
      }

      const rawToken = crypto.randomBytes(32).toString('hex');
      // BATCH 2 (H9-a): record the device so the customer can later see and
      // revoke this session. Optional and additive â€” authentication is unchanged.
      await db.createCustomerSession(
        generateSecureId('CSES'),
        customer.id,
        hashCode(rawToken),
        new Date(Date.now() + CUSTOMER_SESSION_TTL_MS),
        readCustomerUserAgent(req),
      );
      setCustomerSessionCookie(res, rawToken);
      return res.json({ success: true, customer: toSafeCustomer(customer) });
    } catch (e: any) {
      return sendServerError(res, e, 'CUSTOMER_LOGIN_VERIFY_ERROR');
    }
  });

  // Logout is server-side: the stored session is revoked so the cookie is
  // unusable even if it was captured/retained.
  app.post('/api/customer/logout', requireCustomerAuth, async (req: any, res) => {
    try {
      await db.revokeCustomerSession(req.customerSession.id);
      clearCustomerSessionCookie(res);
      return res.json({ success: true });
    } catch (e: any) {
      return sendServerError(res, e, 'CUSTOMER_LOGOUT_ERROR');
    }
  });

  // Returns ONLY the authenticated customer's own safe fields. Identity comes
  // exclusively from the session â€” never from anything the browser supplies.
  app.get('/api/customer/me', requireCustomerAuth, async (req: any, res) => {
    return res.json({ customer: toSafeCustomer(req.customer) });
  });

  // ---------------------------------------------------------------------------
  // PHASE 2 â€” customer dashboard: explicit claim linking + the scoped claims
  // list/detail/unlink routes. Registered from routes/customerClaims.ts so the
  // HTTP integration tests can mount the real handlers and the real
  // requireCustomerAuth middleware without importing this file (which boots the
  // application at import time).
  //
  // checkClaimExpiry is injected rather than moved: it drives the shared claim
  // expiry + payment-strike lifecycle, which is deliberately left in this file
  // untouched. Function declarations are hoisted, so passing it here is safe.
  // ---------------------------------------------------------------------------
  registerCustomerClaimRoutes(app, { checkClaimExpiry });

  // ---------------------------------------------------------------------------
  // BATCH 1 â€” customer notification USER layer (active list, history, read state,
  // preferences). Registered from routes/customerNotifications.ts so the HTTP
  // tests can mount the real handlers and the real requireCustomerAuth middleware
  // without importing this file (which boots the application at import time).
  //
  // This layer is strictly a CUSTOMER-FACING projection. It neither delivers nor
  // retries: notification_events and NotificationService remain the only things
  // that touch a provider, and this module never reads that table â€” so no
  // provider name, error string or retry counter can reach a response body.
  // ---------------------------------------------------------------------------
  registerCustomerNotificationRoutes(app);

  // ---------------------------------------------------------------------------
  // BATCH 2 â€” customer account data & session security: device visibility, sign
  // out other devices, data export, account erasure, profile updates.
  //
  // The verification MESSAGE sender is injected rather than imported, so this
  // layer decides WHAT must be verified and never HOW it is delivered. That keeps
  // the delivery/retry machinery (N5â€“N9) entirely out of the account layer, and
  // means a delivery failure cannot roll back a business decision.
  // ---------------------------------------------------------------------------
  registerCustomerAccountRoutes(app, {
    sendVerificationCode: async ({ destination, code, kind }) => {
      // E1 — BOTH IDENTITY CHANGES ARE NOW AUTHORIZED BY AN EMAIL OTP.
      //
      // The account layer still decides WHAT must be verified; the transport is
      // the shared email OTP seam (services/emailOtp.ts), which records a
      // durable notification_events row (IDENTITY_CHANGE_OTP_EMAIL), keeps the
      // code out of every stored row, and reuses the shared code budget mounted
      // by the route. `destination` is:
      //
      //   kind 'phone' => the account's OWN verified email, resolved
      //                   server-side by the route — the code is an
      //                   AUTHORIZATION to change the number, NOT proof the new
      //                   number works, and nothing here sets any phone-verified
      //                   flag (the schema has none to set);
      //   kind 'email' => the NEW address, so only its owner can confirm it.
      const outcome = await sendEmailOtp({
        eventType: 'IDENTITY_CHANGE_OTP_EMAIL',
        recipient: destination,
        // A FRESH issuance reference per request keeps a RETRIED verification
        // deliverable: the key is derived centrally as
        // buildNotificationIdempotencyKey(eventType, issuanceId), so two
        // requests are two genuinely different notifications instead of one
        // being suppressed as a duplicate. There is deliberately NO
        // caller-supplied idempotencyKey here: this seam is the ONE place a key
        // is derived.
        issuanceId: newEmailOtpIssuanceId('PCHG'),
        code,
        purpose: kind === 'phone' ? 'identity_change_phone' : 'identity_change_email',
      }).catch((e) => {
        console.error('[IDENTITY_CHANGE_OTP_EMAIL_ERROR]', e);
        return null;
      });
      return Boolean(outcome && outcome.accepted);
    },
  });

  // ---------------------------------------------------------------------------
  // PHASE 9A â€” customer lost-item reports.
  //
  //   POST /api/lost-reports             (authenticated; creates a lost report)
  //   GET  /api/lost-reports             (authenticated; the caller's OWN reports)
  //   GET  /api/lost-reports/:id         (authenticated; one OWN report)
  //   GET  /api/lost-reports/:id/matches (Phase 9B; possible found-item matches)
  //
  // Registered from routes/lostReports.ts for the same reason as the customer
  // claim routes above: an HTTP integration test can mount the real handlers
  // around the real requireCustomerAuth middleware. sendServerError is passed
  // through so error disclosure behaviour is identical to every inline route,
  // and canCreateClaim is injected (never re-implemented) so the matching
  // engine can only ever surface an item that the public search, the public
  // item page and the claim endpoint would each already accept.
  // ---------------------------------------------------------------------------
  registerLostReportRoutes(app, { sendServerError, canCreateClaim });

  // ---------------------------------------------------------------------------
  // PHASE 7B â€” public item journey.
  //
  // GET  /api/items/:id/public          (the /item/:id detail read model)
  // POST /api/claims/:id/pickup-details (ownership-gated agent pickup info)
  //
  // Registered from routes/publicItems.ts for the same reason as the customer
  // claim routes above: an HTTP integration test can mount the real handlers.
  //
  // canCreateClaim is injected rather than duplicated â€” it is the single
  // central claimability rule, and the public detail route must agree with it
  // exactly or it would advertise an item the claim endpoint would refuse.
  // sendServerError is passed through so error disclosure behaviour (generic in
  // production, detailed in dev) is identical to every inline route.
  // ---------------------------------------------------------------------------
  registerPublicItemRoutes(app, { canCreateClaim, sendServerError });

  // --- API ROUTES ---

  // 1. CONFIGURATION & PUBLIC METADATA
  // PHASE 16.1 BATCH 1A â€” GET /api/categories now lives in
  // routes/categories.ts, moved verbatim, so the propagation chain
  // (admin create â†’ GET /api/categories) can be exercised over real HTTP.
  // Same extract-for-testability pattern as routes/adminDisputes.ts.
  registerPublicCategoryRoutes(app, { sendServerError });

  // 2. CONFIGURATION & PUBLIC METADATA
  app.post('/api/location/reverse', async (req, res) => {
    const coordinates = normalizeCoordinateInput(req.body?.latitude, req.body?.longitude);
    if (!coordinates) return res.status(400).json({ error: 'Invalid coordinates.' });
    const outcome = await geocodeReverse(coordinates.latitude, coordinates.longitude);
    if (outcome.status !== 'ok') return res.status(503).json({ status: 'unavailable', reason: outcome.reason });
    return res.json({ ...outcome.result, source: outcome.source });
  });

  // PHASE 16.1 (GEO-16-07) â€” GET /api/regions HAS BEEN RETIRED.
  //
  // It used to return the retired distinct-regions list (`getDistinctRegions`):
  // a flat list built from `items.location_description` plus a hard-coded
  // 30-entry fallback of Nairobi estates, towns and roads. That list
  // mixed COUNTIES, towns, estates and arbitrary reporter-typed text into one
  // "region" vocabulary, was derived from items regardless of whether they were
  // publicly visible at all, and was therefore the source of the Owner search's
  // misleading "All Regions" selector â€” the GEO-16-01 finding.
  //
  // The public replacement is the canonical, structured county filter on
  // GET /api/items/search?county= (see above), whose options come from
  // config/kenyaCounties.ts (countiesByUxGroup()). Its last production consumer
  // (OwnerView) now uses that selector, and the endpoint and its DB method were
  // removed together â€” no code path can serve mixed area/county text as though
  // it were a geographic county list any more. Free-text location search
  // remains available via `q`/`area`.

  app.get('/api/stats', async (req, res) => {
    try {
      const agents = await db.getAgents();
      const activeAgentsCount = agents.filter(a => a.status === 'active').length;
      res.json({ activeAgentsCount });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // 2. OTP AUTHENTICATION GATEWAY (IP + Phone Rate-limited)
  app.post('/api/auth/request-otp', otpGlobalLimiter, otpIpLimiter, otpPhoneLimiter, smsRateLimit(), async (req, res) => {
    try {
      const { phone, purpose, email } = req.body;
      if (!phone) {
        return res.status(400).json({ error: 'Phone number is required.' });
      }

      // E1 — EMAIL DELIVERY. This gateway now serves two journeys with the
      // same phone-keyed OTP store as before (agent login / onboarding, and the
      // erasure request when `purpose === 'data_deletion'`); only the TRANSPORT
      // and the DESTINATION RESOLUTION changed:
      //
      //   * The destination is ALWAYS resolved server-side from the
      //     authoritative record — the verified `contact_email` of the agent
      //     that holds this phone, or the verified email of the customer whose
      //     erasure is being requested. Nothing the browser supplies is ever
      //     used as a destination for an EXISTING account.
      //   * The one exception is brand-new agent onboarding, where no account
      //     exists yet: the address typed at the onboarding step is used as
      //     mailbox proof for the very email verify-otp will store as
      //     contact_email — and only when no agent holds this phone, so it can
      //     never redirect an existing account.
      //   * Every legacy/unresolved case FAILS CLOSED: no code is sent. The
      //     response below is deliberately IDENTICAL in all cases (registered,
      //     unregistered, legacy, provider failure) so this endpoint stays an
      //     anti-enumeration dead end, and it tells a legacy account what to
      //     fix without telling anyone else what exists.
      const cleanPhone = String(phone).replace(/\s+/g, '');
      const isKenyan = /^(\+254|0)(7|1)[0-9]{8}$/.test(cleanPhone);
      if (!isKenyan) {
        // Same validation message AuthService.requestOTP has always returned.
        return res.status(400).json({ error: 'Please enter a valid Safaricom or Airtel phone number (e.g. 0712345678).' });
      }
      const canonicalPhone = toE164Kenyan(cleanPhone);
      const isDeletionPurpose = purpose === 'data_deletion';
      const eventType = isDeletionPurpose ? 'ACCOUNT_DELETION_OTP_EMAIL' : 'AGENT_LOGIN_OTP_EMAIL';

      // WHICH AGENT HOLDS THIS NUMBER IS ONE QUESTION WITH ONE ANSWER.
      //
      // Both endpoints below ask it, and they must agree: a number recognised
      // here but not by /api/auth/verify-otp sends a code to an existing agent
      // whose submission is then refused as a registration. `resolveAgentByPhone`
      // is the single shared rule (services/auth.ts, beside `toE164Kenyan`), so
      // the two endpoints cannot drift apart again. It compares EXACTLY — raw
      // string first, then the canonical E.164 form — and never guesses.

      let destination: string | null = null;
      // NEW-AGENT ONBOARDING is the ONE journey whose recipient the request
      // supplies (the address typed on the onboarding step). It is recognised
      // ONLY when the client declares onboarding intent by sending a SAFE email
      // AND no agent row holds this phone. Gating on a SAFE address — rather
      // than on the mere presence of the `email` field — is what keeps this
      // route an anti-enumeration dead end: a caller that supplies no address,
      // or a malformed one, is answered exactly like any other request, so the
      // response still cannot reveal whether the phone is registered.
      let isOnboarding = false;
      if (isDeletionPurpose) {
        // Erasure is destructive: the code must reach an address the account
        // has ALREADY proven. Customer first (the common case), agent second.
        const customer = await db.getCustomerByPhone(canonicalPhone);
        if (customer && customer.email && customer.email_verified_at) {
          destination = customer.email;
        } else {
          const agent = resolveAgentByPhone(await db.getAgents(), phone);
          if (agent && agent.contact_email && agent.email_verified_at) {
            destination = agent.contact_email;
          }
        }
      } else {
        const existingAgent = resolveAgentByPhone(await db.getAgents(), phone);
        if (existingAgent) {
          // Existing account: SERVER-RESOLVED verified contact_email only.
          // Legacy pre-N4 agents (no email) and unverified emails fail closed —
          // see the generic response note above.
          if (existingAgent.contact_email && existingAgent.email_verified_at) {
            destination = existingAgent.contact_email;
          }
        } else {
          // Onboarding: no agent row exists for this phone yet. The address is
          // used ONLY here (it can never reach an EXISTING account, which is
          // always resolved above), and only after it passes the same
          // emailOtpRecipientIsSafe boundary every other OTP destination must
          // pass — an unvalidated string never becomes a dispatch recipient.
          const rawEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
          if (emailOtpRecipientIsSafe(rawEmail)) {
            destination = rawEmail;
            isOnboarding = true;
          }
        }
      }
      // AuthService still owns code generation, the hash, the 5-minute expiry,
      // the canonical E.164 store key and the persist-then-send ordering — only
      // the injected transport is the email seam. The phone remains the OTP
      // store key, so verify-otp and the erasure endpoint below are untouched.
      // The transport records below whether a code actually went out, so the
      // onboarding journey can surface a genuine delivery failure (see below).
      // Every other journey keeps the generic response and never branches on it.
      let dispatchAccepted = false;
      await AuthService.requestOTP(
        phone,
        async (_cleanPhone, code) => {
          if (!destination) {
            // Fail closed: no destination, no send. (requestOTP has already
            // persisted the code; nobody can receive it, which is harmless.)
            return { success: false, message: EMAIL_OTP_UNAVAILABLE_MESSAGE };
          }
          try {
            const outcome = await sendEmailOtp({
              eventType,
              recipient: destination,
              issuanceId: newEmailOtpIssuanceId('AOTP'),
              code,
              purpose: isDeletionPurpose ? 'account_deletion' : 'agent_login',
            });
            dispatchAccepted = outcome.accepted;
            return {
              success: outcome.accepted,
              message: outcome.accepted ? 'sent' : EMAIL_OTP_UNAVAILABLE_MESSAGE,
            };
          } catch (e) {
            console.error('[AUTH_OTP_EMAIL_ERROR]', e);
            dispatchAccepted = false;
            return { success: false, message: EMAIL_OTP_UNAVAILABLE_MESSAGE };
          }
        },
      );

      // NEW-AGENT ONBOARDING — HONEST FAILURE. The onboarding recipient came
      // from the request itself, so a failure here is a real "we could not email
      // YOUR code to the address YOU typed" and discloses nothing about an
      // existing account. It must therefore NOT be papered over as success: the
      // applicant would be shown the OTP-entry step for a code that was never
      // sent. Return the shared, channel-neutral message (never provider
      // internals).
      //
      // This is not an enumeration oracle: it is reached only with a SAFE
      // supplied address, and a caller who supplies one gets the SAME generic
      // response below whether the phone is registered (the existing-account arm
      // ignores the address) or not (this arm, and the provider accepts a valid
      // address) — so the two cannot be told apart.
      if (isOnboarding && !dispatchAccepted) {
        return res.status(503).json({ error: EMAIL_OTP_UNAVAILABLE_MESSAGE });
      }

      // ANTI-ENUMERATION: for every other case the dispatch outcome above is
      // deliberately NOT branched on. Whether the phone is unknown, the account
      // is legacy, the provider refused or a code is on its way — every such
      // valid phone gets this exact response, so the endpoint cannot confirm
      // that any number is registered.
      res.json({
        success: true,
        message: 'If this account has a verified email address, a verification code has been sent to it. Otherwise, verify your email address first.',
      });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  app.post('/api/auth/verify-otp', otpVerifyLimiter, async (req, res) => {
    try {
      const { phone, code, role, businessName, locationAddress, county, administrativeUnitId, latitude, longitude, locationAccuracy, tillNumber, payoutMethodType, nationalId, termsAccepted, contactEmail, shopPhotoBase64, idDocumentPhotoBase64 } = req.body;
      if (!phone || !code) {
        return res.status(400).json({ error: 'A phone number and an OTP code are required.' });
      }

      const verification = await AuthService.verifyOTP(phone, code);
      if (!verification.success) {
        return res.status(400).json({ error: verification.message });
      }

      // Role differentiation
      let userRole = role || 'owner';
      let agentId: string | undefined;

      if (userRole === 'agent') {
        // If it's a registration/onboarding request, save agent application first
        //
        // WHICH ARM THIS REQUEST TAKES IS DECIDED BY THE SAME RULE THAT DECIDED
        // WHERE THE CODE WENT. `resolveAgentByPhone` is the shared matcher
        // /api/auth/request-otp resolves its recipient with, so a number written
        // in any supported Kenyan spelling (0712..., +254712..., 254712..., with
        // or without spaces) finds its EXISTING agent here instead of being
        // misread as a new applicant and refused for missing the registration
        // fields. It is an exact two-step comparison — raw string, then
        // canonical E.164 — never a guess, and the registration arm below is
        // reached only when NO agent row holds this number at all.
        const agents = await db.getAgents();
        const existingAgent = resolveAgentByPhone(agents, phone);
        if (existingAgent) {
          agentId = existingAgent.id;
          userRole = 'agent';
        } else {
          // Create new agent application
          if (!businessName || !locationAddress || !tillNumber || !nationalId) {
            return res.status(400).json({ error: 'Please provide all of the business details required to register as an Agent.' });
          }
          // COUNTY AND SUB-COUNTY ARE REFUSED SEPARATELY (Stage 3B-6C).
          // One combined guard used to answer an unrecognised county value with
          // "Please choose a sub-county belonging to your service county" — a
          // message about the SECOND field for a problem in the FIRST, which sent
          // applicants back to a sub-county list that could never satisfy it.
          // Each field now fails with a sentence that names that field, and the
          // applicant's own spelling is not echoed back. `resolveCountyName()` is
          // the ONE resolver, so formatting variants ('Nairobi County',
          // 'Taita/Taveta', 'Murang’a') are accepted rather than blamed.
          const canonicalAgentCounty = resolveCountyName(county);
          if (!canonicalAgentCounty) {
            const submittedCounty = typeof county === 'string' ? county.trim() : '';
            return res.status(400).json({
              error: submittedCounty
                ? 'That county is not a recognised Kenyan county. Please choose the county your Agent hub serves.'
                : 'Please choose the county your Agent hub serves.',
            });
          }
          const canonicalAgentUnit = resolveAdministrativeUnitId(canonicalAgentCounty, administrativeUnitId);
          if (!canonicalAgentUnit) {
            return res.status(400).json({ error: 'Please choose a sub-county belonging to your service county.' });
          }
          const suppliedCoordinates = normalizeCoordinateInput(latitude, longitude);
          if ((latitude !== undefined && latitude !== null) && !suppliedCoordinates) {
            return res.status(400).json({ error: 'Invalid agent coordinates.' });
          }
          const parsedAccuracy = Number(locationAccuracy);
          const safeAccuracy = Number.isFinite(parsedAccuracy) && parsedAccuracy >= 0 ? parsedAccuracy : null;

          if (!termsAccepted) {
            return res.status(400).json({ error: 'You must accept our Terms and Conditions before registering.' });
          }

          // --- N4: AGENT EMAIL IS REQUIRED FOR NEW REGISTRATIONS ---
          //
          // Validated BEFORE any agent row, image upload or geocode is created,
          // so a rejected registration leaves no orphan agent and no orphaned
          // upload. Normalization is deliberately the same trim + lowercase used
          // for customers: it is the minimum that makes the partial unique index
          // behave case-insensitively, without inventing canonicalization rules
          // the rest of the product does not share. db.createAgent() normalizes
          // again, so the stored value is identical whichever path writes it.
          const rawAgentEmail = typeof contactEmail === 'string' ? contactEmail.trim() : '';
          const normalizedAgentEmail = rawAgentEmail.toLowerCase();
          if (
            rawAgentEmail.length === 0 ||
            rawAgentEmail.length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedAgentEmail)
          ) {
            return res.status(400).json({ error: 'Enter a valid business email address.' });
          }

          // --- B1: THE PAYOUT CONTRACT IS ENFORCED HERE, INDEPENDENTLY OF THE FORM ---
          //
          // The launch policy (config/payoutDestinations.ts) submits payouts to
          // Kenyan PERSONAL M-PESA PHONE destinations only: exactly one method
          // string and exactly one destination shape are payable, and everything
          // else — including a method string this code has never seen — is refused
          // by the executor. Registration is the ONLY writer of
          // `mpesa_till_or_paybill` and `payout_method_type`, so an unvalidated
          // registration could create an agent whose every payout is refused; and
          // because the executor refuses the WHOLE batch when one leg is
          // ineligible, that would block the paired finder leg as well.
          //
          // The form is NOT trusted. It offers one option today; this check does
          // not depend on that, on the method's casing, or on the client sending
          // either field at all. Both are validated with the SAME pure policy
          // module the executor asks, and the value persisted is the CANONICAL
          // `254XXXXXXXXX` form the policy resolves to — never the raw text the
          // client typed.
          //
          // PLACEMENT IS LOAD-BEARING. This runs BEFORE the duplicate-email
          // lookup, BEFORE either image upload, BEFORE geocoding and BEFORE
          // db.createAgent(), so a refused registration creates no agent row, no
          // stored image, no geocode and no activation token.
          //
          // It does NOT run before AuthService.verifyOTP() above: that call is the
          // authentication of the request and consumes the one-time code, so a
          // registration refused here has still burned that code (the applicant
          // requests a new one). The refusal is therefore side-effect-FREE only
          // with respect to registration state, which is what the tests assert.
          if (typeof payoutMethodType !== 'string' || payoutMethodType !== PERSONAL_MPESA_PAYOUT_METHOD) {
            return res.status(400).json({
              error: `Only personal M-Pesa is supported at launch. Set the payout method to "${PERSONAL_MPESA_PAYOUT_METHOD}" and give the phone number the payout should reach.`,
            });
          }
          // The shared policy decides what a destination IS: it returns the
          // canonical form, or null for a missing, malformed, too short, too long
          // or non-Kenyan value — and null is a refusal, never a best guess. It
          // deliberately accepts both a JSON string and a JSON number (a number
          // cannot carry a leading zero, and the policy resolves it correctly
          // anyway), so this does not invent a stricter rule that the settlement
          // executor would not agree with.
          const canonicalAgentPayoutDestination = normalizePersonalMpesaPhoneDestination(tillNumber);
          if (canonicalAgentPayoutDestination === null) {
            return res.status(400).json({
              error: 'Enter the personal M-Pesa phone number that should receive the agent payout, for example 0712345678 or +254712345678. Buy Goods till numbers, paybill numbers and Pochi la Biashara are not supported at launch.',
            });
          }

          // Duplicate check BEFORE the insert, so the common case gets a clean
          // 409. It is not a security boundary on its own â€” two concurrent
          // registrations can both pass it â€” which is why the 23505 handler
          // below is mandatory, not defensive.
          const emailOwner = await db.getAgentByEmail(normalizedAgentEmail);
          if (emailOwner) {
            return res.status(409).json({ error: 'This email address is already in use.' });
          }

          let shopPhotoUrl: string | null = null;
          let idPhotoUrl: string | null = null;

          if (shopPhotoBase64) {
            if (!isBrowserDisplayableImageSignature(shopPhotoBase64)) {
              return res.status(400).json({ error: 'Unsupported shop photo type. Please upload a JPEG, PNG or WEBP image.' });
            }
            shopPhotoUrl = await uploadBase64Image(shopPhotoBase64, 'agent-shops');
          }

          if (idDocumentPhotoBase64) {
            if (!isBrowserDisplayableImageSignature(idDocumentPhotoBase64)) {
              return res.status(400).json({ error: 'Unsupported agent ID image type. Please upload a JPEG, PNG or WEBP image.' });
            }
            idPhotoUrl = await uploadBase64Image(idDocumentPhotoBase64, 'agent-ids');
          }
          
          const geoResult = suppliedCoordinates ? { latitude: suppliedCoordinates.latitude, longitude: suppliedCoordinates.longitude, needsManual: false } : await geocodeAddress(locationAddress);

          // GEO-D+ coordinate provenance: it must name the code path that
          // ACTUALLY produced the pair, never be inferred from the mere presence
          // of coordinates. Browser GPS supplied by the request -> 'browser_gps';
          // otherwise the server forward-geocoded the address, and only a
          // successful lookup that returned a real pair is 'forward_geocoder'
          // (a failed lookup establishes no coordinate, so it stays null).
          const agentCoordinateSource = suppliedCoordinates
            ? 'browser_gps'
            : (geoResult.latitude !== null && geoResult.longitude !== null ? 'forward_geocoder' : null);
          
          const newId = 'agent-' + Math.random().toString(36).substr(2, 7);
          let newAgent;
          try {
            newAgent = await db.createAgent({
              id: newId,
              business_name: businessName,
              contact_phone: phone,
              location_address: locationAddress,
              county: canonicalAgentCounty,
              administrative_unit_id: canonicalAgentUnit,
              // GEO-D+ — two independent provenance axes (see
              // services/locationProvenance.ts). location_source describes the
              // user-chosen SERVICE geography above; coordinate_source names the
              // origin of the operational hub coordinate.
              location_source: 'user_selected',
              coordinate_source: agentCoordinateSource,
              location_accuracy: safeAccuracy,
              latitude: geoResult.latitude,
              longitude: geoResult.longitude,
              needs_manual_geocoding: geoResult.needsManual,
              // B1 — the CANONICAL `254XXXXXXXXX` destination resolved from this
              // request above, never the raw text the client typed.
              mpesa_till_or_paybill: canonicalAgentPayoutDestination,
              // B1 — the validated, supported method. The guard above refuses
              // every other value, so this and the client's string are the same
              // value; naming the policy constant here means the STORED method
              // cannot drift from the policy even if that guard is later relaxed.
              payout_method_type: PERSONAL_MPESA_PAYOUT_METHOD,
              // BUSINESS APPROVAL axis. Unchanged by N4, and deliberately NOT
              // advanced by activation either â€” see verifyAgentEmail().
              status: 'pending',
              refundable_deposit: 0,
              national_id_hash: hashDocument(nationalId),
              terms_accepted_at: new Date().toISOString(),
              contact_email: normalizedAgentEmail,
              shop_photo_url: shopPhotoUrl,
              id_document_photo_url: idPhotoUrl,
            });
          } catch (e: any) {
            // 23505 = the partial unique index rejected a duplicate email: a
            // concurrent registration won the race after the check above. It is
            // the same conflict the applicant already saw once, so it returns
            // the same 409 â€” never an internal error, and never a leaked
            // database message.
            if (e && (e as any).code === '23505') {
              return res.status(409).json({ error: 'This email address is already in use.' });
            }
            throw e;
          }

          await db.logAudit(
            phone,
            'TERMS_ACCEPTED',
            `Agent application terms and privacy accepted for ${businessName} (Phone: ${phone})`
          );
          
          agentId = newAgent.id;
          userRole = 'agent';

          // --- N4: ISSUE THE EMAIL ACTIVATION TOKEN ---
          //
          // Sent at REGISTRATION, not at admin approval. Registration is the one
          // point where a concrete agent row with a known email comes into
          // existence, and the approved architecture puts the email here so N4
          // does not have to invent an approval-triggered notification policy.
          // It also means the applicant can prove they own the mailbox while
          // they wait for the admin decision, instead of only after it.
          //
          // 32 random bytes from the CSPRNG, persisted as a SHA-256 hash ONLY.
          // The plaintext exists in this scope and inside the emailed link â€”
          // never in a log, never in a response body, never in the DB.
          //
          // Reuses the N2 table with account_type='agent'. The account_type is
          // the isolation boundary that keeps an agent token from ever being
          // redeemable against a customer account and vice versa.
          const rawAgentActivationToken = crypto.randomBytes(32).toString('hex');
          await db.createAccountActivationToken(
            generateSecureId('ACT'),
            'agent',
            newAgent.id,
            'email_activation',
            hashCode(rawAgentActivationToken),
            new Date(Date.now() + AGENT_ACTIVATION_TTL_MS)
          );

          // N5 â€” routed through the canonical notification boundary, exactly as
          // the N3 customer activation now is. The body is rendered by a
          // CALLBACK so the live agent activation link is never given to the
          // service as a value and therefore can never be persisted in
          // notification_events; only the masked recipient reference is stored.
          //
          // Acceptance semantics are UNCHANGED from N4: `accepted` plays the role
          // of the old boolean, and the 503 / audit / retryable-token behaviour
          // below is untouched.
          const agentActivationNotification = await NotificationService.notify({
            eventType: 'AGENT_EMAIL_ACTIVATION',
            recipient: normalizedAgentEmail,
            // Keyed on the AGENT id, so a re-registration attempt for the same
            // agent dedupes against the same logical activation event.
            idempotencyKey: buildNotificationIdempotencyKey('AGENT_EMAIL_ACTIVATION', newAgent.id),
            render: () => ({
              subject: 'Verify your Return4me agent email',
              body: buildAgentActivationEmailHtml(businessName, buildAgentActivationUrl(rawAgentActivationToken)),
            }),
          });
          const agentEmailAccepted = agentActivationNotification.accepted;

          // EMAIL FAILURE MODE (N4), identical in outcome to the N3 customer
          // case. The agent row and the token both already exist, so:
          //   * the agent stays email_verified_at = NULL  -> not actionable
          //   * status stays 'pending'                    -> not approved
          //   * no operational session is granted below
          // The token is NOT consumed or deleted, so it stays valid until its
          // 24h expiry and a delivery retry can still succeed. We surface 503
          // rather than reporting success for an email that never went out;
          // there is no resend endpoint in N4, which is a known gap, not a
          // reason to invent one here.
          if (!agentEmailAccepted) {
            await db.logAudit(
              'SYSTEM',
              'AGENT_ACTIVATION_EMAIL_FAILED',
              `Agent ${newAgent.id} registered pending approval; the activation email was not accepted by the provider. Email remains UNVERIFIED and no agent session is issued.`
            );
            return res.status(503).json({
              error: 'We could not send the activation email. Please try again later.'
            });
          }

          await db.logAudit(
            'SYSTEM',
            'AGENT_ACTIVATION_EMAIL_SENT',
            `Agent ${newAgent.id} registered, pending admin approval, and pending email activation. No agent session issued.`
          );
        }
      }

      // N4 â€” SESSION BEHAVIOUR.
      //
      // This token is still issued, and it is deliberately NOT removed. Two
      // reasons, and the distinction matters:
      //
      //  1. It is a PROOF OF PHONE OWNERSHIP, nothing more. It carries no
      //     authority of its own: every protected agent route runs
      //     authenticateJWT -> requireActiveAgent, and requireActiveAgent
      //     re-reads the agent row and calls isAgentActionable() on every single
      //     request. A freshly registered agent is 'pending' AND
      //     email_verified_at = NULL, so that predicate is false and every one of
      //     those routes answers 403 â€” the token cannot be used to reach any
      //     agent data or action before BOTH approval and email activation.
      //
      //  2. The onboarding UI uses it to show the applicant's own status, which
      //     is the same job it did before N4.
      //
      // So the guard is the authorization predicate, not the absence of a token.
      // The two fields below make the applicant's exact state explicit to the
      // frontend instead of forcing it to infer it from `status` alone.
      const token = generateToken({
        userId: phone,
        phone: phone,
        role: userRole,
        agentId,
      });

      let agentStatus = 'active';
      let agentEmailVerified: boolean | null = null;
      if (agentId) {
        const agent = await db.getAgent(agentId);
        if (agent) {
          agentStatus = agent.status;
          // N4: null for the owner/claimant branch, which has no agent row.
          agentEmailVerified = !!agent.email_verified_at;
        }
      }

      res.json({
        success: true,
        token,
        profile: {
          phone,
          role: userRole,
          agentId,
          status: agentStatus,
          // N4 â€” the EMAIL axis, reported separately from `status` because the
          // two are independent: an agent can be approved but unverified, or
          // verified but unapproved. The frontend must not collapse them.
          emailVerified: agentEmailVerified,
          // N4 â€” true only for an agent that must still verify. Drives the
          // "check your inbox" state after registration.
          activationRequired: userRole === 'agent' && agentEmailVerified === false,
        },
      });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // Admin login via per-admin accounts with password hashing (Rate Limited)
  app.post('/api/auth/admin-login', adminLoginLimiter, async (req, res) => {
    try {
      const { username } = req.body;
      const password = req.body.password || req.body.passcode;

      if (!username || !password) {
        return res.status(400).json({ error: 'Please enter your username and password.' });
      }

      const admin = await db.getAdminByUsername(username);
      if (!admin) {
        return res.status(401).json({ error: 'Incorrect administrator credentials.' });
      }

      if (!admin.is_active) {
        return res.status(403).json({ error: 'This administrator account has been suspended.' });
      }

      const isMatch = await bcrypt.compare(password, admin.password_hash);
      if (!isMatch) {
        return res.status(401).json({ error: 'Incorrect administrator credentials.' });
      }

      // If this admin has 2FA enrolled, password verification alone is not
      // enough to issue a real session. Instead of the full admin token,
      // issue a short-lived, narrowly-scoped 'admin_pending_2fa' token â€”
      // it fails every existing admin route's `role !== 'admin'` check
      // automatically, so even if this token leaked in the few minutes
      // before it expires, it can't be used for anything except attempting
      // the second-factor verification endpoint below.
      if (admin.totp_enabled) {
        const pendingToken = generateToken({
          userId: admin.id,
          phone: '+254700000000',
          role: 'admin_pending_2fa',
          username: admin.username,
        }, '5m');
        return res.json({
          success: true,
          requiresTwoFactor: true,
          pendingToken,
          message: 'Enter your two-factor authentication code.',
        });
      }

      await db.updateAdminLastLogin(admin.id);

      // Admin sessions are deliberately shorter-lived (4h) than the default
      // 24h used for ordinary user tokens â€” an admin session can flag items
      // stolen, override settlement timing, and change category fee
      // configuration, and this codebase has no server-side token
      // revocation (logout is client-side only, consistent with every
      // other role here). A shorter expiry is the proportionate way to
      // bound a leaked token's usable window without introducing a new
      // session/blacklist table.
      const token = generateToken({
        userId: admin.id,
        phone: '+254700000000',
        role: 'admin',
        username: admin.username,
        tokenVersion: admin.token_version,
      }, '4h');

      return res.json({
        success: true,
        token,
        profile: {
          role: 'admin',
          username: admin.username,
          fullName: admin.full_name,
          totpEnabled: admin.totp_enabled,
        }
      });
    } catch (error: any) {
      console.error('[ADMIN LOGIN ERROR]', error);
      res.status(500).json({ error: 'A system error occurred during sign-in.' });
    }
  });

  // Second step of admin login when 2FA is enrolled: exchanges a
  // password-verified 'admin_pending_2fa' token plus EITHER a valid TOTP code OR
  // a single-use recovery code for the real admin session token.
  //
  // A recovery code is an alternative SECOND factor only. It can never bypass the
  // password stage: the 'admin_pending_2fa' token it must accompany is itself
  // issued only after the account password has already been verified (see
  // /api/auth/admin-login above), and that token's role check is re-asserted here.
  app.post('/api/auth/admin-login/verify-2fa', adminLoginLimiter, async (req, res) => {
    try {
      const { pendingToken, code, recoveryCode } = req.body || {};
      if (!pendingToken || (!code && !recoveryCode)) {
        return res.status(400).json({ error: 'A pending token plus a 2FA code or recovery code are required.' });
      }

      const pendingPayload = verifyToken(pendingToken);
      if (!pendingPayload || pendingPayload.role !== 'admin_pending_2fa') {
        return res.status(401).json({ error: 'Login session expired. Please start over.' });
      }

      const admin = await db.getAdminByUsername(pendingPayload.username || '');
      if (!admin || admin.id !== pendingPayload.userId || !admin.is_active) {
        return res.status(401).json({ error: 'Incorrect administrator credentials.' });
      }
      if (!admin.totp_enabled || !admin.totp_secret) {
        return res.status(400).json({ error: '2FA is not enabled on this account.' });
      }

      let verified = false;
      let usedRecoveryCode = false;

      // 1) TOTP. window: 1 tolerates the code from one 30s step before/after the
      // current one, to absorb ordinary clock drift between the admin's
      // authenticator app and this server without meaningfully widening the
      // brute-force window (still only 3 possible valid codes at once, same order
      // of magnitude as the OTP tolerance used elsewhere in this codebase). The
      // active secret is decrypted from its at-rest ciphertext; a malformed or
      // undecryptable stored value simply fails the check (never a 500, and the
      // secret is never surfaced).
      if (code) {
        try {
          const totp = new OTPAuth.TOTP({
            issuer: 'Return4me',
            label: admin.username,
            algorithm: 'SHA1',
            digits: 6,
            period: 30,
            secret: OTPAuth.Secret.fromBase32(decryptTOTPSecret(admin.totp_secret)),
          });
          verified = totp.validate({ token: String(code).trim(), window: 1 }) !== null;
        } catch {
          verified = false;
        }
      }

      // 2) Recovery code, only if TOTP did not already succeed. Hashes are
      // salted, so lookup is by comparison against each unused code; the FIRST
      // match is consumed by an atomic compare-and-swap, so a code two requests
      // race on is redeemed exactly once and never reused.
      if (!verified && recoveryCode) {
        const candidates = await db.getUnusedAdminRecoveryCodes(admin.id);
        for (const candidate of candidates) {
          if (await verifyRecoveryCode(String(recoveryCode), candidate.code_hash)) {
            if (await db.consumeAdminRecoveryCode(candidate.id)) {
              verified = true;
              usedRecoveryCode = true;
            }
            break;
          }
        }
      }

      if (!verified) {
        // One generic message for every failure mode — never reveals whether a
        // recovery code exists, was already used, or was simply incorrect.
        return res.status(400).json({ error: 'Incorrect verification code.' });
      }

      await db.updateAdminLastLogin(admin.id);

      const token = generateToken({
        userId: admin.id,
        phone: '+254700000000',
        role: 'admin',
        username: admin.username,
        tokenVersion: admin.token_version,
      }, '4h');

      if (usedRecoveryCode) {
        await db.logAudit(admin.username, 'ADMIN_2FA_RECOVERY_USED', 'Admin completed login using a single-use 2FA recovery code.');
      }

      return res.json({
        success: true,
        token,
        profile: {
          role: 'admin',
          username: admin.username,
          fullName: admin.full_name,
          totpEnabled: admin.totp_enabled,
        }
      });
    } catch (error: any) {
      console.error('[ADMIN 2FA VERIFY ERROR]', error);
      res.status(500).json({ error: 'A system error occurred while verifying 2FA.' });
    }
  });

  // Begins 2FA enrollment (or re-enrollment) for an already-logged-in admin.
  //
  // HARDENING: starting enrollment now requires the admin's CURRENT password,
  // re-verified here, so a stolen admin session token alone is no longer enough
  // to (re)enroll an authenticator. The new secret is written to the PENDING
  // column only — the ACTIVE secret and totp_enabled are untouched. For an
  // already-enabled account this means calling /setup can never disable 2FA or
  // replace the live secret; the replacement only takes effect once the new
  // secret is confirmed (see /confirm). The pending secret is stored encrypted
  // at rest and is never logged.
  app.post('/api/auth/admin-2fa/setup', authenticateJWT, requireCurrentAdminSession, adminTwoFactorLimiter, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied.' });
      }
      const admin = await db.getAdminByUsername(req.user.username || '');
      if (!admin) {
        return res.status(404).json({ error: 'Administrator not found.' });
      }

      // Password re-entry. Verified against the existing bcrypt hash. The
      // password is never logged, never persisted, and a mismatch returns the
      // same generic authentication error used elsewhere.
      const { password } = req.body || {};
      if (!password) {
        return res.status(400).json({ error: 'Your password is required to begin 2FA enrollment.' });
      }
      const isMatch = await bcrypt.compare(password, admin.password_hash);
      if (!isMatch) {
        return res.status(401).json({ error: 'Incorrect password.' });
      }

      const secret = new OTPAuth.Secret({ size: 20 });
      await db.setAdminPendingTotpSecret(admin.id, encryptTOTPSecret(secret.base32));

      const totp = new OTPAuth.TOTP({
        issuer: 'Return4me',
        label: admin.username,
        algorithm: 'SHA1',
        digits: 6,
        period: 30,
        secret,
      });

      // Audit the lifecycle start. Never records the secret or provisioning URI.
      await db.logAudit(
        admin.username,
        admin.totp_enabled ? 'ADMIN_2FA_REENROLLMENT' : 'ADMIN_2FA_ENROLLMENT_STARTED',
        admin.totp_enabled
          ? 'Admin began re-enrollment of 2FA (active 2FA retained until the new secret is confirmed).'
          : 'Admin began 2FA enrollment.'
      );

      res.json({
        success: true,
        secret: secret.base32,
        otpauthUrl: totp.toString(),
        message: 'Scan the QR code with your authenticator app, then confirm a code to enable 2FA.',
      });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // Confirms enrollment: the admin must prove the PENDING secret from /setup
  // above actually works before it becomes active. Only here — and only after a
  // valid code — is the active secret replaced and totp_enabled turned on, and a
  // fresh set of single-use recovery codes issued (returned once, never again).
  app.post('/api/auth/admin-2fa/confirm', authenticateJWT, requireCurrentAdminSession, adminTwoFactorLimiter, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied.' });
      }
      const { code } = req.body;
      if (!code) {
        return res.status(400).json({ error: 'A 2FA code is required.' });
      }
      const admin = await db.getAdminByUsername(req.user.username || '');
      if (!admin || !admin.totp_pending_secret) {
        return res.status(400).json({ error: 'Start 2FA setup first.' });
      }

      let pendingPlaintext: string;
      try {
        pendingPlaintext = decryptTOTPSecret(admin.totp_pending_secret);
      } catch {
        return res.status(400).json({ error: 'The 2FA enrollment is invalid. Please start again.' });
      }

      const totp = new OTPAuth.TOTP({
        issuer: 'Return4me',
        label: admin.username,
        algorithm: 'SHA1',
        digits: 6,
        period: 30,
        secret: OTPAuth.Secret.fromBase32(pendingPlaintext),
      });
      const delta = totp.validate({ token: String(code).trim(), window: 1 });
      if (delta === null) {
        return res.status(400).json({ error: 'Incorrect code. Please try again.' });
      }

      // Atomically promote the staged secret to active. A false result means a
      // concurrent setup/disable changed the pending secret after this request
      // read it, so refuse rather than promote a secret we never verified.
      const promoted = await db.promotePendingAdminTotpSecret(admin.id, admin.totp_pending_secret);
      if (!promoted) {
        return res.status(409).json({ error: 'The 2FA enrollment changed. Please start again.' });
      }

      // Issue a fresh set of single-use recovery codes. The PLAINTEXT is returned
      // here and ONLY here; the database stores bcrypt hashes only. A new
      // enrollment replaces any previous set, so old codes can never survive.
      const recoveryCodes = generateRecoveryCodes();
      const recoveryHashes = await Promise.all(recoveryCodes.map((c) => hashRecoveryCode(c)));
      await db.replaceAdminRecoveryCodes(admin.id, recoveryHashes);

      await db.logAudit(
        admin.username,
        'ADMIN_2FA_ENABLED',
        'Admin completed 2FA enrollment; active secret set and a fresh set of recovery codes issued.'
      );

      res.json({
        success: true,
        recoveryCodes,
        message: '2FA has been enabled on your account. Save your recovery codes now; they will not be shown again.',
      });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // Disabling 2FA requires re-proving the account password (not just an
  // active session token) â€” the same standard this codebase already
  // applies to other sensitive account changes, since a stolen/left-open
  // session shouldn't be enough on its own to turn off an account's second
  // factor.
  app.post('/api/auth/admin-2fa/disable', authenticateJWT, requireCurrentAdminSession, adminTwoFactorLimiter, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied.' });
      }
      const { password } = req.body;
      if (!password) {
        return res.status(400).json({ error: 'Your password is required to disable 2FA.' });
      }
      const admin = await db.getAdminByUsername(req.user.username || '');
      if (!admin) {
        return res.status(404).json({ error: 'Administrator not found.' });
      }
      const isMatch = await bcrypt.compare(password, admin.password_hash);
      if (!isMatch) {
        return res.status(401).json({ error: 'Incorrect password.' });
      }

      await db.disableAdminTotp(admin.id);
      // Disabling 2FA is exactly the kind of security-sensitive account
      // change requireCurrentAdminSession's tokenVersion check exists for
      // â€” bump it so every other currently-active session for this admin
      // (on other devices/browsers, or a stolen-but-still-valid token) is
      // immediately invalidated and forced to re-authenticate, rather than
      // silently continuing to work under the now-weaker 2FA-less posture
      // until each token's own 4h expiry.
      await db.bumpAdminTokenVersion(admin.username);
      // Recovery codes belong to the enrollment being turned off, so they are
      // removed. No secret, password or recovery code is ever logged here.
      await db.deleteAdminRecoveryCodes(admin.id);
      await db.logAudit(admin.username, 'ADMIN_2FA_DISABLED', 'Admin disabled 2FA on their account.');
      res.json({ success: true, message: '2FA has been disabled on this account.' });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // GDPR / Kenya Data Protection Act 2019 Section 40: Right to Erasure / Personal Data Deletion Request
  app.post('/api/auth/request-data-deletion', otpVerifyLimiter, async (req, res) => {
    const { phone, code, confirmConsent } = req.body;
    if (!phone || !code) {
      return res.status(400).json({ error: 'Phone number and OTP code are required.' });
    }
    if (!confirmConsent) {
      return res.status(400).json({ error: 'You must confirm consent to delete your personal data.' });
    }

    try {
      const verification = await AuthService.verifyOTP(phone, code);
      if (!verification.success) {
        return res.status(400).json({ error: verification.message });
      }

      // Perform technical erasure of personal data associated with this phone
      await db.purgeUserData(phone);

      const maskedPhone = maskPhoneForLog(phone);
      await db.logAudit(
        'SYSTEM',
        'DATA_DELETION_REQUESTED',
        `OTP-verified personal data erasure request processed for account ${maskedPhone} under Section 40 of Kenya DPA 2019.`
      );

      res.json({
        success: true,
        message: 'Your erasure request was processed. The account has been suspended and its name and eligible claim, contact and evidence fields have been redacted or removed. Your registered phone number remains on the suspended account record, and claim, payment, ledger and audit records may be retained for security, accounting, dispute and legal purposes. For questions, contact privacy@return4me.co.ke.'
      });
    } catch (e: any) {
      console.error('[DATA DELETION ERROR]', e);
      sendServerError(res, e, 'DATA_DELETION_ERROR');
    }
  });

  // ---------------------------------------------------------------------------
  // 3 + 4. FINDER FLOW: photo pre-analysis (OCR) and found-item report.
  //
  // P2-A1: these two handlers were extracted VERBATIM into routes/finderReport.ts
  // so they can be mounted for real HTTP integration testing. server.ts calls
  // startServer() at import time, so it cannot be imported by a test â€” the
  // extracted-module pattern is the same one routes/customerClaims.ts,
  // routes/publicItems.ts, routes/adminClaims.ts, routes/adminDisputes.ts,
  // routes/adminLostReports.ts, routes/categories.ts and routes/lostReports.ts
  // already use. No behaviour, validation order, status code or message changed.
  //
  // Injected rather than duplicated:
  //   - sendServerError: identical error disclosure to every inline route.
  //   - the pause helpers: this route keeps reading the same admin setting
  //     through the same fail-safe helper.
  //   - the limiters: the SAME middleware objects, so a request is still limited
  //     exactly once, in the same bucket, as it was inline.
  // ---------------------------------------------------------------------------
  registerFinderReportRoutes(app, {
    sendServerError,
    pauseSettingKey,
    isPlatformOperationPaused,
    PAUSED_MESSAGES,
    reportLimiter,
    ocrAnalyzeLimiter,
  });

  // FJ-02B — private Finder tracking uses a bearer token, not an item code,
  // account session or agent/admin token. The route owns its own rate limit.
  registerFinderTrackingRoutes(app, { sendServerError });

  // 5. OWNER SEARCH: PRIVACY-MASKED RESULTS
  //
  // P2-A2: this handler was extracted VERBATIM into routes/publicSearch.ts so it
  // can be mounted for real HTTP integration testing. server.ts boots the whole
  // application at import time and cannot be imported by a test, so the
  // extracted-module pattern already used by routes/finderReport.ts,
  // routes/customerClaims.ts, routes/publicItems.ts and the rest applies here.
  //
  // Injected rather than duplicated:
  //   - sendServerError: identical error disclosure to every inline route.
  //   - canCreateClaim:   the single claimability rule. routes/publicItems.ts and
  //     routes/lostReports.ts already inject this same function instance, so the
  //     public search list, the public item page and the claim endpoint all agree
  //     on exactly which items are claimable.
  registerPublicSearchRoutes(app, { sendServerError, canCreateClaim });

  // ---------------------------------------------------------------------------
  // 6 + 6b. OWNER CLAIMS: tiered identity verification, and the claim-specific
  // OTP dispatch + verification pair.
  //
  // P2-A3.1: these three handlers were extracted VERBATIM into routes/claims.ts
  // so they can be mounted for real HTTP integration testing. server.ts boots the
  // whole application at import time and cannot be imported by a test, so the
  // extracted-module pattern already used by routes/finderReport.ts,
  // routes/publicSearch.ts and the rest applies here.
  //
  // The PAYMENT routes deliberately stay inline for a later batch: /payment-auth,
  // /payment-session, /initiate, /session status, /pay, /lookup, /rate and
  // /status are untouched and were not moved.
  //
  // Injected rather than duplicated:
  //   - sendServerError:            identical error disclosure to every inline route.
  //   - canCreateClaim:             the single claimability rule, already injected
  //     into routes/publicSearch.ts, routes/publicItems.ts and
  //     routes/lostReports.ts, so all four surfaces agree on what is claimable.
  //   - claimabilityErrorMessage:   still called by the payment routes below, so
  //     it is injected rather than moved â€” one implementation, no split.
  //   - the pause helpers:          this route keeps reading the same admin
  //     setting through the same fail-safe helper.
  //   - the four OTP limiters:      the SAME middleware objects, so the buckets
  //     and the effective limits are unchanged by the move.
  // ---------------------------------------------------------------------------
  registerClaimRoutes(app, {
    sendServerError,
    canCreateClaim,
    claimabilityErrorMessage,
    generateUniqueClaimId,
    pauseSettingKey,
    isPlatformOperationPaused,
    PAUSED_MESSAGES,
    otpGlobalLimiter,
    otpIpLimiter,
    otpClaimLimiter,
    otpVerifyLimiter,
  });

  // ---------------------------------------------------------------------
  // P2-A3.2 ? the eight claim payment/status routes (payment-auth,
  // payment-session, initiate, session status, /pay, lookup, rate and the
  // polled status endpoint) now live in routes/claimPayments.ts so an HTTP
  // integration test can mount them without importing this file.
  //
  // The shared helpers below still have live callers HERE (the IntaSend
  // webhook and the six agent routes), so they are INJECTED rather than moved:
  // both sides keep exactly one definition, which is what stops the payment
  // fee rule, the claimability vocabulary, the expiry sweep and the rate-limit
  // buckets from ever drifting apart.
  // ---------------------------------------------------------------------
  registerClaimPaymentRoutes(app, {
    sendServerError,
    canCreateClaim,
    claimabilityErrorMessage,
    checkClaimExpiry,
    isPlatformOperationPaused,
    pauseSettingKey,
    PAUSED_MESSAGES,
    claimGuessLimiter,
    paymentSessionStatusLimiter,
    claimStatusPollLimiter,
    // The ONE canonical financial-confirmation path, shared with the IntaSend
    // webhook and the background reconciliation sweep. Injected (never moved or
    // duplicated) so the payment-session status route can perform ON-DEMAND
    // provider reconciliation for a missed webhook without inventing a second
    // implementation.
    processClaimPaymentConfirmed,
  });

  // 6c. Short-lived, single-purpose payment authorization. Owners have no
  // persistent login in this app, so this is the closest equivalent to a
  // "claim session": prove you know the claim's registered phone number
  // (the same bar /lookup already uses) and receive a random, opaque,
  // 20-minute token that /pay will require. Unlike a bare phone-number
  // check, this token expires, is minted fresh per request (nothing
  // long-lived to leak), and is never persisted in plaintext â€” only its
  // hash is stored, exactly like OTP codes and pickup codes elsewhere in
  // this file. Rate-limited the same as the other claim-ID-guessable
  // routes since it still only takes a claim ID + a guessable-in-principle
  // phone number to attempt.

  // --- PAYMENT SESSIONS (server-controlled, single-claim payment attempts) ---
  // This is the PRIMARY payment path, replacing the old rule that the payer's
  // M-Pesa phone must equal the claim's owner_phone. Opening a session for a
  // claim still requires proving ownership of the claim (phone == owner_phone,
  // the same bar /payment-auth always used) â€” that proof has NOT been deleted,
  // just moved: the session becomes the bearer of authorization, and the
  // session's payer_phone (below) may legitimately differ from owner_phone. The
  // server computes the amount; the browser supplies none of it.

  // Create a new payment session for a claim.

  // Initiate the M-Pesa STK push for a payment session. Requires the short-lived
  // ownership token minted by /payment-auth (which itself requires knowing the
  // claim's owner phone), so triggering a real payment still proves ownership.

  // Authoritative payment-session status for the frontend polling loop. The
  // frontend can never mark a payment confirmed here; it can only observe what
  // the backend/provider have recorded. Also enforces server-side expiry on both
  // the claim and the session.
  // PHASE 12: this route is POLLED by OwnerView (`payment_polling: 3`, i.e. the
  // same 3-second cadence as GET /api/claims/:id/status) and was registered with
  // no limiter at all, unlike every other route in the claim family. It now
  // carries its OWN 600/15-minutes-per-IP budget (a distinct limiter instance, so
  // the two polled routes cannot drain each other's allowance).

  // 7. INTASEND M-PESA STK PUSH & WEBHOOKS

  // 7a. Look up existing claim by Claim ID and Owner Phone
  //
  // Phase 7C.7 (R2): the two ownership failures â€” "no such claim" and "the phone
  // does not match this claim" â€” now return ONE status and ONE body. Previously
  // a caller who knew nothing but a candidate claim ID could learn whether that
  // claim existed at all, and, for a claim they knew existed, confirm whether a
  // guessed phone number was the registered owner phone. The missing-field guard
  // stays a 400 and still runs BEFORE any database read, so it cannot be used as
  // a probe either. The wording mirrors the ownership-gated pickup-details route
  // (routes/publicItems.ts MESSAGES.claimUnavailable) so both surfaces speak with
  // the same vocabulary. NOTE: ownership proof is unchanged â€” a matching
  // registered phone is still required, and the claim's real owner phone remains
  // the only credential this route accepts.
  //
  // PHASE 16 (P0) â€” THE AUTHENTICATED BOUNDARY.
  //
  // This route used to be reachable ANONYMOUSLY: a claim ID (CLM-######, under
  // 900,000 values â€” see generateUniqueClaimId below) plus the owner phone was
  // the only credential, and the phone comparison itself was the only thing
  // standing between a stranger and the claim's status, its masked item view and
  // â€” while the claim is pickup-eligible â€” the hub's operational contact DTO.
  // The product requirement is now AUTHENTICATED claim tracking: the Track My
  // Claim surface lives on the public /lost page but hands a signed-out visitor
  // through the existing /account customer boundary (GET /api/customer/me, the
  // httpOnly r4m_customer_session cookie) before the form is ever rendered.
  //
  // The server therefore enforces the same boundary rather than relying on the
  // UI hiding a form: `requireCustomerAuth` runs FIRST and answers 401 for a
  // caller with no live customer session. It is deliberately ADDITIVE, not a
  // replacement â€” the phone-match check below is untouched, so a signed-in
  // customer still cannot read a claim that is not theirs. This cannot become a
  // second authentication system: it is the SAME middleware, resolving the SAME
  // cookie session, that guards /api/customer/me and every /api/customer/claims
  // route. Nothing about the claim state machine, the payment flow, the DTO
  // privacy rules or the rate limiter changes.
  //
  // Consequence, stated plainly: an owner who has never created a Return4me
  // account can no longer track a claim anonymously. They are not locked out â€”
  // the public /lost page routes them through the existing one-time-code account
  // creation (the same phone number the claim already holds) and returns them
  // here with the tracking form open.

  // 7b. Submit user rating for an agent from the owner portal
  // SECURITY: this route used to be unauthenticated AND unguarded, which meant
  // a bare, guessable claim ID (see the claim-ID-guessing comments elsewhere in
  // this file â€” 6-digit numeric space, under 900,000 values) was sufficient to
  // call db.rateAgent() an unlimited number of times for any claim, with no
  // check that the claim had even reached handover. rateAgent() is a running
  // average with no built-in dedup, so this let anyone who found/guessed a
  // claim ID arbitrarily inflate or tank an agent's reputation score by
  // spamming this endpoint. That was closed with three gates: rate-limited like
  // the other claim-ID-guessable routes, requires the claim to have actually
  // reached a post-handover status, and atomically allows at most one rating per
  // claim ever (db.markClaimRatedIfNotAlready).
  //
  // PHASE 16.1 Batch 2A â€” THE ANONYMOUS PREMISE IS GONE. The "owners aren't
  // logged in" justification this route (and the matching note in
  // db/database.ts) was written against has been falsified by Phase 16: the one
  // journey that reaches this endpoint, Track My Claim, is now a customer-
  // authenticated flow (requireCustomerAuth on POST /api/claims/lookup, and the
  // same boundary in OwnerView). Rating is a state-changing WRITE to a real
  // business's public reputation â€” the last owner-journey mutation still
  // reachable by nothing but a guessed claim ID. It therefore resolves the
  // customer session FIRST now.
  //
  // This is the SAME middleware, resolving the SAME httpOnly r4m_customer_session
  // cookie, that already guards /api/claims/lookup and every /api/customer route
  // â€” no second authentication mechanism, no new token store, and no change to
  // the request contract (OwnerView already calls this same-origin, so the
  // cookie is sent). The three gates above are untouched and remain in force
  // behind the new boundary.

  // GET lightweight claim status for frontend polling
  // SECURITY (P0, Phase 7B): this endpoint is deliberately unauthenticated â€”
  // it's polled every 3 seconds by the owner's browser during claim submission,
  // agent confirmation and payment, before any login exists for owners. Two
  // separate exposures were fixed here:
  //
  //  1. It used to return the ENTIRE raw claim row, including
  //     `security_answers` (the exact last-4-digits/color/lost-details answers
  //     used to verify someone is the real owner), `owner_phone`, `owner_email`,
  //     `owner_identifying_details`, and `owner_id_proof_url`. Anyone who
  //     obtained a claim ID â€” from a URL, a forwarded email, a shared screenshot, or
  //     simple enumeration of the ~900k-combination claim-ID space â€” could read
  //     the correct security answers for that claim and use them to impersonate
  //     the real owner. That was already narrowed to the hand-built whitelist
  //     below ({ id, status, agent_confirmed_at }), which is the ONLY thing the
  //     OwnerView polling loops read off `data.claim`.
  //
  //  2. PRIVACY FIX: it then STILL returned `agent: toOwnerSafeAgentView(agent)`
  //     â€” the assigned agent's full contact phone number, exact pickup address
  //     and GPS latitude/longitude â€” to any anonymous caller who simply knew or
  //     guessed a claim ID. That is operational contact/location data for a
  //     real business and a real person, and a guessable ID must never be
  //     sufficient to obtain it. `agent` is now GONE from this response
  //     entirely; the owner gets it from the separately ownership-gated
  //     POST /api/claims/:id/pickup-details (routes/publicItems.ts), which
  //     requires the claim's registered owner phone. The response object below
  //     is the complete public contract â€” it is a deliberately minimal public
  //     DTO, not a filtered row.
  //
  // Also rate-limited, but DELIBERATELY NOT with claimGuessLimiter.
  //
  // F1 REGRESSION (fixed in Phase 7B.2): attaching claimGuessLimiter here â€”
  // a 20-requests/15-minutes bucket SHARED with /lookup, /pay,
  // /payment-auth, /payment-session and /:id/rate â€” starved the legitimate
  // owner's own flow. OwnerView polls this route every 3 seconds (20 requests
  // per minute, up to 300 per window), so the shared budget was gone ~60
  // seconds into waiting for the agent; the poller then received 429s it
  // ignored, and the owner's subsequent /payment-auth and /pay calls were
  // rejected too. This route is the only POLLED claim route, so it now has a
  // dedicated policy (600/15 min per IP â€” see config/claimStatusPollLimiter.ts
  // for the arithmetic and the keying rationale) that cannot consume, or be
  // consumed by, the discrete-route enumeration bucket.

  // Core logic for confirming a claim's payment and moving it to escrow.
  // Shared by the real IntaSend webhook AND the dev-only test-payment
  // simulator below, so both paths run through the exact same business
  // logic â€” no duplicated/diverging implementation between "real" and
  // "simulated" payment confirmation.
  async function processClaimPaymentConfirmed(claimId: string, invoiceId: string, confirmedAmount?: number | string | null): Promise<PaymentConfirmationOutcome> {
    // RETURNS (Gate C / C1): a `PaymentConfirmationOutcome`, never `null`.
    //
    // This used to answer `string | null`, where the string was the pickup code
    // and `null` covered ELEVEN distinct refusals. Its only production caller
    // that acknowledges an external provider - the IntaSend collection route -
    // could therefore not tell a duplicate delivery from an unverifiable
    // provider from a cross-claim invoice, and answered `200 {"status":"ok"}`
    // for all of them. Every refusal below now names itself
    // (config/paymentConfirmationOutcome.ts), and NO caller is allowed to infer
    // an outcome from truthiness again.
    // P1: webhook amount reconciliation. Before this, the webhook handler
    // never looked at the paid amount at all â€” only invoice_id, state, and
    // api_ref were read from the payload. Signature verification means an
    // attacker can't forge/alter a payload without the shared secret, but
    // that's a different guarantee than this one: a legitimately-signed
    // webhook could still report a different amount than what this claim
    // actually owes (a fee-calculation bug, a race between STK-push
    // initiation and confirmation, a provider-side anomaly) and nothing
    // would catch it â€” the claim would move to escrow_held and eventually
    // pay out Finder/Agent shares computed from ITS OWN expected fee,
    // silently diverging from what the owner was actually charged.
    //
    // NOTE ON FIELD NAME: this codebase has no prior reference to what
    // IntaSend actually calls the paid amount in a collection webhook
    // payload â€” the call site below best-effort reads payload.value (with
    // payload.amount as a fallback), based on IntaSend's typical naming,
    // but this has not been verified against live IntaSend documentation
    // from this environment (no network access). If the field name is
    // wrong, confirmedAmount arrives as undefined here, and â€” deliberately
    // â€” that does NOT block the payment (see below): a wrong guess about
    // an external API's field name should never be able to silently halt
    // every real payment, only add a soft warning until it's verified.
    const claim = await db.getClaim(claimId);
    if (!claim) return refusePaymentConfirmation(claimId, invoiceId, 'claim_not_found');
    const item = await db.getItem(claim.item_id);
    if (!item) return refusePaymentConfirmation(claimId, invoiceId, 'item_not_found');

    // --- PAYMENT-SESSION RESOLUTION (primary production payment path) ---
    // If this provider invoice belongs to a payment session, verify it is bound
    // to THIS claim (cross-claim isolation) and reconcile the confirmed amount
    // against the session's authoritative amount. This is stronger than the
    // claim-fee fallback below because the session also pins the amount the
    // payer was actually prompted for, so a webhook can never confirm a
    // different claim or a different amount than the payer was charged.
    const session = await db.getPaymentSessionByProviderInvoice(invoiceId);
    if (session && session.claim_id !== claimId) {
      console.error(`[WEBHOOK SESSION] Refusing confirmation: invoice ${invoiceId} belongs to payment session ${session.id} for claim ${session.claim_id}, not claim ${claimId}. Cross-claim payment blocked.`);
      await db.logAudit('SYSTEM', 'WEBHOOK_CROSS_CLAIM_REFUSED', `Invoice ${invoiceId} tried to confirm claim ${claimId} but belongs to session ${session.id} of claim ${session.claim_id}. Refused.`);
      return refusePaymentConfirmation(
        claimId,
        invoiceId,
        'cross_claim_invoice',
        `invoice belongs to claim ${session.claim_id}`
      );
    }
    // P1 HARDENING (B-1). A claim must NOT reach 'escrow_held' unless the amount
    // has been POSITIVELY reconciled â€” either from the callback's own value, or
    // from an authoritative provider lookup keyed on the invoice_id we already
    // hold. 'unknown' (absent OR malformed) is never a licence to proceed.
    let authoritativeAmount: unknown = confirmedAmount;

    const sessionRecon = session
      ? reconcileWebhookAmount(confirmedAmount, session.amount)
      : 'unknown';

    if (sessionRecon === 'mismatch') {
      console.error(`[WEBHOOK SESSION AMOUNT] Refusing to confirm session ${session.id} for claim ${claimId}: webhook amount ${confirmedAmount} != session amount ${session.amount}. Invoice ${invoiceId}.`);
      await db.logAudit('SYSTEM', 'WEBHOOK_AMOUNT_MISMATCH_REFUSED', `Claim ${claimId} session ${session.id}: webhook amount ${confirmedAmount} did not match session amount ${session.amount} (invoice ${invoiceId}). Refused.`);
      return refusePaymentConfirmation(
        claimId,
        invoiceId,
        'session_amount_mismatch',
        `callback amount ${String(confirmedAmount)} != session amount ${String(session.amount)}`
      );
    }
    if (session && sessionRecon === 'unknown') {
      // Escalate to the provider BEFORE the session is marked confirmed, so a
      // payment we cannot verify never consumes the session's one confirmation.
      const resolved = await PaymentService.fetchAuthoritativeCollectionStatus(invoiceId, session.amount, session.claim_id || claimId);
      if (!resolved.verified) {
        await db.logAudit('SYSTEM', 'WEBHOOK_AMOUNT_UNVERIFIED', `Claim ${claimId} session ${session.id} invoice ${invoiceId}: callback amount unusable and provider verification failed (${resolved.reason}). Payment NOT confirmed; escrow withheld.`);
        console.error(`[WEBHOOK SESSION AMOUNT] Provider verification failed for session ${session.id} (${resolved.reason}). Escrow withheld.`);
        return refusePaymentConfirmation(
          claimId,
          invoiceId,
          'provider_verification_unavailable',
          `provider verification failed: ${String(resolved.reason)}`
        );
      }
      const providerRecon = reconcileWebhookAmount(resolved.providerAmount, session.amount);
      if (providerRecon !== 'match') {
        await db.logAudit('SYSTEM', 'WEBHOOK_AMOUNT_MISMATCH_REFUSED', `Claim ${claimId} session ${session.id} invoice ${invoiceId}: provider amount ${resolved.providerAmount} did not match session amount ${session.amount} (${providerRecon}). Refused.`);
        return refusePaymentConfirmation(
          claimId,
          invoiceId,
          'provider_amount_mismatch',
          `provider amount ${String(resolved.providerAmount)} != session amount ${String(session.amount)} (${String(providerRecon)})`
        );
      }
      authoritativeAmount = resolved.providerAmount;
    }

    // This delivery may only authorise the terminal-recovery edge below if it is
    // on the primary, invoice-bound session path whose single confirmation is
    // available ('pending'/'expired', won just below) or was already won
    // ('confirmed' on an earlier delivery). The session is NOT written here: its
    // confirmation is consumed only AFTER the claim CAS actually moves the claim
    // (see below), so a failed claim transition can never strand a 'confirmed'
    // session against an unheld claim. A session in no confirmable state must
    // not be allowed to confirm a claim.
    let sessionConfirmed = false;
    if (session) {
      if (session.status === 'confirmed' || session.status === 'pending' || session.status === 'expired') {
        sessionConfirmed = true;
      } else {
        console.warn(`[WEBHOOK SESSION] Invoice ${invoiceId} for session ${session.id} was not in a confirmable state (status=${session.status}).`);
        // A provider-COMPLETE callback naming a session that cannot be
        // confirmed is a real operator question (was it refunded? voided?), so
        // it is recorded durably rather than only printed. Nothing is written:
        // this is an audit row, not a state change.
        await db.logAudit('SYSTEM', 'WEBHOOK_SESSION_NOT_CONFIRMABLE_REFUSED', `Claim ${claimId} session ${session.id} invoice ${invoiceId}: provider reported COMPLETE but the session status '${session.status}' cannot be confirmed. Nothing reconciled; escrow withheld.`);
        return refusePaymentConfirmation(
          claimId,
          invoiceId,
          'session_not_confirmable',
          `session ${session.id} status=${String(session.status)}`
        );
      }
    }

    const categoriesForReconciliation = await db.getCategories();
    const catForReconciliation = categoriesForReconciliation.find(c => c.id === item.category_id);
    let expectedFee = catForReconciliation ? catForReconciliation.total_fee : '0.00';
    if (item.locked_total_fee !== undefined && item.locked_total_fee !== null) {
      expectedFee = String(item.locked_total_fee);
    }

    const claimRecon = reconcileWebhookAmount(authoritativeAmount, expectedFee);
    if (claimRecon === 'mismatch') {
      console.error(
        `[WEBHOOK AMOUNT RECONCILIATION] REFUSING to confirm payment for claim ${claimId}: amount ${authoritativeAmount}, claim expects ${expectedFee}. Invoice ${invoiceId}. This claim will remain in its current status pending manual admin investigation â€” it will NOT be silently held in escrow with a mismatched amount.`
      );
      await db.logAudit('SYSTEM', 'WEBHOOK_AMOUNT_MISMATCH_REFUSED', `Claim ${claimId}: amount ${authoritativeAmount} did not reconcile with expected fee ${expectedFee} (invoice ${invoiceId}). Payment confirmation refused pending manual review.`);
      return refusePaymentConfirmation(
        claimId,
        invoiceId,
        'claim_amount_mismatch',
        `amount ${String(authoritativeAmount)} != expected fee ${expectedFee}`
      );
    }
    if (claimRecon === 'unknown') {
      // No session existed, or the session already reconciled the amount above.
      // This is the legacy/direct-payment path (no payment_sessions row): the
      // callback carried no usable amount, so the provider is the only remaining
      // authority. Without a verified amount we do NOT enter escrow.
      const resolved = await PaymentService.fetchAuthoritativeCollectionStatus(invoiceId, expectedFee, claimId);
      if (!resolved.verified) {
        await db.logAudit('SYSTEM', 'WEBHOOK_AMOUNT_UNVERIFIED', `Claim ${claimId} invoice ${invoiceId}: no usable amount in callback and provider verification failed (${resolved.reason}). Payment NOT confirmed; escrow withheld.`);
        console.error(`[WEBHOOK AMOUNT RECONCILIATION] Provider verification failed for claim ${claimId} (${resolved.reason}). Escrow withheld.`);
        return refusePaymentConfirmation(
          claimId,
          invoiceId,
          'provider_verification_unavailable',
          `provider verification failed: ${String(resolved.reason)}`
        );
      }
      const providerRecon = reconcileWebhookAmount(resolved.providerAmount, expectedFee);
      if (providerRecon !== 'match') {
        await db.logAudit('SYSTEM', 'WEBHOOK_AMOUNT_MISMATCH_REFUSED', `Claim ${claimId} invoice ${invoiceId}: provider amount ${resolved.providerAmount} did not match expected fee ${expectedFee} (${providerRecon}). Refused.`);
        console.error(`[WEBHOOK AMOUNT RECONCILIATION] Provider amount did not reconcile for claim ${claimId} (${providerRecon}). Escrow withheld.`);
        return refusePaymentConfirmation(
          claimId,
          invoiceId,
          'provider_amount_mismatch',
          `provider amount ${String(resolved.providerAmount)} != expected fee ${expectedFee} (${String(providerRecon)})`
        );
      }
    }

    // GATED LATE-PAYMENT RECOVERY (the ONE edge out of a terminal claim). The
    // 24h claim window outlives a single 15m STK session and the expiry sweep
    // runs every 60s, so a genuine approval can land AFTER the sweep moved the
    // claim to 'payment_window_expired'. The amount is reconciled above and the
    // invoice is bound to THIS claim, so the money is real; the ordinary CAS
    // (which matches only 'pending_payment') would silently orphan it. That is
    // the defect this closes. canRecoverExpiredClaimPayment (config/
    // claimStatuses.ts) is the ONLY gate, evaluated HERE on facts freshly
    // re-read immediately before the CAS; when false the CAS keeps its original
    // 'pending_payment' predicate.
    const currentClaim = await db.getClaim(claimId);
    const recoverExpiredClaim = currentClaim
      ? canRecoverExpiredClaimPayment({
          claimStatus: currentClaim.status,
          paidAt: currentClaim.paid_at,
          paymentVerified: claimRecon === 'match',
          paymentSessionBoundToClaim: !!session && session.claim_id === claimId,
          sessionConfirmed,
        })
      : false;

    // Atomic CAS: only the delivery that actually wins the 'pending_payment' ->
    // 'escrow_held' transition (or the gated 'payment_window_expired' ->
    // 'escrow_held' edge) proceeds past this point. A duplicate webhook for an
    // already-confirmed claim returns false: nothing is written, and the branch
    // below NAMES that loss (duplicate vs not-payable) instead of reporting a
    // success - or dropping it silently.
    const won = recoverExpiredClaim
      ? await db.attemptClaimEscrowHold(claimId, invoiceId, { recoverExpiredClaim: true })
      : await db.attemptClaimEscrowHold(claimId, invoiceId);
    if (!won) {
      // LOST CAS = this delivery reconciled nothing, but TWO different things
      // hide behind that and they must not be acknowledged the same way:
      //
      //   * an earlier delivery already settled this collection - a DUPLICATE,
      //     which is an idempotent SUCCESS (the claim and its session were moved
      //     together, and this delivery wrote nothing); and
      //   * a claim that was not payable for any other reason - a PERMANENT
      //     refusal that a redelivery can never turn into a payment.
      //
      // `claims.paid_at` is the authoritative payment marker the rest of the
      // money path already uses (config/paymentReconciliation.ts refuses a
      // session for a claim that carries it), so it is read FRESH here rather
      // than inferred from a value that predates the CAS. Nothing is written on
      // either branch: this only names what happened.
      const settledClaim = await db.getClaim(claimId).catch(() => null);
      const alreadyPaid =
        !!settledClaim && settledClaim.paid_at !== null && settledClaim.paid_at !== undefined;
      if (alreadyPaid) {
        return alreadyReconciledPaymentConfirmation(claimId, invoiceId);
      }
      const notPayableStatus = settledClaim ? String(settledClaim.status) : 'unknown';
      await db.logAudit('SYSTEM', 'WEBHOOK_CLAIM_NOT_PAYABLE_REFUSED', `Claim ${claimId} invoice ${invoiceId}: provider reported COMPLETE but the claim compare-and-swap could not move it (status=${notPayableStatus}). Nothing reconciled; escrow withheld.`);
      return refusePaymentConfirmation(
        claimId,
        invoiceId,
        'claim_not_payable',
        `claim status=${notPayableStatus}`
      );
    }

    // The claim CAS above and the session's single confirmation were consumed
    // ATOMICALLY, in ONE transaction, inside attemptClaimEscrowHold: the claim
    // moved to 'escrow_held' (with paid_at) and the invoice-bound session was
    // moved to 'confirmed' TOGETHER — or NEITHER was written. That closes the
    // reverse inconsistency (a paid claim with an unconfirmed session) that two
    // separate committed statements allowed, and preserves the preferable
    // claim-CAS-first ordering. The explicit confirm below is retained as an
    // idempotent, defence-in-depth second layer: the session is already
    // 'confirmed', so this is a no-op (it matches only 'pending'/'expired') and
    // can never re-open the inconsistency.
    if (session) {
      await db.attemptPaymentSessionConfirm(session.id);
    }

    if (recoverExpiredClaim) {
      // IDs-only audit trail for the one terminal-claim edge (never secrets).
      await db.logAudit('SYSTEM', 'CLAIM_PAYMENT_RECOVERY_EXPIRED', `Claim ${claimId}: verified late payment (invoice ${invoiceId}, session ${session?.id ?? 'none'}) recovered from payment_window_expired to escrow_held.`);
      console.log(`[PAYMENT RECOVERY] Claim ${claimId} recovered from payment_window_expired to escrow_held (invoice ${invoiceId}).`);
    }

    // BATCH 3 / P5 - customer notification for the confirmed payment.
    //
    // `won` IS the idempotency guard. attemptClaimEscrowHold is a
    // pending_payment -> escrow_held compare-and-swap that returns true only for
    // the single caller that actually moved the claim, so a replayed payment
    // webhook reaches `return null` above and cannot notify twice. The business
    // state and the payment truth are already committed at this point; the
    // producer below can only add an in-app row and can never roll them back.
    //
    // The pickup code, transaction code and provider references deliberately do
    // NOT appear here: the secret code stays solely in the transient outbound
    // render() further down, exactly as before.
    await producePaymentReceived(claimId);


    await db.updateItemStatus(item.id, 'at_agent');

    // Resolve as first-successfully-paid for non-sensitive items: auto-reject
    // other claims that are still competing for the same item.
    //
    // SC-6 FIX: this loop used to call
    //   updateClaimStatus(oc.id, 'rejected', 'System Auto-Rejected: ...')
    // which wrote a HUMAN-READABLE MESSAGE into claims.payment_reference. That
    // column is a provider reference and is read by payment-truth logic, so a
    // rejection message could masquerade as a payment.
    //
    // It also unconditionally overwrote EVERY other claim's status â€” including
    // terminal ones (released / refunded / rejected / expired) and claims
    // already pulled into an open dispute â€” silently regressing them. The
    // transition contract now refuses those, so this only ever rejects a claim
    // that was genuinely still competing, the reason is preserved in the audit
    // trail (where it belongs), and anything skipped is logged rather than
    // silently corrupted.
    if (item.is_sensitive_document === false) {
      const otherClaims = (await db.getClaims()).filter(c => c.item_id === item.id && c.id !== claimId);
      for (const oc of otherClaims) {
        const autoReject = await db.transitionClaimStatus({
          claimId: oc.id,
          expected: ['pending_verification', 'awaiting_agent_confirmation', 'pending_payment'],
          to: 'rejected',
          actor: 'SYSTEM',
          action: 'CLAIM_AUTO_REJECTED_FIRST_PAYMENT',
          details: `Claim ${oc.id} auto-rejected: another claimant on item ${item.id} successfully paid first.`,
        });
        if (!autoReject.ok) {
          // Legitimately skipped: the claim is terminal, escrowed, or part of a
          // dispute â€” in every case NOT ours to reject from this path.
          console.log(
            `[AUTO-REJECT] Skipped claim ${oc.id} (status=${autoReject.from ?? 'unknown'}, reason=${autoReject.code}).`,
          );
        } else if (!autoReject.alreadyInState) {
          // BATCH 3 / P3 - customer notification for the losing claim.
          //
          // The `else` branch is the whole point: this is the branch where
          // transitionClaimStatus ACTUALLY moved the claim to rejected. The
          // `if` branch above is a claim that was legitimately skipped (terminal,
          // escrowed, or already disputed) and must stay silent, and
          // `alreadyInState` is excluded so an explicit idempotent no-op cannot
          // notify either. `oc.id` is the specific losing claim, so no claim that
          // merely happens to be rejected is ever notified through this path.
          await produceClaimAutoRejectedFirstPayment(oc.id);
        }
      }
    }

    // Pre-fetch metadata for emails
    const cat = catForReconciliation;
    const itemName = cat ? cat.name_en : 'Found Document / Item';
    const agent = await db.getAgent(item.assigned_agent_id);

    const resolvedFee = expectedFee;

    // Generate a genuinely secret, single-use pickup code for this claim.
    // NOTE: this is deliberately NOT the item's drop-off code (item.id) â€”
    // that code is public (it's broadcast on Telegram/Facebook/X in the
    // claim link), so it proves nothing about who is physically present
    // at the agent hub. Only the HMAC hash is ever stored; the plaintext
    // code is sent once, privately, to the owner's verified email address, and
    // the agent must have the owner read it out at handover.
    const pickupCode = crypto.randomInt(100000, 1000000).toString();
    await db.createPickupCode(claim.id, hashCode(pickupCode));

    // 1. Send email to owner if provided
    //
    // N8: routed through the notification boundary, which now records a durable
    // notification_events row before any provider call and de-duplicates on a
    // deterministic key. The recipient guard, the subject, the HTML and the
    // fire-and-forget shape are all unchanged â€” a payment must never be reported
    // as failed because an email provider was slow or absent.
    if (claim.owner_email && claim.owner_email.trim() !== '') {
      const ownerEmail = claim.owner_email;
      // Idempotency identity: the CLAIM. A claim reaches escrow exactly once, so
      // the claim id IS the payment event identity. Deliberately NOT the pickup
      // code â€” that is a secret and must never reach a durable column.
      NotificationService.notify({
        eventType: 'PAYMENT_RECEIVED',
        recipient: ownerEmail,
        idempotencyKey: buildNotificationIdempotencyKey('PAYMENT_RECEIVED', claim.id),
        // Rendered transiently at dispatch: the pickup code lives only in this
        // in-memory body and is never written to the notification_events row.
        render: () =>
          renderSendPaymentReceivedEmail(
            ownerEmail,
            claim.owner_phone,
            itemName,
            agent ? agent.business_name : 'Return4me Agent Hub',
            agent ? agent.contact_phone : 'Contact Support',
            item.id,
            pickupCode
          ),
      }).catch(err => console.error('[EMAIL NOTIFICATION ERROR] Payment received email failed:', err));
    }

    // 1b. Pickup-code delivery uses the verified email channel only.
    // The payment-time email above (PAYMENT_RECEIVED) carries the secret code to
    // the owner's address. A fresh code can also be requested from the signed-in
    // customer dashboard resend, which delivers to the account's verified email.

    // This flow is triggered by the IntaSend WEBHOOK (a provider callback), not
    // by a client request, so it deliberately has NO rate limiter attached: N6
    // keys on IP/user identity and every webhook shares the provider's IP.
    // Idempotency for the payment emails above is unchanged (claim-scoped keys),
    // which is what still protects against a replayed webhook re-sending the
    // same code.

    // 2. Send email to agent if provided
    if (agent && agent.contact_email && agent.contact_email.trim() !== '') {
      const agentEmail = agent.contact_email;
      const agentBusinessName = agent.business_name;
      // Same stable identity as the owner email above: this is the SAME payment
      // event on the SAME claim, told to two different recipients. They are
      // distinct notification events precisely because the event type differs.
      NotificationService.notify({
        eventType: 'AGENT_PAYMENT_CONFIRMED',
        recipient: agentEmail,
        // N9: the claim this payment belongs to. Lets a failed send be rebuilt
        // from the authoritative claim/item/agent records. Opaque domain id â€”
        // not a recipient, not a credential.
        businessReference: claim.id,
        idempotencyKey: buildNotificationIdempotencyKey('AGENT_PAYMENT_CONFIRMED', claim.id),
        render: () =>
          renderSendAgentPaymentConfirmedEmail(
            agentEmail,
            agentBusinessName,
            itemName,
            item.id,
            claim.id
          ),
      }).catch(err => console.error('[EMAIL NOTIFICATION ERROR] Agent payment confirmed email failed:', err));
    }

    // 3. Send transaction log email to admin
    //
    // N8: the admin recipient is resolved by this caller (it used to be read
    // inside the email provider). When it is unset the recipient is '' and
    // NotificationService rejects the event with `missing_recipient` â€” before any
    // provider call and before anything is stored. Nothing is sent, exactly as
    // before; the difference is that the refusal is now recorded rather than a
    // silent provider-level `false`.
    //
    // Idempotency identity: the admin SUBTYPE plus the claim. Both subtypes share
    // one event type, so without the subtype in the key the handover log would
    // be silently suppressed as a duplicate of the payment log for the same
    // claim.
    NotificationService.notify({
      eventType: 'ADMIN_TRANSACTION_LOG',
      recipient: getAdminNotificationEmail(),
      // N9: subtype + claim, matching the idempotency key exactly, so a retry
      // rebuilds the SAME log rather than collapsing the two subtypes.
      businessReference: `PAYMENT_CONFIRMED:${claim.id}`,
      idempotencyKey: buildNotificationIdempotencyKey(
        'ADMIN_TRANSACTION_LOG',
        `PAYMENT_CONFIRMED:${claim.id}`
      ),
      render: () =>
        renderSendAdminTransactionLogEmail(
          'PAYMENT_CONFIRMED',
          claim.id,
          item.id,
          resolvedFee,
          agent ? agent.business_name : 'Unknown Agent'
        ),
    }).catch(err => console.error('[EMAIL NOTIFICATION ERROR] Admin payment log email failed:', err));

    console.log(`[PAYMENT CONFIRMED] Claim ${claimId} successfully transitioned to escrow_held.`);
    // RETURN CONTRACT (Gate C / C1). Only the delivery that WON the claim CAS
    // reaches this line, so this is the one place that may report a real
    // reconciliation. `recoverExpiredClaim` travels with the outcome so a log or
    // a response can name the gated late-payment edge without re-deriving it,
    // and the pickup code stays inside a value that is never logged.
    return reconciledPaymentConfirmation({
      claimId,
      invoiceId,
      pickupCode,
      recoveredExpiredClaim: recoverExpiredClaim,
    });
  }

  registerWebhookRoutes(app, {
    processClaimPaymentConfirmed,
    sendServerError,
    // BATCH 1 — the payout (`send_money_event`) callback is routed inside the
    // SAME authenticated handler and is a TRIGGER ONLY: it asks this path to
    // re-read the batch from the provider, and the path can only complete a leg
    // the provider authoritatively reports as done AND that matches exactly one
    // local ledger row. It never finalises a settlement and never resubmits.
    reconcilePayoutBatchStatus,
    // NON-COMPLETE COLLECTION EVENTS (see services/collectionFailureReconciliation.ts).
    //
    // A FAILED/CANCELLED callback is a TERMINAL provider verdict, and it used to
    // be dropped on the floor: the session stayed `pending` with no reason while
    // the customer waited for a prompt that would never be answered. This
    // composition is the ONLY place those events become local truth, and it does
    // so in this order:
    //   1. resolve the attempt by provider invoice (no session -> nothing owned),
    //   2. refuse an invoice belonging to another claim,
    //   3. never re-interpret a confirmed/failed session,
    //   4. RE-VERIFY with the provider before any write — a callback claiming
    //      FAILED about a collection the provider reports COMPLETE is recovered
    //      through processClaimPaymentConfirmed, so a bad delivery can never
    //      strand real money on an unconfirmable session,
    //   5. only a corroborated terminal failure marks the session failed (a CAS
    //      that a concurrent confirmation always wins), with a stable reason code
    //      and an audit row either way.
    reconcileCollectionFailureEvent: (event: any) =>
      reconcileCollectionFailure(event, {
        getSessionByProviderInvoice: (invoiceId: string) => db.getPaymentSessionByProviderInvoice(invoiceId),
        // The same authoritative lookup the confirmation path escalates to, with
        // the claim id as api_ref so the provider-side cross-claim isolation
        // applies here too.
        fetchAuthoritativeStatus: (invoiceId: string, expectedAmount: any, expectedApiRef: any) =>
          PaymentService.fetchAuthoritativeCollectionStatus(invoiceId, expectedAmount, expectedApiRef),
        // Recovery goes through the ONE canonical confirmation path: claim CAS,
        // session CAS, pickup-code issuance, amount reconciliation and every
        // audit/email it already owns stay single-implementation.
        // GATE C / C1 - the service's own contract is `string | null`: it asks
        // only "did a confirmation happen, and what was the code?", and it
        // acknowledges nothing to a provider. The compatibility adapter answers
        // exactly that, so this seam's contract and its tests are unchanged. The
        // webhook route - the ONE caller that acknowledges a provider - consumes
        // the union directly and never collapses it.
        confirmPayment: async (claimId: string, invoiceId: string, confirmedAmount: any) =>
          pickupCodeFromOutcome(await processClaimPaymentConfirmed(claimId, invoiceId, confirmedAmount)),
        markSessionFailed: (sessionId: string, reasonCode: string) => db.markPaymentSessionFailed(sessionId, reasonCode),
        audit: (action: string, message: string) => db.logAudit('SYSTEM', action, message),
      }),
    // GATE C / STAGE C2 — durable delivery records.
    //
    // READ-ONLY with respect to money. The recorder writes ONLY diagnostic rows
    // and performs exactly one read (invoice -> payment session) to correlate a
    // collection delivery. It never confirms, retries, refunds or releases
    // anything, and its failures are contained: the response above is produced by
    // the financial path and is unaffected by whether this table accepts a write.
    webhookDeliveryLog: createWebhookDeliveryLog({ store: db }),
  });

  // DEV/TEST-ONLY: lets a local tester complete a payment without a real
  // M-Pesa phone or real IntaSend keys. With sandbox/placeholder IntaSend
  // credentials, no real STK push ever reaches a phone, so the payment
  // polling screen would otherwise wait the full 90 seconds and time out
  // every single time â€” there was no way to actually finish testing the
  // flow through the browser. This runs the identical confirmation logic
  // the real webhook uses, so it exercises the real code path, just without
  // requiring an actual M-Pesa transaction.
  //
  // SC-9 HARD BOUNDARY. This endpoint fabricates an authoritative payment
  // confirmation, so its gate must not depend on a flag that is also used for
  // something else, nor on NODE_ENV being unset. It requires ALL THREE of:
  //   1. NODE_ENV explicitly 'development' or 'test' (NOT unset, NOT production)
  //   2. ALLOW_MOCK_OTP_BYPASS === 'true'   (the existing dev-convenience flag)
  //   3. ENABLE_DEV_PAYMENT_SIMULATION === 'true'  (dedicated, money-specific)
  // and boot() additionally refuses to start in production if (3) is set.
  //
  // D-2A-H: it confirms the claim's OWN newest payment attempt — identified by
  // the provider invoice the initiate route already persisted on that attempt's
  // session — and refuses outright when the claim has no confirmable attempt.
  // So a simulation can only ever complete the receipt row of the attempt it
  // stands for (see config/devPaymentSimulation.ts for the selection rule).
  app.post('/api/dev/simulate-payment/:claimId', async (req, res) => {
    if (!isDevPaymentSimulationEnabled()) {
      return res.status(404).json({ error: 'Not found' });
    }
    try {
      const claim = await db.getClaim(req.params.claimId);
      if (!claim) {
        return res.status(404).json({ error: 'Claim not found' });
      }
      if (claim.status !== 'pending_payment') {
        return res.status(400).json({ error: `Claim is not awaiting payment (status: ${claim.status})` });
      }
      // D-2A-H — THE SIMULATION CONFIRMS AN ATTEMPT THAT ACTUALLY EXISTS.
      //
      // This used to confirm under `TEST-SIMULATED-<now>`, a reference that
      // belongs to no attempt, no session and no provider record. Nothing could
      // be correlated by it: the claim moved, a reference that never existed was
      // stamped into `claims.payment_reference`, and the attempt's real receipt
      // row stayed 'pending' even though the claim then read as paid.
      //
      // The invoice that identifies the attempt is already persisted — the
      // initiate route stores the provider invoice id (the same value the
      // booking code stamped on that attempt's receipt row) as the session's
      // `provider_invoice_id`. So the simulation stands for the claim's newest
      // confirmable session: the SAME claim/session/invoice correlation the real
      // webhook and the reconciliation sweep use. The canonical path below then
      // completes exactly that attempt's receipt row, consumes exactly that
      // session, and refuses a session bound to another claim.
      //
      // The amount handed to the canonical path is the SESSION'S own
      // authoritative amount, never request input: it is what the provider would
      // report for that invoice, and it is what lets the existing amount
      // controls run (confirmed amount == session amount, and confirmed amount
      // == the claim's expected fee) without asking a provider this environment
      // has no credentials for. With no confirmable attempt there is nothing to
      // correlate, so the request is refused rather than guessed at.
      const attempt = resolveSimulatedAttemptReference(
        await db.listPaymentSessionsForClaim(claim.id),
        { claimId: claim.id, claimStatus: claim.status, paidAt: claim.paid_at },
      );
      if (!attempt) {
        return res.status(409).json({
          error:
            'No confirmable payment attempt exists for this claim, so its success cannot be simulated. Start the payment (claim payment-session, then initiate) first.',
        });
      }
      const outcome = await processClaimPaymentConfirmed(claim.id, attempt.invoiceId, attempt.amount);
      // GATE C / C1: the response shape here is deliberately unchanged (a pickup
      // code on a real confirmation, null otherwise). This endpoint is dev-only
      // and acknowledges nothing to a provider; the adapter collapses the union
      // to exactly what its callers - and their tests - already expect.
      const pickupCode = pickupCodeFromOutcome(outcome);
      const updatedClaim = await db.getClaim(req.params.claimId);
      // pickupCode is only ever returned here â€” a dev/test-only endpoint,
      // already hard-gated off in production above. In the real flow it's
      // never exposed via any API response, only sent privately by email.
      res.json({ success: true, claim: updatedClaim, pickupCode });
    } catch (e: any) {
      console.error('[DEV SIMULATE PAYMENT] Failed:', e);
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // Lets the frontend know whether dev/test conveniences are active, without
  // hardcoding that assumption client-side or exposing it in production.
  app.get('/api/dev/test-mode', (req, res) => {
    res.json({
      testModeEnabled: process.env.NODE_ENV !== 'production' && process.env.ALLOW_MOCK_OTP_BYPASS === 'true',
      // Reported separately from the OTP bypass: this one fabricates payment
      // confirmation, so it has its own, stricter flag (SC-9).
      paymentSimulationEnabled: isDevPaymentSimulationEnabled(),
    });
  });


  // P2-A3.4A: the Agent's four physical item-handling routes (queue,
  // verify-item, confirm-dropoff, reject-dropoff) were extracted verbatim into
  // routes/agentOps.ts. requireActiveAgent, sendServerError, checkClaimExpiry and
  // isSocialPublishingPaused are INJECTED rather than moved - each is still
  // defined and used here, so there remains exactly one definition of each.
  //
  // confirm-viewing and confirm-handover deliberately STAY here for P2-A3.4B:
  // they carry claim/handover lifecycle behaviour and are out of this batch.
  registerAgentOperationalRoutes(app, {
    requireActiveAgent,
    sendServerError,
    checkClaimExpiry,
    isSocialPublishingPaused,
    // P2-A3.4B: confirm-handover. All five remain DEFINED here and are passed
    // in rather than duplicated, so the pause gate, the stolen/hold/dispute
    // fail-safe and the dispute window each keep exactly one implementation.
    pauseSettingKey,
    PAUSED_MESSAGES,
    canCreateClaim,
    claimabilityErrorMessage,
    DISPUTE_WINDOW_MS,
    isPlatformOperationPaused,
  });

  // AGENT DASHBOARD BATCH 2 — payout settings. Registered EXACTLY ONCE, after the
  // operational routes and before the admin dashboard block. The middleware is
  // injected rather than re-implemented: requireActiveAgent, the admin-session
  // revalidation and the shared error disclosure each still have one definition.
  registerAgentPayoutSettingsRoutes(app, {
    requireActiveAgent,
    requireCurrentAdminSession,
    // PHASE 2 — attestation and approval require the operator's own password,
    // checked against their stored bcrypt hash by the same helper every payout
    // route uses.
    reauthenticateAdmin: checkAdminPayoutReauthentication,
    sendServerError,
  });


  // 10. ADMIN DASHBOARD & CONTROLS
  app.get('/api/admin/dashboard', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Administrator access required.' });
      }

      const agents = await db.getAgents();
      const items = await db.getItems();
      const claims = await db.getClaims();
      const disputes = await db.getDisputes();
      const ledger = await db.getLedger();
      // Bounded ledger/audit for the dashboard payload. The raw
      // getLedger()/getAuditLogs() calls above return the full historical
      // tables, which we use for in-memory stats computation (totalRevenue,
      // completedAgentPayouts). The dashboard payload itself must never ship the
      // full tables â€” we use bounded recent windows mapped through explicit
      // admin whitelists so raw DB columns (provider refs, failure reasons,
      // unsanitized audit detail text, recipient phone/till) never reach the
      // browser even if the frontend is bypassed.
      const dbLedger = await db.getRecentLedgerEntries(100);
      const dbAuditLogs = await db.getRecentAuditLogs(100);

      // Claim lookup for the dispute DTO's per-claimant summaries. Built from
      // the claims already loaded above â€” no extra query per dispute.
      const claimsById = new Map<string, any>(claims.map((c: any) => [c.id, c]));

      // Fetch reputation for each item's finder_phone
      //
      // getPhoneReputation() internally calls db.getItems() AGAIN to compute
      // its per-phone counts â€” calling it once per item here re-fetches the
      // ENTIRE items table once per item. With N items that's O(NÂ²) row
      // reads: 500 items means 500 calls each re-scanning all 500 items,
      // 250,000 row reads for one admin dashboard load, growing quadratically
      // worse as the table grows. `items` is already loaded once above, so
      // the counts can be computed from it directly with zero extra
      // full-table re-fetches â€” isPhoneCleared() is still a real per-phone
      // lookup, but it's a cheap indexed single-row query, and calling it
      // once per DISTINCT phone (not once per item) keeps it bounded by the
      // number of unique finders rather than the number of items.
      const itemCountsByPhone = new Map<string, { total: number; rejected: number }>();
      for (const it of items) {
        const entry = itemCountsByPhone.get(it.finder_phone) || { total: 0, rejected: 0 };
        entry.total += 1;
        if (it.status === 'rejected') entry.rejected += 1;
        itemCountsByPhone.set(it.finder_phone, entry);
      }
      const uniquePhones = Array.from(itemCountsByPhone.keys());
      const clearedByPhone = new Map<string, boolean>(
        await Promise.all(uniquePhones.map(async (p): Promise<[string, boolean]> => [p, await db.isPhoneCleared(p)]))
      );
      // Build the bulk item payload through an explicit admin whitelist rather
      // than spreading the raw row. The previous `{ ...item }` shipped every
      // item column to the browser on every console load â€” including
      // document_number_hash, finder_email and the per-item locked-fee
      // internals, none of which any admin screen reads.
      const itemsWithReputation = items.map(item => {
        const counts = itemCountsByPhone.get(item.finder_phone) || { total: 0, rejected: 0 };
        const isCleared = clearedByPhone.get(item.finder_phone) || false;
        let autoFlag = false;
        if (counts.total >= 3) {
          const ratio = counts.rejected / counts.total;
          if (ratio > 0.3) {
            autoFlag = !isCleared;
          }
        }
        return toAdminSafeItemView(item, {
          total_reports: counts.total,
          rejected_reports: counts.rejected,
          autoFlag,
        });
      });

      // Computations
      //
      // PHASE 10 (F-2): `escrowHeldCount` used to be the ONLY escrow statistic and
      // the admin console rendered it under the label "Escrow Funds Held" â€” a
      // count of claims presented as a monetary figure, directly beside a
      // genuine `KES {totalRevenue}` card. The amount is now the authoritative
      // server-side sum of `items.locked_total_fee` over claims in `escrow_held`
      // (the same field the payment path charges via
      // resolveAuthoritativePaymentFee), computed from the rows already loaded
      // above â€” no new query, no client input, no change to any escrow
      // transition, authorisation, capture, refund or reconciliation behaviour.
      // The count is still published, under its own truthful label in the UI.
      const escrowFundsHeld = computeEscrowFundsHeld(claims, items);

      // BATCH 1 — MONEY IN FLIGHT. Both figures above are TERMINAL-STATE figures:
      // `escrowHeldAmount` counts only claims still in 'escrow_held', and
      // `totalRevenue` counts only platform_fee rows already marked 'completed'.
      // Money attached to a claim that has moved on — the dispute window is
      // running ('pending_settlement'), or a payout was submitted and its provider
      // outcome is not yet confirmed ('releasing') — was therefore not visible
      // anywhere on the overview, and a claim whose payout outcome came back
      // unknown or refused sits in 'pending_settlement' indefinitely.
      //
      // These two pure aggregates read the rows already loaded above. They add NO
      // query, change NO money-path behaviour, and reuse the authoritative
      // definitions instead of restating them: the fee is `items.locked_total_fee`
      // (the same field the money path charges) and "unresolved payout" is
      // isUnresolvedPayoutRow() — the same rule that
      // GET /api/admin/payout-reconciliation lists rows by.
      const moneyInFlight = computeMoneyInFlight(claims, items);
      const unresolvedPayouts = computeUnresolvedPayouts(ledger);

      // PROGRAMME 1 / WS2 — HOW MANY HUBS CANNOT BE PAID AT ALL.
      // A hub registered before the launch policy carries a Till, a Paybill, a
      // Pochi la Biashara or a free-form destination. The settlement executor
      // REFUSES such a payout BEFORE it is submitted (config/payoutDestinations.ts),
      // so those hubs cannot receive money until an administrator corrects them
      // — and until this figure existed, nothing in the console said so. It is
      // computed from the agent rows already loaded above, by the SAME resolver
      // the executor asks (services/agentPayoutEligibility.ts re-uses
      // resolvePayoutLegEligibility), so the figure and the refusal cannot drift.
      const payoutIneligibleAgentsCount = countAgentPayoutIneligible(agents);

      const stats = {
        pendingAgentsCount: agents.filter(a => a.status === 'pending').length,
        itemsInReviewCount: items.filter(i => i.status === 'awaiting_dropoff').length,
        itemsAtAgentCount: items.filter(i => i.status === 'at_agent').length,
        // KES actually held for escrow-held claims (SUM of locked_total_fee).
        escrowHeldAmount: escrowFundsHeld.amount,
        // How many claims are in escrow_held. Displayed as "Claims in Escrow".
        escrowHeldCount: escrowFundsHeld.count,
        disputesOpenCount: disputes.filter(d => !d.resolved_at).length,
        totalRevenue: ledger.filter(l => l.type === 'platform_fee' && l.status === 'completed').reduce((sum, l) => sum + l.amount, 0),
        // MONEY IN FLIGHT (Batch 1). Each of these is an independent, separately
        // labelled fact — never summed into an "available funds" figure, because
        // no provider/accounting model in this codebase supports one. All three
        // amounts use the same authoritative basis as escrowHeldAmount above
        // (SUM of items.locked_total_fee over the claims carrying that status),
        // and the three statuses are mutually exclusive, so `fundsInFlightAmount`
        // cannot double-count a claim.
        settlementPendingAmount: moneyInFlight.settlementPendingAmount,
        settlementPendingCount: moneyInFlight.settlementPendingCount,
        releasingAmount: moneyInFlight.releasingAmount,
        releasingCount: moneyInFlight.releasingCount,
        fundsInFlightAmount: moneyInFlight.heldAmount,
        fundsInFlightCount: moneyInFlight.heldCount,
        // Payouts whose provider outcome is unresolved — not confirmed paid, and
        // deliberately never auto-resubmitted. The same rows
        // GET /api/admin/payout-reconciliation returns. A count of 0 means "no
        // unresolved payout rows are recorded", which is a genuine fact and not a
        // placeholder for "unknown".
        unresolvedPayoutsCount: unresolvedPayouts.count,
        unresolvedPayoutsAmount: unresolvedPayouts.amount,
        // PROGRAMME 1 / WS2 — hubs the launch policy would refuse at settlement
        // time. A genuine 0 means every registered hub can be paid; the console
        // renders the figure only when this build reports it, and a build that
        // omits the key reads as 'not reported' rather than as 0.
        payoutIneligibleAgentsCount,
      };

      // Attach each agent's total earnings (their share of completed
      // escrow releases) so admin can see who's earning what without a
      // separate request per agent â€” built from data already loaded above.
      //
      // The payload is built through the explicit admin whitelist rather than
      // `{ ...agent }`: the raw row carries national_id_hash, the agent's
      // national-ID photo URL and shop photo URL, none of which belong in a
      // bulk refresh (vetting documents are served on demand by
      // GET /api/admin/agents/:id/documents).
      const completedAgentPayouts = ledger.filter(l => l.type === 'agent_payout' && l.status === 'completed');
      const agentsWithEarnings = agents.map(agent => {
        const agentItemIds = new Set(items.filter(i => i.assigned_agent_id === agent.id).map(i => i.id));
        const payouts = completedAgentPayouts.filter(l => l.item_id && agentItemIds.has(l.item_id));
        // PROGRAMME 1 / WS5 — EARNED BUT NOT YET PAID OUT. `pending` payout rows
        // are money the platform owes this hub; they were invisible in the bulk
        // payload, so an operator could see lifetime earnings but not what was
        // still outstanding. The rows are already loaded here, so this adds no
        // query. `amount` is NULL when a row carries an amount this build cannot
        // read: a partial sum would understate money owed, and the console
        // renders the missing marker instead of a smaller number.
        const pending = computeAgentPendingEarnings(ledger, agentItemIds);
        return toAdminSafeAgentView(agent, {
          total_earned: payouts.reduce((sum, l) => sum + l.amount, 0),
          completed_payouts_count: payouts.length,
          pending_earnings: pending.amount,
          pending_earnings_count: pending.count,
          // PROGRAMME 1 / WS2 — can this hub be paid at all? The verdict is the
          // executor's own rule, and the DTO below copies its destination ONLY
          // in masked form.
          payout_eligibility: resolveAgentPayoutEligibility(agent),
          // STAGE 3B-6D — can this hub receive WORK? Same authority every agent
          // route and the auto-assignment trigger already use
          // (services/auth.ts isAgentActionable), stated once here so the
          // console's candidate list never has to re-derive eligibility from
          // `status` — which is only the business-approval axis, not the whole
          // rule. The item-review route re-checks this before any write.
          actionable: isAgentActionable(agent),
        });
      });

      const currentAdmin = req.user?.username ? await db.getAdminByUsername(req.user.username) : null;

      // Claims sitting in the dispute window, most-soon-to-settle first â€”
      // lets an admin see (and, if needed, override) exactly what's about to
      // be disbursed and when.
      // GATE 2 — index each claim's own ledger rows ONCE from the full ledger
      // already loaded above, so a pending settlement can be described without an
      // extra query per claim. Only the payout legs and the platform leg are read,
      // and no recipient field (phone/till) is copied anywhere.
      const settlementLedgerByClaim = new Map<string, any[]>();
      for (const row of ledger) {
        if (!row.claim_id) continue;
        const existingRows = settlementLedgerByClaim.get(row.claim_id);
        if (existingRows) existingRows.push(row);
        else settlementLedgerByClaim.set(row.claim_id, [row]);
      }

      const pendingSettlements = claims
        .filter(c => c.status === 'pending_settlement' || c.status === 'releasing')
        .sort((a, b) => new Date(a.settle_at || 0).getTime() - new Date(b.settle_at || 0).getTime())
        .map(c => {
          const item = items.find(i => i.id === c.item_id);
          const claimLedgerRows = settlementLedgerByClaim.get(c.id) ?? [];
          const payoutRows = claimLedgerRows.filter(
            row => row.type === 'finder_payout' || row.type === 'agent_payout',
          );
          const platformFeeRow = claimLedgerRows.find(row => row.type === 'platform_fee') ?? null;
          // GATE 2 — the approval on file, described from the PERSISTED snapshot
          // columns only. This never recomputes the total from the rows or from the
          // claim fee: if the snapshot is absent, half-written or unreadable it
          // says so, and the console renders that state instead of a substitute
          // amount. Display only — the payout gate stays
          // compareSettlementAuthorization().
          const settlementApproval = describeSettlementApproval(
            {
              approvedAt: c.settlement_approved_at,
              authorizedTotal: c.settlement_authorized_total,
              authorizedLedgerIds: c.settlement_authorized_ledger_ids,
            },
            payoutRows.map(row => ({ id: row.id, type: row.type, amount: row.amount })),
          );
          return {
            claimId: c.id,
            itemId: c.item_id,
            claimStatus: c.status,
            settleAt: c.settle_at,
            itemCategoryId: item?.category_id || null,
            lockedTotalFee: item?.locked_total_fee ?? null,
            // D-2B-B - durable manual settlement approval fields.
            // Approval does not change claim status; it is a separate,
            // queryable fact stored in settlement_approved_at /
            // settlement_approved_by. The dashboard can show approved by
            // <admin> at <timestamp> without re-querying, and can gate the
            // Initiate button on hasSettlementApproval + (now >= settle_at).
            //
            // Derived here from the PERSISTED column, never exposed as a raw
            // database field: a claim counts as approved for settlement
            // exactly when a non-null settlement_approved_at has been
            // recorded. A NULL (every pre-existing row) reads as "not
            // approved", which is the fail-closed default.
            hasSettlementApproval: c.settlement_approved_at != null,
            settlementApprovalSource: c.settlement_approved_at == null
              ? null
              : c.settlement_approved_by === 'SYSTEM_AUTO_REVIEW_WINDOW'
                ? 'system_auto_review_window'
                : c.settlement_approved_by ? 'administrator' : 'unknown',
            settlementApprovedBy: c.settlement_approved_by ?? null,
            settlementApprovedAt: c.settlement_approved_at ?? null,
            // GATE 2 — WHAT that approval covered. `authorizedTotal` is the
            // persisted column the payout gate compares, formatted at currency
            // precision; `ledgerRows` are the exact persisted `role:id` rows it
            // compares, annotated only with the amount BOOKED on each ledger row.
            // `state` names every unusable case (legacy / incomplete / unreadable)
            // so the console shows an explicit unavailable state rather than
            // deriving an amount from the claim fee. Display only.
            settlementApproval: {
              state: settlementApproval.state,
              authorizedTotal: settlementApproval.authorizedTotal,
              ledgerRows: settlementApproval.rows.map(row => ({
                role: row.role,
                ledgerEntryId: row.ledgerEntryId,
                bookedAmount: row.bookedAmount,
                ledgerRowFound: row.ledgerRowFound,
                ledgerRowRoleMatches: row.ledgerRowRoleMatches,
              })),
              bookedRowsAgreeWithApproval: settlementApproval.bookedRowsAgreeWithApproval,
              note: settlementApproval.note,
            },
            // The platform's share of the same claim fee, read from the BOOKED
            // platform_fee row so it is a persisted fact rather than a subtraction
            // the browser performs. Null when no such row exists.
            platformFee: platformFeeRow ? formatPersistedCurrencyAmount(platformFeeRow.amount) : null,
            // ADM-007 — WHO THIS PAYOUT WILL PAY, DESCRIBED WITHOUT PII.
            //
            // The confirmation step used to name the claim and the item and an
            // aggregate amount, but not the recipients: an operator could not see
            // that one leg was addressed to the wrong destination until after the
            // provider had accepted the batch. These are the SAME persisted payout
            // rows the approval covers (finder_payout / agent_payout), reported with
            //
            //   * the destination MASKED by the platform's single masker,
            //   * the amount BOOKED on that row (never a recomputed share),
            //   * the row's own status and payout_outcome, so a leg that is already
            //     in flight, accepted, unknown, rejected or completed is visible
            //     as such instead of looking like a fresh leg.
            //
            // No full number, no recipient name and no provider reference is
            // copied here. This is display only: the executor re-reads the rows and
            // re-checks eligibility and destinations itself immediately before it
            // submits anything.
            payoutRecipients: payoutRows.map(row => ({
              role: row.type === 'agent_payout' ? 'agent' : 'finder',
              maskedDestination: maskPayoutDestinationForLog(row.phone_or_till),
              amount: formatPersistedCurrencyAmount(row.amount),
              status: typeof row.status === 'string' ? row.status : null,
              payoutOutcome: typeof row.payout_outcome === 'string' ? row.payout_outcome : null,
            })),
          };
        });

      // `disputes` is mapped through the explicit admin whitelist: the raw
      // rows carry each claimant's government-ID proof URL plus free-text
      // admin_notes, which are not needed to list disputes. Evidence stays
      // available on demand via GET /api/admin/disputes/:disputeId/evidence.
      // The claims map supplies each claimant's live status/phone so the
      // console can name the two claimants without guessing.
      res.json({
        stats,
        agents: agentsWithEarnings,
        disputes: disputes.map(d => toAdminSafeDisputeView(d, claimsById)),
        items: itemsWithReputation,
        ledger: dbLedger.map(toAdminSafeLedgerEntry),
        pendingSettlements,
        auditLogs: dbAuditLogs.map(toAdminSafeAuditLog),
        currentAdminTotpEnabled: !!currentAdmin?.totp_enabled,
        socialPublishingPaused: await isSocialPublishingPaused(),
      });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  app.post('/api/admin/agents/:id/approve', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    const agentId = req.params.id;
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied.' });
      }
      const adminIdentifier = req.user?.username || req.user?.userId || 'admin';
      await db.approveAgent(agentId, adminIdentifier);

      // BATCH B — PATH 1 OF 3 TO "OPERATIONAL", and the primary one: an
      // administrator has just approved this agent (or re-activated a suspended
      // one). Everything now decided by isAgentActionable() is true, so the items
      // that have been sitting in the manual-assignment queue because no eligible
      // agent existed can finally be matched — without an admin having to revisit
      // each one.
      //
      // Placed after approveAgent() so it can only ever act on an approval that has
      // already committed, and before the response so the call is not cut short by
      // the request ending. It never throws, so it cannot turn a successful
      // approval into an error.
      await matchPendingItemsForOperationalAgent(agentId);

      res.json({ success: true, message: 'The Return4me Agent has been approved and may begin work.' });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // Manually set or correct an agent's GPS coordinates. Needed because agent
  // signup only geocodes a free-text address automatically â€” when that fails
  // (common with informal Kenyan addresses) or is wrong, this is the only way
  // to fix it so the agent becomes matchable by the nearest-agent algorithm.
  app.post('/api/admin/agents/:id/location', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    const agentId = req.params.id;
    const { latitude, longitude } = req.body;
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied.' });
      }
      // PHASE 9D (F3) â€” the SAME shared validator every other coordinate input
      // goes through. Previously this route used a local, lenient numeric
      // coercion ('1.29junk' silently became 1.29) and duplicated the
      // latitude/longitude range rule in a second place that could drift from
      // the shared one. Authorization, the response shape and valid-value
      // behaviour are unchanged: an invalid pair still yields the same 400 and
      // the same bilingual message.
      const coordinates = normalizeCoordinateInput(latitude, longitude);
      if (!coordinates) {
        return res.status(400).json({ error: 'Invalid latitude/longitude.' });
      }
      const agent = await db.getAgent(agentId);
      if (!agent) {
        return res.status(404).json({ error: 'Agent not found.' });
      }
      const updated = await db.updateAgentLocation(agentId, coordinates.latitude, coordinates.longitude);
      await db.logAudit(
        req.user?.username || req.user?.userId || 'admin',
        'AGENT_LOCATION_MANUALLY_SET',
        `Admin manually set coordinates for agent ${agent.business_name} (${agentId}) to ${coordinates.latitude}, ${coordinates.longitude}`
      );

      // BATCH B — PATH 3 OF 3 TO "OPERATIONAL". An agent can be fully approved and
      // email-verified yet still unmatched, because the assignment algorithm has
      // nothing to measure distance to — which is precisely the gap this route
      // exists to close. Re-running the matcher here is what keeps "an agent who
      // gains coverage gets the waiting work" true for the COVERAGE axis as well
      // as the approval axis.
      //
      // Runs after the audit line and before the response, and cannot fail the
      // response: the matcher never throws. Correcting a coordinate is a normal
      // admin action, so the manual queue is re-checked whenever it happens.
      await matchPendingItemsForOperationalAgent(agentId);

      res.json({ success: true, agent: updated, message: 'Agent location updated.' });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // =========================================================================
  // STAGE 3B-6A — ADMIN AGENT GEOGRAPHIC CORRECTION.
  //
  // WHAT WAS MISSING
  //   An Agent's SERVICE geography (the county + sub-county it is eligible for)
  //   could only be set once, at registration. The only admin correction action
  //   was POST /api/admin/agents/:id/location, which writes the OPERATIONAL
  //   coordinate pair and deliberately leaves the service geography alone. So a
  //   hub whose county was recorded wrongly — or left NULL on a legacy row —
  //   could never be matched by scopeCandidateAgents(), however often its
  //   coordinates were corrected, and the console had no way to fix it at all.
  //
  // ORDER OF EVERY CHECK, AND WHY
  //   1. admin gate          (403) — authorization first, always;
  //   2. agent exists        (404) — before any validation of its new values;
  //   3. geography valid     (400) — canonical county + a sub-county that
  //                                  belongs to it, via the ONE validator;
  //   4. reason present/valid(400) — the same administrator-reason policy every
  //                                  other manual geography/assignment decision
  //                                  uses (length + no obvious PII), with a
  //                                  message that names THIS decision;
  //   5. the write                  — db.updateAgentServiceGeography() records the
  //                                  audit line and the update on one transaction.
  // Nothing is written before step 5, so every refusal leaves the Agent exactly
  // as it was.
  //
  // WHAT HAPPENS AFTER THE WRITE (post-commit, never inside the transaction)
  //   A correction changes WHICH manual-queue items this hub can serve, so the
  //   existing lifecycle trigger — matchPendingItemsForOperationalAgent(), the
  //   same call the approval and location routes already make — runs AFTER the
  //   geography and its audit line have committed, and before the response is
  //   sent. It is deliberately OUTSIDE the correction's transaction: the trigger
  //   opens its own transaction per item, it never throws, and a matching problem
  //   must not undo a correction the administrator is about to be told succeeded.
  //
  //   What it may move is decided by the existing code, never by this route:
  //     * isAgentActionable() — a pending, suspended or unverified hub is not
  //       operational, so nothing is assigned to it;
  //     * the matcher's county scope — no item is assigned across a county
  //       boundary, and no radius threshold is consulted;
  //     * the manual-queue contract — only items with assigned_agent_id NULL,
  //       needs_manual_agent_reassignment = true and status 'awaiting_dropoff' are
  //       considered, so an item in another hub's custody, or one an administrator
  //       already placed, can never be taken;
  //     * attemptAutoAgentAssignment()'s CAS — a repeat correction, or two
  //       administrators correcting at once, assigns an item exactly once and
  //       records exactly one history event; the loser records nothing.
  //   Item status and custody are untouched: an assigned item stays
  //   'awaiting_dropoff' until the normal drop-off flow moves it.
  //
  // WHAT THIS DOES NOT DO
  //   It does not move the hub, change its coordinate pair, change its status or
  //   verification, and it holds no assignment logic of its own — it delegates to
  //   the one matcher and reports what that pass did as `auto_assignment`.
  // =========================================================================
  app.post('/api/admin/agents/:id/geography', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    const agentId = req.params.id;
    const { county, administrativeUnitId, reason } = req.body ?? {};
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied.' });
      }

      const agent = await db.getAgent(agentId);
      if (!agent) {
        return res.status(404).json({ error: 'Agent not found.' });
      }

      // The ONE validator (services/agentGeography.ts). It canonicalises the
      // county through resolveCountyName() and resolves the sub-county against
      // that county's configured units, so an alias ("nairobi") is accepted and
      // stored canonically while an invented sub-county is refused.
      const validatedGeography = validateAgentGeographyCorrection({ county, administrativeUnitId });
      if (!validatedGeography.ok) {
        return res.status(400).json({ error: validatedGeography.error, field: validatedGeography.field });
      }

      if (typeof reason !== 'string' || reason.trim() === '') {
        return res
          .status(400)
          .json({ error: 'A reason is required to correct an Agent hub’s service geography.', field: 'reason' });
      }
      const validatedReason = validateAdminAssignmentReason(reason);
      if (!validatedReason.ok) {
        return res.status(400).json({ error: validatedReason.error, field: 'reason' });
      }

      const adminIdentifier = req.user?.username || req.user?.userId || 'admin';
      const updated = await db.updateAgentServiceGeography(
        agentId,
        validatedGeography.correction,
        adminIdentifier,
      );
      if (!updated) {
        // The row disappeared between the read above and the write. Reported as
        // not-found rather than as a correction that did not happen.
        return res.status(404).json({ error: 'Agent not found.' });
      }

      // POST-COMMIT MATCHING — see the route header. Placed after the write (so it
      // can only ever act on a correction that has committed) and after the
      // not-found guard (so a 404 never triggers a matching pass), and before the
      // response (so the call is not cut short by the request ending). The trigger
      // never throws: a matching failure returns an empty outcome and leaves the
      // committed correction exactly as it is.
      const autoAssignment = await matchPendingItemsForOperationalAgent(agentId);

      return res.json({
        success: true,
        // STAGE 3B-6D — this response is a RECEIPT for the correction, not a
        // candidate source: the console calls fetchDashboardData() afterwards, so
        // the eligibility verdict the candidate list needs arrives (stated, from
        // isAgentActionable) on GET /api/admin/dashboard. The DTO therefore
        // leaves `actionable` null here — "not stated" — rather than having this
        // route form a second opinion.
        agent: toAdminSafeAgentView(updated),
        previous_geography: {
          county: agent.county ?? null,
          administrative_unit_id: agent.administrative_unit_id ?? null,
        },
        // What the post-correction matching pass did (item ids, the winning hub,
        // the method and distance) — the same summary shape the trigger returns to
        // every other lifecycle point. Empty when nothing was matched.
        auto_assignment: autoAssignment,
        message: `This Agent hub now serves ${describeGeographyLabel(
          updated.county,
          updated.administrative_unit_id,
        )}.`,
      });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // =========================================================================
  // STAGE 3B-6B — THE CONSOLE-WIDE STRANDED-ITEM QUEUE (DISCOVERY).
  //
  // WHY THIS EXISTS ON TOP OF THE PER-HUB READ. GET /api/admin/agents/:id/
  // stranded-items (below) answers "what is THIS hub holding?" — but only for a
  // hub an administrator already suspects, which is the one hub nobody opens when
  // the problem is a suspension they have forgotten about. This read answers the
  // other question first: which items ANYWHERE are still outstanding work for a
  // hub that cannot act?
  //
  // IT IS A READ, AND ONLY A READ. It classifies; it never moves an item, never
  // changes a holder, never touches custody and never invents a replacement hub.
  // The action behind an individual row is the EXISTING audited primitive
  // POST /api/admin/items/:id/unassign (reason required, compare-and-swap on the
  // holder, append-only history) — deliberately not a new bulk endpoint, because
  // a bulk release of a mixed queue is exactly the kind of "helpful" operation
  // that erases a custody record.
  //
  // WHOSE RULES DECIDE
  //   * who cannot act        -> isAgentActionable(), via services/strandedItemsQueue
  //   * what may be released  -> describeManualUnassignmentRefusal(), same module
  //   * which statuses count  -> ITEM_STATUSES_AWAITING_AGENT_ACTION, the shared list
  // This route restates none of them.
  //
  // PRIVACY. Item id, lifecycle status, county/sub-county, hub id and its public
  // business name and standing, plus timestamps. No finder identity, no phone, no
  // email, no document hash, no photo, no coordinate. Nothing here reads a lost
  // report.
  // =========================================================================
  app.get('/api/admin/stranded-items', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied.' });
      }

      // 1. Candidates: every item that still points at a hub, in a status that
      //    means "this hub still owes the finder something".
      const items = await db.getItemsAwaitingAgentAction();

      // 2. Resolve only the holders these rows actually name. The queue never
      //    needs the platform's whole agent table, and a hub whose row has since
      //    been deleted is reported as unreadable rather than silently dropped.
      const holderIds = Array.from(
        new Set(
          items
            .map((item) => item.assigned_agent_id)
            .filter((id): id is string => typeof id === 'string' && id !== ''),
        ),
      );
      const holders = new Map<string, StrandedQueueAgent>();
      await Promise.all(
        holderIds.map(async (agentId) => {
          const view = toStrandedQueueAgent(await db.getAgent(agentId));
          if (view) holders.set(agentId, view);
        }),
      );

      // 3. The newest committed assignment event per item — the only honest
      //    source for "how long has this been sitting there?". Absent for
      //    pre-3B-2 assignments, and reported as unknown rather than guessed.
      const latestEvents = await db.getLatestAssignmentEventsForItems(items.map((item) => item.id));

      // 4. Classify. Every decision in this call is a shared predicate's.
      const queue = buildStrandedItemsQueue({ items, agents: holders, latestEvents });

      return res.json({ success: true, ...queue });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // =========================================================================
  // STAGE 3B-6B — SUSPENDED-AGENT STRANDED ITEMS.
  //
  // THE GAP. Suspending an Agent closes every agent route (requireActiveAgent)
  // but leaves the items already pointing at them exactly where they were: still
  // `awaiting_dropoff`, still `assigned_agent_id = <that hub>`, still out of the
  // manual-assignment queue because `needs_manual_agent_reassignment` is false.
  // The finder waits for a drop-off that can never happen, and nothing says so.
  //
  // THE DESIGN. The suspension RESPONSE reports what it stranded; it does not
  // move anything. Releasing items is a separate, explicit, audited decision
  // (POST .../release-stranded-items) because unassigning someone else's property
  // is a custody decision, not a side effect of a status change.
  //
  // This read is admin-only, scoped to the named Agent, and returns only what the
  // console needs: item id, status, county and the free-text location. No finder
  // identity, no hash, no assignment history.
  // =========================================================================
  app.get('/api/admin/agents/:id/stranded-items', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied.' });
      }
      const agent = await db.getAgent(req.params.id);
      if (!agent) {
        return res.status(404).json({ error: 'Agent not found.' });
      }

      // The classification is the pure module's, driven by the SAME custody
      // policy the unassignment primitive enforces — never a local status list.
      const items = await db.getItemsAssignedToAgent(agent.id);
      const stranded = summariseStrandedItems(items, agent.id);

      return res.json({
        success: true,
        agent: {
          id: agent.id,
          business_name: agent.business_name,
          status: agent.status,
          // Whether this hub can actually act on its own items RIGHT NOW is the
          // shared operational predicate's answer, not this route's opinion.
          actionable: isAgentActionable(agent),
        },
        stranded,
        headline: describeStrandedItemsHeadline(stranded),
      });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // =========================================================================
  // STAGE 3B-6B — RELEASE THE ITEMS A SUSPENDED HUB CAN NO LONGER RECEIVE.
  //
  // WHAT IT DOES, AND WHAT IT REFUSES
  //   * Releases EVERY item this Agent holds that the custody policy allows to be
  //     released (status `awaiting_dropoff`) back into the assignment queue, using
  //     the SAME primitive the single-item unassign route uses —
  //     db.adminUnassignAgent() — so the append-only history event, the
  //     holder-changed guard, the notification and the audit line are identical.
  //   * NEVER touches an item the hub has already physically received
  //     (`at_agent`), or a claimed/frozen one: those are reported back and need a
  //     separate custody decision. Removing their holder would erase the only
  //     record of where the item is.
  //   * Continues past a per-item refusal (the holder changed since the read) and
  //     reports it, rather than presenting a partial release as complete.
  //   * Requires a reason — the same administrator-reason policy as every other
  //     manual assignment decision — before anything is released.
  // =========================================================================
  app.post('/api/admin/agents/:id/release-stranded-items', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    const agentId = req.params.id;
    const { reason } = req.body ?? {};
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied.' });
      }

      const agent = await db.getAgent(agentId);
      if (!agent) {
        return res.status(404).json({ error: 'Agent not found.' });
      }

      if (typeof reason !== 'string' || reason.trim() === '') {
        return res
          .status(400)
          .json({ error: 'A reason is required to release the items stranded at this Agent hub.' });
      }
      const validatedReason = validateAdminAssignmentReason(reason);
      if (!validatedReason.ok) {
        return res.status(400).json({ error: validatedReason.error });
      }

      const adminIdentifier = req.user?.username || req.user?.userId || 'admin';
      const items = await db.getItemsAssignedToAgent(agentId);
      const stranded = summariseStrandedItems(items, agentId);

      const released: string[] = [];
      const refused: Array<{ itemId: string; code: string }> = [];

      for (const target of stranded.releasable) {
        try {
          const outcome = await db.adminUnassignAgent(
            target.item_id,
            {
              method: 'manual_override',
              triggerSource: 'admin_manual',
              actorId: adminIdentifier,
              actorRole: 'admin',
              reason: validatedReason.reason,
            },
            // The holder this decision was taken against: the hub named in the
            // URL. If a newer assignment landed in between, the primitive refuses
            // with holder_changed rather than erasing it.
            agentId,
          );

          // The removal has COMMITTED. Announcing it is best-effort and can never
          // turn it into a failure (notifyAgentUnassignedFromItem never throws).
          const updatedItem = await db.getItem(target.item_id);
          if (updatedItem) {
            await notifyAgentUnassignedFromItem({
              item: updatedItem,
              previousAgent: agent,
              assignmentEventId: outcome.eventId,
            });
          }

          released.push(target.item_id);
        } catch (error) {
          if (error instanceof ItemAssignmentRefusedError) {
            refused.push({ itemId: target.item_id, code: error.code });
            continue;
          }
          throw error;
        }
      }

      return res.json({
        success: true,
        released,
        refused,
        held_at_hub: stranded.held_at_hub,
        other: stranded.other,
        total: stranded.total,
        message:
          released.length === 0
            ? 'No item was released. ' + describeStrandedItemsHeadline(stranded)
            : `${released.length} item${released.length === 1 ? '' : 's'} returned to the assignment queue. ${describeStrandedItemsHeadline(
                stranded,
              )}`,
      });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // On-demand agent vetting evidence.
  //
  // Deliberately NOT part of the bulk /api/admin/dashboard payload: an agent's
  // national-ID document and shop photo are sensitive identity evidence, and
  // are only needed while an administrator is reviewing one specific agent
  // application. The console calls this when an agent row is expanded, instead
  // of every console page-load carrying those URLs for every agent.
  // Same authorization stack as every other admin route.
  app.get('/api/admin/agents/:id/documents', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied.' });
      }
      const agent = await db.getAgent(req.params.id);
      if (!agent) {
        return res.status(404).json({ error: 'Agent not found.' });
      }
      // Database values are private S3 object keys, not browser URLs. Resolve
      // each vetting image only for this authenticated admin's on-demand request.
      // Never return a raw key or the storage helper's unsigned fallback URL.
      const resolvePrivateEvidenceUrl = async (storedValue: unknown): Promise<string | null> => {
        if (typeof storedValue !== 'string' || !storedValue) return null;
        // Legacy development data URIs and explicitly stored HTTP(S) URLs are
        // already browser-readable; private bucket keys must be presigned.
        if (storedValue.startsWith('data:') || /^https?:\/\//i.test(storedValue)) {
          return storedValue;
        }
        try {
          const signedUrl = await getSignedPhotoUrl(storedValue);
          return signedUrl !== storedValue && signedUrl.includes('X-Amz-Signature=')
            ? signedUrl
            : null;
        } catch (photoError) {
          console.warn('[ADMIN AGENT DOCUMENTS] Private evidence could not be signed; omitting image URL.', photoError);
          return null;
        }
      };
      const [shopPhotoUrl, idDocumentPhotoUrl] = await Promise.all([
        resolvePrivateEvidenceUrl(agent.shop_photo_url),
        resolvePrivateEvidenceUrl(agent.id_document_photo_url),
      ]);
      return res.json({
        success: true,
        documents: toAdminSafeAgentDocumentsView(agent, {
          shop_photo_url: shopPhotoUrl,
          id_document_photo_url: idDocumentPhotoUrl,
        }),
      });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  app.post('/api/admin/agents/:id/suspend', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    const agentId = req.params.id;
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied.' });
      }
      const adminIdentifier = req.user?.username || req.user?.userId || 'admin';
      await db.suspendAgent(agentId, adminIdentifier);

      // STAGE 3B-6B — THE SUSPENSION IS NOW HONEST ABOUT WHAT IT STRANDED.
      //
      // Suspending closes every agent route but does not move the items already
      // pointing at this hub: they stay `awaiting_dropoff`, assigned, and out of
      // the manual queue. The response used to say nothing about them, so the
      // operator had no reason to look. This reports the situation; it does NOT
      // release anything (that is POST .../release-stranded-items, an explicit and
      // separately audited decision). Wrapped so a failed read can never turn a
      // committed suspension into an error response.
      let strandedSummary: ReturnType<typeof summariseStrandedItems> | null = null;
      try {
        const items = await db.getItemsAssignedToAgent(agentId);
        strandedSummary = summariseStrandedItems(items, agentId);
      } catch {
        strandedSummary = null;
      }

      res.json({
        success: true,
        message: 'The Return4me Agent has been suspended.',
        stranded: strandedSummary,
        stranded_headline: strandedSummary ? describeStrandedItemsHeadline(strandedSummary) : null,
      });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  app.post('/api/admin/agents/:id/warn', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    const agentId = req.params.id;
    const { reason } = req.body;
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied.' });
      }
      if (!reason || typeof reason !== 'string' || reason.trim() === '') {
        return res.status(400).json({ error: 'Please provide a reason for warning this Agent.' });
      }
      const adminIdentifier = req.user?.username || req.user?.userId || 'admin';
      const updatedAgent = await db.warnAgent(agentId, reason, adminIdentifier);
      res.json({ success: true, message: 'The warning was sent to the Agent successfully.', agent: updatedAgent });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // Lets either claimant in an active dispute submit their own supporting
  // evidence (text and/or a photo) for the admin to review during
  // resolution. Unauthenticated by necessity (claimants don't have
  // accounts/sessions), but gated the same way /api/claims/:id/pay is:
  // the caller must supply the phone number that matches one of the two
  // claims tied to this dispute, proving they're an actual party to it â€”
  // not just anyone who found the dispute ID.
  app.post('/api/disputes/:disputeId/evidence', reportLimiter, async (req, res) => {
    const disputeId = req.params.disputeId;
    const { claimId, phone, evidenceText, evidencePhotoBase64 } = req.body;

    if (!claimId || !phone) {
      return res.status(400).json({ error: 'The claim ID and phone number are required.' });
    }
    if ((!evidenceText || !evidenceText.trim()) && !evidencePhotoBase64) {
      return res.status(400).json({ error: 'Please provide a description or a photo as evidence.' });
    }

    try {
      const dispute = await db.getDispute(disputeId);
      if (!dispute) {
        return res.status(404).json({ error: 'Dispute not found.' });
      }
      if (dispute.resolved_by || dispute.resolved_at) {
        return res.status(400).json({ error: 'This dispute has already been resolved.' });
      }
      if (claimId !== dispute.claimant_1_claim_id && claimId !== dispute.claimant_2_claim_id) {
        return res.status(403).json({ error: 'That claim does not belong to this dispute.' });
      }

      const claim = await db.getClaim(claimId);
      if (!claim) {
        return res.status(404).json({ error: 'Claim haikupatikana.' });
      }

      // Same phone-ownership proof pattern used in /api/claims/:id/pay â€”
      // normalize both sides to E.164 before comparing so '0712...',
      // '254712...', and '+254712...' for the same real number all match.
      const normalizedInput = toE164Kenyan(String(phone).replace(/\s+/g, ''));
      const normalizedOwner = toE164Kenyan(String(claim.owner_phone || '').replace(/\s+/g, ''));
      if (normalizedInput !== normalizedOwner) {
        return res.status(403).json({ error: 'That phone number does not match this claim.' });
      }

      let evidencePhotoUrl: string | null = null;
      if (evidencePhotoBase64) {
        if (!isValidImageSignature(evidencePhotoBase64)) {
          return res.status(400).json({ error: 'Unsupported image type. Please upload a JPEG, PNG, WEBP or HEIC image.' });
        }
        evidencePhotoUrl = await uploadBase64Image(evidencePhotoBase64, 'dispute-evidence');
      }

      const evidenceId = 'DEV-' + Math.random().toString(36).substr(2, 9).toUpperCase();
      const evidence = await db.createDisputeEvidence({
        id: evidenceId,
        dispute_id: disputeId,
        claim_id: claimId,
        submitted_by_phone: claim.owner_phone,
        evidence_text: evidenceText ? String(evidenceText).slice(0, 2000) : null,
        evidence_photo_url: evidencePhotoUrl,
      });

      res.json({ success: true, evidence, message: 'Your evidence was submitted successfully. An administrator will consider it when resolving the dispute.' });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // ============================================================
  // ADMIN DISPUTE ADJUDICATION
  // ============================================================
  // The on-demand evidence reader and the dispute-resolution action live in
  // routes/adminDisputes.ts so an HTTP integration test can mount the REAL
  // handlers behind the REAL middleware. Registered here, at the same point in
  // the middleware chain the inline routes previously occupied.
  registerAdminDisputeRoutes(app, { requireCurrentAdminSession, sendServerError });

  // (admin dispute resolution is served by registerAdminDisputeRoutes above)

  // ============================================================
  // CLAIMS ADMINISTRATION (READ-ONLY, PHASE 6E)
  // ============================================================
  // The bounded claims list and the single-claim detail record live in
  // routes/adminClaims.ts so an HTTP integration test can mount the REAL
  // handlers behind the REAL middleware. Registered here, immediately after the
  // admin dispute routes, so the middleware chain is identical to every other
  // /api/admin route: authenticateJWT -> requireCurrentAdminSession ->
  // permission guard -> inline role check.
  //
  // READ-ONLY: this module exposes GET handlers only. No claim mutation
  // endpoint is registered here â€” lifecycle changes remain the exclusive
  // province of transitionClaimStatus() and the existing admin actions.
  registerAdminClaimRoutes(app, { requireCurrentAdminSession, sendServerError });

  // PHASE 1 (payout readiness) — dual-controlled payout repair.
  //
  // POST /api/admin/payout-repairs                       (propose)
  // POST /api/admin/payout-repairs/:requestId/confirm    (confirm)
  //
  // Neither endpoint submits, retries or executes a payout, and neither can be
  // called by any role today: claims.payout_repair_propose/confirm are granted
  // to nobody until a separate authorization decision says otherwise.
  registerAdminPayoutRepairRoutes(app, { requireCurrentAdminSession, sendServerError });

  // ============================================================
  // LOST-REPORT ADMIN VISIBILITY (READ-ONLY, PHASE 11A)
  // ============================================================
  // The bounded lost-report list lives in routes/adminLostReports.ts so an HTTP
  // integration test can mount the REAL handler behind the REAL middleware. It
  // is registered immediately after the claims routes, so its middleware chain
  // is identical to every other /api/admin read:
  //   authenticateJWT -> requireCurrentAdminSession -> inline role check.
  //
  // canCreateClaim is injected (never re-implemented) so the possible-match
  // count a console shows is computed from exactly the items the public search
  // and the claim endpoint would each accept.
  //
  // READ-ONLY: GET only. No lost-report mutation endpoint is registered here.
  registerAdminLostReportRoutes(app, { requireCurrentAdminSession, sendServerError, canCreateClaim });

  // ============================================================
  // WEBHOOK DELIVERY LOG (READ-ONLY, GATE C / STAGE C2)
  // ============================================================
  //   GET /api/admin/webhook-deliveries
  //
  // What the application told the payment provider, delivery by delivery: the
  // authentication verdict, the terminal status, the outcome/refusal code, the
  // ACTUAL HTTP status, whether a redelivery could help, and (derived at read
  // time) whether the underlying payment session was later resolved.
  //
  // READ-ONLY: GET only, and the handler performs exactly one bounded read. There
  // is deliberately no endpoint here that retries, replays or resolves a
  // delivery — a provider callback is the provider's to retry, and reconciling a
  // payment stays with the 60-second sweep and the on-demand status route.
  registerAdminWebhookDeliveryRoutes(app, { requireCurrentAdminSession, sendServerError });


  // ============================================================
  // PAYOUT RECONCILIATION (E3A unresolved-outcome visibility)
  // ============================================================
  // A finder/agent payout whose provider outcome is unknown, accepted-but-not-
  // confirmed, or refused is deliberately NEVER resubmitted automatically (see
  // src/config/payoutOutcomes.ts), and the claim that owns it returns to
  // pending_settlement. Those rows are safe from duplication but were
  // operationally invisible: nothing surfaced them for the manual provider
  // check that discipline requires. This route lists them.
  //
  // The GET below is read-only. The adjacent POST is a separate exceptional
  // one-Admin attestation path: it requires password reauthentication, exact
  // provider identifiers and payout facts, and writes completion plus its audit
  // atomically. Neither route can initiate, retry, approve or release money.
  app.get('/api/admin/payout-reconciliation', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Administrator access required.' });
      }
      const rows = await db.getUnresolvedPayouts();
      const items = rows.map((row) => ({
        ledgerEntryId: row.id,
        claimId: row.claim_id,
        itemId: row.item_id,
        type: row.type,
        amount: row.amount,
        status: row.status,
        // null means NO submission history is recorded (a row written before
        // the outcome column existed). It is NOT "never submitted": we cannot
        // prove that, so the row must be verified with the provider rather
        // than re-sent.
        payoutOutcome: row.payout_outcome ?? null,
        providerBatchId: row.provider_batch_id ?? null,
        providerFileId: row.provider_file_id ?? null,
        providerTransactionId: row.provider_transaction_id ?? null,
        // Masked: an operator needs to identify the row, not to read customer
        // PII off a reconciliation list.
        recipient: maskPhoneForLog(row.phone_or_till),
        reason: row.failure_reason ?? null,
        createdAt: row.created_at,
      }));
      res.json({ success: true, items });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // Exceptional one-Admin reconciliation after the administrator has
  // independently checked the IntaSend merchant dashboard. This records a
  // human attestation only: it does not call IntaSend or initiate any transfer.
  app.post(
    '/api/admin/payout-reconciliation/:ledgerEntryId/manual-verify',
    authenticateJWT,
    requireCurrentAdminSession,
    requireAdminPermission(ADMIN_PERMISSIONS.CLAIMS_PAYOUT_MANUAL_VERIFY),
    async (req, res) => {
      try {
        if (req.user?.role !== 'admin') {
          return res.status(403).json({ error: 'Administrator access required.' });
        }
        const body = req.body && typeof req.body === 'object' ? req.body : {};
        const ledgerEntryId = String(req.params?.ledgerEntryId || '').trim();
        const providerBatchId = typeof body.providerBatchId === 'string' ? body.providerBatchId.trim() : '';
        const providerFileId = typeof body.providerFileId === 'string' ? body.providerFileId.trim() : '';
        const providerTransactionId = typeof body.providerTransactionId === 'string' ? body.providerTransactionId.trim() : '';
        const providerReference = typeof body.providerReference === 'string' ? body.providerReference.trim() : '';
        const account = typeof body.account === 'string' ? body.account.trim() : '';
        const narrative = typeof body.narrative === 'string' ? body.narrative.trim() : '';
        const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
        const amount = typeof body.amount === 'number' ? body.amount : Number(body.amount);
        const currency = typeof body.currency === 'string' ? body.currency.trim().toUpperCase() : '';
        const statusCode = typeof body.statusCode === 'string' ? body.statusCode.trim().toUpperCase() : '';

        if (!ledgerEntryId || (!providerBatchId && !providerFileId) || !providerTransactionId || !providerReference ||
            !account || !narrative || !reason || reason.length > 500 || body.amount === null || body.amount === undefined || String(body.amount).trim() === '' ||
            body.confirmedInProviderDashboard !== true || statusCode !== 'TS100' ||
            currency !== 'KES' || !Number.isFinite(amount) || amount < 0) {
          return res.status(400).json({
            error: 'Complete the provider evidence fields, confirm the IntaSend dashboard check, and provide a reason (maximum 500 characters).',
          });
        }
        if (providerBatchId.length > 100 || providerFileId.length > 100 || providerTransactionId.length > 100 ||
            providerReference.length > 100 || account.length > 30 || narrative.length > 200) {
          return res.status(400).json({ error: 'One or more provider evidence fields exceed the allowed length.' });
        }

        const ledgerRows = await db.getLedger();
        const row = ledgerRows.find((entry) => entry.id === ledgerEntryId);
        if (!row || (row.type !== 'finder_payout' && row.type !== 'agent_payout')) {
          return res.status(404).json({ error: 'Payout ledger row not found.' });
        }
        if (!isPayoutConfirmable(row)) {
          return res.status(409).json({ error: 'This payout is not in a state that can be manually verified.' });
        }
        // IntaSend tracking_id and file_id are different identifiers. Match
        // each value to its own stored column; never accept a PF_* file id as a
        // send-money tracking_id.
        if ((!row.provider_batch_id && !row.provider_file_id) ||
            (row.provider_batch_id || '') !== providerBatchId ||
            (row.provider_file_id || '') !== providerFileId) {
          return res.status(409).json({ error: 'The provider tracking ID or file ID does not match the identifiers recorded for this payout.' });
        }
        if (row.provider_transaction_id && row.provider_transaction_id !== providerTransactionId) {
          return res.status(409).json({ error: 'The IntaSend transaction ID conflicts with the transaction already recorded.' });
        }
        const expectedNarrative = row.claim_id
          ? `R4M-${row.type === 'agent_payout' ? 'AGENT' : 'FINDER'}-${row.claim_id}`
          : '';
        if (!expectedNarrative || narrative !== expectedNarrative ||
            !normalizePayoutRecipientForEvidence(account) ||
            normalizePayoutRecipientForEvidence(account) !== normalizePayoutRecipientForEvidence(row.phone_or_till) ||
            payoutAmountToCents(amount) !== payoutAmountToCents(row.amount)) {
          return res.status(409).json({ error: 'The recipient, amount or claim reference does not match the payout ledger.' });
        }
        const duplicate = ledgerRows.some((entry) =>
          entry.id !== row.id && (
            entry.provider_transaction_id === providerTransactionId ||
            entry.provider_reference === providerReference
          )
        );
        if (duplicate) {
          return res.status(409).json({ error: 'This provider transaction ID or M-Pesa receipt is already linked to another ledger row.' });
        }

        const reauthentication = await checkAdminPayoutReauthentication(req, body.password);
        if (reauthentication) return res.status(reauthentication.status).json(reauthentication.body);
        const actor = String(req.user?.username || req.user?.userId || '').trim();
        if (!actor) return res.status(403).json({ error: 'A named administrator identity is required.' });

        const confirmed = await db.confirmPayoutVerified(row.id, {
          providerBatchId: providerBatchId || null,
          providerTransactionId,
          providerReference,
          providerFileId: providerFileId || null,
          auditActor: actor,
          auditAction: 'ADMIN_PAYOUT_MANUAL_VERIFIED',
          auditDetails:
            `Administrator ${actor} manually verified payout ledger row ${row.id} against the IntaSend merchant dashboard. ` +
            `Tracking ID ${providerBatchId || '(not recorded)'}; file ID ${providerFileId || '(not recorded)'}; IntaSend transaction ${providerTransactionId}; M-Pesa receipt ${providerReference}; ` +
            `amount KES ${amount.toFixed(2)}; status TS100; narrative ${narrative}. Reason: ${reason}`,
        });
        if (!confirmed) {
          return res.status(409).json({ error: 'The payout changed while it was being verified. Reload the reconciliation list.' });
        }
        return res.json({ success: true, message: 'The payout verification was recorded. No payment was sent.' });
      } catch (error) {
        sendServerError(res, error, 'UNHANDLED_MANUAL_PAYOUT_VERIFICATION');
      }
    },
  );

  // ============================================================
  // AUDIT LOG WINDOW (PROGRAMME 1 / WS4 — bounded, read-only)
  // ============================================================
  // The admin console could not read the audit trail at all: audit_logs was
  // written on every administrative action and read only once, for the fixed
  // dashboard list. An operator investigating a payout therefore had no way to
  // see WHO changed WHAT, or WHEN — the trail existed and was not reachable.
  //
  // READ-ONLY BY CONSTRUCTION. GET only. There is deliberately no endpoint that
  // edits or deletes an audit entry, and none that writes one from here: entries
  // are appended by the actions that perform them, and an audit trail an
  // administrator could rewrite would not be an audit trail.
  //
  // THE WINDOW IS THE SERVER'S DECISION (config/auditLogWindow.ts)
  //   * no `limit`             -> AUDIT_LOG_WINDOW_DEFAULT;
  //   * a `limit` outside 1..MAX, or not a canonical integer -> 400, NOT clamped.
  //     Clamping would answer a different question from the one asked and hide
  //     the operator's mistake behind a plausible-looking page.
  //   * a malformed `action` filter -> 400, so a typo can never be mistaken for
  //     "the audit trail has no entries for that action".
  // The refusal text is a fixed sentence and never echoes the query string.
  //
  // Every row goes through toAdminSafeAuditLog (the SAME DTO the dashboard list
  // uses): no raw, unconstrained `details` free text reaches the browser. The
  // response echoes the window actually applied, so an empty list under a filter
  // is legible as "no entries with this action" rather than "nothing happened".
  app.get('/api/admin/audit-logs', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Administrator access required.' });
      }

      const requested = readAuditLogWindowRequest(req.query);
      if (!requested.ok) {
        return res.status(400).json({ error: requested.reason });
      }

      const logs = await db.getAuditLogsWindow(requested.limit, requested.action);
      res.json(toAdminSafeAuditLogWindow({ limit: requested.limit, action: requested.action }, logs));
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // ============================================================
  // REFUND RECONCILIATION (A1 unknown-outcome operational workflow)
  // ============================================================
  // A refund whose real provider outcome is UNKNOWN (network/timeout during the
  // IntaSend call) is deliberately left with claim.status='refunding' and is
  // NEVER automatically retried. Those claims are safe from duplication but
  // were otherwise operationally orphaned: nothing surfaced them for the manual
  // provider check the A1 discipline requires. These three routes make them
  // discoverable and reconcile-able. Neither finalize nor revert ever triggers a
  // refund â€” finalize merely records an already-executed transfer as refunded;
  // revert records that the transfer did not execute.
  app.get('/api/admin/refund-reconciliation', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Administrator access required.' });
      }
      const claims = await db.getRefundReconciliationClaims();
      const items = claims.map((c) => ({
        claimId: c.claimId,
        itemId: c.itemId,
        ownerPhone: maskPhoneForLog(c.ownerPhone),
        refundAmount: c.refundAmount,
        waitingSince: c.waitingSince,
        status: 'refunding',
        reason: 'unknown_provider_outcome',
      }));
      res.json({ success: true, items });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  app.post('/api/admin/refund-reconciliation/:claimId/finalize', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Administrator access required.' });
      }
      const adminIdentifier = req.user?.username || req.user?.userId || 'admin';
      const claimId = req.params.claimId;
      // Re-derive amount/recipient from the DB â€” never trust the client.
      const found = (await db.getRefundReconciliationClaims()).find((c) => c.claimId === claimId);
      if (!found || !found.ownerPhone) {
        return res.status(409).json({ error: 'This claim is not awaiting refund reconciliation.' });
      }
      if (parseFloat(found.refundAmount) <= 0) {
        return res.status(409).json({ error: 'The refund amount could not be resolved.' });
      }
      const finalized = await db.finalizeClaimRefund(claimId, found.refundAmount, found.ownerPhone, adminIdentifier);
      if (!finalized) {
        // The CAS refused: this claim is no longer in 'refunding' (a concurrent
        // finalize/revert won, or it was never in that state). Nothing was
        // written by finalizeClaimRefund, so nothing may be announced.
        return res.status(409).json({ error: 'This claim is no longer in the refunding state.' });
      }
      // BATCH 3 / P9 - customer notification for the completed refund.
      //
      // STRICTLY AFTER the `if (!finalized)` early return above, so it runs only
      // where finalizeClaimRefund actually performed its refunding -> refunded
      // CAS. It previously sat INSIDE that if-block, textually after the
      // unconditional `return`, i.e. it was unreachable dead code: a reconciled
      // refund finalized the claim silently and the customer was never told.
      //
      // `finalized` is the ONLY deduplication this notification has.
      // finalizeClaimRefund is an atomic refunding -> refunded CAS that returns
      // false on every later call, and `customer_notifications` has no unique
      // constraint on business_reference, so a repeated admin reconciliation
      // reaches the 409 above and cannot notify twice. Do not move this call
      // before the guard and do not make it unconditional.
      //
      // The refund has already committed; the producer can only add an in-app
      // row and cannot undo it.
      await produceRefundComplete(claimId);
      res.json({ success: true, message: 'Refund confirmed executed and claim finalized.' });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  app.post('/api/admin/refund-reconciliation/:claimId/revert', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Administrator access required.' });
      }
      const adminIdentifier = req.user?.username || req.user?.userId || 'admin';
      const claimId = req.params.claimId;
      const reason = (req.body && typeof req.body.reason === 'string' && req.body.reason.trim())
        ? req.body.reason.trim()
        : 'Admin confirmed with the provider that the refund was NOT executed';
      const reverted = await db.revertClaimRefundLock(claimId, reason, adminIdentifier);
      if (!reverted) {
        return res.status(409).json({ error: 'This claim was not in the refunding state.' });
      }
      res.json({ success: true, message: 'Refund confirmed NOT executed and claim closed.' });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // ONE-TIME second-administrator provisioning.
  //
  // Same trust chain as every other /api/admin route:
  // authenticateJWT -> requireCurrentAdminSession -> inline role check below.
  // It can only ever succeed once: while exactly one administrator exists
  // (the bootstrap administrator) and that administrator is the caller. Once
  // the second administrator exists the gate closes (409) — this is not a
  // general administrator-registration flow. Nothing here touches claims,
  // payouts, the ledger or agent payout-destination state.
  app.post('/api/admin/provision-admin', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin' || !req.user?.username) {
        return res.status(403).json({ error: 'Access denied.' });
      }

      const { username, password, fullName } = req.body ?? {};
      const provisioned = await db.provisionSecondAdmin({
        actorUsername: req.user.username,
        username,
        password,
        fullName: typeof fullName === 'string' ? fullName : '',
      });

      return res.status(200).json({
        ok: true,
        admin: {
          id: provisioned.id,
          username: provisioned.username,
          full_name: provisioned.full_name,
          created_at: provisioned.created_at,
        },
      });
    } catch (error) {
      if (error instanceof ProvisionAdminError) {
        // After the instanceof narrow this is a KNOWN domain error carrying a
        // fixed, client-safe message written by this codebase — never the raw
        // caught value. Bound to a domain name (not the catch variable) so the
        // errorDisclosure tripwire correctly sees a deliberate domain result.
        const provisioning: ProvisionAdminError = error;
        return res.status(provisioning.status).json({ error: provisioning.message, code: provisioning.code });
      }
      sendServerError(res, error, 'provisionSecondAdmin');
    }
  });

  app.post('/api/admin/items/:id/review', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    const itemId = req.params.id;
    const {
      categoryId,
      ocrExtractedNumber,
      ocrExtractedName,
      isDescriptionOnly,
      description,
      assignedAgentId,
      reason,
      // STAGE 3B-6D — the administrator's explicit confirmation of an
      // out-of-county assignment. Never inferred from any other field: absent,
      // false, "true" (a string) or 1 all mean "not confirmed".
      geographyAcknowledged,
    } = req.body;

    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied.' });
      }

      // -----------------------------------------------------------------------
      // STAGE 3B-3 - THE ITEM MUST EXIST BEFORE ANYTHING HAPPENS.
      // -----------------------------------------------------------------------
      // This route used to write whatever it was told: a review of an id that
      // does not exist still produced a success response and a phantom
      // `ADMIN_UPDATE_ITEM` audit line, and (once assignment history existed) an
      // assignment attempt on such an id failed deep inside the transaction with a
      // 500. Neither is acceptable: a request for an absent item is a 404, and it
      // must not touch a record, write an audit entry, insert history or queue a
      // notification.
      //
      // ONE authoritative read, placed before the category check and before the
      // reason/eligibility checks, so every later branch (assignment AND plain
      // edit) is covered by the same gate. `getItem()` is the same read the rest
      // of the admin surface uses; there is no second existence rule.
      const existingItem = await db.getItem(itemId);
      if (!existingItem) {
        return res.status(404).json({ error: 'Item not found.' });
      }

      // -----------------------------------------------------------------------
      // PHASE 16.1 BATCH 1 (CAT-01) â€” VALIDATE THE CATEGORY BEFORE THE UPDATE.
      // -----------------------------------------------------------------------
      // The submitted `categoryId` went straight into `adminUpdateItem()` and
      // only afterwards hit `items_category_id_fkey`, turning bad admin input
      // into an unhandled 500. It is resolved against the LIVE category list
      // here â€” the first thing that happens after authorization, so no update,
      // hash or audit write can precede the rejection â€” and the canonical id is
      // what gets written. An omitted field is left undefined exactly as before,
      // so the existing admin-update contract is otherwise unchanged.
      let validatedCategoryId: string | undefined = categoryId;
      if (categoryId !== undefined) {
        // PHASE 16.1 BATCH 2 (CAT-04) â€” this stays on the COMPLETE list, on
        // purpose. This is an ADMIN correction of an already-reported item, not a
        // user choosing a category for new work, so an administrator must still
        // be able to file a legacy item under a category that has since been
        // deactivated. Only the public/new-work boundaries are narrowed to the
        // active list.
        const resolvedCategory = resolveCategoryId(categoryId, await db.getCategories());
        if (!resolvedCategory.ok) {
          return res.status(400).json({ error: resolvedCategory.error });
        }
        validatedCategoryId = resolvedCategory.id as string;
      }
      if (
        existingItem.verified_category_id &&
        validatedCategoryId &&
        validatedCategoryId !== existingItem.verified_category_id
      ) {
        return res.status(409).json({
          error: 'This item already has an Agent-verified category. Manual review cannot change it; an Owner-authorized correction and repricing workflow is required.',
        });
      }


      // A manual agent (re)assignment must be accountable: who did it,
      // which agent it was moved from/to, and why. Require a reason
      // whenever an agent is actually being assigned here â€” matches the
      // same accountability standard already applied to stolen-property
      // flags and legal holds elsewhere in the admin API.
      // STAGE 3B-3 - A REASON IS REQUIRED, AND IT HAS TO BE A REASON.
      //
      // The old guard only asked "is this a non-blank string?". The reason is
      // written to an append-only history table and copied into the audit trail,
      // so it is also the one field where a claimant's phone number, email
      // address or ID number could come to rest permanently, outside every
      // field-level redaction path. validateAdminAssignmentReason() is the ONE
      // policy for that: blank, too short, too long, or containing a clearly
      // identifiable contact/identification pattern is refused HERE, before any
      // hash, write, audit line, history row or notification.
      //
      // `assignmentReason` is the trimmed string the rest of this handler uses,
      // so the event, the audit line and the response can never disagree about
      // what the administrator said.
      let assignmentReason = '';
      if (assignedAgentId) {
        const validatedReason = validateAdminAssignmentReason(reason);
        if (!validatedReason.ok) {
          return res.status(400).json({ error: validatedReason.error });
        }
        assignmentReason = validatedReason.reason;
      }

      // -----------------------------------------------------------------------
      // PHASE 16.1 BATCH 3 (3B-1) — THE TARGET AGENT MUST BE OPERATIONALLY
      // ELIGIBLE, AND THAT DECISION BELONGS TO isAgentActionable().
      // -----------------------------------------------------------------------
      // This route used to write whatever id the console sent. A `pending`
      // applicant, a suspended hub, or — the real gap — an ACTIVE agent whose
      // email is still unverified was accepted: the item was re-pointed, the
      // manual queue flag was cleared, and the work landed at an account that
      // cannot sign in to process it (requireActiveAgent refuses them
      // everywhere else). Two records then disagreed about whether the item
      // needed an agent at all.
      //
      // The predicate is the SAME one the auto-matcher now uses (services/
      // agent.ts) and the one every protected agent route is guarded by
      // (requireActiveAgent), so there is one definition of "may receive work"
      // rather than three. It is deliberately placed BEFORE any write, hash or
      // audit line — a rejected assignment must leave the item exactly as it
      // was, still in the manual queue, with nothing announced to anyone.
      //
      // An unknown id is rejected by the same test (isAgentActionable() is
      // total: undefined/null -> false), so a bad id can no longer reach the
      // update and fail later inside the FK constraint.
      //
      // NO OVERRIDE PATH: this is a hard rejection, as authorized. This route
      // changes nothing about WHO may administer assignments — the admin gate
      // above is untouched.
      let assignmentGeography: AssignmentGeographyAssessment | null = null;
      if (assignedAgentId) {
        const targetAgent = await db.getAgent(assignedAgentId);
        if (!isAgentActionable(targetAgent)) {
          return res.status(400).json({ error: 'That Agent cannot receive items. Choose an active Agent with a verified email.' });
        }

        // ---------------------------------------------------------------------
        // STAGE 3B-6D — THE ADMINISTRATOR NOW KNOWS WHERE THE HUB ACTUALLY IS.
        // ---------------------------------------------------------------------
        // This route used to say nothing at all about geography: an item whose
        // county is Nairobi City could be pointed at a Mombasa hub, the console
        // reported success, and nothing recorded that a disagreement existed.
        //
        // The decision is NOT forbidden — there are real cases (no hub in the
        // item's county, or the finder picked the wrong county) where an
        // out-of-county assignment is the correct call. What is required is that
        // it be DELIBERATE: when both sides hold a county and they differ, the
        // request must carry `geographyAcknowledged: true`. Same county, or an
        // unknown county on either side, asks for nothing.
        //
        // No distance threshold is consulted and none is introduced here:
        // MAX_AGENT_ASSIGNMENT_RADIUS_KM remains disabled (config/geoMatching.ts).
        // This check runs BEFORE any write, hash, audit line or notification, so a
        // refusal leaves the item exactly as it was.
        assignmentGeography = assessAssignmentGeography({
          itemCounty: existingItem.found_county,
          itemAdministrativeUnitId: existingItem.administrative_unit_id,
          agentCounty: targetAgent.county,
          agentAdministrativeUnitId: targetAgent.administrative_unit_id,
        });
        if (assignmentGeography.requires_acknowledgement && geographyAcknowledged !== true) {
          return res.status(409).json({
            error: OUT_OF_COUNTY_ASSIGNMENT_ACKNOWLEDGEMENT_MESSAGE,
            code: 'ASSIGNMENT_GEOGRAPHY_UNCONFIRMED',
            geography: assignmentGeography,
          });
        }
      }

      // -----------------------------------------------------------------------
      // STAGE 3B-3 - CUSTODY PROTECTION.
      // -----------------------------------------------------------------------
      // An item that has ALREADY been physically received by a hub (`at_agent`)
      // or already claimed (`claimed`) must not be re-pointed by a form
      // submission: the database would then assert that B holds an item that is
      // physically at A, and nobody recorded a handover. Every other status fails
      // closed for the same reason (see describeManualAssignmentRefusal).
      //
      // 409, not 400: the request is well-formed and the administrator is
      // authorised - the item's STATE is what forbids it, and the state may change
      // (an agent can still check the item in). Nothing has been written, audited,
      // recorded or sent at this point. The data layer re-checks the same rule
      // inside its transaction, because the status can change between this read
      // and that write.
      if (assignedAgentId) {
        const custodyRefusal = describeManualAssignmentRefusal(existingItem.status);
        if (custodyRefusal) {
          return res.status(409).json({ error: custodyRefusal });
        }
      }

      // Naming the previous holder in prose is all this read is used for: the
      // AUTHORITATIVE previous holder for the history event is captured by the
      // data layer's conditional write, never from this pre-write read.
      const oldAgentId = existingItem.assigned_agent_id ?? null;

      // Document identifiers are accepted only for a resolved sensitive-document
      // category. A missing or non-sensitive category fails closed and clears any
      // stale matching hash/clue rather than reusing it under a different item type.
      const identityCategoryId = existingItem.verified_category_id || validatedCategoryId;
      const identityCategory = identityCategoryId ? await db.getCategory(identityCategoryId) : null;
      const isSensitiveDocument = Boolean(identityCategory && identityCategory.is_sensitive_document !== false);
      if (!isSensitiveDocument && (
        (typeof ocrExtractedNumber === 'string' && ocrExtractedNumber.trim()) ||
        (typeof ocrExtractedName === 'string' && ocrExtractedName.trim())
      )) {
        return res.status(400).json({ error: 'Document identity values are only accepted for sensitive-document categories.' });
      }

      // Supplied identity values are request-local only. New review writes keep
      // plaintext OCR columns NULL and persist only the HMAC/masked clue.
      let documentNumberHash = isDescriptionOnly || !isSensitiveDocument ? null : (existingItem.document_number_hash ?? null);
      let documentNameFuzzy = isDescriptionOnly || !isSensitiveDocument ? null : (existingItem.document_name_fuzzy ?? null);
      if (!isDescriptionOnly && isSensitiveDocument && typeof ocrExtractedNumber === 'string' && ocrExtractedNumber.trim()) {
        documentNumberHash = hashDocument(ocrExtractedNumber);
      }
      if (!isDescriptionOnly && isSensitiveDocument && typeof ocrExtractedName === 'string' && ocrExtractedName.trim()) {
        documentNameFuzzy = maskName(ocrExtractedName);
      }

      // -----------------------------------------------------------------------
      // PHASE 16.1 BATCH 3 (3B-2) — THE WRITE IS NOW ATTRIBUTED, SO THE HISTORY
      // EVENT CAN NAME WHO DID IT.
      // -----------------------------------------------------------------------
      // `db.adminUpdateItem()` refuses an assignment that arrives without
      // attribution, and records the event in the SAME transaction as the item
      // write (see database.ts). Everything this route already knew is passed
      // through unchanged:
      //   * the administrator it already audit-logs, resolved exactly as before
      //     (same expression, same fallbacks) — hoisted above the write because
      //     the write now needs it;
      //   * 'admin_manual', the same trigger this route already gives the
      //     assignment notification;
      //   * 'manual_override', the method it already writes into
      //     `agent_assignment_method`;
      //   * the reason it already REQUIRES for an assignment. Nothing is invented:
      //     if the reason were missing the route has already returned 400.
      // `oldAgentId` below is still used only for the audit prose. The event's
      // previous holder is captured atomically by the database, never from this
      // route's pre-write read — a read-then-write would race.
      const adminIdentifier = req.user?.username || req.user?.userId || 'admin';
      // An item already in Agent custody may leave the review hold only when
      // Agent verification and the Admin-priced recovery fee are both present.
      // Pre-dropoff items may be released for the Agent to verify later.
      const canReleaseAtAgentItem = existingItem.status !== 'at_agent' || (
        Boolean(existingItem.verified_category_id) &&
        ['confirmed_as_reported', 'corrected'].includes(existingItem.verification_status || '') &&
        Number.isFinite(Number(existingItem.locked_total_fee)) &&
        Number(existingItem.locked_total_fee) > 0
      );

      const updates: any = {
        // Preserve the originally reported category after Agent verification.
        category_id: existingItem.verified_category_id ? existingItem.category_id : validatedCategoryId,
        // Legacy plaintext columns are intentionally NULL for all new review writes.
        ocr_extracted_number: null,
        ocr_extracted_name: null,
        document_number_hash: documentNumberHash,
        document_name_fuzzy: documentNameFuzzy,
        description: description || null,
        isDescriptionOnly: !!isDescriptionOnly,
        flaggedForReview: canReleaseAtAgentItem ? false : true,
      };

      if (assignedAgentId) {
        updates.assigned_agent_id = assignedAgentId;
        updates.agent_assignment_method = 'manual_override';
        updates.needs_manual_agent_reassignment = false;
        updates.agent_assignment_distance_km = null;
      }

      let assignmentOutcome: ItemAssignmentOutcome | null = null;
      try {
        assignmentOutcome = await db.adminUpdateItem(
          itemId,
          updates,
          // Attribution exists only when an agent is actually being assigned. A
          // non-assignment edit (category correction, description fix) never had an
          // actor to record here and still does not.
          assignedAgentId
            ? {
                method: 'manual_override',
                triggerSource: 'admin_manual',
                actorId: adminIdentifier,
                actorRole: 'admin',
                // The VALIDATED, trimmed reason: the same string the audit line
                // below records, so the event and the prose cannot disagree.
                reason: assignmentReason,
              }
            : undefined,
        );
      } catch (error) {
        // The data layer re-checks the same rules inside its own transaction, so
        // reaching here means the item's state changed between the checks above
        // and the write. The answer is still 404/409 - never a 500 that hides a
        // correct decision behind "A server error occurred".
        if (error instanceof ItemAssignmentRefusedError) {
          if (error.code === 'item_not_found') {
            return res.status(404).json({ error: 'Item not found.' });
          }
          if (error.code === 'custody_blocked') {
            return res.status(409).json({ error: ITEM_CUSTODY_CONFLICT_MESSAGE });
          }
          if (error.code === 'holder_changed') {
            return res.status(409).json({ error: ITEM_HOLDER_CHANGED_MESSAGE });
          }
          return res.status(400).json({ error: ITEM_ASSIGNMENT_REFUSED_MESSAGE });
        }
        throw error;
      }

      if (assignedAgentId) {
        await db.logAudit(
          adminIdentifier,
          'MANUAL_AGENT_ASSIGNMENT',
          `Item ${itemId}: agent changed from ${oldAgentId || '(none)'} to ${assignedAgentId} by ${adminIdentifier}. Reason: ${assignmentReason}`
        );

        // BATCH B — THE NOTIFICATION GAP THIS ROUTE HAD.
        //
        // A successful manual assignment used to be silent: the values changed
        // and an audit line was written, but the agent was not told they had work,
        // the finder was not told their item had a drop-off point, and a claimant
        // was not told the recovery had an agent. All three had to discover it
        // themselves.
        //
        // Runs strictly AFTER the assignment has committed, and after the audit
        // line, so the accountable record exists even if a message cannot be
        // queued. `notifyAgentAssignedToItem` never throws, so this cannot turn a
        // saved assignment into an error response, and its item/claim-derived
        // idempotency keys mean re-saving the same assignment (or a retried
        // request) does not send the messages twice.
        //
        // The item and agent are re-read rather than reusing `existingItem`: that
        // row was fetched BEFORE the update, so it does not yet reflect the
        // assignment being announced.
        // STAGE 3B-3 - THE TRANSFER IS NOW ANNOUNCED TO EVERYONE IT AFFECTS.
        //
        // Three things changed here, and only these:
        //   * `assignmentOutcome` is the COMMITTED history event, so the
        //     notification identity is the EVENT, not the item - a second
        //     assignment of the same item is no longer suppressed as a duplicate;
        //   * `previousAgent` is read from that committed event (never from this
        //     route's pre-write read, which two administrators can invalidate at
        //     the same moment) and told that responsibility has changed;
        //   * a re-save that keeps the SAME holder produces no event, so it
        //     produces no message either (`assignmentOutcome === null`).
        //
        // The item and agent are re-read rather than reusing `existingItem`: that
        // row was fetched BEFORE the update, so it does not yet reflect the
        // assignment being announced.
        if (assignmentOutcome) {
          const [assignedAgent, assignedItem] = await Promise.all([
            db.getAgent(assignedAgentId),
            db.getItem(itemId),
          ]);
          if (assignedAgent && assignedItem) {
            const outgoingAgentId =
              assignmentOutcome.previousAgentId &&
              assignmentOutcome.previousAgentId !== assignedAgentId
                ? assignmentOutcome.previousAgentId
                : null;
            const outgoingAgent = outgoingAgentId ? await db.getAgent(outgoingAgentId) : null;
            await notifyAgentAssignedToItem({
              item: assignedItem,
              agent: assignedAgent,
              trigger: 'admin_manual',
              assignmentEventId: assignmentOutcome.eventId,
              previousAgent: outgoingAgent ?? null,
            });
          }
        }
      }

      // If an already Agent-verified item was held from publication for
      // Admin review, clearing that hold is the second half of the publication
      // hand-off. Re-enter the same fail-closed, idempotent publisher used by
      // Agent drop-off confirmation; it independently checks verification,
      // verified category, locked fee, disputes and the global pause.
      if (existingItem.flaggedForReview && existingItem.status === 'at_agent') {
        const releasedItem = await db.getItem(itemId);
        if (shouldResumeFoundItemPublicationAfterAdminReview(existingItem, releasedItem)) {
          const [releasedAgent, releasedCategory] = await Promise.all([
            releasedItem.assigned_agent_id ? db.getAgent(releasedItem.assigned_agent_id) : Promise.resolve(null),
            db.getCategory(releasedItem.verified_category_id),
          ]);
          if (releasedCategory) {
            void SocialService.broadcastVerifiedItem(releasedItem, releasedAgent ?? undefined, releasedCategory)
              .catch(error => console.error('[ADMIN REVIEW] Verified item publication hand-off failed safely.', error));
          }
        }
      }

      res.json({
        success: true,
        message: canReleaseAtAgentItem
          ? 'Item manual review completed and saved.'
          : 'Review saved. The item remains held until Agent verification, verified category and locked recovery fee are complete.',
        // STAGE 3B-6D — the geography behind this save, stated rather than
        // implied. `null` when no agent was assigned by this request.
        geography: assignmentGeography,
      });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // ADMIN WITHDRAWAL — remove a found listing from public discovery without
  // deleting its report, changing physical custody, or rewriting claim/finance
  // history. The DB transaction refuses any item with claim history, an
  // unresolved dispute, a completed handover, suspected-theft flag or legal hold.
  app.post('/api/admin/items/:id/withdraw', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Access denied.' });
      const validatedReason = validateAdminAssignmentReason(req.body?.reason);
      if (!validatedReason.ok) return res.status(400).json({ error: validatedReason.error });
      const actor = req.user?.username || req.user?.userId || 'admin';
      const itemId = String(req.params.id || '').trim();
      const outcome = await db.adminWithdrawFoundItem(itemId, validatedReason.reason, actor);
      if (outcome === 'not_found') return res.status(404).json({ error: 'Found item not found.' });
      if (outcome === 'already_withdrawn') return res.status(409).json({ error: 'This found listing has already been removed.' });
      if (outcome === 'protected_status') {
        return res.status(409).json({ error: 'Claimed items, legal holds and suspected-stolen items require their protected case workflow.' });
      }
      if (outcome === 'has_claim_history') {
        return res.status(409).json({ error: 'This item has claim history. Resolve the claim case before removing its public listing.' });
      }
      if (outcome === 'has_unresolved_dispute') {
        return res.status(409).json({ error: 'This item has an unresolved ownership dispute and cannot be removed from this action.' });
      }
      const socialTakedowns = await SocialService.takedownItemPublications(itemId, validatedReason.reason, actor);
      return res.json({
        success: true,
        outcome,
        social_takedowns: socialTakedowns,
        social_takedown_warning: socialTakedowns.failed > 0 || socialTakedowns.unknown > 0
          ? 'The listing was removed from Return4me, but one or more external social posts could not be confirmed as removed. Review the Social Publishing monitor.'
          : null,
        message: 'Found listing removed from public discovery. Any accepted physical custody remains unchanged.',
      });
    } catch (error: any) {
      return sendServerError(res, error, 'ADMIN_FOUND_ITEM_WITHDRAW_ERROR');
    }
  });

  // =========================================================================
  // STAGE 3B-3 - REMOVE AN ITEM'S ASSIGNED AGENT.
  //
  // WHY A SEPARATE ENDPOINT RATHER THAN "review with no assignedAgentId". The
  // review route edits an item's details; removing a holder is a different
  // decision with a different audit line, a different history event and a
  // different notification set, and overloading one body field to mean both
  // would make "the administrator saved the form without choosing an agent"
  // indistinguishable from "the administrator removed the agent". It also lets
  // this endpoint demand a reason UNCONDITIONALLY, which is what the approved
  // product decision requires for every manual assignment change.
  //
  // ORDER OF EVERY CHECK, AND WHY IT IS THIS ORDER:
  //   1. admin gate            (403) - authorization first, always;
  //   2. item exists           (404) - before any read that assumes it does;
  //   3. reason valid          (400) - before anything is written;
  //   4. custody allows it     (409) - `at_agent` / `claimed` / anything else is
  //                                    refused, because removing a custodian
  //                                    would lose where the item physically is;
  //   5. the primitive         (409/400) - which re-checks 2-4 inside its own
  //                                    transaction and refuses to remove a NEWER
  //                                    assignment it did not read.
  // Nothing is written, audited, recorded or sent before step 5 commits.
  // =========================================================================
  app.post('/api/admin/items/:id/archive', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Administrator access required.' });
      const id = String(req.params.id || '').trim();
      const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
      if (reason.length < 5 || reason.length > 500) return res.status(400).json({ error: 'Archive reason must be between 5 and 500 characters.' });
      const actor = req.user?.username || req.user?.userId || 'admin';
      const result = await db.adminArchiveFoundItem(id, reason, actor);
      if (result === 'not_found') return res.status(404).json({ error: 'Found item not found.' });
      if (result !== 'archived') return res.status(409).json({ error: 'This found item is protected or has linked claim, dispute or custody history and cannot be archived.' });
      res.setHeader('Cache-Control', 'no-store');
      return res.json({ success: true, message: 'Found item archived from Admin operational views. Its record and history remain intact.' });
    } catch (error) {
      return sendServerError(res, error, 'ADMIN_FOUND_ITEM_ARCHIVE_ERROR');
    }
  });

  app.post('/api/admin/items/:id/restore', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Administrator access required.' });
      const id = String(req.params.id || '').trim();
      const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
      if (reason.length < 5 || reason.length > 500) return res.status(400).json({ error: 'Restore reason must be between 5 and 500 characters.' });
      const actor = req.user?.username || req.user?.userId || 'admin';
      const result = await db.adminRestoreFoundItem(id, reason, actor);
      if (result === 'not_found') return res.status(404).json({ error: 'Found item not found.' });
      if (result === 'not_archived') return res.status(409).json({ error: 'This found item is not archived.' });
      if (result !== 'restored') return res.status(409).json({ error: 'This found item is protected or has linked claim, dispute or custody history and cannot be restored.' });
      res.setHeader('Cache-Control', 'no-store');
      return res.json({ success: true, message: 'Found item restored to Admin operational views.' });
    } catch (error) {
      return sendServerError(res, error, 'ADMIN_FOUND_ITEM_RESTORE_ERROR');
    }
  });

  app.post('/api/admin/items/:id/unassign', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    const itemId = req.params.id;
    const { reason } = req.body ?? {};

    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied.' });
      }

      const existingItem = await db.getItem(itemId);
      if (!existingItem) {
        return res.status(404).json({ error: 'Item not found.' });
      }

      const validatedReason = validateAdminAssignmentReason(reason);
      if (!validatedReason.ok) {
        return res.status(400).json({ error: validatedReason.error });
      }

      const custodyRefusal = describeManualUnassignmentRefusal(existingItem.status);
      if (custodyRefusal) {
        return res.status(409).json({ error: custodyRefusal });
      }

      const adminIdentifier = req.user?.username || req.user?.userId || 'admin';

      let outcome: ItemAssignmentOutcome;
      try {
        outcome = await db.adminUnassignAgent(itemId, {
          method: 'manual_override',
          triggerSource: 'admin_manual',
          actorId: adminIdentifier,
          actorRole: 'admin',
          reason: validatedReason.reason,
        }, existingItem.assigned_agent_id ?? null);
      } catch (error) {
        if (error instanceof ItemAssignmentRefusedError) {
          if (error.code === 'item_not_found') {
            return res.status(404).json({ error: 'Item not found.' });
          }
          if (error.code === 'custody_blocked') {
            return res.status(409).json({ error: ITEM_CUSTODY_CONFLICT_MESSAGE });
          }
          if (error.code === 'holder_changed') {
            return res.status(409).json({ error: ITEM_HOLDER_CHANGED_MESSAGE });
          }
          if (error.code === 'no_current_holder') {
            return res.status(409).json({ error: ITEM_NO_CURRENT_HOLDER_MESSAGE });
          }
          return res.status(400).json({ error: ITEM_ASSIGNMENT_REFUSED_MESSAGE });
        }
        throw error;
      }

      // The removal has COMMITTED. Everything below is best-effort and can never
      // turn it into a failure: `notifyAgentUnassignedFromItem` never throws.
      const [previousAgent, updatedItem] = await Promise.all([
        outcome.previousAgentId ? db.getAgent(outcome.previousAgentId) : Promise.resolve(null),
        db.getItem(itemId),
      ]);
      if (previousAgent && updatedItem) {
        await notifyAgentUnassignedFromItem({
          item: updatedItem,
          previousAgent,
          assignmentEventId: outcome.eventId,
        });
      }

      res.json({
        success: true,
        message: 'The assigned agent was removed and the item is back in the assignment queue.',
      });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // Admin manual settlement release ("Release Now"): bypasses the dispute
  // window's settle_at check but still requires the claim to genuinely be
  // in 'pending_settlement' â€” it can never release a claim that's disputed,
  // already released, or never reached handover. Every use is audit-logged
  // with the acting admin's identity (see attemptSettlementRelease/
  // executeClaimSettlement), matching the doc's requirement that every
  // admin override be individually accountable.
  // Social media emergency stop (doc Â§86/87 "fail-safe: if uncertain, do not
  // publish"). Pausing takes effect immediately for every future post â€” it
  // does not retract anything already published.
  app.post('/api/admin/settings/social-publishing-pause', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Administrator access required.' });
      }
      const { paused } = req.body;
      if (typeof paused !== 'boolean') {
        return res.status(400).json({ error: '"paused" lazima iwe true au false.' });
      }
      const adminIdentifier = req.user?.username || req.user?.userId || 'admin';
      await db.setSetting('social_publishing_paused', paused ? 'true' : 'false', adminIdentifier);
      res.json({ success: true, message: paused ? 'Social media publishing paused platform-wide.' : 'Social media publishing resumed.' });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // P0: admin manual retry for social publications that the automatic
  // sweep (socialRetrySweep) deliberately never touches â€” 'unknown'
  // outcomes (might already have succeeded; auto-retry risks a duplicate)
  // and 'permanent_failure' outcomes (won't fix themselves; an admin has
  // presumably just fixed whatever caused it, e.g. rotated credentials).
  // Resets the row to 'retryable_failure' with an immediate next_attempt_at,
  // then retries it directly (found_notice only â€” see the SCOPE NOTE on
  // SocialService.retryFoundNoticePost for reunited_notice's limitation).

  // ---------------------------------------------------------------------------
  // N9 â€” NOTIFICATION FAILURE OPERATOR SURFACE.
  //
  // Before N9 a failed notification was recorded and then invisible: six of the
  // seven transactional emails are fire-and-forget, so a failure produced no
  // console line, no alert and no way to find it again. These endpoints are the
  // minimum that makes the durable failure record actually usable.
  //
  // WHAT IS DELIBERATELY NOT HERE
  //   No recipient, no body, no subject, no OTP, no pickup code, no token. The
  //   list returns only columns that already exist and are already safe: the
  //   MASKED recipient reference, an opaque business id, and the sanitized error.
  //   There is no endpoint that can re-send a secret-bearing notification.
  //
  // AUTH uses the existing admin boundary (authenticateJWT +
  // requireCurrentAdminSession) â€” no new mechanism, and never exposed to
  // customers, agents, finders or unauthenticated callers.
  // ---------------------------------------------------------------------------

  // Notification failures an operator may want to look at. 'failed' is included
  // because those are pre-N9 rows, and an operator needs to SEE them even
  // though N9 will never retry them.
  const NOTIFICATION_OPERATOR_STATUSES = [
    'retryable_failure', 'permanent_failure', 'unknown', 'failed',
  ];

  app.get('/api/admin/notifications', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      // REQUIRED inline. requireCurrentAdminSession verifies that an admin
      // session has not been revoked, but it deliberately does NOT check the
      // role â€” it explicitly leaves that to each route. Without this line an
      // `admin_pending_2fa` token, or any other authenticated role, could read
      // the notification failure log. This is the same check every other
      // /api/admin route in this file performs.
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied.' });
      }
      const statusFilter = String(req.query?.status || '').trim();
      const eventTypeFilter = String(req.query?.eventType || '').trim();
      const channelFilter = String(req.query?.channel || '').trim();

      const statuses = statusFilter ? [statusFilter] : NOTIFICATION_OPERATOR_STATUSES;
      for (const status of statuses) {
        if (!NOTIFICATION_OPERATOR_STATUSES.includes(status)) {
          return res.status(400).json({ error: 'Unknown notification status filter.' });
        }
      }
      if (channelFilter && channelFilter !== 'sms' && channelFilter !== 'email') {
        return res.status(400).json({ error: 'Unknown notification channel filter.' });
      }

      const rows = await db.listNotificationEventsByStatus({
        statuses,
        eventType: eventTypeFilter || null,
        channel: channelFilter || null,
        limit: 200,
      });

      // Each row is annotated with whether N9 may retry it, so an operator can
      // tell "press retry" from "this needs a human decision" without guessing.
      return res.json({
        notifications: rows.map((row: any) => ({
          id: row.id,
          eventType: row.event_type,
          channel: row.channel,
          provider: row.provider,
          status: row.status,
          recipientReference: row.recipient_reference,
          lastError: row.last_error,
          attemptCount: row.attempt_count,
          retryAttemptCount: row.retry_attempt_count,
          businessReference: row.business_reference,
          retryClass: row.retry_class,
          retryable: isRetryableEventType(row.event_type),
          createdAt: row.created_at,
          updatedAt: row.updated_at,
          sentAt: row.sent_at,
          nextAttemptAt: row.next_attempt_at,
        })),
        retryableEventTypes: RETRYABLE_EVENT_TYPES,
      });
    } catch (e) {
      console.error('[ADMIN NOTIFICATION LIST ERROR]', e);
      return sendServerError(res, e, 'ADMIN_NOTIFICATION_LIST_ERROR');
    }
  });

  app.post('/api/admin/notifications/:id/retry', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      // REQUIRED inline â€” see the note on the list route above.
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied.' });
      }
      const id = String(req.params?.id || '').trim();
      if (!id) return res.status(400).json({ error: 'Notification id is required.' });

      // The refusal is SERVER-SIDE and happens before anything else, so a
      // hand-crafted request cannot make the server retry a secret-bearing
      // notification or mint a new OTP/pickup code.
      const existing = await db.getNotificationEventById(id);
      if (!existing) return res.status(404).json({ error: 'Notification not found.' });

      if (!isRetryableEventType(existing.event_type)) {
        return res.status(409).json({
          error: 'This notification cannot be retried.',
          // 'unknown'/'permanent_failure' need a human decision, not a resend.
          reviewRequired: true,
        });
      }
      if (existing.status !== 'retryable_failure') {
        return res.status(409).json({
          error: `Only a retryable_failure can be retried; this one is '${existing.status}'.`,
          reviewRequired: existing.status === 'unknown' || existing.status === 'permanent_failure',
        });
      }

      const result = await retryNotificationEvent(id);
      return res.json({
        retried: result.ok,
        outcome: result.outcome,
        detail: result.detail ?? null,
      });
    } catch (e) {
      console.error('[ADMIN NOTIFICATION RETRY ERROR]', e);
      return sendServerError(res, e, 'ADMIN_NOTIFICATION_RETRY_ERROR');
    }
  });

  app.get('/api/admin/social-publications', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Administrator access required.' });
      }
      const q = (req.query ?? {}) as Record<string, unknown>;
      const boundedInteger = (raw: unknown, fallback: number, maximum: number): number | null => {
        if (raw === undefined) return fallback;
        if (typeof raw !== 'string' || ! /^[0-9]+$/.test(raw)) return null;
        const value = Number(raw);
        return Number.isSafeInteger(value) && value >= 0 && value <= maximum ? value : null;
      };
      const limit = boundedInteger(q.limit, 50, 100);
      const offset = boundedInteger(q.offset, 0, 1000000);
      if (limit === null || limit < 1 || offset === null) {
        return res.status(400).json({ error: 'Invalid social publication page. Limit must be 1–100 and offset must be non-negative.' });
      }
      const single = (value: unknown): string | null | false => {
        if (value === undefined) return null;
        if (typeof value !== 'string') return false;
        return value;
      };
      const rawSearch = single(q.search);
      const rawPlatform = single(q.platform);
      const rawStatus = single(q.status);
      if (rawSearch === false || rawPlatform === false || rawStatus === false) {
        return res.status(400).json({ error: 'Social publication filters must be single text values.' });
      }
      const search = rawSearch?.trim() || '';
      if (search.length > 80 || search.includes('%') || search.includes('_') || search.split('').some(character => {
        const code = character.charCodeAt(0);
        return code <= 0x1f || code === 0x7f;
      })) {
        return res.status(400).json({ error: 'Item reference search must be 80 characters or fewer and contain ordinary text only.' });
      }
      const platform = rawPlatform?.trim() || '';
      if (platform && !['facebook', 'telegram', 'twitter'].includes(platform)) {
        return res.status(400).json({ error: 'Unsupported social platform filter.' });
      }
      const status = rawStatus?.trim() || '';
      const allowedStatuses = [
        'awaiting_admin_approval', 'approved', 'published', 'edited', 'taken_down',
        'edit_unknown', 'takedown_unknown', 'retryable_failure', 'permanent_failure',
        'unknown', 'rejected_by_admin', 'retrying', 'failed',
      ];
      if (status && !allowedStatuses.includes(status)) {
        return res.status(400).json({ error: 'Unsupported social publication status filter.' });
      }
      const result = await db.getRecentSocialPublications({
        limit,
        offset,
        search,
        platform: platform || null,
        status: status || null,
      });
      res.setHeader('Cache-Control', 'no-store');
      return res.json({
        publications: result.publications,
        pagination: { limit, offset, hasMore: result.hasMore },
      });
    } catch (error) {
      return sendServerError(res, error, 'ADMIN_SOCIAL_PUBLICATIONS_READ_ERROR');
    }
  });

  app.get('/api/admin/social/:id/preview', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Administrator access required.' });
      const publication = await db.getSocialPublicationForPreview(String(req.params.id || ''));
      if (!publication) return res.status(404).json({ error: 'Social publication record not found.' });
      const generatedPreview = await SocialService.getPublicationPreview(
        publication.item_id,
        publication.platform,
        publication.publication_type,
      );
      if (!generatedPreview) return res.status(409).json({ error: 'A privacy-safe preview is not available for this publication.' });
      const isLiveOrClosed = ['published', 'edited', 'taken_down', 'edit_unknown', 'takedown_unknown'].includes(publication.status);
      const preview = isLiveOrClosed && publication.preview_text
        ? { ...generatedPreview, text: publication.preview_text, hash: publication.preview_hash || generatedPreview.hash }
        : generatedPreview;
      if (!isLiveOrClosed) {
        const saved = await db.saveSocialPublicationPreview(publication.id, {
          text: preview.text,
          hash: preview.hash,
          sensitive: preview.sensitive,
          imageMode: preview.imageMode,
          photoHash: preview.photoHash,
        });
        if (!saved) return res.status(409).json({ error: 'This publication is no longer awaiting Admin approval.' });
      }
      res.setHeader('Cache-Control', 'no-store');
      return res.json({
        preview: {
          platform: publication.platform,
          publication_type: publication.publication_type,
          status: publication.status,
          text: preview.text,
          sensitive: preview.sensitive,
          image_mode: preview.imageMode,
          image_proxy_url: preview.imageUrl ? `/api/admin/social/${encodeURIComponent(publication.id)}/image` : null,
          template_data: preview.template,
          preview_hash: preview.hash,
        },
      });
    } catch (error) {
      return sendServerError(res, error, 'ADMIN_SOCIAL_PUBLICATION_PREVIEW_ERROR');
    }
  });

  app.get('/api/admin/social/:id/image', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Administrator access required.' });
      const publication = await db.getSocialPublicationForPreview(String(req.params.id || ''));
      if (!publication) return res.status(404).json({ error: 'Social publication not found.' });
      const preview = await SocialService.getPublicationPreview(publication.item_id, publication.platform, publication.publication_type);
      if (!preview?.imageUrl) return res.status(404).json({ error: 'No privacy-safe item image is available for this post.' });
      const upstream = await fetch(preview.imageUrl);
      if (!upstream.ok) return res.status(502).json({ error: 'The approved item preview could not be loaded.' });
      const contentType = (upstream.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(contentType)) {
        return res.status(415).json({ error: 'The stored item preview has an unsupported image type.' });
      }
      const bytes = Buffer.from(await upstream.arrayBuffer());
      if (!bytes.length || bytes.length > 8 * 1024 * 1024) return res.status(413).json({ error: 'The stored item preview is too large to render.' });
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Length', String(bytes.length));
      res.setHeader('Content-Disposition', 'inline');
      res.setHeader('Cache-Control', 'private, no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.status(200).send(bytes);
    } catch (error) {
      return sendServerError(res, error, 'ADMIN_SOCIAL_PREVIEW_IMAGE_ERROR');
    }
  });

  app.post('/api/admin/social/:id/approve', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Administrator access required.' });
      const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
      if (reason.length < 5 || reason.length > 500) {
        return res.status(400).json({ error: 'Approval reason must be between 5 and 500 characters.' });
      }
      if (await SocialService._isPublishingPaused()) {
        return res.status(409).json({ error: 'Social publishing is paused. The approval has not been recorded; resume publishing before approving this post.' });
      }
      const publication = await db.getSocialPublicationForPreview(String(req.params.id || ''));
      if (!publication) return res.status(404).json({ error: 'Social publication not found.' });
      if (publication.platform !== 'facebook') {
        return res.status(400).json({ error: 'Only Facebook publication is enabled in this phase.' });
      }
      const previewHash = typeof req.body?.preview_hash === 'string' ? req.body.preview_hash.trim() : '';
      if (!/^[a-f0-9]{64}$/.test(previewHash)) {
        return res.status(400).json({ error: 'Load the current Facebook preview before approving this post.' });
      }
      // Approval is based on the exact text preview. The verified item photo,
      // or its protected blurred/placeholder variant, remains selected by the
      // existing publication media policy in SocialService; no generated
      // branded graphic is required or uploaded.
      const actor = req.user?.username || req.user?.userId || 'admin';
      const approved = await db.approveSocialPublicationForSend(String(req.params.id || ''), actor, reason, previewHash, '');
      if (!approved) {
        return res.status(409).json({ error: 'This publication is no longer awaiting approval, or another administrator has already acted on it.' });
      }
      if (!['found_notice', 'reunited_notice'].includes(approved.publication_type) ||
          approved.platform !== 'facebook') {
        await db.recordSocialPublicationResult(approved.item_id, approved.platform, approved.publication_type, {
          status: 'permanent_failure',
          lastError: 'Only Facebook publication is enabled in this phase.',
        });
        return res.status(400).json({ error: 'This publication type or platform is not supported.' });
      }
      const outcome = await SocialService.retryPublication(approved.item_id, approved.platform, approved.publication_type, {
        text: approved.preview_text,
        sensitive: approved.preview_sensitive,
        imageMode: approved.preview_image_mode as 'sensitive_blurred_preview' | 'sensitive_placeholder' | 'verified_item_photo' | 'none',
        photoHash: approved.preview_photo_hash,
        graphicPhotoUrl: approved.graphic_photo_url,
      });
      await db.logAudit(actor, 'SOCIAL_PUBLICATION_APPROVED', `Approved ${approved.platform} ${approved.publication_type} for item ${approved.item_id}. Reason: ${reason}. Provider outcome: ${outcome}.`);
      res.setHeader('Cache-Control', 'no-store');
      return res.json({ success: true, outcome });
    } catch (error) {
      return sendServerError(res, error, 'ADMIN_SOCIAL_PUBLICATION_APPROVAL_ERROR');
    }
  });

  app.post('/api/admin/social/:id/reject', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Administrator access required.' });
      const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
      if (reason.length < 5 || reason.length > 500) {
        return res.status(400).json({ error: 'Rejection reason must be between 5 and 500 characters.' });
      }
      const actor = req.user?.username || req.user?.userId || 'admin';
      const rejected = await db.rejectSocialPublication(String(req.params.id || ''), actor, reason);
      if (!rejected) {
        return res.status(409).json({ error: 'This publication is no longer awaiting approval, or another administrator has already acted on it.' });
      }
      await db.logAudit(actor, 'SOCIAL_PUBLICATION_REJECTED', `Rejected ${String(req.params.id || '')}. Reason: ${reason}.`);
      res.setHeader('Cache-Control', 'no-store');
      return res.json({ success: true, status: 'rejected_by_admin' });
    } catch (error) {
      return sendServerError(res, error, 'ADMIN_SOCIAL_PUBLICATION_REJECTION_ERROR');
    }
  });

  app.post('/api/admin/social/:id/edit', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Administrator access required.' });
      const id = String(req.params.id || '');
      const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
      const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      if (reason.length < 5 || reason.length > 500) return res.status(400).json({ error: 'Edit reason must be between 5 and 500 characters.' });
      if (!text || text.length > 6000) return res.status(400).json({ error: 'Edited post text must contain 1–6,000 characters.' });
      const publication = await db.getSocialPublicationForPreview(id);
      if (!publication || !['published', 'edited'].includes(publication.status) || !publication.provider_post_id) {
        return res.status(409).json({ error: 'Only a confirmed published post with a provider record can be edited.' });
      }
      if (publication.platform === 'twitter') {
        return res.status(409).json({ error: 'X does not support in-place post editing. Take down the existing post and create a revised post for fresh Admin approval.' });
      }
      if (!['facebook', 'telegram'].includes(publication.platform)) return res.status(400).json({ error: 'Unsupported social platform.' });
      if (publication.platform === 'telegram' && text.length > 1024) {
        return res.status(400).json({ error: 'Telegram photo captions are limited to 1,024 characters. Shorten the post before saving.' });
      }
      const outcome = await SocialService.editPublishedPost(publication.platform, publication.provider_post_id, text);
      if (outcome === 'unknown') {
        await db.recordSocialPublicationEdit(id, text, crypto.createHash('sha256').update(text).digest('hex'), 'edit_unknown');
        await db.logAudit(req.user?.username || req.user?.userId || 'admin', 'SOCIAL_PUBLICATION_EDIT_UNKNOWN', `Edit outcome could not be confirmed for ${publication.platform} publication ${id}. Reason: ${reason}.`);
        return res.status(202).json({ success: false, status: 'edit_unknown', error: 'The provider response could not be confirmed. Reconcile the live post before making another change.' });
      }
      if (outcome !== 'success') return res.status(502).json({ error: 'The social platform rejected the edit. The existing post was not marked as edited.' });
      const saved = await db.recordSocialPublicationEdit(id, text, crypto.createHash('sha256').update(text).digest('hex'), 'edited');
      if (!saved) return res.status(409).json({ error: 'The provider accepted the edit, but the publication record changed concurrently. Reconcile the live post and Admin audit log.' });
      const actor = req.user?.username || req.user?.userId || 'admin';
      await db.logAudit(actor, 'SOCIAL_PUBLICATION_EDITED', `Edited live ${publication.platform} publication ${id}. Reason: ${reason}.`);
      res.setHeader('Cache-Control', 'no-store');
      return res.json({ success: true, status: 'edited' });
    } catch (error) {
      return sendServerError(res, error, 'ADMIN_SOCIAL_PUBLICATION_EDIT_ERROR');
    }
  });

  app.post('/api/admin/social/:id/takedown', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Administrator access required.' });
      const id = String(req.params.id || '');
      const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
      if (reason.length < 5 || reason.length > 500) return res.status(400).json({ error: 'Takedown reason must be between 5 and 500 characters.' });
      if (req.body?.confirm !== true) return res.status(400).json({ error: 'Explicit takedown confirmation is required.' });
      const publication = await db.getSocialPublicationForPreview(id);
      if (!publication || !['published', 'edited'].includes(publication.status) || !publication.provider_post_id) {
        return res.status(409).json({ error: 'Only a confirmed published post with a provider record can be taken down.' });
      }
      const outcome = await SocialService.takedownPublishedPost(publication.platform, publication.provider_post_id);
      if (outcome === 'unknown') {
        await db.recordSocialPublicationTakedown(id, 'takedown_unknown');
        await db.logAudit(req.user?.username || req.user?.userId || 'admin', 'SOCIAL_PUBLICATION_TAKEDOWN_UNKNOWN', `Takedown outcome could not be confirmed for ${publication.platform} publication ${id}. Reason: ${reason}.`);
        return res.status(202).json({ success: false, status: 'takedown_unknown', error: 'The provider response could not be confirmed. Check the platform before retrying or taking further action.' });
      }
      if (outcome !== 'success') return res.status(502).json({ error: 'The social platform did not confirm removal. The publication remains recorded as published.' });
      const saved = await db.recordSocialPublicationTakedown(id, 'taken_down');
      if (!saved) return res.status(409).json({ error: 'The provider removed the post, but the publication record changed concurrently. Reconcile the platform and Admin audit log.' });
      const actor = req.user?.username || req.user?.userId || 'admin';
      await db.logAudit(actor, 'SOCIAL_PUBLICATION_TAKEN_DOWN', `Removed live ${publication.platform} publication ${id}. Reason: ${reason}.`);
      res.setHeader('Cache-Control', 'no-store');
      return res.json({ success: true, status: 'taken_down' });
    } catch (error) {
      return sendServerError(res, error, 'ADMIN_SOCIAL_PUBLICATION_TAKEDOWN_ERROR');
    }
  });

  // MANUAL RECONCILIATION — records what an Admin has independently verified
  // on the external platform. This route deliberately makes NO provider call.
  app.post('/api/admin/social/:id/reconcile', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Administrator access required.' });
      const id = String(req.params.id || '').trim();
      const outcome = typeof req.body?.outcome === 'string' ? req.body.outcome : '';
      const verificationBasis = typeof req.body?.verification_basis === 'string' ? req.body.verification_basis.trim() : '';
      const liveText = typeof req.body?.live_text === 'string' ? req.body.live_text.trim() : null;
      const allowed = ['edit_applied', 'edit_not_applied', 'takedown_removed', 'takedown_still_live'];
      if (!allowed.includes(outcome)) return res.status(400).json({ error: 'Choose a valid reconciliation outcome.' });
      if (verificationBasis.length < 5 || verificationBasis.length > 500) {
        return res.status(400).json({ error: 'External verification basis must be between 5 and 500 characters.' });
      }
      if ((outcome === 'edit_applied' || outcome === 'edit_not_applied') &&
        (!liveText || liveText.length > 6000)) {
        return res.status(400).json({ error: 'Enter the exact live post text you verified (1–6,000 characters).' });
      }
      if (liveText !== null && (!liveText || liveText.length > 6000)) {
        return res.status(400).json({ error: 'Verified live post text must contain 1–6,000 characters.' });
      }
      const liveTextHash = liveText !== null
        ? crypto.createHash('sha256').update(liveText).digest('hex')
        : null;
      const actor = req.user?.username || req.user?.userId || 'admin';
      const result = await db.reconcileSocialPublication(id, outcome as any, liveText, liveTextHash, verificationBasis, actor);
      if (result === 'not_found') return res.status(404).json({ error: 'Social publication not found.' });
      if (result === 'wrong_state') return res.status(409).json({ error: 'This publication is no longer in the uncertain state for that reconciliation outcome. Refresh the monitor.' });
      res.setHeader('Cache-Control', 'no-store');
      return res.json({ success: true, status: 'reconciled', outcome });
    } catch (error) {
      return sendServerError(res, error, 'ADMIN_SOCIAL_PUBLICATION_RECONCILIATION_ERROR');
    }
  });

  app.post('/api/admin/social/:id/retry', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Administrator access required.' });
      }
      const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
      const previewHash = typeof req.body?.preview_hash === 'string' ? req.body.preview_hash.trim() : '';
      if (reason.length < 5 || reason.length > 500) {
        return res.status(400).json({ error: 'Retry reason must be between 5 and 500 characters.' });
      }
      if (!/^[a-f0-9]{64}$/.test(previewHash)) {
        return res.status(400).json({ error: 'Load the current platform preview before retrying this post.' });
      }
      // Do not reset a publication row while the emergency pause is active.
      if (await SocialService._isPublishingPaused()) {
        return res.status(409).json({ error: 'Social publishing is paused. Resume publishing before requesting a retry.' });
      }
      const publicationId = req.params.id;
      const reset = await db.resetSocialPublicationForManualRetry(publicationId, previewHash, ['found_notice', 'reunited_notice'], ['facebook']);
      if (!reset) {
        return res.status(409).json({ error: 'The publication is no longer eligible for retry or its preview has changed. Refresh the preview and reconcile the provider outcome before retrying.' });
      }
      if (reset.publication_type !== 'found_notice' && reset.publication_type !== 'reunited_notice') {
        return res.status(400).json({
          error: `Manual retry is not supported for publication_type '${reset.publication_type}'.`
        });
      }
      if (reset.platform !== 'facebook') {
        return res.status(400).json({ error: 'Only Facebook publication is enabled in this phase.' });
      }
      const outcome = await SocialService.retryPublication(reset.item_id, reset.platform, reset.publication_type, {
        text: reset.preview_text,
        sensitive: reset.preview_sensitive,
        imageMode: reset.preview_image_mode as 'sensitive_blurred_preview' | 'sensitive_placeholder' | 'verified_item_photo' | 'none',
        photoHash: reset.preview_photo_hash,
        graphicPhotoUrl: reset.graphic_photo_url,
      });
      const adminIdentifier = req.user?.username || req.user?.userId || 'admin';
      await db.logAudit(adminIdentifier, 'SOCIAL_PUBLICATION_MANUAL_RETRY', `Manually retried ${reset.platform} ${reset.publication_type} for item ${reset.item_id}. Reason: ${reason}. Outcome: ${outcome}.`);
      res.json({ success: true, outcome });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // EMERGENCY CONTROLS: generalizes the pattern above to the other five
  // scopes an admin needs to be able to freeze independently â€” see the
  // PAUSABLE_SCOPES comment. Kept as a separate route (rather than folding
  // 'social_publishing' in here and deleting the dedicated route above) so
  // nothing about the existing, already-wired-up social-pause admin UI
  // needs to change; both ultimately write the same underlying setting via
  // the same audited setSetting() call.
  app.post('/api/admin/settings/pause', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Administrator access required.' });
      }
      const { scope, paused } = req.body;
      if (typeof paused !== 'boolean') {
        return res.status(400).json({ error: '"paused" lazima iwe true au false.' });
      }
      if (typeof scope !== 'string' || !(PAUSABLE_SCOPES as readonly string[]).includes(scope)) {
        return res.status(400).json({ error: `"scope" must be one of: ${PAUSABLE_SCOPES.join(', ')}.` });
      }
      const adminIdentifier = req.user?.username || req.user?.userId || 'admin';
      await db.setSetting(pauseSettingKey(scope as PausableScope), paused ? 'true' : 'false', adminIdentifier);
      res.json({ success: true, scope, paused, message: `${scope} is now ${paused ? 'PAUSED' : 'resumed'} platform-wide.` });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // Lets any client (admin dashboard, or defensively the public frontend)
  // read current pause state for all six scopes in one call, rather than
  // guessing from a 403 on some unrelated action.
  app.get('/api/admin/settings/pause-status', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Administrator access required.' });
      }
      const statuses = await Promise.all(
        PAUSABLE_SCOPES.map(async scope => [scope, await isPlatformOperationPaused(pauseSettingKey(scope))] as const)
      );
      res.json({ success: true, statuses: Object.fromEntries(statuses) });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // D-2B-B-E — LEGACY COMPATIBILITY, NOT AN OVERRIDE.
  //
  // This route used to call attemptSettlementRelease(claimId, /*force*/ true),
  // a documented admin override that skipped the settle_at deadline. That made
  // it a second payout entry point that contradicted the product rule "no new
  // payout may be submitted without durable administrator approval" — and, for
  // a claim with no settle_at at all, it released money with no review window
  // whatsoever.
  //
  // It can no longer bypass anything. The `force` parameter no longer exists in
  // the data layer, so this route follows exactly the same path as the
  // supported workflow:
  //   * a durable settlement_approved_at is required (recorded through
  //     POST /api/admin/claims/:id/settlement/approve);
  //   * the settle_at review window must have elapsed;
  //   * the claim must still be 'pending_settlement';
  //   * payout pause, item legal-hold/suspected-stolen and every per-row payout
  //     outcome guard are enforced downstream by executeClaimSettlement() on
  //     freshly re-read state.
  // A caller that has not recorded an approval therefore gets a clear,
  // non-success response pointing at the supported workflow instead of a
  // payout.
  app.post('/api/admin/claims/:id/release-settlement', authenticateJWT, requireCurrentAdminSession, requireAdminPermission(ADMIN_PERMISSIONS.CLAIMS_SETTLEMENT_INITIATE), adminSettlementPayoutLimiter, async (req, res) => {
    const claimId = req.params.id;
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Administrator access required.' });
      }
      // BATCH 1 (D) — THIS ROUTE CAN MOVE REAL MONEY, SO IT RE-AUTHENTICATES TOO.
      //
      // It has no UI call site any more, but it is still reachable over HTTP and
      // still delegates to the same release CAS + executor. Leaving it
      // passwordless would leave a stolen admin session a working payout button
      // that makes the re-authentication on the other two routes decorative. This
      // is a deliberate breaking change for a compatibility endpoint: the
      // password is now required, and the docs record the transition.
      const reauthenticated = await checkAdminPayoutReauthentication(req, (req.body ?? {}).password);
      if (reauthenticated) {
        return res.status(reauthenticated.status).json(reauthenticated.body);
      }
      const adminIdentifier = req.user?.username || req.user?.userId || 'admin';
      const won = await db.attemptSettlementRelease(claimId);
      if (!won) {
        return res.status(409).json({
          error: 'This claim cannot be released: settlement requires a durable administrator approval and an elapsed settle_at review window. Record the approval first, then initiate the payout.',
          ...settlementRefusalBody('release_lock_lost'),
          next: {
            approve: `/api/admin/claims/${claimId}/settlement/approve`,
            initiate: `/api/admin/claims/${claimId}/settlement/initiate`,
          },
        });
      }
      await db.logAudit(adminIdentifier, 'ADMIN_RELEASE_SETTLEMENT', `Admin ${adminIdentifier} won the settlement release lock for claim ${claimId} through the legacy release route (durable approval on file; settle_at deadline enforced - nothing is force-released). No provider request has been made at this point.`);
      const result = await executeClaimSettlement(claimId, adminIdentifier);
      if (!result.success) {
        return res.status(500).json({
          error: result.message,
          code: 'payout_not_confirmed',
            ...settlementRefusalBody(result.reason_code ?? 'internal_error'),
          recoverable: true,
          next: { initiate: `/api/admin/claims/${claimId}/settlement/initiate` },
        });
      }
      res.json({ success: true, message: result.message, payout: 'submitted' });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // -------------------------------------------------------------------------
  // D-2B-B - MANUAL SETTLEMENT: DURABLE APPROVAL, THEN A SEPARATE INITIATION.
  //
  // These two mutations live HERE, beside release-settlement, NOT in the
  // deliberately read-only routes/adminClaims.ts: that module's architecture
  // test fails if any app.post/put/patch/delete route appears in it, and its
  // two GET routes are the only endpoints it may ever own. They are also here
  // because the payout executor, executeClaimSettlement(), is defined in this
  // module - importing it into a route module would be a circular dependency.
  //
  // The two actions are deliberately SEPARATE:
  //   * approve  - records the human sign-off only. It never changes claim
  //                status and never touches the provider.
  //   * initiate - moves money, and only for a claim that already carries the
  //                durable approval and whose settle_at deadline has elapsed.
  // Both are permissioned (claims.settlement_approve / claims.settlement_initiate)
  // on top of authenticateJWT + requireCurrentAdminSession + role==='admin'.
  // -------------------------------------------------------------------------
  app.post('/api/admin/claims/:id/settlement/approve', authenticateJWT, requireCurrentAdminSession, requireAdminPermission(ADMIN_PERMISSIONS.CLAIMS_SETTLEMENT_APPROVE), async (req, res) => {
      const claimId = req.params.id;
      try {
        if (req.user?.role !== 'admin') {
          return res.status(403).json({ error: 'Administrator access required.' });
        }
        if (!claimId) {
          return res.status(400).json({ error: 'Claim ID is required.' });
        }
        const { reason } = req.body ?? {};
        if (typeof reason !== 'string' || !reason.trim()) {
          return res.status(400).json({ error: 'A reason is required to record the approval.' });
        }
        const adminIdentifier = req.user?.username || req.user?.userId || 'admin';
        // D-2B-B-E — the durable, CAS-guarded write records the approval AND its
        // CLAIM_SETTLEMENT_APPROVED audit row (carrying this reason) in ONE
        // transaction, and reports ok:true ONLY when the database genuinely
        // updated a row. This route therefore writes no audit row of its own: a
        // success audit record can exist only for an approval that was actually
        // persisted, never for a zero-row update that changed nothing.
        const result = await db.approveSettlement(claimId, adminIdentifier, reason.trim());
        if (!result.ok) {
          // Each cause is reported as what it actually is - no invented status.
          if (result.code === 'claim_not_found') {
            return res.status(404).json({ error: 'Claim not found.' });
          }
          if (result.code === 'reason_required') {
            return res.status(400).json({ error: 'A reason is required to record the approval.' });
          }
          if (result.code === 'already_approved') {
            return res.status(409).json({
              error: 'This claim has already been approved for settlement.',
              approved_by: result.claim?.settlement_approved_by ?? null,
              approved_at: result.claim?.settlement_approved_at ?? null,
            });
          }
          if (result.code === 'not_pending_settlement') {
            return res.status(409).json({
              error: `Claim is not eligible for settlement review: currently in status '${result.claim?.status ?? 'unknown'}'.`,
            });
          }
          if (result.code === 'outside_review_window') {
            return res.status(409).json({
              error: 'Claim is not eligible for settlement review: its settle_at review window has not elapsed yet.',
            });
          }
          if (result.code === 'no_review_window') {
            return res.status(409).json({
              error: 'Claim is not eligible for settlement review: its settle_at review window was never set, so there is nothing to review.',
            });
          }
          if (result.code === 'payout_ledger_unreadable') {
            return res.status(409).json({
              error:
                'The payout rows for this claim could not be read unambiguously (missing, duplicated or unreadable amounts), so no approval was recorded. ' +
                'An approval that cannot describe the amount and rows it authorizes is not recorded; the claim needs a data review first.',
              code: result.code,
            });
          }
          return res.status(500).json({ error: 'Could not record the settlement approval.' });
        }
        res.json({
          success: true,
          approved_by: result.claim?.settlement_approved_by ?? null,
          approved_at: result.claim?.settlement_approved_at ?? null,
          message: 'Settlement approval recorded.',
        });
      } catch (e: any) {
        sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
      }
    }
  );

  // Initiate the actual payout for a claim that already carries the durable
  // approval and whose settle_at deadline has elapsed.
  //
  // D-2B-B-E: eligibility is decided by the DATABASE, not by this route.
  // db.attemptSettlementRelease() is one conditional UPDATE requiring
  // status='pending_settlement' AND a non-NULL settlement_approved_at AND an
  // elapsed settle_at, and there is no longer any flag that can waive any of
  // them. If the claim cannot win that compare-and-swap, nothing is sent to the
  // provider. On success the claim moves to 'released' and the ledger rows are
  // completed; on failure the lock is reverted and the claim returns to
  // 'pending_settlement'.
  // -------------------------------------------------------------------------
  // PHASE 3 — READ-ONLY SETTLEMENT READINESS
  //
  // The Pending Settlement checklist. It uses ONLY existing database state plus
  // pure policy functions: no provider request, no wallet balance, no write.
  // The initiation route remains the authority and re-decides every condition.
  // -------------------------------------------------------------------------
  app.get(
    '/api/admin/claims/:id/settlement-readiness',
    authenticateJWT,
    requireCurrentAdminSession,
    requireAdminPermission(ADMIN_PERMISSIONS.CLAIMS_DETAIL),
    async (req, res) => {
      // The audit invariant every /api/admin route carries IN ADDITION to the
      // named permission: authenticateJWT proves signature/expiry, not role, and
      // a pending-2FA token must never reach this read either.
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied.' });
      }
      const claimId = req.params.id;
      try {
        const claim = await db.getClaim(claimId);
        if (!claim) {
          return res.status(404).json({
            error: 'No such claim.',
            ...settlementRefusalBody('claim_not_found'),
          });
        }
        const item = await db.getItem(claim.item_id);
        const agent = item?.assigned_agent_id ? await db.getAgent(item.assigned_agent_id) : null;
        const category = item?.category_id ? await db.getCategory(item.category_id) : null;
        const ledgerRows = await db.getLedgerEntriesForClaim(claimId);
        const payoutsPaused = await isPlatformOperationPaused(pauseSettingKey('payouts'));
        const routing = resolveConfiguredPayoutWalletRouting();
        const readiness = evaluateSettlementReadiness({
          claim,
          item: item ?? null,
          agent: agent ?? null,
          category: category ?? null,
          ledgerRows,
          payoutsPaused,
          simulation: {
            required: isPayoutSimulationRequired(),
            permitted: isPaymentSimulationEnvironment(process.env.NODE_ENV),
          },
          wallet: {
            disbursementConfigured:
              process.env.NODE_ENV !== 'production' || isDisbursementWalletConfigured(),
            routingOk: routing.ok,
            routingCode: routing.code,
          },
          now: new Date(),
        });

        return res.json({
          claim_id: claimId,
          ready: readiness.ready,
          blockers: readiness.blockers,
          conditions: readiness.conditions,
          checked_at: new Date().toISOString(),
          read_only: true,
          provider_calls: 0,
          wallet_balance_reads: 0,
        });
      } catch (e: any) {
        return sendServerError(res, e, 'ADMIN_CLAIM_SETTLEMENT_READINESS');
      }
    },
  );

  app.post('/api/admin/claims/:id/settlement/initiate', authenticateJWT, requireCurrentAdminSession, requireAdminPermission(ADMIN_PERMISSIONS.CLAIMS_SETTLEMENT_INITIATE), adminSettlementPayoutLimiter, async (req, res) => {
      const claimId = req.params.id;
      try {
        if (req.user?.role !== 'admin') {
          return res.status(403).json({ error: 'Administrator access required.' });
        }
        if (!claimId) {
          return res.status(400).json({ error: 'Claim ID is required.' });
        }
        // BATCH 1 (D) — RE-AUTHENTICATION IS PART OF INITIATION, NOT ONLY OF THE
        // COMBINED ACTION.
        //
        // This route is the documented recovery path after a partial failure and
        // the supported single-purpose payout action, so leaving it passwordless
        // made the combined route's re-check decorative: a stolen session could
        // simply call THIS one. The caller's own bcrypt hash is verified BEFORE
        // the release lock is even attempted, so a wrong password takes no lock,
        // writes nothing and reaches no provider.
        const reauthenticated = await checkAdminPayoutReauthentication(req, (req.body ?? {}).password);
        if (reauthenticated) {
          return res.status(reauthenticated.status).json(reauthenticated.body);
        }
        const adminIdentifier = req.user?.username || req.user?.userId || 'admin';
        // D-2B-B-E — the CAS is the entire decision (status + durable approval +
        // elapsed settle_at), so a failure here has one of a small, CLOSED set of
        // causes, derived below from the durable state rather than hard-coded.
        // Payout pause, item holds and payout-row submission state are NOT
        // causes of this method failing - they are enforced later, inside
        // executeClaimSettlement(), and answer with their own message - so this
        // response must not claim them.
        const won = await db.attemptSettlementRelease(claimId);
        if (!won) {
          const claim = await db.getClaim(claimId);
          const reasons: string[] = [];
          if (!claim) {
            reasons.push('claim_not_found');
          } else if (claim.status === 'releasing') {
            reasons.push('settlement_already_in_flight');
          } else if (claim.status !== 'pending_settlement') {
            reasons.push(`not_in_pending_settlement:${claim.status}`);
          } else {
            if (claim.settlement_approved_at == null) reasons.push('no_durable_approval');
            if (!claim.settle_at || new Date(claim.settle_at).getTime() > Date.now()) {
              reasons.push('settle_at_not_elapsed');
            }
            if (reasons.length === 0) reasons.push('release_lock_lost');
          }
          const primaryCode = settlementRouteReasonCode(reasons[0] ?? 'release_lock_lost');
          const primary = describeSettlementRefusal(primaryCode);
          return res.status(409).json({
            error: 'This claim is not eligible for payout initiation.',
            code: primaryCode,
            reason_code: primaryCode,
            operator_message: primary.operator_message,
            next_action: primary.next_action,
            automatic_retry: false,
            reasons,
            reason_details: reasons.map((reason) => {
              const detail = describeSettlementRefusal(settlementRouteReasonCode(reason));
              return {
                code: reason,
                reason_code: detail.code,
                operator_message: detail.operator_message,
                next_action: detail.next_action,
              };
            }),
          });
        }
        // BATCH 1 (E) — "AUTHORIZED", NOT "INITIATED".
        //
        // Winning the release CAS means this operator's payout is authorized; the
        // provider has NOT been called yet. The old wording ("initiated payout")
        // claimed an attempt that had not happened, which made the audit trail
        // unable to answer the only question that matters after an incident: was a
        // request actually sent? `CLAIM_SETTLEMENT_PAYOUT_ATTEMPTED` is now written
        // by the executor immediately before the provider call, and
        // CONFIRMED/UNRESOLVED after it. The action name is unchanged so existing
        // queries keep working; only its claim is now accurate.
        await db.logAudit(
          adminIdentifier,
          'CLAIM_SETTLEMENT_INITIATED',
          `Admin ${adminIdentifier} won the settlement release lock for claim ${claimId}: payout submission is authorized. No provider request has been made at this point - the attempt and its outcome are recorded separately.`
        );
        const result = await executeClaimSettlement(claimId, adminIdentifier);
        if (!result.success) {
          // 500 is this repository's established status for "the payout was not
          // confirmed" on every settlement route; the body now says which claim
          // state the operator is left with and how to recover, in the same shape
          // the combined route uses.
          return res.status(500).json({
            error: result.message,
            code: 'payout_not_confirmed',
            ...settlementRefusalBody(result.reason_code ?? 'internal_error'),
            recoverable: true,
            next: { initiate: `/api/admin/claims/${claimId}/settlement/initiate` },
          });
        }
        // SUBMITTED, never "paid": only completed ledger rows prove a payout.
        res.json({ success: true, message: result.message, payout: 'submitted' });
      } catch (e: any) {
        sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
      }
    }
  );

  // -------------------------------------------------------------------------
  // D-2B-B BATCH 4 — APPROVE & PAY: ONE EXPLICIT, PASSWORD-CONFIRMED ACTION.
  //
  // WHY THIS EXISTS
  //   An operator looking at a due, unapproved settlement otherwise has to make
  //   two round trips (approve, then initiate) and re-enter the same context
  //   twice — which is exactly where "approve now, pay later" mistakes happen.
  //   This route records the approval and initiates the payout in ONE request,
  //   so the decision to pay and the act of paying cannot drift apart.
  //
  // WHAT IT DELIBERATELY DOES NOT RELAX
  //   * BOTH permissions are required (claims.settlement_approve AND
  //     claims.settlement_initiate), on top of authenticateJWT +
  //     requireCurrentAdminSession + role === 'admin'. No new permission is
  //     invented: this action can only ever do what the two separate actions
  //     could do together.
  //   * The caller's OWN password is re-verified against the stored bcrypt hash.
  //     The password is never logged, never echoed and never persisted; the
  //     request-redaction middleware already scrubs `password` from logs. A wrong
  //     password writes NOTHING — the approval is reached only after the check.
  //   * The approval is the SAME CAS-guarded write db.approveSettlement()
  //     performs for the dedicated route, with its reason and its
  //     CLAIM_SETTLEMENT_APPROVED audit row in the same transaction. A claim that
  //     is not pending_settlement, has no review window, or is still inside it is
  //     refused here exactly as it is there — this route cannot approve anything
  //     the approval route could not.
  //   * The money still moves only through db.attemptSettlementRelease() +
  //     executeClaimSettlement(), with the same release CAS, the same
  //     settle_at/wallet guards and the same payout-pause / item-hold /
  //     reconciliation behaviour. The provider is reached by the executor, never
  //     by this route directly.
  //
  // PARTIAL FAILURE IS A RECOVERABLE STATE, NEVER A SILENT SUCCESS
  //   If the approval is recorded but the release cannot be won, or the payout is
  //   not confirmed, the response says which of the two happened (approval
  //   'recorded' vs 'already_on_file'), returns the refusal reasons verbatim and
  //   points at the retained initiate route. It never reports a submitted payout
  //   as a completed one.
  // -------------------------------------------------------------------------
  app.post('/api/admin/claims/:id/settlement/approve-and-pay',
    authenticateJWT,
    requireCurrentAdminSession,
    requireAdminPermission(ADMIN_PERMISSIONS.CLAIMS_SETTLEMENT_APPROVE),
    requireAdminPermission(ADMIN_PERMISSIONS.CLAIMS_SETTLEMENT_INITIATE),
    adminSettlementPayoutLimiter,
    async (req, res) => {
      const claimId = req.params.id;
      try {
        if (req.user?.role !== 'admin') {
          return res.status(403).json({ error: 'Administrator access required.' });
        }
        if (!claimId) {
          return res.status(400).json({ error: 'Claim ID is required.' });
        }
        const { reason, password } = req.body ?? {};
        if (typeof reason !== 'string' || !reason.trim()) {
          return res.status(400).json({
            error: 'A reason is required to record the approval.',
            code: 'reason_required',
          });
        }
        // RE-AUTHENTICATION. This is the person behind the session, not merely
        // whoever holds its token. BATCH 1 (D) moved the check into the ONE shared
        // helper the initiate and legacy release routes now use too, so the three
        // payout routes cannot drift apart: same ordering (before ANY write), same
        // length ceiling, same status codes and the same `code` vocabulary. The
        // supplied value is used for the comparison and nowhere else, so it cannot
        // reach a log line, a response body or a stored row.
        const reauthenticated = await checkAdminPayoutReauthentication(req, password);
        if (reauthenticated) {
          return res.status(reauthenticated.status).json(reauthenticated.body);
        }
        const adminIdentifier = req.user?.username || req.user?.userId || 'admin';
        const trimmedReason = reason.trim();
        // STEP 1 — the durable approval, through the same CAS-guarded method the
        // dedicated route calls (approval + CLAIM_SETTLEMENT_APPROVED audit row in
        // one transaction). 'already_approved' is NOT a failure of this action:
        // the approval on file is preserved untouched — this route must never
        // rewrite who approved a claim, or when — and the payout proceeds, with
        // this action's own reason recorded on the approval-and-pay audit row.
        // Every other code is a refusal, and in every one of them nothing was
        // written.
        const approval = await db.approveSettlement(claimId, adminIdentifier, trimmedReason);
        const approvalRecorded = approval.ok;
        if (!approval.ok && approval.code !== 'already_approved') {
          if (approval.code === 'claim_not_found') {
            return res.status(404).json({ error: 'Claim not found.', code: approval.code });
          }
          if (approval.code === 'reason_required') {
            return res.status(400).json({
              error: 'A reason is required to record the approval.',
              code: approval.code,
            });
          }
          if (approval.code === 'not_pending_settlement') {
            return res.status(409).json({
              error: `Claim is not eligible for settlement review: currently in status '${approval.claim?.status ?? 'unknown'}'.`,
              code: approval.code,
            });
          }
          if (approval.code === 'outside_review_window') {
            return res.status(409).json({
              error: 'Claim is not eligible for settlement review: its settle_at review window has not elapsed yet.',
              code: approval.code,
            });
          }
          if (approval.code === 'no_review_window') {
            return res.status(409).json({
              error: 'Claim is not eligible for settlement review: its settle_at review window was never set, so there is nothing to review.',
              code: approval.code,
            });
          }
          if (approval.code === 'payout_ledger_unreadable') {
            return res.status(409).json({
              error:
                'The payout rows for this claim could not be read unambiguously (missing, duplicated or unreadable amounts), so no approval was recorded and no payout was attempted. ' +
                'An approval that cannot describe the amount and rows it authorizes is not recorded; the claim needs a data review first.',
              code: approval.code,
            });
          }
          return res.status(500).json({
            error: 'Failed to record the settlement approval.',
            code: approval.code,
          });
        }
        const approvedClaimForSchedule = approval.claim ?? (await db.getClaim(claimId));
        if (approvedClaimForSchedule?.settle_at && new Date(approvedClaimForSchedule.settle_at).getTime() > Date.now()) {
          return res.status(202).json({
            success: true,
            approval: approvalRecorded ? 'recorded' : 'already_on_file',
            approved_by: approval.claim?.settlement_approved_by ?? adminIdentifier,
            approved_at: approval.claim?.settlement_approved_at ?? null,
            payout: 'scheduled',
            settle_at: approvedClaimForSchedule.settle_at,
            message: 'Admin approval is recorded. No payout was submitted because the 30-minute review period is still open; the automatic executor will initiate it after the deadline if no dispute or hold blocks the claim.',
          });
        }
        const approvalState = approvalRecorded ? 'recorded' : 'already_on_file';
        const approvedBy = approval.claim?.settlement_approved_by ?? adminIdentifier;
        const approvedAt = approval.claim?.settlement_approved_at ?? null;
        // BATCH 3 — WHAT THIS APPROVAL AUTHORIZED.
        //
        // The durable approval now records the approved TOTAL and the exact
        // payout ledger ROWS it covers (claims.settlement_authorized_total /
        // _ledger_ids), written in the same transaction as the sign-off. The
        // executor compares that snapshot with the claim's payout rows before
        // submission (config/settlementAuthorizationSnapshot.ts), so an amount or
        // a re-booked row that changed after approval cannot be paid as if it had
        // been approved.
        //
        // The destination binding is the ledger row's own `phone_or_till` — an
        // immutable booking-time snapshot that the Batch 1.1 integrity check
        // compares against the destination about to be paid. There is deliberately
        // no third copy of a phone number on `claims`.
        //
        // The in-request snapshot below is narrower and still useful: it captures
        // the destinations at the moment this action recorded the approval and
        // re-reads them immediately before the attempt, so an operator-induced or
        // concurrent change DURING this action is reported as `destination_changed`.
        const approvedClaim = approval.claim ?? (await db.getClaim(claimId));
        const approvedItem = approvedClaim ? await db.getItem(approvedClaim.item_id) : null;
        const approvedAgent =
          approvedItem?.assigned_agent_id ? await db.getAgent(approvedItem.assigned_agent_id) : null;
        const authorizedDestinations = settlementDestinationFacts({
          finderPhone: approvedItem?.finder_phone ?? null,
          agentDestination: approvedAgent?.mpesa_till_or_paybill ?? null,
          agentPayoutMethodType: approvedAgent?.payout_method_type ?? null,
        });
        // STEP 2 — the same release CAS the initiate route uses. Eligibility is
        // decided by the DATABASE (status + durable approval + elapsed settle_at);
        // the reasons below are derived from the durable state, never hard-coded.
        const won = await db.attemptSettlementRelease(claimId);
        if (!won) {
          const claim = await db.getClaim(claimId);
          const reasons: string[] = [];
          if (!claim) {
            reasons.push('claim_not_found');
          } else if (claim.status === 'releasing') {
            reasons.push('settlement_already_in_flight');
          } else if (claim.status !== 'pending_settlement') {
            reasons.push(`not_in_pending_settlement:${claim.status}`);
          } else {
            if (claim.settlement_approved_at == null) reasons.push('no_durable_approval');
            if (!claim.settle_at || new Date(claim.settle_at).getTime() > Date.now()) {
              reasons.push('settle_at_not_elapsed');
            }
            if (reasons.length === 0) reasons.push('release_lock_lost');
          }
          return res.status(409).json({
            error: approvalRecorded
              ? 'The approval was recorded, but this claim is not eligible for payout initiation yet.'
              : 'This claim is not eligible for payout initiation.',
            code: 'payout_not_eligible',
            reasons,
            approval: approvalState,
            approved_by: approvedBy,
            approved_at: approvedAt,
            recoverable: true,
            next: { initiate: `/api/admin/claims/${claimId}/settlement/initiate` },
          });
        }
        // The approval and the initiation are one operator decision, so they get
        // ONE audit row naming both, in addition to the approval's own
        // CLAIM_SETTLEMENT_APPROVED row written inside the transaction above.
        //
        // BATCH 1 (E) — THIS ROW NO LONGER CLAIMS A SUBMISSION. It used to say the
        // admin "approved and initiated payout" while nothing had been sent yet.
        // It now records the DECISION (approval recorded + submission authorized);
        // the attempt and its outcome are written by the executor, immediately
        // before and after the provider call.
        await db.logAudit(
          adminIdentifier,
          'CLAIM_SETTLEMENT_APPROVE_AND_PAY',
          `Admin ${adminIdentifier} recorded the settlement approval (${approvalState}) and authorized the payout submission for claim ${claimId} in one password-confirmed action. No provider request has been made at this point. Reason: ${trimmedReason}`
        );
        // BATCH 1 (E) — DESTINATION DRIFT, DETECTED BEFORE THE ATTEMPT.
        const executionClaim = await db.getClaim(claimId);
        const executionItem = executionClaim ? await db.getItem(executionClaim.item_id) : null;
        const executionAgent =
          executionItem?.assigned_agent_id ? await db.getAgent(executionItem.assigned_agent_id) : null;
        const executionDestinations = settlementDestinationFacts({
          finderPhone: executionItem?.finder_phone ?? null,
          agentDestination: executionAgent?.mpesa_till_or_paybill ?? null,
          agentPayoutMethodType: executionAgent?.payout_method_type ?? null,
        });
        const destinationDrift = describeSettlementDestinationDrift(
          authorizedDestinations,
          executionDestinations,
        );
        if (destinationDrift.length > 0) {
          // Never the values themselves: which LEG moved and which FIELD moved is
          // enough for an operator to act on, and keeps a phone number out of the
          // audit log. This notice does NOT authorize anything: the executor
          // compares the destination it is about to submit with the one BOOKED in
          // the ledger row (BATCH 1.1) and refuses the whole payout on a
          // difference, so a change that also moved the booked destination stops
          // the payout instead of riding along with it. A change that is only a
          // different spelling of the booked number is paid, and the operator
          // still sees that something changed.
          await db.logAudit(
            adminIdentifier,
            'CLAIM_SETTLEMENT_DESTINATION_CHANGED',
            `Claim ${claimId}: a payout destination changed between the approval this action recorded and the payout attempt. Changed: ${destinationDrift.join('; ')}. The attempt proceeds against the CURRENTLY stored destinations (re-read and enforced by the executor). Verify the recipients before the next settlement. Destination values are deliberately not recorded.`
          );
        }
        const result = await executeClaimSettlement(claimId, adminIdentifier);
        if (!result.success) {
          // The executor has already restored the claim's durable state (a payout
          // that was not confirmed is never re-queued); report that truthfully as
          // a recoverable, operator-visible state instead of a success.
          return res.status(500).json({
            error: result.message,
            code: 'payout_not_confirmed',
            ...settlementRefusalBody(result.reason_code ?? 'internal_error'),
            approval: approvalState,
            approved_by: approvedBy,
            approved_at: approvedAt,
            recoverable: true,
            next: { initiate: `/api/admin/claims/${claimId}/settlement/initiate` },
          });
        }
        res.json({
          success: true,
          message: result.message,
          approval: approvalState,
          approved_by: approvedBy,
          approved_at: approvedAt,
          // BATCH 1 (E) — true only when the destinations this action approved
          // differ from the ones the attempt actually read. Reaching this body
          // means the attempt was not refused, so the destinations it submitted
          // still matched the BOOKED ledger rows (BATCH 1.1); this flag and the
          // CLAIM_SETTLEMENT_DESTINATION_CHANGED audit row make the change
          // visible to the operator.
          destination_changed: destinationDrift.length > 0,
          // SUBMITTED, never "paid": the provider's per-recipient outcome is what
          // reconciliation reports, and only completed ledger rows prove a payout.
          payout: 'submitted',
        });
      } catch (e: any) {
        sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
      }
    }
  );

  // --- STOLEN-PROPERTY STATE MACHINE (admin-only) ---
  // The platform does not adjudicate criminal guilt. These endpoints only
  // ever change an item's claimability/visibility; no public accusation is
  // ever attached to a person, and the underlying report is always routed
  // to the appropriate authorities outside the platform.
  app.post('/api/admin/items/:id/flag-stolen', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    const itemId = req.params.id;
    const { reason } = req.body;
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Administrator access required.' });
      }
      if (!reason || typeof reason !== 'string' || !reason.trim()) {
        return res.status(400).json({ error: 'A reason is required to flag an item as suspected stolen.' });
      }
      const item = await db.getItem(itemId);
      if (!item) return res.status(404).json({ error: 'Item not found.' });
      const adminIdentifier = req.user?.username || req.user?.userId || 'admin';
      await db.setItemReviewStatus(itemId, 'suspected_stolen', reason.trim(), adminIdentifier);
      res.json({ success: true, message: 'Item flagged as suspected stolen. The claim flow is now blocked pending review.' });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  app.post('/api/admin/items/:id/legal-hold', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    const itemId = req.params.id;
    const { reason } = req.body;
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Administrator access required.' });
      }
      if (!reason || typeof reason !== 'string' || !reason.trim()) {
        return res.status(400).json({ error: 'A reason is required to place an item under legal hold.' });
      }
      const item = await db.getItem(itemId);
      if (!item) return res.status(404).json({ error: 'Item not found.' });
      const adminIdentifier = req.user?.username || req.user?.userId || 'admin';
      await db.setItemReviewStatus(itemId, 'legal_hold', reason.trim(), adminIdentifier);
      res.json({ success: true, message: 'Item placed under legal hold. No claim, payment, or handover can proceed while this is active.' });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  app.post('/api/admin/items/:id/clear-hold', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    const itemId = req.params.id;
    const { reason } = req.body;
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Administrator access required.' });
      }
      const item = await db.getItem(itemId);
      if (!item) return res.status(404).json({ error: 'Item not found.' });
      if (item.status !== 'suspected_stolen' && item.status !== 'legal_hold') {
        return res.status(400).json({ error: `This item is not under legal hold. Current status: ${item.status}` });
      }
      const adminIdentifier = req.user?.username || req.user?.userId || 'admin';
      await db.setItemReviewStatus(itemId, 'at_agent', reason && reason.trim() ? reason.trim() : 'Hold cleared after review.', adminIdentifier);
      res.json({ success: true, message: 'Hold cleared. Item is claimable again.' });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  app.post('/api/admin/items/:id/reject', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    const itemId = req.params.id;
    const { reason } = req.body;

    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied.' });
      }

      const item = await db.getItem(itemId);
      if (!item) {
        return res.status(404).json({ error: 'Item not found.' });
      }

      // The rejecting administrator is recorded explicitly, so the audit trail
      // answers "which admin rejected this item?" instead of "SYSTEM".
      const adminIdentifier = req.user?.username || req.user?.userId || 'admin';
      await db.rejectItem(itemId, reason || 'Admin manual review rejection', adminIdentifier);
      res.json({ success: true, message: 'Item rejected successfully.' });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  app.post('/api/admin/reputations/:phone/clear', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    const phone = req.params.phone;

    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied.' });
      }

      // Record the acting administrator rather than the old hard-coded "ADMIN".
      const adminIdentifier = req.user?.username || req.user?.userId || 'admin';
      await db.clearPhoneReputation(phone, adminIdentifier);
      res.json({ success: true, message: `Reputation flag manually cleared for ${phone}.` });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  app.get('/api/admin/payment-strikes', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied.' });
      }

      const strikes = await db.getAllPaymentStrikes();
      res.json({ success: true, strikes });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  app.post('/api/admin/payment-strikes/:phone/clear', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    const phone = req.params.phone;

    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied.' });
      }

      await db.clearPaymentStrikes(phone, req.user?.username || req.user?.userId || 'admin');
      const adminIdentifier = req.user?.username || req.user?.userId || 'admin';
      await db.logAudit(
        adminIdentifier,
        'ADMIN_CLEAR_PAYMENT_STRIKES',
        `Admin cleared payment strikes for phone number ${phone}`
      );
      res.json({ success: true, message: `Payment strikes manually cleared for ${phone}.` });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // 10B. ADMIN CATEGORIES MANAGEMENT
  app.get('/api/admin/categories', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Administrator access required.' });
      }
      const categories = await db.getCategoriesWithUsage();
      res.json(categories);
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // PHASE 16.1 BATCH 1A â€” POST /api/admin/categories now lives in
  // routes/categories.ts (moved verbatim, same extract-for-testability pattern as
  // routes/adminDisputes.ts) so the admin-create â†’ GET /api/categories chain can
  // be proven over real HTTP. The is_admin_modified create-asymmetry fix is
  // applied inside that module.
  registerAdminCategoryRoutes(app, { requireCurrentAdminSession, sendServerError });

  app.put('/api/admin/categories/:id', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    const { id } = req.params;
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Administrator access required.' });
      }

      const existing = await db.getCategory(id);
      if (!existing) {
        return res.status(404).json({ error: 'Category not found.' });
      }

      const {
        name_en, total_fee, finder_share, agent_share, platform_share, is_sensitive_document,
        base_fee, complexity_fee, delay_fee, ceiling_percent, finder_pct, agent_pct, platform_pct, finder_reward_cap,
        elevated_review, is_admin_modified, public_clue_style, is_active,
      } = req.body;

      // P14A (P14-05) â€” allow-listed masking style. OMITTED preserves whatever
      // the category already has; an unsupported value is rejected, never
      // silently coerced or written through.
      if (public_clue_style !== undefined && public_clue_style !== null && public_clue_style !== '') {
        if (!isPublicClueStyle(public_clue_style)) {
          return res.status(400).json({
            error: `public_clue_style must be one of: ${PUBLIC_CLUE_STYLES.join(', ')}.`
          });
        }
      }

      if (!name_en || typeof name_en !== 'string' || name_en.trim() === '') {
        return res.status(400).json({ error: 'An English category name is required.' });
      }

      const numTotal = Number(total_fee);
      const numFinder = Number(finder_share);
      const numAgent = Number(agent_share);
      const numPlatform = Number(platform_share);

      if (isNaN(numTotal) || numTotal < 0 || isNaN(numFinder) || numFinder < 0 || isNaN(numAgent) || numAgent < 0 || isNaN(numPlatform) || numPlatform < 0) {
        return res.status(400).json({ error: 'The fee and every share must be numbers greater than or equal to zero.' });
      }

      const total = parseFloat(numTotal.toFixed(2));
      const sumShares = parseFloat((numFinder + numAgent + numPlatform).toFixed(2));
      if (total !== sumShares) {
        return res.status(400).json({
          error: 'Split shares (finder + agent + platform) must sum to total fee exactly.'
        });
      }

      // -----------------------------------------------------------------------
      // PRICING AUTHORITY (Issue A) — the pricing mode is RESOLVED AND STATED.
      // -----------------------------------------------------------------------
      // MODE 1 — FLAT / ADMIN OVERRIDE (is_admin_modified === true)
      //   A new item locks this category's flat total_fee / finder_share /
      //   agent_share / platform_share verbatim; the engine config is ignored.
      // MODE 2 — RECOVERY FEE ENGINE (is_admin_modified === false)
      //   A new item is priced by computeRecoveryFee(). The four flat fields
      //   are stored but are NOT what prices anything.
      //
      // THE DEFECT THIS CLOSES: an administrator changed the visible flat Total
      // Fee from KES 200 to KES 100 on a category that was in MODE 2. The save
      // succeeded, the console showed the new price, and the next reported item
      // still locked KES 200 — the flat field the admin had just edited was
      // never authoritative. The server must not accept a request that quietly
      // means one mode while it uses the other, so:
      //
      //   * an explicit boolean selects that mode (unchanged behaviour);
      //   * editing the EIGHT engine fields never flips a category into flat
      //     mode — engine configuration stays engine configuration;
      //   * editing the FOUR flat fields while MODE 2 is explicitly selected is
      //     accepted, but is reported and audited as NON-AUTHORITATIVE, and the
      //     console refuses to send that combination at all;
      //   * changing the flat fields WITHOUT stating a mode is ambiguous and is
      //     REFUSED rather than defaulted, because silently preserving the old
      //     mode is exactly how the drift above happened.
      const oldPricingMode = resolveCategoryPricingMode(existing);
      const flatPricingFieldsChanged =
        numTotal !== existing.total_fee ||
        numFinder !== existing.finder_share ||
        numAgent !== existing.agent_share ||
        numPlatform !== existing.platform_share;

      const pricingModeWasStated = typeof is_admin_modified === 'boolean';
      if (!pricingModeWasStated && flatPricingFieldsChanged) {
        return res.status(400).json({
          error: 'You changed the flat pricing values without stating the pricing mode. Send is_admin_modified: true to make these flat prices authoritative for new items (FLAT / ADMIN OVERRIDE), or is_admin_modified: false to keep pricing computed by the Recovery Fee Engine (in which case these flat values will NOT be used to price anything).'
        });
      }

      // The mode that will actually be PERSISTED. An explicit boolean wins;
      // otherwise the category keeps the mode it already had (which, by the
      // guard above, can only be reached when the flat prices were not touched).
      const effectiveIsAdminModified = pricingModeWasStated
        ? (is_admin_modified as boolean)
        : existing.is_admin_modified;

      // -----------------------------------------------------------------------
      // PHASE 16.1 BATCH 1 (CAT-19) â€” Recovery Fee Engine fields are validated too.
      // -----------------------------------------------------------------------
      // Same gap as POST: these eight were cast with a bare `Number()`, so a bad
      // value became NaN/Infinity/negative and surfaced to the admin as a
      // database 500. PUT is also how an admin CLEARS an optional cap, so its
      // existing shapes are preserved exactly:
      //   undefined  -> leave the stored value untouched
      //   null / ''  -> clear. Only `finder_reward_cap` is nullable ("no cap");
      //                 the other seven are NOT NULL columns with defaults, so an
      //                 empty field there means "not supplied" and the stored
      //                 value is preserved rather than silently zeroed.
      //   a number   -> validated (amounts >= 0, percentages 0 - 100) and stored.
      let finderRewardCapUpdate: number | null | undefined = undefined;
      if (finder_reward_cap !== undefined) {
        if (finder_reward_cap === null || finder_reward_cap === '') {
          finderRewardCapUpdate = null;
        } else {
          const parsedCap = parseCategoryNumber(finder_reward_cap, 'finder_reward_cap', { min: 0 });
          if (!parsedCap.ok) {
            return res.status(400).json({ error: parsedCap.error });
          }
          finderRewardCapUpdate = parsedCap.value as number;
        }
      }

      const engineFeeFields: Array<[string, unknown, { min: number; max?: number }]> = [
        ['base_fee', base_fee, { min: 0 }],
        ['complexity_fee', complexity_fee, { min: 0 }],
        ['delay_fee', delay_fee, { min: 0 }],
        ['ceiling_percent', ceiling_percent, { min: 0, max: 100 }],
        ['finder_pct', finder_pct, { min: 0, max: 100 }],
        ['agent_pct', agent_pct, { min: 0, max: 100 }],
        ['platform_pct', platform_pct, { min: 0, max: 100 }],
      ];
      const engineFees: Record<string, number | undefined> = {};
      for (const [field, rawValue, rule] of engineFeeFields) {
        const parsed = parseCategoryNumber(rawValue, field, rule);
        if (!parsed.ok) {
          return res.status(400).json({ error: parsed.error });
        }
        engineFees[field] = parsed.supplied ? (parsed.value as number) : undefined;
      }

      const updatedCat = await db.updateCategory(id, {
        name_en: name_en.trim(),
        // Preserve the legacy database value; it is not accepted from the UI/API.
        name_sw: existing.name_sw ?? '',
        total_fee: numTotal,
        finder_share: numFinder,
        agent_share: numAgent,
        platform_share: numPlatform,
        is_sensitive_document: is_sensitive_document !== false,
        // BUG FIX: this used to be hardcoded `true` on every save, which
        // meant editing ANY field via the admin form â€” including the
        // Recovery Fee Engine's own base/complexity/delay/ceiling inputs â€”
        // silently pinned the category to its old flat total_fee forever,
        // making the engine fields dead the instant an admin touched them.
        // is_admin_modified must be an explicit choice: "yes, ignore
        // the engine and use total_fee/finder_share/etc. verbatim" (true)
        // vs "no, keep computing the fee from base/complexity/delay/
        // ceiling" (false). If the request doesn't say, preserve whatever
        // was already set rather than silently flipping it.
        //
        // ISSUE A: this is now `effectiveIsAdminModified`, resolved (and, when
        // ambiguous, REFUSED) by the pricing-authority block above — so the
        // mode that is persisted is always a mode the caller actually stated,
        // or the untouched existing one. The persisted value is re-read and
        // verified below before this route reports success.
        is_admin_modified: effectiveIsAdminModified,
        base_fee: engineFees.base_fee,
        complexity_fee: engineFees.complexity_fee,
        delay_fee: engineFees.delay_fee,
        ceiling_percent: engineFees.ceiling_percent,
        finder_pct: engineFees.finder_pct,
        agent_pct: engineFees.agent_pct,
        platform_pct: engineFees.platform_pct,
        finder_reward_cap: finderRewardCapUpdate,
        elevated_review: elevated_review !== undefined ? !!elevated_review : undefined,
        // CAT-04 (Phase 16.1 Batch 2) â€” an ordinary edit that does not mention
        // the lifecycle state leaves it untouched (`undefined`). Only a real
        // boolean flips it, so saving a name or a fee can never accidentally
        // deactivate or reactivate a category.
        is_active: typeof is_active === 'boolean' ? is_active : undefined,
        // Omitted â†’ undefined, which updateCategory treats as "leave unchanged".
        public_clue_style: public_clue_style === undefined || public_clue_style === null || public_clue_style === ''
          ? undefined
          : public_clue_style,
      });

      // -----------------------------------------------------------------------
      // THE SERVER IS AUTHORITATIVE — verify the PERSISTED mode, don't assume it.
      // -----------------------------------------------------------------------
      // The browser is never trusted for money, and this is the money-adjacent
      // half of that rule: the response and the audit entry must describe the
      // mode that is actually STORED, not the mode the request asked for. If the
      // write did not land as requested, fail closed through the shared error
      // path rather than answering "success" while the category silently prices
      // new items by the OTHER mode.
      const persisted = await db.getCategory(id);
      if (!persisted || persisted.is_admin_modified !== effectiveIsAdminModified) {
        throw new Error(
          `Category ${id} pricing mode did not persist as requested (requested is_admin_modified=${effectiveIsAdminModified}, stored=${persisted ? persisted.is_admin_modified : 'missing row'}). Refusing to report success for a category whose new-item pricing mode is not the one selected.`
        );
      }

      // What a NEW item reported under this category now locks. Computed with the
      // SAME resolver the Finder report route uses (MODE 1 -> the flat fields;
      // MODE 2 -> the engine, with no declared value, i.e. Base+Complexity+Delay),
      // so the console can state the authoritative price instead of leaving the
      // administrator to guess whether their edit is the one that applies.
      const authoritativePricing = resolveItemLockedPricing(persisted, null);

      const adminUser = req.user?.username || req.user?.userId || 'admin';
      await db.logAudit(
        adminUser,
        'CATEGORY_UPDATED',
        `Admin updated category id=${id}, old total_fee=${existing.total_fee}, new total_fee=${total_fee}, public_clue_style=${updatedCat?.public_clue_style ?? existing.public_clue_style}, pricing_mode=${authoritativePricing.mode}, previous_pricing_mode=${oldPricingMode}, pricing_mode_stated_by_request=${pricingModeWasStated}, flat_pricing_values_changed=${flatPricingFieldsChanged}, new_item_locks_total_fee=${authoritativePricing.totalFee}, new_item_locks_finder=${authoritativePricing.finderShare}, new_item_locks_agent=${authoritativePricing.agentShare}, new_item_locks_platform=${authoritativePricing.platformShare}`
      );

      res.json({
        success: true,
        category: updatedCat,
        // The effective mode and what a new item will lock, so the console can
        // render the server's own answer rather than inferring one.
        pricingMode: authoritativePricing.mode,
        authoritativePricing,
      });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  /**
   * PHASE 16.1 BATCH 2 (CAT-04) â€” CATEGORY LIFECYCLE (activate / deactivate).
   *
   * A dedicated action rather than a general edit: the console needs to retire or
   * restore a category with ONE click, and routing that through
   * PUT /api/admin/categories/:id would mean re-submitting every other field
   * (names, fees, percentages) â€” so a stale console tab could silently revert a
   * concurrent pricing edit. This endpoint writes exactly one column.
   *
   * It is the ONLY supported way to retire a CANONICAL seeded category (CAT-06):
   * deactivating keeps the row, so every historical `items.category_id` /
   * `lost_reports.category_id` reference stays intact and searchable, while the
   * category disappears from every "choose a category" surface.
   *
   * Admin-only, audited, and validated: `is_active` must be a real boolean.
   *
   * Registered as PUT (a full replacement of this sub-resource's state, which is
   * idempotent) rather than PATCH: the repository's admin-route security audit
   * (src/__tests__/adminRouteAudit.test.ts) enumerates `get|post|put|delete`
   * /api/admin routes and asserts each one keeps an inline role check. Using a
   * verb outside that scan would place a brand-new admin mutation outside the
   * audit that exists to catch exactly that â€” so this route deliberately lands
   * INSIDE it.
   */
  app.put('/api/admin/categories/:id/active', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    const { id } = req.params;
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Administrator access required.' });
      }

      const is_active = req.body?.is_active;
      if (typeof is_active !== 'boolean') {
        return res.status(400).json({
          error: 'is_active must be a boolean (true or false).'
        });
      }

      const updated = await db.setCategoryActive(id, is_active);
      if (!updated) {
        return res.status(404).json({ error: 'Kategoria haikupatikana.' });
      }

      const adminUser = req.user?.username || req.user?.userId || 'admin';
      await db.logAudit(
        adminUser,
        is_active ? 'CATEGORY_ACTIVATED' : 'CATEGORY_DEACTIVATED',
        `Admin set category id=${id} is_active=${is_active}`
      );

      res.json({ success: true, category: updated });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  app.delete('/api/admin/categories/:id', authenticateJWT, requireCurrentAdminSession, async (req, res) => {
    const { id } = req.params;
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ error: 'Administrator access required.' });
      }

      const existing = await db.getCategory(id);
      if (!existing) {
        return res.status(404).json({ error: 'Kategoria haikupatikana.' });
      }

      // -----------------------------------------------------------------------
      // PHASE 16.1 BATCH 2 (CAT-06) â€” A CANONICAL CATEGORY IS NEVER DELETED.
      // -----------------------------------------------------------------------
      // The 46 baseline categories are part of the platform's vocabulary: every
      // historical item, lost report and verification that named one of them
      // depends on that id continuing to exist, and the boot sync would recreate
      // a deleted baseline row anyway (insert-only, so it WOULD come back while
      // the references were still broken in the meantime). Retiring one is a
      // LIFECYCLE action â€” deactivate it â€” not a destructive one.
      //
      // The id set is derived from the same canonical seed the sync uses; there
      // is no second list (see isCanonicalCategoryId in db/database.ts).
      if (db.isCanonicalCategoryId(id)) {
        return res.status(409).json({
          error: 'This is a canonical category and cannot be deleted. Deactivate it instead.'
        });
      }

      // -----------------------------------------------------------------------
      // PHASE 16.1 BATCH 1 (CAT-05) â€” EVERY REFERENCE, NOT JUST items.category_id.
      // -----------------------------------------------------------------------
      // The old guard counted `items.category_id` only. But `categories` is
      // referenced by THREE foreign keys, so a category used solely by a lost
      // report (or only as an agent's `verified_category_id`) sailed past the
      // guard and then failed inside DELETE on `lost_reports_category_id_fkey` â€”
      // a raw 500 for an action the API had just described as safe. The database
      // must never be the first line of defence for this. `total === 0` is the
      // only condition under which deletion proceeds, and the message names the
      // references that actually exist so an admin can act on it.
      const references = await db.getCategoryReferenceCounts(id);
      if (references.total > 0) {
        const parts: string[] = [];
        if (references.items > 0) parts.push(`${references.items} report(s)`);
        if (references.verifiedItems > 0) parts.push(`${references.verifiedItems} verified report(s)`);
        if (references.lostReports > 0) parts.push(`${references.lostReports} lost report(s)`);
        return res.status(409).json({
          error: `Cannot delete: ${references.total} records are using this category (${parts.join(', ')}).`
        });
      }

      await db.deleteCategory(id);

      const adminUser = req.user?.username || req.user?.userId || 'admin';
      await db.logAudit(
        adminUser,
        'CATEGORY_DELETED',
        `Admin deleted category id=${id}`
      );

      res.json({ success: true, message: 'Kategoria imefutwa kikamilifu.' });
    } catch (e: any) {
      sendServerError(res, e, 'UNHANDLED_ROUTE_ERROR');
    }
  });

  // ==========================================================================
  // BATCH 1 / P2 (SEO) - TERMINAL JSON 404 FOR UNMATCHED API ROUTES.
  // ==========================================================================
  // Every API route in this file and in the extracted route modules is
  // registered ABOVE this line, so reaching it means no endpoint matched. Before
  // this handler existed, GET /api/does-not-exist fell through to the SPA
  // catch-all below and was answered with 200 text/html - the built index.html -
  // for a JSON endpoint: a client's `await res.json()` threw on a 200, and a
  // probe could not tell a missing endpoint from a working one.
  //
  // Placement is the control: AFTER every registration (so it can shadow
  // nothing) and BEFORE the frontend fallback (which should only ever see page
  // requests). It is /api-scoped, so the HTML path is untouched, and it answers
  // only "no such endpoint" - thrown errors still belong to the JSON API error
  // handler below, and the body is a fixed string, so no request value is
  // echoed back to the caller.
  app.use('/api', (req, res) => {
    if (res.headersSent) return;
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Vite integration as standard middleware for frontend serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    
    // SECURITY: this used to be a single `express.static(path.join(process
    // .cwd(), 'src'))` covering the ENTIRE src/ tree â€” meaning
    // src/server.ts (the full backend, including exact validation logic,
    // rate-limit thresholds, magic-byte checks, and every comment
    // explaining how the security model works), all of src/db/ (the ORM
    // schema and every query), and all of src/services/ (auth, payments,
    // storage, social) were served as plain-text over HTTP to anyone who
    // requested e.g. GET /src/server.ts in production. The stated intent
    // ("so that sourcemaps can load TSX/TS source files") only actually
    // needs the FRONTEND files a Vite/browser sourcemap can reference â€”
    // src/components, src/App.tsx, src/main.tsx, src/index.css,
    // src/types.ts. None of the backend-only directories are ever part of
    // the frontend bundle (confirmed: zero imports from src/components,
    // src/App.tsx, or src/main.tsx into src/db/ or src/services/), so they
    // have no legitimate reason to be reachable over HTTP at all. Denylist
    // checked before the static handler runs, returning a plain 404 (not
    // 403) so the response doesn't even confirm a backend layer exists.
    // SEC-2B-04 â€” '/src/routes/' was missing from this list. The six
    // backend-only route modules (adminClaims, adminDisputes,
    // adminLostReports, customerClaims, lostReports, publicItems) live there,
    // are imported ONLY by server.ts, and are referenced by no frontend file â€”
    // so no browser sourcemap can ever need them, which is the same test
    // applied to the four prefixes above. Without this entry
    // GET /src/routes/adminClaims.ts returned the admin API's shape and its
    // permission-guard wiring as plain text in production.
    const srcBackendPathPrefixes = ['/src/server.ts', '/src/db/', '/src/services/', '/src/__tests__/', '/src/routes/'];
    app.use('/src', (req, res, next) => {
      if (srcBackendPathPrefixes.some(prefix => req.path === prefix || req.path.startsWith(prefix))) {
        return res.status(404).send('Not Found');
      }
      next();
    });

    // Serve the src directory statically in production so that sourcemaps can load TSX/TS source files
    app.use('/src', express.static(path.join(process.cwd(), 'src'), {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.tsx') || filePath.endsWith('.ts') || filePath.endsWith('.jsx')) {
          res.setHeader('Content-Type', 'text/javascript');
        }
      }
    }));
    
    app.get('*', (req, res) => {
      // If a sourcemap or browser requests a source file under /src, check if it exists on disk.
      // If it doesn't exist, send a graceful 200 OK with an explanatory comment to prevent HTTP 404 telemetry errors.
      //
      // TRAVERSAL GUARD (Phase 12 â€” REPRODUCED DEFECT). This branch used to test
      // the RAW request path with `req.path.startsWith('/src/')` and then resolve
      // it with `path.join(process.cwd(), req.path)`. path.join NORMALISES `..`,
      // so the path the code CHECKED was not the path it SERVED:
      //   req.path = '/src/../sql/schema.sql'
      //   '/src/../sql/schema.sql'.startsWith('/src/')  -> true       (guard passes)
      //   path.join(cwd, '/src/../sql/schema.sql')      -> <cwd>/sql/schema.sql
      //   existsSync(...) then res.sendFile(...)        -> file served
      // Measured: the same arithmetic resolves '/src/../.env' to '<cwd>/.env'.
      // Any non-dot file under the deployment directory was therefore readable
      // unauthenticated â€” sql/schema.sql, package.json, docs â€” and, because the
      // request path still began with '/src/', also src/db/**, src/services/** and
      // src/server.ts, which is precisely what the denylist above this block was
      // added to prevent. `express.static`/'send' reject '..' themselves, which is
      // why the hand-rolled branch is the one that had to be fixed rather than
      // relied upon. Only a path that RESOLVES to a real file INSIDE <cwd>/src is
      // served now; anything else falls through to the normal SPA/404 handling and
      // never touches the filesystem.
      if (req.path.startsWith('/src/')) {
        // Containment is delegated to utils/safeStaticPath.ts, which is unit-tested
        // against every hostile input this branch must reject: '..', '%2e%2e',
        // '\..\', a NUL byte, and the denylist re-entry '/src/../src/db/schema.ts'
        // (which resolves back INSIDE src/ and would otherwise re-enable the
        // backend-source disclosure the denylist exists to prevent).
        const srcRoot = path.join(process.cwd(), 'src');
        const resolvedSource = resolveContainedSourcePath(srcRoot, req.path);
        if (resolvedSource && fs.existsSync(resolvedSource) && fs.statSync(resolvedSource).isFile()) {
          if (resolvedSource.endsWith('.tsx') || resolvedSource.endsWith('.ts') || resolvedSource.endsWith('.jsx')) {
            res.setHeader('Content-Type', 'text/javascript');
          }
          return res.sendFile(resolvedSource);
        }
        if (resolvedSource) {
          res.setHeader('Content-Type', 'text/javascript');
          return res.send(`/* Source file ${path.basename(resolvedSource)} is not included in the production build */`);
        }
        // A path that does not resolve inside src/ deliberately falls through to
        // the normal SPA/404 handling below and never touches the filesystem.
      }

      // If the request path has an extension, do not fall back to index.html; return 404 Not Found
      if (path.extname(req.path)) {
        return res.status(404).send('Not Found');
      }

      // -------------------------------------------------------------------
      // BATCH 1 / P2 (SEO) - WHAT THIS EXTENSIONLESS REQUEST ACTUALLY IS.
      //
      // Everything above has already had its turn (express.static, the /src
      // denylist, the /src sourcemap branch, the extension guard), so what
      // reaches here is an extensionless PAGE request - and until now every one
      // of them, a real page, a private screen, a mistyped path and a
      // token-bearing activation link alike, was answered with the same 200
      // index.html whose head advertises the homepage as canonical and
      // `index, follow`.
      //
      // The classification is NOT re-implemented here: planPageRequest() is the
      // single pure authority (utils/publicRoutes.ts) and this block only
      // carries out the plan it returns, using its `status` and `location`
      // verbatim. The two rules the planner deliberately leaves to the caller
      // are applied here:
      //   * only GET/HEAD may follow a redirect plan;
      //   * the head is rewritten IN MEMORY (no file on disk is ever touched).
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        return res.status(404).send('Not Found');
      }

      // Path and query are passed SEPARATELY, in the two shapes the planner
      // documents: req.path never contains the query string, and only the query
      // part of req.url is added to it.
      const queryIndex = req.url.indexOf('?');
      const plan = planPageRequest(req.path, queryIndex === -1 ? '' : req.url.slice(queryIndex));

      if (plan.kind === 'redirect') {
        // status/location come from the planner and never from request values,
        // and a token-bearing page is never redirected at all, so a credential
        // cannot ride out in a Location header or be dropped by one.
        return res.redirect(plan.status, plan.location);
      }

      if (plan.kind === 'notFound') {
        // A real 404, never a 200 homepage shell: a 200 would keep an unknown or
        // private URL in the index under the homepage's canonical. The requested
        // path and query are deliberately NOT reflected into this document.
        res.status(404);
        res.setHeader('X-Robots-Tag', NOINDEX_ROBOTS_DIRECTIVE);
        return res.type('html').send(notFoundDocument());
      }

      return sendPlannedPage(res, plan, distPath);
    });
  }

  // Register Sentry Error Handler AFTER all route handlers but BEFORE app.listen
  if (isSentryBackendEnabled) {
    Sentry.setupExpressErrorHandler(app);
    console.log('[SENTRY] Sentry Express error handler registered.');
  }

  // ============================================================
  // PHASE 12 â€” FINAL JSON API ERROR HANDLER
  // ============================================================
  // REPRODUCED DEFECT (found by probing every registered route against the real
  // server with a malformed JSON body): with no error-handling middleware
  // registered, a body-parser failure fell through to Express's DEFAULT error
  // handler, which answered 400 with an HTML page whose <pre> contained the raw
  // parser message AND â€” outside production â€” the complete server-side stack
  // trace with absolute filesystem paths, e.g.
  //   SyntaxError: Expected property name or '}' in JSON at position 1
  //     at JSON.parse (<anonymous>)
  //     at parse (C:\...\node_modules\body-parser\lib\types\json.js:96:19)
  //     at read.js:128:18 ... raw-body/index.js:287:7 ...
  // Measured unauthenticated on /api/customer/register, /api/items/report,
  // /api/claims/lookup and /api/webhooks/intasend. Because body parsing runs
  // BEFORE routing, EVERY JSON endpoint was reachable this way, and an API must
  // never answer with HTML or with internal parser/path detail.
  //
  // This is the ONE place that converts an error which escaped a route (or never
  // reached one, like the parse failure above) into the JSON contract. It
  // deliberately never echoes err.message to the client â€” the same rule
  // sendServerError already applies to route-level failures. Full detail is
  // logged server-side; client-error noise stays a single concise line so a
  // malformed-body request cannot flood the log with stacks.
  app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) return next(err);

    // Only /api/* gets this contract. Non-API page requests keep the SPA's
    // existing fallback behaviour.
    if (!String(req.path || '').startsWith('/api/')) return next(err);

    const type = err?.type;
    const status =
      type === 'entity.parse.failed' ? 400
      : type === 'entity.too.large' ? 413
      : type === 'encoding.unsupported' ? 415
      : (typeof err?.status === 'number' && err.status >= 400 && err.status < 500 ? err.status : 500);

    // 5xx = a genuine server fault: log the stack. 4xx = the caller's malformed
    // request: one line, no stack, so it cannot be used to flood the logs.
    if (status >= 500) {
      console.error(`[API_ERROR_HANDLER] ${req.method} ${String(req.path)} -> ${status}`, err?.stack || err);
    } else {
      console.warn(`[API_ERROR_HANDLER] ${req.method} ${String(req.path)} -> ${status} (${type || err?.name || 'Error'})`);
    }

    const message =
      status === 400 ? 'Your request could not be read. Please check the data format.'
      : status === 413 ? 'Your request is too large.'
      : status === 415 ? 'Unsupported data format.'
      : 'A server error occurred. Please try again later.';

    return res.status(status).json({ error: message });
  });
  // ---------------------------------------------------------------------
  // DURABLE PAYMENT RECONCILIATION SWEEP (canonical-path only).
  //
  // Runs the SAME financial confirmation the webhook runs —
  // processClaimPaymentConfirmed — for any claim still in pending_payment that
  // has a payment session carrying a provider invoice. That canonical function
  // asks IntaSend for the authoritative status (fetchAuthoritativeCollectionStatus),
  // reconciles the amount and invoice identity, and performs the session CAS and
  // the claim CAS. This sweep therefore:
  //   * never re-initiates an STK push,
  //   * never duplicates a confirmation (the CAS guards are the single winner),
  //   * never confirms an amount mismatch or another claim's invoice,
  //   * respects a per-invoice throttle so it cannot hammer IntaSend, and
  //   * is fully wrapped in try/catch so a provider outage cannot crash the server.
  // It is defined here (not at module level) so it shares the ONE closure that
  // owns processClaimPaymentConfirmed, and it is attached to the app so
  // startServer() can schedule it without createApp() installing any timer itself
  // (tests mount createApp() and must never start a sweep).
  async function reconcilePendingPaymentSessions() {
    try {
      const allClaims = await db.getClaims();
      let processed = 0;
      for (const claim of allClaims) {
        if (processed >= RECONCILE_MAX_PER_SWEEP) break;
        // 'payment_window_expired' is included so a provider approval that lands
        // after the 60-second expiry sweep can still be recovered through the
        // canonical confirmation path (its gated predicate decides whether the
        // late payment is honoured). The default in-window path is unchanged.
        if (claim.status !== 'pending_payment' && claim.status !== 'payment_window_expired') continue;
        const sessions = await db.listPaymentSessionsForClaim(claim.id);
        for (const session of sessions) {
          if (processed >= RECONCILE_MAX_PER_SWEEP) break;
          // Only sessions that could still be confirmed AND that carry a
          // provider invoice we can actually ask the provider about.
          if (!session || !session.provider_invoice_id) continue;
          // THE selection decision — the SAME predicate the on-demand status
          // route uses (config/paymentReconciliation.ts), so the two recovery
          // entry points cannot drift apart. It deliberately admits a
          // 'confirmed' session (so a session stranded against an UNPAID claim
          // stays reachable) and excludes a claim that already carries
          // `paid_at`. It authorises nothing: the canonical path's own gates and
          // the atomic CAS still decide whether anything is written.
          if (!isPaymentReconciliationEligible({
            claimStatus: claim.status,
            paidAt: (claim as any).paid_at,
            sessionStatus: session.status,
            hasProviderInvoice: true,
          })) continue;
          // A 'confirmed' session is a REPAIR, not ordinary polling: the
          // provider already took the money and the claim was never credited.
          const repairingConfirmedSession = session.status === 'confirmed';
          if (repairingConfirmedSession) {
            const attempts = confirmedSessionRepairAttempts.get(session.id) || 0;
            // Bounded: the provider's answer is already terminal, so this must
            // not become a permanent poll (see the budget's own comment above).
            if (attempts >= RECONCILE_CONFIRMED_REPAIR_MAX_ATTEMPTS) continue;
            confirmedSessionRepairAttempts.set(session.id, attempts + 1);
            console.warn(`[PAYMENT RECONCILE SWEEP] UNEXPECTED STATE COMBINATION: session ${session.id} is confirmed but claim ${claim.id} is unpaid (status=${claim.status}, attempt ${attempts + 1}/${RECONCILE_CONFIRMED_REPAIR_MAX_ATTEMPTS}). Attempting canonical recovery.`);
          }
          const last = lastReconcileAttemptByInvoice.get(session.provider_invoice_id) || 0;
          if (Date.now() - last < RECONCILE_MIN_INTERVAL_MS) continue;
          lastReconcileAttemptByInvoice.set(session.provider_invoice_id, Date.now());
          processed++;
          try {
            const outcome = await processClaimPaymentConfirmed(claim.id, session.provider_invoice_id);
            if (isReconciledPaymentConfirmation(outcome)) {
              console.log(`[PAYMENT RECONCILE SWEEP] Recovered a completed payment for claim ${claim.id} (session ${session.id}).`);
            } else if (repairingConfirmedSession) {
              // Logged ONLY for the non-ordinary repair case, so an ordinary
              // polling cycle stays silent. IDs and a non-sensitive reason only
              // - never an amount, a phone number or a credential. C1: the
              // refusal NAMES itself (config/paymentConfirmationOutcome.ts)
              // instead of being inferred from a falsy return value.
              console.warn(`[PAYMENT RECONCILE SWEEP] Confirmed-session recovery REFUSED for claim ${claim.id} (session ${session.id}): ${describePaymentConfirmationOutcome(outcome)}.`);
            }
          } catch (err) {
            console.error(`[PAYMENT RECONCILE SWEEP] Reconciliation failed for session ${session.id}:`, err);
          }
        }
      }
    } catch (err) {
      console.error('[PAYMENT RECONCILE SWEEP] Sweep failed:', err);
    }
  }
  (app as any).__reconcilePendingPaymentSessions = reconcilePendingPaymentSessions;

  return app;
}

// --- SECURE HELPERS ---

// Claim IDs were previously 4 digits ('CLM-1000'..'CLM-9999', ~9,000
// possible values) with no collision handling â€” a birthday-paradox
// collision (two random draws landing on the same 4-digit code, causing a
// legitimate owner's claim submission to fail with a DB primary-key error)
// becomes likely after only ~100-150 claims have ever been created, which
// is nowhere near the platform's national-scale ambitions. Widened to 6
// digits (900,000 possible values, collision-likely only after tens of
// thousands of claims) and wrapped in a check-and-retry loop so that even
// a rare collision is silently avoided instead of surfacing as a 500 to
// the owner mid-submission.
async function generateUniqueClaimId(maxAttempts: number = 5): Promise<string> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const candidate = 'CLM-' + Math.floor(100000 + Math.random() * 900000).toString();
    const existing = await db.getClaim(candidate);
    if (!existing) return candidate;
    console.warn(`[CLAIM ID GENERATION] Collision on ${candidate}, retrying (attempt ${attempt + 1}/${maxAttempts}).`);
  }
  // Extremely unlikely fallback: timestamp-suffixed to guarantee uniqueness.
  return 'CLM-' + Date.now().toString(36).toUpperCase();
}

async function checkClaimExpiry(claim: any): Promise<any> {
  // 24-HOUR CLAIM PAYMENT WINDOW (config/paymentWindows.ts). A claimant who logs
  // out, closes the browser or simply returns later keeps the claim for a full
  // day; only the individual short-lived STK session expires quickly, and that
  // never expires the claim.
  if (claim.status === 'pending_payment' && claim.agent_confirmed_at) {
    if (hasClaimPaymentWindowElapsed(claim.agent_confirmed_at)) {
      console.log(`[INLINE-CHECK] Claim ${claim.id} payment window expired. Expiring now.`);
      try {
        const expired = await db.expirePendingPaymentClaim(claim.id);
        if (expired) {
          await db.recordPaymentStrike(claim.owner_phone, claim.id);
        }
        // Get updated claim (authoritative state â€” the claim may have been
        // confirmed paid by a webhook that won the expiry race while we read).
        const updated = await db.getClaim(claim.id);
        if (updated) {
          return updated;
        }
      } catch (err) {
        console.error("Failed to expire claim inline:", err);
      }
    }
  }
  return claim;
}

// P0: automatic retry sweep for social publications. Only ever picks up
// 'retryable_failure' rows past their scheduled next_attempt_at â€” never
// 'unknown' (an unknown outcome might already have succeeded on the
// provider's side; auto-retrying risks a duplicate post â€” see the
// PublicationOutcome comment in services/social.ts) and never
// 'permanent_failure' (won't succeed on retry without a human fixing
// configuration first). Both of those are left for admin manual retry
// instead (POST /api/admin/social/:id/retry). Only 'found_notice' rows are
// retried here â€” see the SCOPE NOTE on SocialService.retryFoundNoticePost.
// P1: data retention (docs/DATA_RETENTION_POLICY.md). Purges handover
// evidence photos past their documented retention window (default 2
// years past a claim's release) â€” a real, concrete implementation of the
// "automated deletion/anonymization" the policy calls for, rather than
// leaving the whole thing as a document nobody enforces. Deliberately
// narrow in scope: only handover photos, only for status='released'
// claims (a disputed/held claim is never eligible regardless of age â€”
// see the comment on getClaimsWithExpiredHandoverPhotos). The other
// categories in the policy document remain documented-but-not-yet-
// automated by design; each needs its own scoped sweep and its own
// tests, the same way this one was built, rather than one large
// unreviewed sweep across every category at once.
const HANDOVER_PHOTO_RETENTION_DAYS = 730; // 2 years â€” see docs/DATA_RETENTION_POLICY.md
/**
 * N9 â€” the notification retry sweep.
 *
 * Deliberately a thin wrapper: all the real work (claim, reconstruct, dispatch,
 * record) lives in services/notificationRetry.ts, and the sweep's only job is to
 * trigger it on a timer. Wrapped in try/catch exactly like every other sweep in
 * this file so a failure can never take the server process down.
 */
async function notificationRetrySweep() {
  try {
    const outcome = await runNotificationRetrySweep();
    if (outcome.claimed > 0) {
      console.log(`[NOTIFICATION RETRY SWEEP] Claimed ${outcome.claimed}, sent ${outcome.sent}.`);
    }
  } catch (err) {
    console.error('[NOTIFICATION RETRY SWEEP] Sweep failed:', err);
  }
}

async function handoverEvidenceRetentionSweep() {
  try {
    const expiredClaimIds = await db.getClaimsWithExpiredHandoverPhotos(HANDOVER_PHOTO_RETENTION_DAYS);
    for (const claimId of expiredClaimIds) {
      try {
        await db.purgeHandoverPhoto(claimId);
        await db.logAudit('SYSTEM', 'HANDOVER_PHOTO_RETENTION_PURGE', `Claim ${claimId}: handover evidence photo purged â€” past its ${HANDOVER_PHOTO_RETENTION_DAYS}-day retention window per data retention policy.`);
      } catch (err) {
        console.error(`[HANDOVER PHOTO RETENTION SWEEP] Failed to purge photo for claim ${claimId}:`, err);
      }
    }
    if (expiredClaimIds.length > 0) {
      console.log(`[HANDOVER PHOTO RETENTION SWEEP] Purged ${expiredClaimIds.length} expired handover photo(s).`);
    }
  } catch (err) {
    console.error('[HANDOVER PHOTO RETENTION SWEEP] Sweep failed:', err);
  }
}

async function socialRetrySweep() {
  try {
    // Emergency pause applies to automatic retries as well as new broadcasts.
    if (await SocialService._isPublishingPaused()) return;
    // A crashed worker may have sent the provider request before disappearing.
    // Expired retry leases become 'unknown' for human reconciliation, never an
    // automatic resend that could duplicate a post.
    await db.markStaleSocialPublicationAttemptsUnknown(new Date(Date.now() - 30 * 60 * 1000));
    const due = await db.getSocialPublicationsDueForRetry();
    for (const row of due) {
      // Re-check between rows so an operator pause takes effect during a long sweep.
      if (await SocialService._isPublishingPaused()) {
        console.log('[SOCIAL RETRY SWEEP] Publishing pause detected; remaining retries deferred.');
        break;
      }
      if (row.publication_type !== 'found_notice' && row.publication_type !== 'reunited_notice') {
        console.log(`[SOCIAL RETRY SWEEP] Skipping unsupported ${row.platform} ${row.publication_type} for item ${row.item_id}; no automatic retry handler is registered.`);
        continue;
      }
      const claimed = await db.claimSocialPublicationForRetry(row.id);
      if (!claimed) {
        console.log(`[SOCIAL RETRY SWEEP] Another worker claimed ${row.platform} ${row.publication_type} for item ${row.item_id}; skipping this duplicate sweep candidate.`);
        continue;
      }
      console.log(`[SOCIAL RETRY SWEEP] Retrying ${claimed.platform} ${claimed.publication_type} for item ${claimed.item_id} (attempt ${claimed.attempt_count + 1}).`);
      try {
        await SocialService.retryPublication(claimed.item_id, claimed.platform, claimed.publication_type, {
          text: claimed.preview_text,
          sensitive: claimed.preview_sensitive,
          imageMode: claimed.preview_image_mode as 'sensitive_blurred_preview' | 'sensitive_placeholder' | 'verified_item_photo' | 'none',
          photoHash: claimed.preview_photo_hash,
          graphicPhotoUrl: claimed.graphic_photo_url,
        });
      } catch (err) {
        console.error(`[SOCIAL RETRY SWEEP] Unexpected error retrying ${claimed.platform} ${claimed.publication_type} for item ${claimed.item_id}:`, err);
      }
    }
  } catch (err) {
    console.error('[SOCIAL RETRY SWEEP] Sweep failed:', err);
  }
}

// ---------------------------------------------------------------------------
// DURABLE PAYMENT RECONCILIATION — sweep policy.
//
// A completed M-Pesa payment must not depend on the claimant keeping the
// browser open, on a 90-second frontend poll, or on a single webhook delivery.
// RECONCILE_MIN_INTERVAL_MS throttles how often a SINGLE provider invoice is
// re-queried (avoiding hammering IntaSend across poll-heavy periods), and
// RECONCILE_MAX_PER_SWEEP bounds the work a single sweep run may do so a large
// backlog can never hold the process.
// ---------------------------------------------------------------------------
const RECONCILE_MIN_INTERVAL_MS = 30 * 1000; // at most one provider query per invoice per 30s
const RECONCILE_MAX_PER_SWEEP = 25;
// invoice id -> epoch ms of the last reconciliation attempt made in this process
const lastReconcileAttemptByInvoice = new Map<string, number>();

// ---------------------------------------------------------------------------
// CONFIRMED-SESSION REPAIR BUDGET.
//
// A session already in `confirmed` is a TERMINAL provider fact: the collection
// completed, so re-asking the provider cannot change its answer. It is selected
// by the shared predicate ONLY so a session stranded against an UNPAID claim
// remains reachable — a state the pre-atomic confirmation path could produce.
//
// Because the provider's answer cannot change, that repair is attempted a small,
// bounded number of times per process instead of on every 60-second sweep
// forever. This keeps the (deliberately non-ordinary) repair log from becoming a
// repeating poll and avoids pointless provider traffic, while an operator can
// still force a retry by restarting the process or by the claimant opening the
// payment status route, which is throttled separately.
//
// It applies to NOTHING else: `pending`/`expired` selection, throttling, ordering
// and every ordinary path are byte-identical to their previous behaviour.
// ---------------------------------------------------------------------------
const RECONCILE_CONFIRMED_REPAIR_MAX_ATTEMPTS = 3;
// session id -> repair attempts made in this process
const confirmedSessionRepairAttempts = new Map<string, number>();

async function expireStaleClaims() {
  try {
    const allClaims = await db.getClaims();
    const now = Date.now();
    for (const claim of allClaims) {
      if (claim.status === 'pending_payment' && claim.agent_confirmed_at) {
        // 24-HOUR claim payment window (config/paymentWindows.ts) — not the
        // 15-minute STK session window.
        if (hasClaimPaymentWindowElapsed(claim.agent_confirmed_at, now)) {
          console.log(`[SWEEP] Claim ${claim.id} payment window expired. Transitioning status and recording strike for ${maskPhoneForLog(claim.owner_phone)}`);
          try {
            const expired = await db.expirePendingPaymentClaim(claim.id);
            if (expired) {
              await db.recordPaymentStrike(claim.owner_phone, claim.id);
            }
          } catch (err) {
            console.error(`Failed to expire claim ${claim.id} in sweep:`, err);
          }
        }
      }
    }
  } catch (err) {
    console.error("Error in expireStaleClaims sweep:", err);
  }
}

/**
 * Actually moves money for a claim that has already won the
 * attemptSettlementRelease() lock (status='releasing'): sends the real
 * IntaSend split disbursement, then finalizes the ledger/claim on success,
 * or reverts the lock on failure so an explicitly-approved retry can try again.
 *
 * D-2B-B-E — this is the ONLY function that submits a settlement payout, and it
 * is reached only after attemptSettlementRelease() has proven, in the database,
 * that a durable administrator approval exists and the review window has
 * elapsed. It is called by the two admin routes (the supported
 * POST /api/admin/claims/:id/settlement/initiate and the legacy
 * POST /api/admin/claims/:id/release-settlement, which delegates to the same
 * rule); the periodic releaseDueSettlements sweep no longer calls it at all.
 * It re-checks the claim's approval and lock state, and the item's hold state,
 * from the database immediately before the provider call.
 */
async function executeClaimSettlement(
  claimId: string,
  initiatedBy: string = 'SYSTEM',
): Promise<{
  success: boolean;
  message: string;
  reason_code?: SettlementRefusalCode;
  next_action?: string;
  automatic_retry?: false;
}> {
  /** One truthful refusal, with a stable code and an operator action. */
  const refuse = (code: SettlementRefusalCode, detail?: string | null) => {
    const body = settlementRefusalBody(code, detail);
    return {
      success: false as const,
      message: body.operator_message,
      reason_code: body.reason_code,
      next_action: body.next_action,
      automatic_retry: false as const,
    };
  };

  if (await isPlatformOperationPaused(pauseSettingKey('payouts'))) {
    // The claim has already won the attemptSettlementRelease() lock
    // (status='releasing') by the time this function is called - reverting
    // it back to 'pending_settlement' here (the same mechanism already used
    // below for an unresolved payout) is what keeps this safe for every caller
    // (the initiate route and the legacy release route): no path moves any real
    // money while paused, and the claim is not left stuck in 'releasing' with
    // nothing to unstick it. Reverting cannot resubmit a payout: eligibility is
    // per row (payout_outcome), never claim state. Nothing retries it on a
    // timer - resuming payouts and initiating again is an operator action.
    await db.revertSettlementRelease(claimId);
    await db.logAudit('SYSTEM', 'SETTLEMENT_SKIPPED_PAYOUTS_PAUSED', `Claim ${claimId}: settlement release skipped â€” payouts are paused platform-wide. Reverted to pending_settlement; it is NOT retried automatically, so the approved payout must be initiated again once payouts resume.`);
    return refuse('payout_paused');
  }

  // E3A - A LOCAL FAILURE MUST NOT STRAND THE CLAIM.
  //
  // This function is only ever called AFTER attemptSettlementRelease() won the
  // lock, so the claim is already in the transient 'releasing' state. Returning
  // early here (missing item/agent/category - a data-integrity failure, not a
  // provider one) used to leave the claim in 'releasing' forever: the due-claim
  // queue only selects 'pending_settlement', so nothing would ever look at it
  // again, and the payout rows were not even inspected.
  //
  // Giving the lock back is safe BECAUSE retry eligibility is decided per payout
  // ROW and never by claim state: the next attempt re-reads the rows and may
  // only submit ones that positively record 'not_submitted', and each of those
  // must first win its own pre-submission compare-and-swap. Reverting a claim
  // therefore cannot re-send a row that may already have moved money.
  const abandonRelease = async (
    reason: string,
    code: SettlementRefusalCode = 'claim_data_unreadable',
  ) => {
    await db.revertSettlementRelease(claimId);
    await db.logAudit('SYSTEM', 'SETTLEMENT_RELEASE_ABANDONED', `Claim ${claimId}: settlement could not proceed (${code}: ${reason}). Release lock returned to pending_settlement; no payout was submitted by this attempt and eligibility is re-decided per row.`);
    const refusal = refuse(code, reason);
    return { ...refusal, message: `Settlement could not proceed: ${reason} ${refusal.next_action}` };
  };

  const claim = await db.getClaim(claimId);
  if (!claim) return await abandonRelease('claim not found.', 'claim_not_found');
  const item = await db.getItem(claim.item_id);
  if (!item) return await abandonRelease('the item for this claim no longer exists.', 'item_missing');
  const agent = item.assigned_agent_id ? await db.getAgent(item.assigned_agent_id) : null;
  if (!agent) return await abandonRelease('the agent assigned to this item could not be resolved.', 'agent_missing');
  const category = item.category_id ? await db.getCategory(item.category_id) : null;
  if (!category) return await abandonRelease('the category for this item could not be resolved.', 'category_missing');

  let finderShare = parseFloat(String(category.finder_share));
  let agentShare = parseFloat(String(category.agent_share));
  if (item.locked_finder_share !== undefined && item.locked_finder_share !== null && item.locked_agent_share !== undefined && item.locked_agent_share !== null) {
    const lockedFinder = Number(item.locked_finder_share);
    const lockedAgent = Number(item.locked_agent_share);
    if (!isNaN(lockedFinder) && !isNaN(lockedAgent) && lockedFinder >= 0 && lockedAgent >= 0) {
      finderShare = lockedFinder;
      agentShare = lockedAgent;
    }
  }

  // E3A - SUBMISSION ELIGIBILITY.
  //
  // A recipient is only sent to the provider when its ledger row is still
  // bookable AND its recorded submission history says "never submitted" (see
  // isPayoutSubmittable in src/config/payoutOutcomes.ts). 'pending' on its own
  // is NOT sufficient any more, because it also covers:
  //   * a row the provider already ACCEPTED (the individual transfer is not
  //     confirmed yet), and
  //   * a row whose outcome is UNKNOWN (timeout / transport / provider 5xx),
  //     where the request may already have been executed,
  // and re-sending either of those can move the same money twice.
  //
  // A row that is not eligible is never silently dropped: it is reported below
  // as unresolved, the claim is returned to pending_settlement, and the row is
  // recorded for provider reconciliation.
  const claimLedgerRows = await db.getLedgerEntriesForClaim(claimId);
  const finderRow = claimLedgerRows.find(r => r.type === 'finder_payout');
  const agentRow = claimLedgerRows.find(r => r.type === 'agent_payout');

  const candidates: Array<{
    row: LedgerEntry;
    payload: { destination: string; amount: number; payoutMethodType?: string; recipientType: 'finder' | 'agent' };
  }> = [];
  if (finderRow) {
    candidates.push({
      row: finderRow,
      payload: { destination: item.finder_phone, payoutMethodType: 'Personal M-Pesa', amount: finderShare, recipientType: 'finder' },
    });
  }
  if (agentRow) {
    candidates.push({
      row: agentRow,
      payload: { destination: agent.mpesa_till_or_paybill, payoutMethodType: agent.payout_method_type || 'Till Number', amount: agentShare, recipientType: 'agent' },
    });
  }

  const submittable = candidates.filter(c => isPayoutSubmittable(c.row));

  // BATCH 1 CORRECTION B — EVERY OUTSTANDING REQUIRED LEG, NOT ONLY THE
  // SUBMITTABLE ONES.
  //
  // The phone-only destination policy has to hold for the WHOLE claim, not just
  // for the rows THIS attempt happens to be able to send. `submittable` selects
  // only rows whose submission history positively records "never submitted"
  // (isPayoutSubmittable), so a required leg that is still outstanding but
  // already 'submitting' / 'accepted' / 'unknown' / 'rejected' is EXCLUDED from
  // it - and evaluating destination eligibility over that set alone would let
  // this attempt submit the OTHER, eligible leg while an unpayable leg stayed
  // outstanding. The claim would then be paid one-sidedly, and the unpayable leg
  // could never be corrected and paid afterwards, because the money for the
  // claim would already have left.
  //
  // Eligibility is therefore evaluated over EVERY REQUIRED LEG THAT IS NOT YET
  // COMPLETED. The required legs are exactly the `finder_payout` and
  // `agent_payout` rows booked for this claim by enterPendingSettlement(), which
  // books one of each unconditionally - the same two rows the submission
  // eligibility above and the unresolved-payout check below are built from.
  //
  // A 'completed' leg is terminal and is deliberately EXCLUDED here: it is not
  // re-evaluated and not reclassified by this guard, and it can never be
  // resubmitted anyway (isPayoutSubmittable requires status 'pending'). This
  // expression is the same "outstanding" definition used by the unresolved-payout
  // check below and by finalizeSettlement() in db/database.ts.
  //
  // This change only ever WIDENS the set of refusals; it never adds a leg to the
  // provider batch, which stays exactly `submittable`.
  const outstandingLegs = candidates.filter(c => c.row.status !== 'completed');

  if (submittable.length > 0) {
    // D-2B-B-E — RE-READ THE DECIDING STATE IMMEDIATELY BEFORE SUBMITTING.
    //
    // Everything above was read at the start of this call. Between that read and
    // the provider call a dispute can be filed, a court/legal hold or a
    // suspected-theft flag can be placed on the item, a competing worker can win
    // the release lock, or an operator can revert it. The provider is the one
    // place where a stale decision is irreversible, so the two facts that
    // authorize a payout are re-checked HERE, from the database, rather than
    // trusted from the earlier values:
    //   * the claim is still in the transient 'releasing' lock this attempt took
    //     (a released, disputed, frozen or reverted claim must not be paid), and
    //     it still carries the durable administrator approval that authorized it
    //     — a missing approval is a hard stop, never an inference;
    //   * the item it belongs to is not under 'suspected_stolen'/'legal_hold'
    //     review (items.status). A hold is a legal/operational stop, not a UI
    //     hint, and it must fail closed even if it lands after approval.
    // Any failure gives the release lock back through abandonRelease(), which
    // never re-sends a payout row (retry eligibility is per ledger row and per
    // payout_outcome, never claim state).
    const preSubmitClaim = await db.getClaim(claimId);
    if (!preSubmitClaim) {
      return await abandonRelease('the claim could not be re-read before payout submission.', 'claim_data_unreadable');
    }
    if (preSubmitClaim.status !== 'releasing') {
      return await abandonRelease(
        `the claim is no longer in the 'releasing' state (it is '${preSubmitClaim.status}').`,
        'release_state_changed',
      );
    }
    if (preSubmitClaim.settlement_approved_at == null) {
      return await abandonRelease(
        'the durable administrator approval required to submit a payout is missing.',
        'durable_approval_missing',
      );
    }
    const preSubmitItem = await db.getItem(preSubmitClaim.item_id);
    if (!preSubmitItem) {
      return await abandonRelease('the item for this claim could not be re-read before payout submission.', 'item_missing');
    }
    if (preSubmitItem.status === 'suspected_stolen' || preSubmitItem.status === 'legal_hold') {
      return await abandonRelease(`the item is under '${preSubmitItem.status}' review.`, 'item_on_hold');
    }

    // BATCH 1 - PHONE-ONLY PAYOUT DESTINATION ELIGIBILITY (LAUNCH POLICY).
    //
    // The launch policy pays PERSONAL M-PESA PHONE DESTINATIONS ONLY, on both
    // legs. The recipients' stored values are free-form text the platform does
    // not control: an agent's `mpesa_till_or_paybill` may hold a Till number, a
    // Paybill number, a Pochi la Biashara handle, a blank value or a malformed
    // number, and the finder's recorded phone may be anything the report form
    // accepted. Sending any of those to the B2C disbursement endpoint is a
    // request the provider cannot execute as intended - at best a refusal, at
    // worst money to an account nobody verified.
    //
    // So the guard runs HERE, on freshly re-read state, BEFORE the per-row
    // markers and before the request body is built: the same seam, and the same
    // recovery, as the production wallet gate below. It asks the pure predicate
    // in config/payoutDestinations.ts, which requires
    //   * a destination that normalises to exactly `254` followed by nine
    //     digits, and
    //   * the single supported method, `Personal M-Pesa`,
    // and refuses everything else (Till, Paybill, Pochi la Biashara, unknown or
    // differently-cased methods, missing/malformed/non-Kenyan numbers).
    //
    // ALL-OR-NOTHING: eligibility is evaluated across EVERY required leg of the
    // claim that is not already completed (see `outstandingLegs` above - NOT
    // only the rows this attempt can submit), and ONE ineligible leg aborts the
    // whole batch. No
    // partial or mixed batch is ever sent - a valid finder leg is never paid
    // alongside an ineligible agent leg. Every refused leg is named in a system
    // audit row, with a MASKED destination and a reason code, so an operator can
    // see exactly which recipient to correct. Nothing is marked as submitted, so
    // a corrected destination can still be paid by a later initiation.
    //
    // WHAT THIS GUARD IS NOT: a FORMAT and PERMITTED-METHOD check only. It does
    // not verify that the number is registered with M-Pesa, that it belongs to
    // the intended person, or that the provider will accept it for this
    // transfer - those remain provider and operator responsibilities.
    // BATCH 1 CORRECTION B: the batch checked here is the set of OUTSTANDING
    // required legs, not `submittable`. A leg that is outstanding but not
    // submittable (already 'submitting' / 'accepted' / 'unknown' / 'rejected')
    // would otherwise be invisible to this guard, which is exactly how an
    // eligible leg could be paid while an unpayable leg stayed behind. Treating
    // it as part of the batch makes the policy hold for the claim as a whole.
    const destinationEligibility = resolvePayoutBatchEligibility(outstandingLegs.map((candidate) => candidate.payload));
    if (!destinationEligibility.eligible) {
      const refusal = destinationEligibility.ineligible.map(describePayoutDestinationRefusal).join('; ');
      await db.logAudit(
        'SYSTEM',
        'PAYOUT_DESTINATION_NOT_ELIGIBLE',
        `Claim ${claimId}: payout NOT submitted - ${refusal}. The launch policy pays Kenyan personal M-Pesa phone destinations only (254 followed by nine digits) and requires the "Personal M-Pesa" method on both legs. No batch was submitted and no payout row was marked as submitted; correct the recipient's payout destination and initiate the payout again.`
      );
      return await abandonRelease(
        `a payout destination is not eligible under the phone-only payout policy (${refusal}).`,
        'destination_not_eligible',
      );
    }
    // BATCH 1.1 — PAY WHAT THE LEDGER BOOKED, TO THE DESTINATION IT BOOKED.
    //
    // WHAT THIS FIXES. The amounts in `claimed` are NOT read from the ledger:
    // they are recomputed above from `item.locked_finder_share` /
    // `item.locked_agent_share`, falling back to the CURRENT `category.*_share`
    // when an item's locked shares are NULL (items reported before locking
    // existed). The ledger rows keep the amounts booked at handover. If the
    // category was edited after a legacy item was booked, the transfer would
    // send a different amount from the one recorded, and
    // `finalizeSettlement()` would still mark the booked row 'completed' —
    // money out that the ledger does not describe.
    //
    // The destinations have the same shape of gap, but the opposite way round:
    // `ledger.phone_or_till` is a booking-time SNAPSHOT (written once by
    // enterPendingSettlement and never rewritten, not even by
    // recordPayoutAttempt), while `claimed` carries the CURRENTLY stored
    // `items.finder_phone` / `agents.mpesa_till_or_paybill`. An agent who
    // activates a new payout destination after booking — a supported flow —
    // would otherwise be paid at the new number with a ledger row that records
    // the old one.
    //
    // THE RULE. Every OUTSTANDING required leg (the same set the destination
    // policy and finalizeSettlement() use, not only the submittable ones) must
    // match its own booked row on BOTH amount (at the ledger's currency
    // precision, NUMERIC(10,2)) and destination (in canonical phone form).
    // Comparison is delegated to config/settlementPayoutIntegrity.ts.
    //
    // ALL-OR-NOTHING. One mismatch refuses the WHOLE claim payout: no leg is
    // sent, not even the matching one. Half a claim cannot be corrected after
    // the money leaves, and `submittable` is deliberately not narrowed to the
    // matching legs.
    //
    // FAIL-CLOSED, BEFORE ANY DURABLE MARKER. The refusal happens here — before
    // `markPayoutSubmissionStarted()` and before the request body exists — and
    // goes back through abandonRelease(), so the claim returns to
    // pending_settlement with every payout row still 'pending' /
    // 'not_submitted'. It is NEVER a silent correction: no ledger amount is
    // rewritten and nothing is marked completed. A later initiation re-runs the
    // same check, so a corrected item/category can still be paid.
    //
    // The refusal text carries ledger row ids, amounts and MASKED destinations
    // only (the module masks with the platform's own helper), so it is safe for
    // the audit log and the operator response.
    const ledgerIntegrity = resolveSettlementPayoutIntegrity(
      outstandingLegs.map((candidate) => ({
        recipientType: candidate.payload.recipientType,
        ledgerEntryId: candidate.row.id,
        bookedAmount: candidate.row.amount,
        bookedDestination: candidate.row.phone_or_till,
        plannedAmount: candidate.payload.amount,
        plannedDestination: candidate.payload.destination,
      })),
    );
    if (!ledgerIntegrity.ok) {
      if (ledgerIntegrity.amountMismatches.length > 0) {
        await db.logAudit(
          'SYSTEM',
          'PAYOUT_AMOUNT_MISMATCH',
          `Claim ${claimId}: payout NOT submitted - ${ledgerIntegrity.amountMismatches.join('; ')}. ` +
          `Refused BEFORE any payout row was marked as submitted and before any provider request: nothing was sent, nothing was paid and no ledger amount was rewritten. ` +
          `The amount a transfer carries must be the amount booked for that row; correct the item's locked shares (or the category, for an item booked before shares were locked) so the booked and payable amounts agree, then initiate the settlement again.`
        );
      }
      if (ledgerIntegrity.destinationMismatches.length > 0) {
        await db.logAudit(
          'SYSTEM',
          'PAYOUT_DESTINATION_MISMATCH',
          `Claim ${claimId}: payout NOT submitted - ${ledgerIntegrity.destinationMismatches.join('; ')}. ` +
          `The ledger row's phone_or_till is the destination this payout was booked for; the currently stored recipient destination is different. ` +
          `Refused BEFORE any payout row was marked as submitted and before any provider request: nothing was sent and nothing was paid. ` +
          `Destinations are masked in this record. An administrator must review the recipient's payout destination before this claim is paid.`
        );
      }
      return await abandonRelease(
        `the payout about to be submitted does not match what the ledger booked (${[
          ...ledgerIntegrity.amountMismatches,
          ...ledgerIntegrity.destinationMismatches,
        ].join('; ')}). No leg of this claim was sent.`,
        ledgerIntegrity.amountMismatches.length > 0
          ? 'ledger_amount_mismatch'
          : 'ledger_destination_mismatch',
      );
    }

    // BATCH 3 — PAY WHAT THE ADMINISTRATOR APPROVED, NOT SOMETHING ELSE.
    //
    // The durable approval now records WHAT it authorized (the payout total and
    // the exact ledger rows), in the same transaction as the sign-off itself.
    // This compares that snapshot with the claim's payout rows before anything is
    // marked as submitted:
    //   * a changed amount, a changed/re-booked row, a half-written snapshot or
    //     unreadable rows REFUSES the whole payout through abandonRelease();
    //   * an approval recorded BEFORE this batch carries no snapshot. That is
    //     reported as `legacy_approval` and audited, NOT refused: approval is
    //     immutable, so refusing would permanently block a legitimately approved
    //     payout. It remains bound to its booked rows by the integrity check
    //     immediately above.
    //
    // The comparison is pure (config/settlementAuthorizationSnapshot.ts), so the
    // whole refusal matrix is unit-tested; this seam only supplies the data.
    const authorizationVerdict = compareSettlementAuthorization(
      {
        authorizedTotal: claim.settlement_authorized_total ?? null,
        authorizedLedgerIds: claim.settlement_authorized_ledger_ids ?? null,
      },
      claimLedgerRows
        .filter(row => row.type === 'finder_payout' || row.type === 'agent_payout')
        .map(row => ({
          ledgerEntryId: row.id,
          recipientType: row.type === 'agent_payout' ? ('agent' as const) : ('finder' as const),
          amount: row.amount,
        })),
    );
    if (!authorizationVerdict.ok) {
      // Explicit narrowing: the verdict is a union of two successes and one
      // refusal, and the refusal is the only member that carries a message.
      const refusal = authorizationVerdict as Extract<SettlementAuthorizationVerdict, { ok: false }>;
      await db.logAudit(
        'SYSTEM',
        'SETTLEMENT_AUTHORIZATION_MISMATCH',
        `Claim ${claimId}: payout NOT submitted - ${refusal.message}. ` +
        `Refused BEFORE any payout row was marked as submitted and before any provider request: nothing was sent and nothing was paid. ` +
        `The approved payout and the payout about to be submitted must be the same amount, to the same ledger rows; an administrator must review the claim and the approval on file.`
      );
      return await abandonRelease(
        `the payout does not match the settlement approval (${refusal.code}). No leg of this claim was sent.`,
        refusal.code === 'incomplete_snapshot' ||
          refusal.code === 'unparseable_snapshot' ||
          refusal.code === 'unreadable_authorized_total' ||
          refusal.code === 'current_legs_unreadable'
          ? 'approval_snapshot_unreadable'
          : 'approval_snapshot_mismatch',
      );
    }
    if (authorizationVerdict.code === 'legacy_approval') {
      await db.logAudit(
        'SYSTEM',
        'SETTLEMENT_AUTHORIZATION_SNAPSHOT_MISSING',
        `Claim ${claimId}: the settlement approval on file predates the approval snapshot (Batch 3) and records no approved total or payout rows. ` +
        `The payout proceeds bound to the ledger rows booked at handover (the Batch 1.1 integrity check above), which is the strongest record available for this approval.`
      );
    }

    // BATCH 1 CORRECTION A — A WOULD-BE SIMULATED PAYOUT IS REFUSED BEFORE ANY
    // DURABLE SUBMISSION MARKER.
    //
    // The service-level gate in triggerIntasendPayout() refuses to fabricate a
    // payout success outside an explicitly recognised simulation environment, and
    // it STAYS exactly where it is as defence in depth. But it runs inside the
    // provider call, i.e. AFTER this executor has already persisted its durable
    // pre-submission markers - so its refusal left the claim parked in the
    // transient 'releasing' lock with both payout rows recorded as 'submitting':
    // unresolved by design, invisible to the due-claim queue, and therefore
    // reachable by no automatic recovery. The refusal has to be decided HERE, at
    // the same seam as the destination and wallet gates below and for the same
    // reason: BEFORE the per-row markers and BEFORE the request body exists.
    //
    // It asks the SAME two predicates the service composes, so there is one
    // simulation policy rather than a second, conflicting one:
    //   * isPayoutSimulationRequired() - this attempt would have to be simulated
    //     (no usable IntaSend secret key: absent, empty, whitespace or
    //     placeholder-shaped). It is the very condition the service's simulation
    //     branch is selected by, so the two cannot drift apart.
    //   * isPaymentSimulationEnvironment() - simulation is permitted in this
    //     environment (exactly 'development' or 'test').
    //
    // WHY A REAL PAYOUT CANNOT BE BLOCKED BY THIS: the refusal is unreachable
    // whenever a genuine, non-placeholder INTASEND_SECRET_KEY is configured.
    // isPayoutSimulationRequired() is false in every environment in that case, so
    // the production HTTP path is untouched - including in a production-like
    // environment, where no simulation is permitted and none is needed.
    //
    // The refusal logs a PII-free reason (the observed NODE_ENV, rendered with
    // the same fail-closed helper the service uses), writes NO marker, calls NO
    // provider, fabricates NO success, and gives the release lock back through
    // abandonRelease() so the claim is not stranded. A row that was already
    // 'submitting', 'accepted', 'unknown', 'rejected' or 'completed' before this
    // attempt is not touched or reset: nothing here writes to a payout row at all.
    const payoutWouldBeSimulated = isPayoutSimulationRequired();
    if (payoutWouldBeSimulated && !isPaymentSimulationEnvironment(process.env.NODE_ENV)) {
      const observedEnv = describeNodeEnvForRefusal(process.env.NODE_ENV);
      await db.logAudit(
        'SYSTEM',
        'PAYOUT_SIMULATION_REFUSED',
        `Claim ${claimId}: payout NOT submitted - the IntaSend secret key is missing or still a placeholder value and NODE_ENV is ${observedEnv}, which is not a payout-simulation environment (only "development" and "test" may simulate). Refused BEFORE any payout row was marked as submitted: no provider request was made, nothing was paid, and the claim was returned to pending_settlement. Configure a real INTASEND_SECRET_KEY, or run with NODE_ENV="development"/"test" for local simulation.`
      );
      return await abandonRelease(
        `this deployment would have to SIMULATE the payout (it holds no usable IntaSend credentials) and NODE_ENV is ${observedEnv}, which is not a payout-simulation environment. A production-like environment must never report a transfer as paid when nothing was sent.`,
        'simulation_not_permitted',
      );
    }
    // PRODUCTION DISBURSEMENT-WALLET CONFIGURATION GUARD
    //
    // Fail-closed gate, enforced BEFORE any payout row is marked as submitted.
    // In production a non-blank, non-placeholder INTASEND_DISBURSEMENT_WALLET_ID
    // is mandatory; a missing or placeholder-shaped value is a hard stop, never a
    // silent settlement-wallet fallback. Non-production environments never
    // enforce this gate here.
    //
    // This check runs after attemptSettlementRelease() has already moved the
    // claim into the transient 'releasing' state, so it MUST give the release
    // lock back the same way every other early-abandonment path does (see
    // abandonRelease below): returning a bare failure would leave the claim
    // stuck in 'releasing', which the reporting-only settlement sweep never
    // reverts automatically.
    const disbursementWalletConfigured =
      process.env.NODE_ENV !== 'production' || isDisbursementWalletConfigured();
    if (!disbursementWalletConfigured) {
      return await abandonRelease(
        'INTASEND_DISBURSEMENT_WALLET_ID is not configured in production. ' +
        'Production payouts require a configured, non-blank, non-placeholder working-wallet ID before initiation.',
        'disbursement_wallet_missing',
      );
    }

    // BATCH 2 — THE PAYOUT WALLET MUST NOT BE THE COLLECTION WALLET.
    //
    // The guard above answers "is a working wallet configured?". This one answers
    // "is the wallet we are about to debit the wallet that receives collections?".
    // It can only answer that when the operator has declared the settlement
    // wallet's identity (INTASEND_SETTLEMENT_WALLET_ID, optional and
    // identity-only); an undeclared value is reported as such and does not block
    // a payout, because inventing an identity would be a guess.
    //
    // WHY IT MATTERS: paying out of the wallet that collects re-creates the
    // provider's default settlement-wallet debit, mixing customer funds with
    // payout float so neither balance can be reconciled. The refusal is
    // all-or-nothing and happens BEFORE markPayoutSubmissionStarted(), so every
    // payout row is still 'not_submitted' and the release lock goes back through
    // abandonRelease() — no provider request is made, and nothing is retried
    // automatically.
    //
    // The audit line names the verdict and MASKED wallet IDs only; the full IDs
    // never enter audit_log.
    const walletRouting = resolveConfiguredPayoutWalletRouting();
    if (!walletRouting.ok) {
      await db.logAudit(
        'SYSTEM',
        'PAYOUT_WALLET_ROUTING_REFUSED',
        `Claim ${claimId}: payout NOT submitted - ${walletRouting.message} [${describePayoutWalletRoutingForAudit(walletRouting)}]. No batch was requested and no payout row was marked as submitted.`
      );
      return await abandonRelease(
        `the payout wallet routing is unsafe (${walletRouting.code}). ` +
        'The working wallet that pays disbursements must be a different wallet from the one that receives collections.',
        'wallet_routing_refused',
      );
    }

    // DURABLE PRE-SUBMISSION MARKERS - persisted BEFORE any network call, one
    // compare-and-swap per row. A row enters the provider batch only if THIS
    // call won its marker, so a competing worker (the sweep racing an
    // administrator's manual release, or two instances) can never submit the
    // same payout attempt independently. If the process dies right after this
    // point the row is left in 'submitting', which is UNRESOLVED and is never
    // re-sent automatically - the window that previously allowed a
    // possibly-executed transfer to be resubmitted is closed.
    const claimed: typeof submittable = [];
    for (const candidate of submittable) {
      if (await db.markPayoutSubmissionStarted(candidate.row.id)) {
        claimed.push(candidate);
      } else {
        await db.logAudit('SYSTEM', 'PAYOUT_ATTEMPT_ALREADY_IN_FLIGHT', `Claim ${claimId}: ${candidate.payload.recipientType} payout row ${candidate.row.id} was already marked as in-flight by another worker - skipped instead of being sent a second time.`);
      }
    }

    if (claimed.length > 0) {
      // BATCH 1 (E) — THE ATTEMPT IS RECORDED IMMEDIATELY BEFORE THE REQUEST.
      //
      // Placed here, after every pre-submission gate and after the per-row
      // submission markers were won, and immediately before
      // triggerIntasendPayout(): the row therefore means "a provider request is
      // being made now", not "someone clicked a button". Destinations are MASKED by
      // the pure formatter, so the audit trail names each recipient strongly enough
      // to reconcile against a provider statement without storing a full phone
      // number or payout target. The ledger row id is included because the ROW, not
      // the claim, is the unit of submission idempotency.
      const attemptedPlan = buildSettlementPayoutPlan({
        claimId,
        paymentReference: claim.payment_reference ?? null,
        legs: claimed.map((c): SettlementPayoutLeg => ({
          ledgerEntryId: c.row.id,
          recipientType: c.payload.recipientType,
          destination: c.payload.destination,
          payoutMethodType: c.payload.payoutMethodType || 'unspecified',
          amount: c.payload.amount,
        })),
      });
      await db.logAudit(
        initiatedBy,
        'CLAIM_SETTLEMENT_PAYOUT_ATTEMPTED',
        `Settlement payout submission starting for claim ${claimId} (authorized by ${initiatedBy}). ${formatSettlementPayoutPlanForAudit(attemptedPlan)}. Destinations are masked; the full values exist only in memory and at the provider.`
      );
      const payoutResult = await PaymentService.triggerIntasendPayout(claimId, claimed.map(c => c.payload));

      for (const result of payoutResult.results) {
        const candidate = claimed.find(c => c.payload.recipientType === result.recipientType);
        if (!candidate) continue; // shouldn't happen - the batch was built from these same rows
        // Provider identifiers are threaded through explicitly. A later
        // uncertain or refused result carries none of its own, and
        // recordPayoutAttempt() additionally preserves whatever is already on
        // the row, so an earlier batch/transaction reference survives for
        // reconciliation instead of being overwritten with null.
        await db.recordPayoutAttempt(candidate.row.id, {
          status: result.status,
          providerBatchId: payoutResult.batchId ?? candidate.row.provider_batch_id ?? null,
          providerFileId: payoutResult.fileId ?? candidate.row.provider_file_id ?? null,
          providerTransactionId: result.providerTransactionId ?? candidate.row.provider_transaction_id ?? null,
          failureReason:
            result.status === 'failed'
              ? 'IntaSend refused this transaction (provider rejection - the transfer was not executed).'
              : result.status === 'pending'
                ? 'IntaSend accepted the batch; the individual transfer is not confirmed complete.'
                : result.status === 'unknown'
                  ? 'IntaSend response was ambiguous (timeout, transport failure or provider error) - the transfer may already have been executed.'
                  : null,
        });
        if (result.status !== 'success') {
          // Never a false completion, and never a promise of an automatic
          // retry: acceptance and ambiguity are both INCONCLUSIVE, so the row
          // is left unresolved and surfaced for provider reconciliation.
          await db.logAudit('SYSTEM', 'PAYOUT_NOT_CONFIRMED', `Claim ${claimId}: ${result.recipientType} payout outcome '${result.status}'. Ledger row ${candidate.row.id} recorded as unresolved - it will NOT be resubmitted automatically.`);
        }
      }
    }
  }

  // Re-check the real state after recording results - never assume the
  // outcome, re-fetch it.
  const refreshedLedgerRows = await db.getLedgerEntriesForClaim(claimId);
  const unresolvedPayout = refreshedLedgerRows.find(
    r => (r.type === 'finder_payout' || r.type === 'agent_payout') && r.status !== 'completed'
  );

  if (unresolvedPayout) {
    // The RELEASE LOCK is given back so the claim is not parked in the
    // transient 'releasing' state - but the payout is NOT re-queued: a later,
    // explicitly-approved initiation re-reads eligibility from the ledger row
    // and finds it ineligible. This payout will NOT be resubmitted automatically.
    // Reverting the CLAIM can never resubmit a PAYOUT, because retry eligibility
    // is decided by payout_outcome, never by claim state.
    await db.revertSettlementRelease(claimId);
    // Named explicitly so an operator does not have to guess whether money
    // moved: 'no submission history recorded' is the fail-closed reading of a
    // legacy row whose outcome column is NULL.
    const outcomeLabel = unresolvedPayout.payout_outcome ?? 'no submission history recorded';
    const unresolvedRefusalCode = classifyUnresolvedPayoutRow(unresolvedPayout);
    const unresolvedRefusal = settlementRefusalBody(
      unresolvedRefusalCode,
      `${unresolvedPayout.type} row ${unresolvedPayout.id}; outcome: ${outcomeLabel}`,
    );
    await db.logAudit('SYSTEM', 'PAYOUT_RECONCILIATION_REQUIRED', `Claim ${claimId}: ${unresolvedPayout.type} payout row ${unresolvedPayout.id} is unresolved (outcome: ${outcomeLabel}). Claim returned to pending_settlement. No automatic resubmission - verify with IntaSend before reissuing.`);
    // BATCH 1 (E) — the operator-facing outcome of this attempt, distinct from the
    // internal reconciliation flag above. Attributed to the administrator who
    // authorized the attempt.
    await db.logAudit(
      initiatedBy,
      'CLAIM_SETTLEMENT_PAYOUT_UNRESOLVED',
      `Claim ${claimId}: payout outcome UNRESOLVED (${unresolvedPayout.type} row ${unresolvedPayout.id}, outcome: ${outcomeLabel}). The claim was returned to pending_settlement and nothing is resubmitted automatically; verify with IntaSend before reissuing.`
    );
    return {
      success: false,
      message: `Settlement not completed — ${unresolvedPayout.type} payout row ${unresolvedPayout.id}. ${unresolvedRefusal.operator_message}`,
      reason_code: unresolvedRefusal.reason_code,
      next_action: unresolvedRefusal.next_action,
      automatic_retry: false,
    };
  }

  const finalized = await db.finalizeSettlement(claimId);
  if (!finalized.success) {
    // Deliberately NOT reverting here â€” the real M-Pesa payouts already went
    // out (every finder_payout/agent_payout row is confirmed 'completed' at
    // this point). Leaving the claim in 'releasing' keeps it locked and
    // flags it for manual admin reconciliation rather than risking a
    // duplicate payout via an automatic retry.
    await db.logAudit('SYSTEM', 'SETTLEMENT_FINALIZE_DB_FAILURE_AFTER_PAYOUT', `Claim ${claimId}: all payouts confirmed but finalizeSettlement failed: ${finalized.message}. Left in 'releasing' â€” requires manual admin review.`);
    // BATCH 1 (E) — its own outcome, because "the provider paid but the claim was
    // not recorded" is neither a confirmation nor an unresolved provider result.
    await db.logAudit(
      initiatedBy,
      'CLAIM_SETTLEMENT_PAYOUT_RECORDING_FAILED',
      `Claim ${claimId}: every required payout leg is recorded completed, but the settlement could not be finalized (${finalized.message}). The claim is left in 'releasing' for manual review; nothing is retried automatically.`
    );

    return refuse('payout_recording_failed', finalized.message);
  }
  // BATCH 3 / P7 - customer notification for the completed claim.
  //
  // Placed here, AFTER the `if (!finalized.success)` early return, so it runs
  // only on the branch where finalizeSettlement actually performed the
  // releasing -> released CAS. `success` is the idempotency guard, so a repeated
  // initiation or a legacy release that finds the claim already released returns
  // early and never notifies twice. This is the single choke point every payout
  // path reaches the claim through: the supported initiate route and the legacy
  // release route (the periodic sweep no longer executes settlement at all).
  // BATCH 1 (E) — CONFIRMED, and confirmed by a RE-READ of the ledger rather than
  // by the fact that a request was sent: finalizeSettlement() only succeeds when
  // every required leg is 'completed'. Attributed to the authorizing operator.
  await db.logAudit(
    initiatedBy,
    'CLAIM_SETTLEMENT_PAYOUT_CONFIRMED',
    `Claim ${claimId}: settlement completed - every required payout leg is recorded completed and the claim moved from 'releasing' to 'released'. Confirmed from the ledger rows, not from the submission request.`
  );
  await produceClaimComplete(claimId);
  return finalized;

}

// Automatic settlement executor. Once a claim's configured handover review
// window has elapsed, the server records a durable SYSTEM approval with the same
// payout-row/amount snapshot used for administrator approvals. The approval and
// the release lock are separate database compare-and-swap operations: a dispute,
// hold or status change between them prevents payout initiation.
async function releaseDueSettlements() {
  try {
    const due = await db.getClaimsDueForSettlement();
    const approved: any[] = [];
    let autoApproved = 0;
    let approvalBlocked = 0;

    for (const claim of due) {
      let eligibleClaim: any = claim;
      if (eligibleClaim.settlement_approved_at == null) {
        // Automatic approval is not a shortcut around the payout preflight.
        // Run the same read-only checks used by the Admin readiness screen,
        // excluding only the approval that this transaction is about to create.
        const item = await db.getItem(claim.item_id);
        const agent = item?.assigned_agent_id ? await db.getAgent(item.assigned_agent_id) : null;
        const category = item?.category_id ? await db.getCategory(item.category_id) : null;
        const ledgerRows = await db.getLedgerEntriesForClaim(claim.id);
        const approvalPayoutRows = ledgerRows.filter(
          (row) => row.type === 'finder_payout' || row.type === 'agent_payout',
        );
        if (
          approvalPayoutRows.length !== 2 ||
          approvalPayoutRows.some(
            (row) => row.status !== 'pending' || row.payout_outcome !== 'not_submitted',
          )
        ) {
          approvalBlocked++;
          console.warn(
            `[SETTLEMENT SWEEP] Claim ${claim.id}: automatic approval requires exactly two untouched payout legs; provider or ledger reconciliation is required first.`,
          );
          continue;
        }
        const payoutsPaused = await isPlatformOperationPaused(pauseSettingKey('payouts'));
        const routing = resolveConfiguredPayoutWalletRouting();
        const preApprovalReadiness = evaluateSettlementReadiness({
          claim,
          item: item ?? null,
          agent: agent ?? null,
          category: category ?? null,
          ledgerRows,
          payoutsPaused,
          simulation: {
            required: isPayoutSimulationRequired(),
            permitted: isPaymentSimulationEnvironment(process.env.NODE_ENV),
          },
          wallet: {
            disbursementConfigured:
              process.env.NODE_ENV !== 'production' || isDisbursementWalletConfigured(),
            routingOk: routing.ok,
            routingCode: routing.code,
          },
          automaticApprovalPending: true,
          now: new Date(),
        });
        if (!preApprovalReadiness.ready) {
          approvalBlocked++;
          console.warn(
            `[SETTLEMENT SWEEP] Claim ${claim.id}: automatic approval held by preflight condition(s) [${preApprovalReadiness.blockers.join(', ')}]; no payout was initiated.`,
          );
          continue;
        }

        const approval = await db.approveSettlement(
          claim.id,
          'SYSTEM_AUTO_REVIEW_WINDOW',
          `Automatic approval after the configured ${SETTLEMENT_DISPUTE_WINDOW_LABEL} handover review period elapsed and all local payout preflight checks passed.`,
        );
        if (!approval.ok && !approval.alreadyApproved) {
          approvalBlocked++;
          console.warn(
            `[SETTLEMENT SWEEP] Claim ${claim.id}: automatic approval was not recorded (${approval.code}); no payout was initiated.`,
          );
          continue;
        }
        eligibleClaim = approval.claim ?? await db.getClaim(claim.id);
        if (approval.ok) {
          autoApproved++;
          console.log(
            `[SETTLEMENT SWEEP] Claim ${claim.id}: automatic approval recorded after the ${SETTLEMENT_DISPUTE_WINDOW_LABEL} review period.`,
          );
        }
      }

      if (eligibleClaim && isAutomaticSettlementCandidate(eligibleClaim, Date.now())) {
        approved.push(eligibleClaim);
      }
    }

    if (due.length > 0) {
      console.log(
        `[SETTLEMENT SWEEP] ${due.length} due claim(s): ${autoApproved} automatically approved, ${approved.length} eligible for payout initiation, ${approvalBlocked} approval(s) blocked.`,
      );
    }

    for (const claim of approved) {
      // A pause is an operational stop, not a reason to create more release
      // locks. Keep the durable approval and let the next unpaused sweep resume.
      if (await isPlatformOperationPaused(pauseSettingKey('payouts'))) {
        console.warn(`[SETTLEMENT SWEEP] Payouts are paused; claim ${claim.id} remains approved and queued.`);
        continue;
      }

      const payoutRows = (await db.getLedgerEntriesForClaim(claim.id)).filter(
        (row) => row.type === 'finder_payout' || row.type === 'agent_payout',
      );
      if (payoutRows.length !== 2 || payoutRows.some(
        (row) => row.status !== 'pending' || row.payout_outcome !== 'not_submitted',
      )) {
        console.warn(`[SETTLEMENT SWEEP] Claim ${claim.id} requires payout reconciliation; no automatic resubmission was attempted.`);
        continue;
      }

      // Atomic status + durable approval + elapsed-deadline CAS. Only one server
      // instance can win, and a dispute/hold/status change makes the update miss.
      const won = await db.attemptSettlementRelease(claim.id);
      if (!won) continue;
      await db.logAudit(
        'SYSTEM',
        'CLAIM_SETTLEMENT_AUTO_INITIATION_STARTED',
        `Claim ${claim.id}: the configured ${SETTLEMENT_DISPUTE_WINDOW_LABEL} review window elapsed and automatic approval was present. The automatic payout executor acquired the release lock; provider submission and outcome are recorded separately.`,
      );
      const result = await executeClaimSettlement(claim.id, 'SYSTEM');
      if (result.success) {
        console.log(`[SETTLEMENT SWEEP] Claim ${claim.id}: automatic payout submission completed; ledger confirmation remains authoritative.`);
      } else {
        console.warn(`[SETTLEMENT SWEEP] Claim ${claim.id}: automatic payout was not confirmed (${result.reason_code || 'internal_error'}). ${result.message}`);
      }
    }

    const stranded = (await db.getClaims()).filter((claim) => claim.status === 'releasing');
    if (stranded.length > 0) {
      console.warn(
        `[SETTLEMENT SWEEP] ${stranded.length} claim(s) remain in 'releasing' and need reconciliation: ` +
        `${stranded.map((claim) => claim.id).join(', ')}`,
      );
    }
  } catch (err) {
    console.error('Error in automatic settlement sweep:', err);
  }
}

// Social-media emergency stop: fails SAFE. If the setting can't be read at
// all (DB hiccup, etc.), we treat that the same as "paused" â€” never publish
// when uncertain, per the doc's fail-safe principle. Only an explicit,
// successfully-read 'false' allows publishing to proceed.
/**
 * CENTRAL CLAIMABILITY RULE â€” the single source of truth for "can this item
 * currently be claimed." Used by both the public search endpoint (to decide
 * what's even shown) and claim submission (to independently re-verify â€”
 * never trust that something visible in a search result is still
 * claimable by the time the request arrives). Do not duplicate this logic
 * inline anywhere else; if a new claimability condition is needed, add it
 * here once.
 */
  // Section: historical vs. active claims. A claim in one of these statuses
  // is a CLOSED attempt â€” an audit/history record, NOT an active reservation
  // on the item. It must never count as a "competing claimant" below:
  // payment expiry (payment_window_expired) in particular is simple
  // abandonment, and the item's own status ('at_agent') already reflects
  // that it is physically back in the agent's custody and claimable again.
  // Treating an expired payment attempt as a live rival claimant used to
  // file a bogus dispute the moment the legitimate owner (or anyone else)
  // tried again â€” payment expiry is not a dispute and not another claimant.
  //
  // The set itself now lives in config/claimStatuses.ts (moved verbatim in
  // Phase 2) so the customer dashboard's Active/History split groups claims by
  // exactly this rule instead of keeping a second, drifting copy.

async function canCreateClaim(item: FoundItem, preFetchedDisputes?: Dispute[]): Promise<{ allowed: boolean; reason: string }> {
  if (!item) return { allowed: false, reason: 'not_found' };
  if (item.withdrawn_at) return { allowed: false, reason: 'no_longer_available' };

  // A Finder's report is NOT a verified found item â€” only an Agent's
  // physical inspection makes it one. 'at_agent' is the only status that
  // represents a physically verified, currently-in-custody item; every
  // other status (awaiting_dropoff, claimed, expired, rejected,
  // suspected_stolen, legal_hold) means "not currently claimable" for a
  // different reason, but the practical rule is the same: only 'at_agent'
  // is eligible.
  if (item.status !== 'at_agent') {
    if (item.status === 'suspected_stolen' || item.status === 'legal_hold') {
      return { allowed: false, reason: item.status };
    }
    if (item.status === 'claimed') {
      return { allowed: false, reason: 'already_recovered' };
    }
    if (item.status === 'expired' || item.status === 'rejected') {
      return { allowed: false, reason: 'no_longer_available' };
    }
    // awaiting_dropoff, or any other pre-verification status.
    return { allowed: false, reason: 'not_physically_verified' };
  }

  if (item.flaggedForReview) {
    return { allowed: false, reason: 'flagged_for_review' };
  }

  // New Finder reports have no category or price at report time. They become
  // claimable only after Agent verification and a positive Admin-owned fee lock.
  // Historical categorized items retain their established compatibility path.
  if (!item.category_id) {
    if (!item.verified_category_id || item.verification_status === 'pending') {
      return { allowed: false, reason: 'category_not_verified' };
    }
    if (item.locked_total_fee == null || Number(item.locked_total_fee) <= 0) {
      return { allowed: false, reason: 'category_price_not_configured' };
    }
  }

  // Section 5 / third-claimant rule: at most one UNRESOLVED ownership
  // dispute per item, and while one is open, no new claims of any kind â€”
  // not just a duplicate from a claimant who's already involved. Without
  // this, a third claimant could slip in after the first two already
  // entered 'disputed' status, since neither of those two claims counts as
  // "active" anymore under the earlier duplicate-detection check alone.
  //
  // PERFORMANCE: a caller iterating many items (the search route) passes
  // preFetchedDisputes from one batched db.getDisputesByItemIds() call
  // instead of every item triggering its own db.getDisputesByItem() query
  // â€” see the comment on that method. Single-item callers (e.g. /pay,
  // /claims/submit) omit it and this falls back to the original per-item
  // query, unchanged.
  const disputes = preFetchedDisputes ?? await db.getDisputesByItem(item.id);
  const hasUnresolvedDispute = disputes.some(d => !d.resolved_at);
  if (hasUnresolvedDispute) {
    return { allowed: false, reason: 'unresolved_dispute' };
  }

  return { allowed: true, reason: 'ok' };
}

// Shared bilingual error messages for canCreateClaim() reasons â€” used
// wherever a claimability check is enforced, so wording doesn't drift
// between call sites.
function claimabilityErrorMessage(reason: string): string {
  const messages: Record<string, string> = {
    not_physically_verified: 'This item has not yet been physically verified by an Agent. Please wait for verification before claiming.',
    suspected_stolen: 'This item requires additional verification before it can be claimed. Please contact support.',
    legal_hold: 'This item requires additional verification before it can be claimed. Please contact support.',
    flagged_for_review: 'This item is still under review. Please try again later.',
    already_recovered: 'This item has already been claimed and recovered.',
    no_longer_available: 'This item is no longer available.',
    unresolved_dispute: 'This item has an unresolved ownership dispute. No further action is accepted until it is resolved.',
    not_found: 'The reported item could not be found.',
  };
  return messages[reason] || 'This item cannot be claimed right now.';
}

async function isSocialPublishingPaused(): Promise<boolean> {
  return isPlatformOperationPaused('social_publishing_paused');
}

// EMERGENCY CONTROLS: before this, 'social_publishing_paused' was the only
// platform-wide pause switch that existed. There was no way for an admin to
// stop new reports, new claims, payment initiation, payout disbursement, or
// handovers without touching code/infrastructure â€” a real gap for the one
// class of situation (suspected fraud ring, a payment-provider incident, a
// bug actively causing harm) where an admin needs to freeze a specific slice
// of the platform in seconds, not by disabling the whole app. Six
// independent scopes, each its own platform_settings row (via the same
// setSetting()/getSetting() pair â€” audited, admin-only, fail-safe already
// used for social publishing), so pausing one never accidentally pauses an
// unrelated flow, and each is a single boolean an admin can flip back.
const PAUSABLE_SCOPES = ['reports', 'claims', 'payments', 'payouts', 'handovers', 'social_publishing'] as const;
type PausableScope = typeof PAUSABLE_SCOPES[number];

function pauseSettingKey(scope: PausableScope): string {
  return `${scope}_paused`;
}

async function isPlatformOperationPaused(settingKey: string): Promise<boolean> {
  try {
    const value = await db.getSetting(settingKey);
    return value === 'true';
  } catch (err) {
    // Same fail-safe rule as the original social-publishing check this
    // generalizes from: if we can't even determine whether an operation is
    // paused, treat it as paused rather than silently letting a
    // report/claim/payment/payout/handover through unchecked.
    console.error(`[EMERGENCY PAUSE CHECK] Failed to read setting '${settingKey}' â€” failing safe (treating as paused):`, err);
    return true;
  }
}

const PAUSED_MESSAGES: Record<PausableScope, string> = {
  reports: 'New item reports are temporarily paused by an administrator. Please try again shortly.',
  claims: 'New claims are temporarily paused by an administrator. Please try again shortly.',
  payments: 'Payments are temporarily paused by an administrator. Please try again shortly.',
  payouts: 'Agent/Finder payouts are temporarily paused by an administrator.',
  handovers: 'Item handovers are temporarily paused by an administrator. Please try again shortly.',
  social_publishing: 'Social publishing is temporarily paused by an administrator.',
};




// ---------------------------------------------------------------------------
// P2-A4 â€” IMPORT GUARD.
//
// This call used to be UNCONDITIONAL, which meant the instant anything
// imported this module the process opened a listening socket, ran the schema
// migration, seeded the admin, started a Vite dev server and launched four
// background sweeps. That is why no runtime HTTP test could ever mount the real
// application: importing it WAS starting it.
//
// Production behaviour is unchanged. `npm run dev` (tsx src/server.ts) and
// `npm start` (node dist/server.cjs) both execute THIS file directly, so
// `process.argv[1]` resolves to this module and the server still boots exactly
// as before. Only an IMPORT by something else â€” a test â€” skips the boot.
//
// The check is deliberately not `require.main === module`: the esbuild bundle
// in dist/ and tsx both satisfy it, but the argv comparison also holds for any
// runner that wraps the entry, and it cannot be fooled by a re-export.
// ---------------------------------------------------------------------------
function isServerEntrypoint(): boolean {
  try {
    const entry = process.argv[1];
    if (!entry) return false;
    // `__filename` is a CommonJS binding: it exists in the esbuild production
    // bundle (dist/server.cjs, `--format=cjs`) but NOT under tsx, which loads
    // this file as ESM because package.json declares `"type": "module"`.
    // Referencing it there raised ReferenceError, the catch below swallowed it,
    // and the guard therefore reported "not the entrypoint" for `npm run dev` —
    // so the app built no Express app and opened no socket at all. Falling back
    // to `import.meta.url` gives the same module identity for the ESM runners;
    // esbuild rewrites `import.meta.url` to the bundle's own file URL for the
    // node/cjs production build, so both runners agree.
    const selfPath =
      typeof __filename === 'string' ? __filename : fileURLToPath(import.meta.url);
    return path.resolve(entry) === path.resolve(selfPath);
  } catch {
    return false;
  }
}

if (isServerEntrypoint()) {
  // Fire up full-stack server
  startServer().catch(err => {
    console.error('[CRITICAL] Return4me server boot failed:', err);
  });
} else {
  // Imported, not executed. Constructing the app is now the CALLER's job via
  // createApp() â€” importing this module has no side effect on the process.
  console.log('[RETURN4ME] server.ts imported without booting (entrypoint guard).');
}

// P2-A4 â€” test seam. createApp() builds the REAL app: the same middleware, the
// same route modules, the same error handlers, in the same order, with no
// socket and no background timers. startServer() remains exported and callable
// for the production entrypoint above.
export { startServer, createApp, isServerEntrypoint };
