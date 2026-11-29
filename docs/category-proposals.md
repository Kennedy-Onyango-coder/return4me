# Finder category proposals

## Policy

A Finder must be able to submit a found-item report even when the current category list has no suitable option. The category field remains optional. A proposed category name is moderation data and never becomes a live category automatically.

## Finder flow

- The Finder may enter a short proposed name (maximum 100 characters) while reporting an item without a selected category.
- The found-item report is saved independently of proposal persistence. A proposal-write failure must not discard a valid report.
- Proposal names are whitespace-normalized and case-folded for deduplication. Pending and approved proposals with the same normalized name are reused rather than duplicated.
- The proposal stores only its proposed name, optional description, source item reference and review state. It does not store Finder phone/email or any OTP/payment secret.

## Review flow

- Admin and Owner may view pending proposals and approve or reject them.
- Rejection requires a reason. Decisions are one-way from pending and are recorded in the audit log.
- Approval does not create a category with guessed or zero pricing. It opens the existing category-creation form with the reviewed name and a suggested slug prefilled. The reviewer must configure the existing fee/split, sensitive-document and elevated-review controls before saving.
- Only the existing category-creation endpoint inserts into the active taxonomy. Existing category lifecycle and pricing protections remain authoritative.

## Photo suggestions

Photo classification is a separate, optional request. The model receives an allow-list of active category IDs and may return only one of those IDs. It extracts no document number or name. The Finder can override the suggestion; unavailable, ambiguous or low-confidence classification has no effect on report submission.
