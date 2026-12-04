# Category suggestions, verification and pricing authority

## Core policy

A found-item report must never depend on the Finder knowing the correct category. The required photo is analyzed against the active category allow-list, but the result is only a suggestion. The assigned Agent physically inspects the item and confirms or corrects its category. A model suggestion, Finder suggestion or Agent selection never creates a category or sets a fee.

## Finder flow

- The Finder uploads the mandatory found-item photo and describes the item; there is no required category dropdown and no recovery-fee field.
- The server may attach a suggested category ID and confidence from the photo classifier. It accepts only an ID from the active category allow-list. Classification failure or low confidence does not block the report.
- If the Finder believes the active list or the photo suggestion does not fit, they may optionally enter a short missing-category proposal (maximum 100 characters). The proposal is still accepted when the photo classifier suggests a category; exact matches to active categories are recognized as already available. Leaving it blank never blocks reporting.
- The item is saved first. Proposal persistence is best-effort and cannot roll back a valid found-item report.
- The Finder receives no category fee, payout split, declared-value control or locked-price field through the reporting or public category surfaces.

## Agent verification

- The assigned active Agent sees the photo suggestion as unverified context and must physically inspect the item.
- The Agent confirms or changes the category using the active category list. The Agent may submit a missing-category proposal for Admin/Owner review.
- The Agent cannot set, edit or submit any price or payout split. The Agent queue API strips all locked fee and declared-value fields.
- If the selected category has no valid Admin-configured price and fee split, verification is refused. The item remains unapproved until Admin/Owner configures an active category and price.
- The backend resolves the selected category's unified fee engine configuration and locks the total and split in the same verification transaction. The configured fee uses base coordination, verification complexity and processing allowances; an optional Admin-owned replacement-value reference applies the category-configured ceiling (10% by default). The Finder cannot set this reference.
- The payout allocation is fixed platform-wide: Finder 33%, Agent 25%, Platform 42%. The server calculates all amounts in cents and the Platform receives the rounding residual. Admins enter one customer fee, not three manual payout amounts.
- The verified category is stored separately from any legacy reported category. Claim security checks, claimant category display and social publication use the Agent-verified category.

## Admin/Owner governance

- Admin and Owner can review pending Finder and Agent proposals.
- Rejection requires a reason. Proposal decisions are one-way from pending and are audited.
- Approval does not activate a category and does not invent a price. It opens the existing category-creation workflow with the reviewed name prefilled.
- Admin/Owner must create the category, select its sensitivity/elevated-review settings, enter one customer recovery fee and optionally set the Admin reference replacement value. The 33/25/42 payout split is calculated automatically before the category becomes available to Agents.
- Public category DTOs contain labels and sensitivity metadata only. Full pricing configuration remains on Admin/Owner surfaces.

## Claimant and publication rules

- A claimant sees the Agent-verified category and the exact server-locked recovery fee after the in-person Agent verification and before the M-Pesa prompt is initiated.
- The claimant must explicitly confirm the displayed amount before the STK prompt is sent. The payment session amount is computed by the server; no client-supplied amount is trusted.
- Social publication is blocked unless the item has an Agent-verified category and a positive locked Admin-configured fee. Sensitive-document privacy rules and human review flags continue to apply.
- Public social templates show safe item recognition details and the secure claim route; they do not disclose private claimant/Finder details or the internal fee split.

## Photo suggestions

The photo classifier receives an allow-list of active category IDs and returns only one of those IDs or no suggestion. It does not determine pricing, claimability or publication eligibility, and it does not extract document numbers or names. Low-confidence, unknown or unavailable results are ignored; the Agent remains the final classification authority.
