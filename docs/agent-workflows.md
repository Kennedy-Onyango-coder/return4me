# Agent workflows

An agent is a physical collection point. This document follows an agent from
registration to handover, and records what each step authorizes and what it
changes.

Agents are the only actors who move items. No owner ever receives an item
directly, and no agent handles an item they are not assigned to.

## Registration

The draft [Agent Code of Conduct](AGENT_CODE_OF_CONDUCT.md) documents the
proposed custody, verification, claimant privacy, handover and payout-related
standards. Incorporate it into Agent onboarding/partner terms after legal review.

Registration runs through the general auth endpoints with `role: 'agent'`. A
new application must include the business name and location, a clear National ID
document photograph, a business/shop-front photograph, a verified business email,
and a valid personal M-Pesa payout phone number.

1. The applicant submits a phone number, business name, location, National ID details,
   a clear National ID photograph, a business/shop-front photograph and the business email.
2. A one-time code is emailed to the agent's address: the verified contact
   address on the account, or — for a phone no agent row holds yet — the address
   given at this step. Both are resolved server-side.
3. The applicant redeems the code, which creates the pending agent row and records
   the address the code was sent to as the account's mailbox. Both required
   photographs are signature-checked and stored before the account is created.
4. An activation email is sent to the agent's contact address.
5. The agent redeems the activation token at `/activate-agent-email`.

The registration response includes `activationRequired`, which is true only for
an agent whose email is not yet verified. The browser makes both photographs
required, and the server independently refuses either missing photograph before
any image upload, geocoding or agent-row creation. The frontend uses it to show a
"check your inbox" state rather than a logged-in console.

Both the OTP and the activation email are required. Since the E1 email migration
the code proves control of the mailbox it was sent to rather than the number — the
number is the key the account is looked up by — and the activation email is the
step that marks that mailbox verified, which is where settlement confirmations are
sent.

Activation email failure returns 503 rather than a successful registration. See
[notifications.md](notifications.md) and [authentication.md](authentication.md).

## Approval

A registered agent is not yet an operational agent. Approval is an administrator
action:

| Endpoint | Purpose |
|---|---|
| `POST /api/admin/agents/:id/approve` | Approve the agent |
| `GET /api/admin/agents/:id/documents` | Review submitted documents |
| `POST /api/admin/agents/:id/location` | Assign a location |
| `POST /api/admin/agents/:id/suspend` | Suspend the agent |
| `POST /api/admin/agents/:id/warn` | Record a warning |

Approval and location assignment are separate steps. An approved agent without an
assigned location has no items to work on, because items are surfaced by
location. The Admin document-review endpoint returns only on-demand, short-lived
preview URLs for the selected agent; missing-document flags are separate from the
private object keys.

## Completing missing documents after approval

An already-approved Agent who predates the mandatory-photo requirement can add
missing evidence from the Agent Hub without creating a second application or
losing approval:

| Endpoint | Purpose |
|---|---|
| `POST /api/agents/documents` | Add one or both missing photographs to the authenticated Agent's own record |

The endpoint requires a currently active Agent session, derives the account only
from the verified token, validates the actual image signature and decoded 5MB
limit, and only fills empty document slots. It cannot replace evidence already
on file or change the Agent's approval/email-verification state. The document
write and its audit event commit in one database transaction. The Agent's queue
projection exposes presence booleans only; it never returns the private National
ID image key or URL. Admin reviewers continue to use the on-demand documents
endpoint to view evidence.

## Operational authorization

An agent operational route requires all of:

- the `agent` role on the token, and
- the agent being currently active and approved.

The second condition is checked live, not from the token. Checking the role alone
is not sufficient: a suspended agent whose JWT still had hours of validity left
would otherwise continue to act. A test pins this behaviour for every
operational route.

This check applies to all six operational routes, not just some of them.

## The queue

`GET /api/agents/queue` returns the items assigned to the agent's location. This
is the agent's working list: items physically present that need verification or
are awaiting a claimant.

## Verification

`POST /api/agents/verify-item` records the agent's inspection of an item and what
they found. Where the agent's inspection differs from the finder's original
submission, each changed field is recorded as a row in
`item_verification_changes` with the reason.

The change log is per changed field, not per verification event, so "what did the
agent change, on which field, and why" is answerable after the fact. This is what
an administrator reviews when a claim is disputed.

## Dropoff

An owner brings the item to the agent, or an intermediary does. The agent records
the dropoff:

| Endpoint | Purpose |
|---|---|
| `POST /api/agents/confirm-dropoff` | Item received at the counter |
| `POST /api/agents/reject-dropoff` | Item refused |

Where the item has an active claim, the dropoff is the point at which the pickup
code is checked.

## Viewing

`POST /api/agents/claims/:claimId/confirm-viewing` records that the owner has
personally viewed the item. This is a deliberate step between payment and
handover: it is the evidence that the person collecting is the person who
claimed, and it is what distinguishes this from an unverified proxy collection.

## Handover

`POST /api/agents/confirm-handover` completes the physical transfer. It is the
operational end of the claim and the trigger for settlement.

Handover sends `ITEM_HANDED_OVER` and `FINDER_ITEM_COLLECTED` emails, and an
`ADMIN_TRANSACTION_LOG` email. All three are on the retry-eligible list, so a
failed handover email is retried automatically; the claim itself is not.

Handover evidence photos are subject to a daily retention sweep, which purges
photos past their retention window. This is the one retention category in
[DATA_RETENTION_POLICY.md](DATA_RETENTION_POLICY.md) with an implemented
automated sweep.


## Authorization requirements

| Operation | Requires |
|---|---|
| View queue | `agent` role, currently active |
| Verify an item | `agent` role, currently active |
| Confirm or reject dropoff | `agent` role, currently active |
| Confirm viewing | `agent` role, currently active, assigned to the claim's item |
| Confirm handover | `agent` role, currently active, assigned to the claim's item |
| Approve, suspend, warn, assign location | `admin` role, current admin session |

Assignment matters as much as role. An agent who is active but not assigned to
the item's location cannot act on that item's claim.

## One-time code operations

The agent reads the pickup code aloud and the owner supplies it. Codes are four
digits, hashed at rest, single-use, and covered by the attempt ceilings in
[authentication.md](authentication.md).

An agent may also request a code resend through the claim-scoped endpoint, under
the shared claim-ownership check.

## Payment and settlement consequences

An agent does not move money. Their financial exposure is the disbursement split,
which is processed after the configured handover review period, not at the moment handover is recorded.

Concretely:

- Handover does not pay the agent.
- The default handover review period is 30 minutes and is configurable by the Platform operator.
- After the period elapses, the system automatically records approval and initiates payout for eligible claims; an administrator does not need to approve every routine handover.
- A dispute, legal/operational hold, payout pause, invalid recipient or ledger/provider issue blocks automatic payout and requires review or reconciliation.
- The payout executor uses the booked ledger rows and guarded release lock; an uncertain provider outcome is not automatically resubmitted.
- `AGENT_PAYMENT_CONFIRMED` is emailed when the collection is confirmed; it is not a notice that the Agent has already been paid.

The sequence matters operationally: completing handover starts the review period; it does not mean the Agent has already been paid. The Agent should monitor the payout status in the Agent Hub and contact support if a payout remains unresolved. An Agent must not promise a payout time beyond the configured review period because provider confirmation and exception handling can take longer.

## Related

- [claims-and-payments.md](claims-and-payments.md) — the lifecycle the agent drives
- [authentication.md](authentication.md) — agent sessions and activation
- [notifications.md](notifications.md) — codes and confirmations
- [operations.md](operations.md) — sweeps that affect agent-visible state
