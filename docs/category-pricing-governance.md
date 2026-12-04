# Category governance and recovery pricing

## Authority and propagation

The categories table is the only live taxonomy. Admin/Owner category creation writes one record; the public category endpoint returns active categories only. The App-level category refresh callback updates the homepage explorer and the shared category list consumed by Finder, claimant lost-item, Agent verification and search surfaces. Agent verification uses the verified category. Claimant payment and social publication use the fee locked by the server during verification.

A newly created category is not selectable until it has a positive customer recovery fee. The one-time policy migration deactivates any legacy category whose configured customer fee is zero or negative; an Admin can set a valid fee and reactivate it. Deactivation removes it from new selectors but does not invalidate historical items, claims or locked prices. Category proposals remain separate from the live taxonomy and never create an unpriced category.

## One customer amount and fixed payout allocation

Admin enters one customer recovery fee. The server calculates the payout allocation using the immutable platform policy:

| Recipient | Percentage |
|---|---:|
| Finder | 33% |
| Agent | 25% |
| Platform | 42% |

The calculation is performed in cents. Finder and Agent are rounded to cents; Platform receives the residual so all three amounts always reconcile exactly to the customer fee. Category-level percentage overrides and legacy Finder reward caps are not used. IntaSend disbursement fees are paid by the Platform.

For a KES 400 fee, the allocations are Finder KES 132, Agent KES 100 and Platform KES 168.

## Price construction and affordability controls

The customer fee is split into three transparent effort components:

- Base coordination: 70% of the configured fee.
- Verification complexity: 25% for sensitive-document categories, 18% for other categories.
- Processing allowance: the remaining amount, so the components always add to the configured fee.

Processing allowance is not a per-day surcharge. The system must not charge a claimant more because Return4me or an Agent took longer than expected.

The Admin may optionally enter a category-level reference replacement value. When set, the Admin-selected ceiling (10% by default and adjustable per category) limits the new-item recovery fee to that percentage of the Admin-owned reference value. Finder estimates do not set or influence this reference. When no reference is configured, the configured customer recovery fee is used without a replacement-value cap. The Admin form previews the actual fee and payout amounts after the ceiling is applied.

The 10% default ceiling is a starting policy, not a claim that every item has the same replacement cost. Admin should set a reference value only when there is a defensible typical value or value band for the category. For wide-value categories, prefer a conservative representative reference and review it periodically. Do not let the Finder or Agent set the reference or alter the payout split.

## Added everyday categories

These are initial pocket-friendly service-fee defaults; Admin can revise the fee and reference value before new items are priced.

| Category | Starting customer fee |
|---|---:|
| Office / Building Access Card | KES 150 |
| SIM Card / SIM Pack | KES 100 |
| Vehicle Keys / Remote Key Fob | KES 300 |
| Motorcycle / Bicycle Helmet | KES 200 |
| Router / MiFi / Modem | KES 300 |
| Computer Accessories / Adapter | KES 150 |
| Desktop Computer / Monitor | KES 500 |
| Printer / Scanner | KES 400 |
| Clothing / Jacket / Uniform | KES 150 |
| Shoes / Footwear | KES 150 |
| Sports / Recreational Equipment | KES 250 |
| Musical Instrument | KES 350 |
| Tools / Tool Kit | KES 250 |
| Water Bottle / Flask / Lunchbox | KES 100 |
| Suitcase / Travel Luggage | KES 300 |

Existing categories were not repriced by this batch. Their configured customer fees remain as set by Admin; only the future payout allocation and fee-component defaults are normalized. The startup migration is versioned and idempotent. It preserves each configured customer fee and any later Admin ceiling adjustment. It preserves item and claim snapshots, ledger rows and completed payouts.

## Operational safeguards and acceptance

- Public category DTOs do not expose fees, payout shares, reference values or internal review settings.
- Finder cannot choose the verified category, configure the fee or provide the reference value.
- Agent can confirm the category but cannot set prices or payout amounts.
- Admin/Owner controls category names, sensitivity, review policy, customer fee and optional reference value.
- Category mutations refresh the shared App category list only after a successful server response.
- Inactive categories are excluded from new work while historical records remain resolvable.
- The authoritative new-item fee is recomputed server-side at Agent verification and then locked; claimant payment and social publication consume that locked amount.
- No provider payment, payout, refund, live customer notification or production deployment is part of this code batch.

## Release checks

The release must verify:
1. KES 400 -> Finder 132 / Agent 100 / Platform 168.
2. Cent-level rounding always reconciles exactly.
3. A category with a KES 2,000 Admin reference and 10% ceiling caps a KES 400 configured fee at KES 200.
4. Existing locked item, claim and ledger values remain unchanged.
5. A new category appears in the homepage explorer and shared Finder/Agent/claimant selectors.
6. Inactive categories disappear from new selectors but remain available to historical records.
7. Public DTOs never expose internal pricing or reference values.
