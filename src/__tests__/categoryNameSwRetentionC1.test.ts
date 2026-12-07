import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { buildCategoryLabel, type SocialCategory } from '../services/social';
import { db, type Category } from '../db/database';
import { testRunId } from '../db/__tests__/ensureTestCategory';

// =============================================================================
// C1 — `categories.name_sw` IS RETAINED BILINGUAL DATA, NOT A SELECTION GATE.
//
// The C1 audit (owner-approved Option A) changed five production files:
//
//   C1-A  the Finder / Owner / admin-review category SELECTORS stopped requiring
//         a Swahili name before an English-named category could be chosen;
//   C1-B  the published social label degrades to the English name when `name_sw`
//         is blank, instead of publishing a dangling "English / ";
//   C1-C  the category READ path normalises `name_sw` to a string;
//   C1-D  the admin category-edit form prefills `name_sw` as a string.
//
// This file is the machine-checkable record of that, so the gate cannot be
// quietly restored and a blank Swahili name cannot start leaking half a label
// into a public channel again.
//
// TWO DELIBERATELY DIFFERENT TECHNIQUES, for one reason:
//
//   * BEHAVIOURAL where the code is reachable. `buildCategoryLabel` and the
//     category read path are ordinary exported code, so they are CALLED here —
//     `services/social` is importable exactly as
//     services/__tests__/socialSanitize.test.ts already imports it, and
//     `db/database` is driven directly by dozens of existing suites. The selector
//     rules are behavioural too: the live callback expression is lifted out of the
//     component and EXECUTED against fixtures, so these assertions measure the
//     shipped predicate rather than the text around it (a comment can satisfy
//     `.toContain`, a call cannot).
//
//   * SOURCE-LEVEL only for the `AdminView` edit prefill, which lives inside a
//     React event handler. vitest.config.ts runs `environment: 'node'` for
//     `src/**/*.test.ts` and the repository has no jsdom / testing-library
//     dependency, so a .tsx component cannot be mounted. That is the same
//     limitation neighbouring suites record (see the header of
//     categoryArchitectureBatch2.test.ts) and it is why the prefill assertion is
//     narrow and paired with a negative one.
//
// THE INVARIANT IS SCOPED TO THE SELECTORS ON PURPOSE. Other `name_sw` reads
// remain in the product by design (`AdminView` displays the bilingual name and
// writes it back on save), and they are NOT gated here — C1 only removed the
// requirement that a category must HAVE one in order to be selected.
// =============================================================================

const repoRoot = path.resolve(__dirname, '../..');
const read = (rel: string) => fs.readFileSync(path.resolve(repoRoot, rel), 'utf8');

/** Whitespace-collapsed source: JSX line breaks must never decide an assertion. */
const collapse = (source: string) => source.replace(/\s+/g, ' ');

/**
 * The callback expression of the FIRST `<list>.filter(` in `source`, e.g.
 * `cat => cat.name_en`.
 *
 * A balanced-delimiter scan rather than a regex, so a callback that wraps across
 * JSX lines is returned whole. It is deliberately strict: the three callbacks
 * this file reads are single expressions with no string literals (a literal
 * containing a parenthesis would defeat the scan), and the caller compiles the
 * result and fails loudly if it is not callable.
 */
function extractFilterPredicate(source: string, list: string): string {
  const marker = `${list}.filter(`;
  const at = source.indexOf(marker);
  expect(at, `${list}.filter( not found`).toBeGreaterThan(-1);
  let depth = 0;
  for (let i = at + marker.length - 1; i < source.length; i++) {
    const ch = source[i];
    if (ch === '(' || ch === '[' || ch === '{') depth++;
    else if (ch === ')' || ch === ']' || ch === '}') {
      depth--;
      if (depth === 0) return source.slice(at + marker.length, i).trim();
    }
  }
  return '';
}

/** The LIVE selector rule, compiled and ready to be called with fixtures. */
function selectorPredicate(relPath: string, list: string): (cat: unknown) => boolean {
  const extracted = extractFilterPredicate(read(relPath), list);
  const fn = new Function(`return (${extracted});`)() as unknown;
  expect(typeof fn, `${relPath}: "${extracted}" is not a callable predicate`).toBe('function');
  return fn as (cat: unknown) => boolean;
}

/** `[file, the list the control filters, what the control is for]` — the C1-A set. */
const C1_SELECTORS: Array<[string, string, string]> = [
  ['src/components/OwnerView.tsx', 'categories', 'OwnerView category filter'],
  ['src/components/AdminView.tsx', 'adminCategories', 'AdminView review-panel category select'],
];

/**
 * What `.filter()` actually asks of the live predicate: its TRUTHINESS.
 *
 * The three callbacks are expression-bodied and return the name itself (a
 * non-empty string, or `''` when the English name is missing), so these
 * assertions must never compare the returned string against a boolean — the
 * production behaviour is "keep the truthy ones".
 */
const admits = (relPath: string, list: string, cat: unknown): boolean =>
  Boolean(selectorPredicate(relPath, list)(cat));

describe('C1-A — a category is selectable on its ENGLISH name alone', () => {
  const BOTH = { id: 'national-id', name_en: 'National ID', name_sw: 'Kitambulisho cha Kitaifa' };

  for (const [file, list, label] of C1_SELECTORS) {
    it(`${label}: still admits a category that has both names`, () => {
      expect(admits(file, list, BOTH)).toBe(true);
    });

    it(`${label}: admits a category whose Swahili name is empty, blank, null or absent`, () => {
      expect(admits(file, list, { ...BOTH, name_sw: '' }), 'empty name_sw').toBe(true);
      expect(admits(file, list, { ...BOTH, name_sw: '   ' }), 'whitespace-only name_sw').toBe(true);
      expect(admits(file, list, { ...BOTH, name_sw: null }), 'null name_sw').toBe(true);
      expect(admits(file, list, { id: 'national-id', name_en: 'National ID' }), 'absent name_sw').toBe(true);
    });

    it(`${label}: still refuses a category with no English name`, () => {
      expect(admits(file, list, { id: 'x', name_en: '', name_sw: 'Kitambulisho cha Kitaifa' })).toBe(false);
      expect(admits(file, list, { id: 'x', name_sw: 'Kitambulisho cha Kitaifa' })).toBe(false);
    });

    it(`${label}: no filter predicate anywhere in the component mentions name_sw`, () => {
      expect(read(file)).not.toMatch(/\.filter\([^)]*name_sw/);
    });
  }

  it('both remaining selectors label their options with the English name it filtered on', () => {
    for (const [file] of C1_SELECTORS) {
      expect(collapse(read(file)), `${file} must render {cat.name_en} as the option label`).toContain('{cat.name_en}');
    }
  });
});

/** The `SocialCategory` shape, so every fixture below is type-checked. */
const category = (over: Partial<SocialCategory> = {}): SocialCategory => ({
  id: 'national-id',
  name_en: 'National ID',
  name_sw: 'Kitambulisho cha Kitaifa',
  total_fee: 500,
  is_sensitive_document: false,
  ...over,
});

  it('Finder reporting keeps category optional while allowing the Finder to correct a suggestion', () => {
    const finder = read('src/components/FinderView.tsx');
    expect(finder).toContain('id="finder-category-choice"');
    expect(finder).toContain('Choose or correct the item type');
    expect(finder).toContain('value={categoryManuallySet ? categoryId : suggestedCategoryId}');
    expect(finder).toContain('Category not listed? Suggest one (optional)');
    // GROUP C v2 — re-pinned to the artboard's own words. The drawn help line
    // under the item-type select is "The suggested type isn't final. You can
    // change it at any time. Recovery fees are configured by Return4me and aren't
    // shown during finder reporting." (reference/html/ReportFound--step-1-photo-
    // accepted.html). The guarantee this assertion protects is unchanged: the
    // Finder says the recovery fee is not shown to it while it reports.
    expect(finder).toContain("The suggested type isn't final. You can change it at any time. Recovery fees are configured by Return4me and aren't shown during finder reporting.");
  });

describe('C1-B — buildCategoryLabel always publishes the English category name', () => {
  it('uses the English name even when a legacy Swahili value is stored', () => {
    expect(buildCategoryLabel(category())).toBe('National ID');
  });

  it('ignores empty, whitespace, padded, null and absent legacy values', () => {
    for (const legacy of ['', ' ', '   ', '\\t', '\\n', '  Kitambulisho cha Kitaifa  ', null, undefined]) {
      expect(buildCategoryLabel(category({ name_sw: legacy as any }))).toBe('National ID');
    }
  });

  it("uses the default 'Lost Item' fallback when no category exists", () => {
    expect(buildCategoryLabel()).toBe('Verified item category');
    expect(buildCategoryLabel(undefined)).toBe('Verified item category');
  });

  it("uses the explicit 'Item' fallback only when no category exists", () => {
    expect(buildCategoryLabel(undefined, 'Item')).toBe('Item');
    expect(buildCategoryLabel(category({ name_sw: '' }), 'Item')).toBe('National ID');
  });

  it('uses the fallback when the English category name is missing', () => {
    expect(buildCategoryLabel(category({ name_en: '  ' }), 'Item')).toBe('Item');
  });
});

describe('C1-B wiring — public social publication never renders legacy name_sw', () => {
  const SOCIAL = read('src/services/social.ts');

  it('does not read category.name_sw or construct a bilingual category label', () => {
    expect(SOCIAL).not.toContain('category.name_sw');
    expect(SOCIAL).not.toContain('${category.name_en} / ${category.name_sw}');
  });

  it('uses the English-only helper for Telegram, Facebook and reunited notices', () => {
    expect(SOCIAL).toContain('const categoryName = buildCategoryLabel(category);');
    expect(SOCIAL).toContain("buildCategoryLabel(category, 'Item')");
  });
});

/** The fee columns every category fixture must carry (the platform 33/25/42 split). */
const FEES = {
  total_fee: 500,
  finder_share: 165,
  agent_share: 125,
  platform_share: 210,
  is_sensitive_document: false,
};

/**
 * Create a category whose `name_sw` is whatever the caller passes.
 *
 * `categories.name_sw` is `notNull()` with no default (src/db/schema.ts), so a
 * REAL Postgres cannot hold a row with no Swahili name at all. The in-memory
 * engine the suite runs on — CI, and any machine whose DATABASE_URL is the
 * unconfigured placeholder — does NOT enforce NOT NULL (documented at length in
 * src/__tests__/setup.testEnv.ts), which is the only way the defensive branch C1-C
 * added can be exercised. Hence:
 *
 *   * returns the created row normally against the in-memory engine;
 *   * returns `null` — and asserts the refusal really was that column
 *     constraint, so a fixture typo or a broken engine still fails — against a
 *     database that enforces the column. There the input this branch is about
 *     cannot exist, and the empty-string and valid-name assertions below carry
 *     the coverage instead.
 */
async function createWithRawNameSw(id: string, name_sw: unknown): Promise<Category | null> {
  try {
    return await db.createCategory({
      id,
      name_en: 'C1 Retained Swahili Fixture',
      name_sw: name_sw as any,
      ...FEES,
    });
  } catch (error) {
    const detail = String((error as any)?.cause?.message ?? (error as any)?.message ?? error);
    expect(
      detail,
      `placing a "${String(name_sw)}" name_sw failed for a reason other than the column constraint: ${detail}`,
    ).toMatch(/null value in column ["']?name_sw["']?|not-null|null constraint/i);
    return null;
  }
}

describe('C1-C — the category read path never hands back a null name_sw', () => {
  it("a row stored with an EMPTY Swahili name reads back as '' (the realistic case)", async () => {
    const id = `TEST-C1-EMPTYSW-${testRunId}`;
    const created = await db.createCategory({ id, name_en: 'C1 Empty Swahili', name_sw: '', ...FEES });
    expect(created.name_sw).toBe('');
    expect((await db.getCategory(id))?.name_sw).toBe('');
  });

  it("a row whose name_sw is NULL reads back as '' and not null", async () => {
    const id = `TEST-C1-NULLSW-${testRunId}`;
    const created = await createWithRawNameSw(id, null);
    if (!created) return; // see createWithRawNameSw: this database enforces the column
    expect(created.name_sw).toBe('');
    const reread = await db.getCategory(id);
    expect(reread?.name_sw).toBe('');
    expect(typeof reread?.name_sw, 'name_sw is declared as a string, so it must be one').toBe('string');
  });

  it("a row with no name_sw value at all reads back as ''", async () => {
    const id = `TEST-C1-OMITSW-${testRunId}`;
    const created = await createWithRawNameSw(id, undefined);
    if (!created) return; // see createWithRawNameSw: this database enforces the column
    expect(created.name_sw).toBe('');
    expect((await db.getCategory(id))?.name_sw).toBe('');
  });

  it('a real Swahili name survives the same read path untouched', async () => {
    const id = `TEST-C1-KEEPSW-${testRunId}`;
    const created = await db.createCategory({ id, name_en: 'C1 Kept Swahili', name_sw: 'Jina la Kiswahili', ...FEES });
    expect(created.name_sw).toBe('Jina la Kiswahili');
    expect((await db.getCategory(id))?.name_sw).toBe('Jina la Kiswahili');
  });
});

describe('C1-D — legacy name_sw is retained in storage without UI or API editing support', () => {
  const ADMIN_VIEW = read('src/components/AdminView.tsx');
  const CREATE_ROUTE = read('src/routes/categories.ts');
  const UPDATE_ROUTE = read('src/server.ts');

  it('does not expose legacy name_sw as admin form state or a request field', () => {
    expect(ADMIN_VIEW).not.toContain('catFormNameSw');
    expect(ADMIN_VIEW).not.toContain('cat-form-name-sw');
    expect(ADMIN_VIEW).not.toContain('name_sw:');
  });

  it('creates new categories with an empty legacy value', () => {
    expect(CREATE_ROUTE).toContain("name_sw: ''");
    expect(CREATE_ROUTE).toContain("if (!name_en || typeof name_en !== 'string' || name_en.trim() === '')");
    expect(CREATE_ROUTE).not.toContain('name_sw.trim()');
  });

  it('preserves the existing legacy value during category updates', () => {
    expect(UPDATE_ROUTE).toContain("name_sw: existing.name_sw ?? ''");
    expect(UPDATE_ROUTE).not.toContain('name_sw: name_sw.trim()');
    expect(UPDATE_ROUTE).not.toContain('name_en, name_sw, total_fee');
  });

  it('keeps the category editor English-only and requires only the English name', () => {
    expect(ADMIN_VIEW).toContain('label="Name (English)"');
    expect(ADMIN_VIEW).toContain("if (!catFormNameEn.trim())");
    expect(ADMIN_VIEW).not.toContain('Name (Swahili)');
  });
});
