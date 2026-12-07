// FOUND-REPORT PRESENTATION LAYER (GROUP C v2)
// ============================================
// The Found flow's stage heading prints ONE short line. The artboard binds that
// line to the item's name (reference/jsx/ReportFound--step-1-photo-accepted.tsx:
// `bind: sugName` -> "Paper Punch"), with the category's full taxonomy name in
// the 13.5px note directly beneath it ("Other (describe it) — Non-Document Item.
// An agent checks this at drop-off."). The live stage printed the FULL taxonomy
// name in the 24px heading and then repeated it in the note, so at 1440px the
// heading wrapped onto a second line the drawing does not have — 26px of extra
// height on that state alone, and the same wrapped string again on the review
// tile.
//
// WHY A DESCRIPTOR MAP AND NOT A NAME TRANSFORM
//   Exactly the reasoning config/lostReportPresentation.ts records for its tile
//   map: the seeded names are the full, legally-bounded ones ("Kenya Driving
//   Licence (Smart DL)", "Budget / Mid-Range Smartphone (Tecno, Infinix, Redmi,
//   Samsung A-series)"), and no truncation rule turns those into a short word
//   reliably — it would happily shorten a category nobody has looked at. The
//   map is therefore explicit, one entry per category whose short word the
//   artboards use, and every short word is drawn from the category's own name
//   (nothing is invented, and nothing is promised).
//
// THE FULL NAME IS NOT LOST: the heading keeps it as its own 13.5px note, and
// the review step's `Item type` row prints the drawn tile instead of the name
// (`getFoundReportTypeTile` below — the drawing's `bind: catShow`), so the
// taxonomy name is still the sentence the Finder reads above the type card.
// A category this map does not know falls through to its real name — the same
// honest fall-through the lost flow's tiles use.

/** The drawn heading word for one category, plus whether it was a drawn word. */
export interface FoundReportCategoryTile {
  /** The short word the stage heading prints. */
  label: string;
  /** False when this category has no drawn short word and `label` is its name. */
  drawn: boolean;
}

const FOUND_CATEGORY_LABEL_MAP: Record<string, string> = {
  // Identity and travel documents.
  'national-id': 'National ID',
  passport: 'Passport',
  'driving-licence': 'Driving Licence',
  'vehicle-logbook': 'Logbook',
  'number-plate': 'Number plate',
  // Academic records.
  'student-id': 'Student ID',
  'academic-certificate': 'Certificate',
  'id-lanyard-badge': 'Staff ID',
  // Money, cards and the wallets that hold them.
  'cash-money': 'Cash',
  'atm-credit-card': 'Card',
  'wallet-with-contents': 'Wallet',
  'empty-wallet': 'Wallet',
  // Phones and electronics.
  smartphone: 'Smartphone',
  'feature-phone': 'Feature phone',
  tablet: 'Tablet',
  laptop: 'Laptop',
  // Keys.
  'bunch-of-keys': 'Keys',
  'single-key': 'Key',
  'vehicle-key-fob': 'Vehicle keys',
  // The fallback category. `other-item` is the SEEDED id
  // (db/database.ts syncDefaultCategories); `other` is the id the parity
  // harness's mocked /api/categories carries for this same category, mapped
  // here so the harness state measures the drawing rather than the mock.
  'other-item': 'Other',
  other: 'Other',
  'other-document': 'Other document',
};

/**
 * Presentation for the Found stage heading. `categoryName` is the live taxonomy
 * name, used verbatim whenever the category is not one the map knows.
 */
export function getFoundReportCategoryTile(categoryId: string, categoryName: string): FoundReportCategoryTile {
  const entry = FOUND_CATEGORY_LABEL_MAP[String(categoryId || '')];
  if (!entry) return { label: categoryName, drawn: false };
  return { label: entry, drawn: true };
}

/**
 * The review step's `Item type` value, exactly as the drawing binds it
 * (`bind: catShow` in reference/jsx/ReportFound--step-5.tsx): the SHORT word,
 * a middle dot, then whether the category is a sensitive document —
 * "Other · Non-document". The tile used to print the full taxonomy name
 * ("Other (describe it) — Non-Document Item"), which is the same fact in a
 * sentence and wraps onto a second line at 390px, so the review page ran 36px
 * taller than its artboard. The two words of the second half are the drawing's
 * own, read off the seeded name (`… — Non-Document Item` / `… — Sensitive
 * Document`) and off the `is_sensitive_document` flag the document variant
 * already turns on; nothing new is claimed about the item.
 */
export function getFoundReportTypeTile(categoryId: string, categoryName: string, isSensitiveDocument: boolean): string {
  const { label } = getFoundReportCategoryTile(categoryId, categoryName);
  return `${label} · ${isSensitiveDocument ? 'Document' : 'Non-document'}`;
}
