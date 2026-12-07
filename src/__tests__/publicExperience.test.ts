import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

// ---------------------------------------------------------------------------
// Phase 8.2 — public claim-experience tripwires.
//
// Source-level for the same reason as the rest of this repository's UI tests:
// no DOM harness exists, and these assertions are about the shipped markup.
// Each one fails if a later change reintroduces the exact defect Phase 8.2
// fixed.
// ---------------------------------------------------------------------------

const repoRoot = path.resolve(__dirname, '../..');
const read = (rel: string) => fs.readFileSync(path.resolve(repoRoot, rel), 'utf8');

/**
 * Source with comments removed. Assertions about *rendered copy* must not fire
 * on a maintenance comment that quotes a claim this phase deliberately removed
 * (that is documentation, not something a user can see).
 */
const withoutComments = (src: string) =>
  src
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1');

const stepperTsx = read('src/components/ui/Stepper.tsx');
const ownerViewTsx = read('src/components/OwnerView.tsx');
const homeViewTsx = read('src/components/HomeView.tsx') + read('src/components/HomeMockupSections.tsx') + read('src/components/HomeMarketplace.tsx');
const homeMarketplaceTsx = read('src/components/HomeMarketplace.tsx');
const finderViewTsx = read('src/components/FinderView.tsx');
const publicItemTsx = read('src/components/PublicItemView.tsx');
// Phase 8.5 — the camera overlay owns the Capture/Cancel copy; FinderView only
// delegates to it, so the labels are pinned where they are actually written.
const foundItemCameraTsx = read('src/components/customer/FoundItemCamera.tsx');

describe('claim progress (Phase 8.2)', () => {
  it('the shared Stepper primitive is actually used by the claim journey', () => {
    expect(ownerViewTsx).toContain("import Stepper from './ui/Stepper';");
    expect(ownerViewTsx).toContain('<Stepper');
    // Wired to the EXISTING step state — presentation only.
    expect(ownerViewTsx).toContain('CLAIM_STEP_INDEX[verificationStep]');
    expect(ownerViewTsx).toContain("label={'Claim progress'}");
    // Hidden on the search screen and on the terminal expired state.
    expect(ownerViewTsx).toContain("verificationStep !== 'search' && verificationStep !== 'payment_window_expired'");
  });

  it('the Stepper honours the 12px text floor', () => {
    // The rail is the artboard's own `.stp` markup (IMPLEMENTATION_SPEC §5), so
    // its type comes from the `.r4m-ui` layer rather than from a Tailwind rung:
    // `base.css` draws `.stp` at 13px and the step label at the same size, both
    // above the 12px floor. No arbitrary px utility may creep back in, and the
    // floor is asserted where it is actually set.
    expect(stepperTsx).not.toMatch(/text-\[\d+px\]/);
    expect(stepperTsx).toContain('className="t"');
    expect(read('src/styles/r4m-ui/base.css')).toContain('.r4m-ui .stp{display:flex;flex-direction:column;align-items:center;gap:8px;flex:1;font-size:13px');
  });

  it('the progress model invents no statuses and leaves the lifecycle vocabulary alone', () => {
    const start = ownerViewTsx.indexOf('const CLAIM_STEP_INDEX');
    expect(start).toBeGreaterThan(-1);
    const model = ownerViewTsx.slice(start, start + 400);
    for (const key of [
      'confidence_gate', 'tier1_security', 'tier2_otp', 'tier3_id',
      'awaiting_agent_confirmation', 'payment', 'payment_polling', 'handover_success',
    ]) {
      expect(model, `progress model must map ${key}`).toContain(key);
    }
    for (const status of ['pending_verification', 'escrow_held', 'pending_settlement', 'releasing', 'refunded', 'refunding']) {
      expect(model, `progress model must not define ${status}`).not.toContain(status);
    }
  });
});

describe('dynamic claim status is announced (Phase 8.2)', () => {
  it('both polling status cards are polite live regions', () => {
    expect(ownerViewTsx).toContain(
      'bg-emerald-50 border border-emerald-100 rounded-2xl p-4 text-xs text-left text-primary-green flex items-start space-x-2" role="status" aria-live="polite"'
    );
    // The payment-status card is identified by its surface/typography rather
    // than by one border token, so token migrations cannot silently drop the
    // live region (its border moved to border-line-subtle in Phase 8.3).
    expect(ownerViewTsx).toMatch(
      /bg-brand-beige border border-[\w-]+ rounded-2xl p-5 text-left text-xs space-y-3 font-medium text-stone-600" role="status" aria-live="polite"/
    );
  });

  it('announcements stay targeted rather than noisy', () => {
    const live = ownerViewTsx.match(/aria-live=/g) || [];
    expect(live.length).toBeGreaterThanOrEqual(2);
    expect(live.length).toBeLessThanOrEqual(4);
  });
});

describe('mobile form semantics (Phase 8.2)', () => {
  it('phone inputs declare inputMode and autoComplete', () => {
    expect(ownerViewTsx).toMatch(/id="owner-phone"\s*\r?\n\s*type="tel"\s*\r?\n\s*inputMode="tel"\s*\r?\n\s*autoComplete="tel"/);
    expect(ownerViewTsx).toMatch(/id="track-phone"\s*\r?\n\s*type="tel"\s*\r?\n\s*inputMode="tel"\s*\r?\n\s*autoComplete="tel"/);
  });

  it('the OTP input declares one-time-code semantics', () => {
    expect(ownerViewTsx).toMatch(/inputMode="numeric"\s*\r?\n\s*autoComplete="one-time-code"/);
  });

  it('the claim-id input opts out of autofill and autocorrect', () => {
    expect(ownerViewTsx).toMatch(/id="track-claim-id"\s*\r?\n\s*type="text"\s*\r?\n\s*autoComplete="off"/);
  });

  it('validation behaviour is unchanged', () => {
    // The OTP field keeps its 4-digit limit and the phone field stays required.
    expect(ownerViewTsx).toContain('maxLength={4}');
    expect(ownerViewTsx).toMatch(/maxLength=\{4\}[\s\S]{0,400}required/);
  });
});

describe('contrast remediation (Phase 8.2)', () => {
  it('orange is no longer used as light-surface text where it failed AA', () => {
    // Measured 2.78:1 (orange on white) / 2.63:1 (on beige) — both below 4.5:1.
    expect(ownerViewTsx).not.toContain('text-xs font-black text-accent-orange hover:underline');
    expect(ownerViewTsx).not.toContain('font-mono text-base font-extrabold text-accent-orange');
    expect(ownerViewTsx).not.toContain('font-mono text-accent-orange">KES');
    expect(homeViewTsx).not.toContain('text-[11px] font-extrabold uppercase tracking-widest text-accent-orange');
  });

  it('the homepage eyebrow uses the caption scale and a passing colour', () => {
    // GROUP A — this now asserts artboard markup. The eyebrow is the artboard's
    // own `.eyebrow` (12px caption scale, weight 800, #B65410), declared in
    // styles/r4m-ui/base.css. The INTENT of the original assertion is unchanged:
    // the eyebrow must stay on the caption scale and its colour must pass AA on
    // the page's cream surface (#B65410 on #F7F4EC ≈ 4.6:1).
    const homeSectionsTsx = fs.readFileSync(path.resolve(__dirname, '../components/HomeMockupSections.tsx'), 'utf8');
    const baseCss = fs.readFileSync(path.resolve(__dirname, '../styles/r4m-ui/base.css'), 'utf8');
    expect(homeSectionsTsx).toContain('className="eyebrow"');
    expect(baseCss).toContain('.r4m-ui .eyebrow{font-size:12px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#B65410}');
    expect(baseCss).toContain("'Plus Jakarta Sans'");
  });

  it('the pickup code keeps its brand accent because it sits on dark green (4.89:1)', () => {
    expect(ownerViewTsx).toContain('bg-primary-green text-white p-5 rounded-2xl');
    expect(ownerViewTsx).toContain('text-2xl font-mono font-extrabold tracking-wider text-accent-orange');
  });
});

describe('image handling (Phase 8.2)', () => {
  it('the large homepage photograph is lazy-loaded and decoded off the main thread', () => {
    // GROUP A — this now asserts artboard markup: the promo photographs are the
    // artboard's own 1440w assets (the drawing's sources), and they keep the
    // app's lazy loading + off-main-thread decoding. The hero's above-the-fold
    // photograph is deliberately eager (`fetchPriority="high"`), which is the
    // opposite of lazy and is asserted separately below.
    const homeSectionsTsx = fs.readFileSync(path.resolve(__dirname, '../components/HomeMockupSections.tsx'), 'utf8');
    for (const asset of ['/assets/return4me-agent-handover-1440w.webp', '/assets/return4me-app-user-nairobi-1440w.webp']) {
      const idx = homeSectionsTsx.indexOf(asset);
      expect(idx).toBeGreaterThan(-1);
      const img = homeSectionsTsx.slice(homeSectionsTsx.lastIndexOf('<img', idx), idx + 250);
      expect(img).toContain('loading="lazy"');
      expect(img).toContain('decoding="async"');
    }
    const homeViewTsx = fs.readFileSync(path.resolve(__dirname, '../components/HomeView.tsx'), 'utf8');
    expect(homeViewTsx).toContain('fetchPriority="high"');
    expect(homeViewTsx).toContain('/assets/return4me-hero-found-id-nairobi-1440w.webp');
  });
});

describe('OwnerView design-system migration (Phase 8.3)', () => {
  it('owner surfaces and text now use the semantic tokens', () => {
    expect(ownerViewTsx).toContain('text-ink-muted');
    expect(ownerViewTsx).toContain('text-ink');
    expect(ownerViewTsx).toContain('border-line-subtle');
    expect(ownerViewTsx).toContain('bg-canvas-muted');
    expect(ownerViewTsx).toContain('bg-line-subtle');
  });

  it('uses the semantic caption token for the rating badge with no arbitrary sizes', () => {
    const arbitrary = ownerViewTsx.match(/text-\[\d+px\]/g) || [];
    expect(arbitrary).toEqual([]);
    expect(ownerViewTsx).toMatch(/w-5 h-5 rounded-full[\s\S]{0,90}text-caption/);
  });

  it('keeps the shades that carry meaning instead of flattening them', () => {
    // Light greys on the dark green pickup-code card (measured 8.6:1).
    expect(ownerViewTsx).toContain('text-caption font-bold uppercase tracking-widest text-stone-300');
    expect(ownerViewTsx).toContain('text-stone-100 font-semibold');
    // The payment progress card encodes done / in-progress / pending with three
    // different shades plus an opacity treatment — not redundant duplication.
    expect(ownerViewTsx).toContain('flex items-center space-x-2 text-stone-500');
    expect(ownerViewTsx).toContain('flex items-center space-x-2 text-stone-400');
  });

  it('adopts the shared Button primitive for the pickup retry action', () => {
    expect(ownerViewTsx).toContain("import Button from './ui/Button';");
    expect(ownerViewTsx).toMatch(/<Button[\s\S]{0,160}onClick=\{onRetry\}/);
    expect(ownerViewTsx).toContain('variant="outline"');
    expect(ownerViewTsx).toContain('size="sm"');
    expect(ownerViewTsx).not.toContain('Button.tsx');
  });

  it('restyling did not touch the claim lifecycle or the 8.2 input semantics', () => {
    for (const s of [
      'confidence_gate', 'tier1_security', 'tier2_otp', 'tier3_id',
      'awaiting_agent_confirmation', 'payment', 'payment_polling',
      'handover_success', 'payment_window_expired',
    ]) {
      expect(ownerViewTsx, `state ${s} must survive the restyle`).toContain(`'${s}'`);
    }
    expect(ownerViewTsx).toMatch(/inputMode="tel"/);
    expect(ownerViewTsx).toMatch(/inputMode="numeric"/);
    expect(ownerViewTsx).toMatch(/autoComplete="one-time-code"/);
  });
});

describe('public discovery surfaces (Phase 8.4)', () => {
  it('no public journey file uses a sub-12px arbitrary text size', () => {
    for (const [name, src] of [
      ['FinderView', finderViewTsx],
      ['PublicItemView', publicItemTsx],
      ['HomeView', homeViewTsx],
    ] as const) {
      expect(src, `${name} must stay on the caption scale`).not.toMatch(/text-\[\d+px\]/);
    }
  });

  it('the finder report surfaces keep the drawn ink and surface ladder', () => {
    // GROUP C v2 — the finder's report flow is the ReportFound artboard now, so
    // its surfaces take the drawing's own classes (`.help`) and the reporting
    // palette instead of the Tailwind token ladder. The INTENT is unchanged:
    // supporting copy stays on the muted ink rung, rules stay on the drawn rule
    // colour, and the shades that carry meaning on the dark success board are not
    // flattened into one.
    expect(finderViewTsx).toContain('className="help"');
    expect(finderViewTsx).toContain("color: '#56655C'");
    expect(finderViewTsx).toContain("'1px solid #E4DDCC'");
    // The dark success board's two supporting shades (body copy, micro label).
    expect(finderViewTsx).toContain("color: '#CFE3D6'");
    expect(finderViewTsx).toContain("color: '#A9C4B3'");
  });

  it('a failed report submit never renders raw exception text', () => {
    // Phase 8.4: the previous implementation rendered `e.message`, which for a
    // network/parse failure is browser text ("Failed to fetch", "Unexpected
    // token < in JSON…") — implementation detail shown to a public user.
    expect(finderViewTsx).not.toMatch(/setErrorMsg\(\s*e\.message\s*\)/);
    expect(finderViewTsx).not.toMatch(/setErrorMsg\(\s*err\.message\s*\)/);
    expect(finderViewTsx).toContain('submitErrorMessage');
    // The API's own user-facing error string is still honoured.
    expect(finderViewTsx).toMatch(/apiMessage \|\| submitErrorMessage/);
  });

  it('the finder report flow names every one of its actions in the shipped copy', () => {
    // The application ships ONE language, so these are pinned as the literals
    // the component actually renders, not as translated two-language ternaries.
    // GROUP C v2 — the success action and the photo prompt are the drawn strings
    // ("Report another item", "Take a photo or upload a file") and the payout phone
    // field is labelled by the drawn copy rather than by a dictionary key.
    expect(finderViewTsx).toContain("{'Report another item'}");
    expect(finderViewTsx).toContain("{'Take a photo or upload a file '}");
    expect(finderViewTsx).toContain("label={'M-Pesa phone number'}");
  });
});

describe('claim entry from the public item page (Phase 8.4)', () => {
  it("renders the claim action only on the ready item and wires it to the session gate", () => {
    // GROUP B — the action's label is the ItemDetail artboard's ("This is mine,
    // start a claim") instead of the older "It's Mine" chip. The gate itself is
    // unchanged: it still renders only in the ready state and still calls the
    // one session-checking handler.
    expect(publicItemTsx).toContain('{state === \'ready\' && item && (');
    expect(publicItemTsx).toContain("'This is mine, start a claim'");
    expect(publicItemTsx).toContain('onClick={handleClaimClick}');
  });

  it('proves the session before entering the claim journey and fails closed', () => {
    // The button never enters the claim flow directly: it checks the
    // authenticated session and otherwise hands off to the auth surface.
    expect(publicItemTsx).toMatch(/fetch\('\/api\/customer\/me'/);
    expect(publicItemTsx).toMatch(/if \(res\.ok\) \{\s*\r?\n\s*onContinueClaim\(item\)/);
    expect(publicItemTsx).toMatch(/catch \{[\s\S]{0,220}onRequireAuth\(\)/);
  });

  it('never creates a claim, a payment or a pickup request from the public page', () => {
    expect(publicItemTsx).not.toMatch(/\/api\/claims\/[^'`]*\/(pay|request-otp|pickup-details)/);
    expect(publicItemTsx).not.toMatch(/method:\s*'POST'/);
    // Its only data source is the masked public read model.
    expect(publicItemTsx).toMatch(/\/api\/items\/\$\{encodeURIComponent\(itemId\)\}\/public/);
  });

  it('never references a private field name', () => {
    for (const field of [
      'contact_phone',
      'finder_phone',
      'document_number',
      'document_number_hash',
      'latitude',
      'longitude',
      'extracted_name',
      'collection_code',
    ]) {
      expect(publicItemTsx, `public page must not read ${field}`).not.toContain(field);
    }
  });

  it('the item page keeps exactly one polite live region', () => {
    expect((publicItemTsx.match(/aria-live=/g) || []).length).toBe(1);
    expect(publicItemTsx).toContain('role="status"');
    expect(publicItemTsx).toContain('role="alert"');
  });
});

describe('homepage found-item discovery (Phase 8.4)', () => {
  it('renders an explicit loading, error and empty state', () => {
    // GROUP A — this now asserts artboard markup. The homepage preview and the
    // full marketplace each render all three states; the preview draws them in
    // the artboard's own card shell instead of the shared EmptyState panel, so
    // the assertions name the real markup of BOTH branches (and the shared
    // primitive count is 2, not 4, because the preview's two panels are the
    // artboard's own).
    expect(homeMarketplaceTsx).toContain('loading ? (');
    expect(homeMarketplaceTsx).toContain('error ? (');
    expect(homeMarketplaceTsx).toContain('filteredItems.length === 0 ? (');
    expect(homeMarketplaceTsx).toContain('<Skeleton shape="rect"');
    expect(homeMarketplaceTsx).toContain('aria-label="Loading recently found items"');
    expect(homeMarketplaceTsx).toContain('role="alert"');
    expect(homeMarketplaceTsx).toContain('Found items are temporarily unavailable');
    expect(homeMarketplaceTsx).toContain('No found items to show yet');
    expect(homeMarketplaceTsx).toContain('<EmptyState');
    expect((homeMarketplaceTsx.match(/<EmptyState/g) || []).length).toBe(2);
  });

  it('the empty state offers only the capability that actually exists', () => {
    // Lost reports exist but are owner-scoped, so the homepage provides a
    // private reporting entry point rather than publishing individual reports.
    expect(homeMarketplaceTsx).toContain('Lost reports are not public listings.');
    expect(homeMarketplaceTsx).toContain('Report a lost item');
    expect(homeMarketplaceTsx).toContain('Report a found item');
  });

  it('a discovery card exposes only masked public fields', () => {
    // The card links to the public item route and renders category, masked
    // description, date and the short reference — never a private field.
    expect(homeMarketplaceTsx).toContain('onOpenItem(item.id)');
    expect(homeMarketplaceTsx).toContain('is_sensitive_document');
    expect(homeMarketplaceTsx).not.toContain('document_number');
    expect(homeMarketplaceTsx).not.toContain('contact_phone');
    expect(homeMarketplaceTsx).not.toContain('finder_phone');
  });
});

describe('finder report flow (Phase 8.5)', () => {
  it('renders no English-only user-facing string', () => {
    // These were hard-coded English text nodes until 8.5, including the two
    // camera-overlay actions, the terms sentence and the privacy note. The
    // application ships ONE language, so each is pinned by the literal that is
    // rendered — and the overlay now belongs to FoundItemCamera, which
    // FinderView embeds rather than re-implementing.
    expect(finderViewTsx).toContain('<FoundItemCamera');
    expect(foundItemCameraTsx).toContain('<span>Capture</span>');
    expect(foundItemCameraTsx).toContain('<span>Cancel</span>');
    // Finder reporting is anonymous and account-free; no registration or terms gate.
    // GROUP C v2 — the wording is the artboard's ("Paid by M-Pesa after the owner
    // collects the item. No account or registration is needed.") and the two contact
    // controls carry the drawing's own ids (`p2` phone, `p3` email).
    expect(finderViewTsx).toContain('No account or registration is needed.');
    expect(finderViewTsx).toContain('id="p2"');
    expect(finderViewTsx).toContain('id="p3"');
    expect(finderViewTsx).not.toMatch(/Finder Account|Create an account|Terms of Service|Privacy Policy/);
    expect(finderViewTsx).not.toMatch(/SMS updates|text message updates/i);
    // No bare English text nodes survive as JSX children.
    expect(finderViewTsx).not.toMatch(/\n\s+Capture\n/);
    expect(finderViewTsx).not.toMatch(/\n\s+Cancel\n/);
    expect(finderViewTsx).not.toContain('Privacy Assurance');
  });

  it('makes only privacy claims the implementation can support', () => {
    // The previous note asserted the phone was "encrypted in the ledger" and
    // "used strictly for B2C payouts"; finder_phone is a plain indexed varchar
    // with no cipher code in the repo and is also the admin contact channel.
    // Assert against rendered copy, not against the comment that documents it.
    const copy = withoutComments(finderViewTsx);
    expect(copy).not.toMatch(/encrypted in the ledger/i);
    expect(copy).not.toMatch(/\bB2C\b/);
    // GROUP C v2 — the shipped claim is the drawn one, and it is still exactly the
    // claim the implementation supports: the number is not shown to the owner, and
    // the contact channel is the emailed private link. The payout-methods line
    // keeps the personal-number restriction the payout pipeline enforces.
    expect(copy).toMatch(/Your number is never shown to the owner\. We email you a private link to follow your report\./);
    expect(copy).toContain('Personal M-Pesa numbers only.');
  });

  it('never implies the scan verified identity, ownership or authenticity', () => {
    const copy = withoutComments(finderViewTsx);
    for (const claim of ['AI-powered', 'AI powered', 'automatically verified', 'ownership verified', 'guaranteed']) {
      expect(copy, `must not claim: ${claim}`).not.toMatch(new RegExp(claim, 'i'));
    }
    // The scan result is presented as a suggestion the finder must review.
    // GROUP C v2 — the drawn framing says it in two places: the stage description
    // ("our system suggests an item type and an agent verifies it") and the select's
    // own label ("Choose or correct the item type"). Neither claims verification.
    expect(copy).toMatch(/suggests an item type and an agent verifies it/);
    expect(copy).toContain('Choose or correct the item type');
  });

  it('announces analysis, submission, failure and success state changes', () => {
    // Analysis overlay.
    expect(finderViewTsx).toMatch(/role="status"[\s\S]{0,80}aria-live="polite"/);
    // Failures (validation + submission) are assertive and wired to the form.
    expect(finderViewTsx).toContain('id="finder-error"');
    expect(finderViewTsx).toContain('role="alert"');
    expect(finderViewTsx).toMatch(/aria-describedby=\{errorMsg \? 'finder-error' : undefined\}/);
    // In-flight submission announcement + busy semantics.
    expect(finderViewTsx).toMatch(/aria-busy=\{isSubmitting \|\| undefined\}/);
    expect(finderViewTsx).toMatch(/Submitting your report…/);
    // Announcements stay targeted, never wholesale.
    const live = finderViewTsx.match(/aria-live=/g) || [];
    expect(live.length).toBeGreaterThanOrEqual(3);
    expect(live.length).toBeLessThanOrEqual(6);
  });

  it('declares mobile input semantics on the payout phone and email', () => {
    // GROUP C v2 — the two contact controls are the drawing's own fields, so their
    // ids are `p2` (phone) and `p3` (email); the semantics are unchanged.
    expect(finderViewTsx).toMatch(/id="p2"\s*\r?\n\s*className="in"\s*\r?\n\s*type="tel"\s*\r?\n\s*inputMode="tel"\s*\r?\n\s*autoComplete="tel"/);
    expect(finderViewTsx).toMatch(/id="p3"\s*\r?\n\s*className="in"\s*\r?\n\s*type="email"\s*\r?\n\s*inputMode="email"\s*\r?\n\s*autoComplete="email"/);
  });

  it('cannot fire a duplicate report while one is in flight', () => {
    expect(finderViewTsx).toMatch(/if \(isSubmitting\) return;/);
    expect(finderViewTsx).toContain('disabled={isSubmitting || !photoBase64}');
  });

  it('labels the photo controls and the preview image meaningfully', () => {
    // A <label> with no associated control was replaced by a group heading; GROUP C
    // v2 draws that heading as the drop panel's 16px line with the drawn asterisk,
    // and the upload control is a real <label> wrapping its own file input.
    expect(finderViewTsx).not.toMatch(/<label className="block text-sm font-extrabold text-primary-green">\{t\.capturePhoto\}/);
    expect(finderViewTsx).toContain("{'Take a photo or upload a file '}");
    expect(finderViewTsx).toContain('<span style={{ color: \'#B65410\' }} aria-hidden="true">*</span>');
    // The icon-only upload control names its file input, and the preview alt is
    // item-typed instead of the hard-coded "Found item document".
    expect(finderViewTsx).toContain("aria-label={'Upload image file'}");
    expect(finderViewTsx).not.toContain('alt="Found item document"');
    // GROUP C v2 — the alt names the CONFIRMED type (the Finder's own choice, else
    // the type the photo suggested), which is the name the card beside the tile
    // prints. Reading only `categoryId` named a suggested item "found item" and, at
    // the accepted state, the taxonomy name was the card's note instead.
    expect(finderViewTsx).toMatch(/Photo of the \$\{confirmedCategory\?\.name_en \|\| 'found item'\}/);
  });

  it('renders no raw exception text anywhere in the file', () => {
    for (const pattern of [
      /setErrorMsg\(\s*e\.message\s*\)/,
      /setErrorMsg\(\s*err\.message\s*\)/,
      /response\.text\(\)/,
      /statusText/,
      /error\.toString\(\)/,
      /JSON\.stringify\(\s*e\w*\s*\)/,
    ]) {
      expect(finderViewTsx, String(pattern)).not.toMatch(pattern);
    }
  });

  it('keeps the GPS copy tied to the capability the backend actually implements', () => {
    // services/AgentMatchingService.assignNearestAgent(lat, lon, area) is what
    // runs server-side, and the payload really carries the coordinates.
    expect(finderViewTsx).toMatch(/latitude,\s*\r?\n\s*longitude,/);

    // P14A (P14-16) — the copy used to promise "the closest Return4me Agent hub"
    // and a FASTER payout ("securing your payout faster"). services/agent.ts only
    // ever considers agents whose status is 'active', and returns
    // { method: 'manual_required' } when none are available, so the strongest
    // honest claim is a NEARBY hub plus the manual fallback, which the old copy
    // never mentioned. GROUP C v2 split that promise across the drawn location card
    // ("It helps match you to a nearby agent hub.") and the drawn note under the
    // manual fields ("we match you to the nearest available approved agent. If none
    // is available we say so, and an administrator assigns one."). Both are pinned
    // where they are now written; the overpromises stay forbidden.
    const gpsCopy = withoutComments(finderViewTsx);
    expect(gpsCopy).toMatch(/It helps match you to a nearby agent hub\./);
    expect(gpsCopy).toMatch(/we match you to the nearest available approved agent\./);
    expect(gpsCopy).toMatch(/If none is available we say so, and an administrator assigns one\./);
    expect(gpsCopy).not.toMatch(/closest Return4me Agent hub/);
    expect(gpsCopy).not.toMatch(/securing your payout faster/);
    expect(gpsCopy).not.toMatch(/Precise Agent Match Enabled/);

    // GEO-E1.1 - the device/current location is an agent-matching hint ONLY.
    // The copy must never present it as the item's found location, and the
    // captured state must name its purpose instead of implying a location was
    // captured or verified. The county, sub-county and exact place describe where the item was found.
    // GROUP C v2 — the card states it is optional and only asks the browser when
    // pressed; the captured block is headed "Suggested area" and can be dismissed.
    expect(gpsCopy).toContain('Suggested area');
    expect(gpsCopy).toContain('Dismiss location details');
    expect(gpsCopy).toContain('Optional. Your browser asks permission only when you press this.');
    expect(gpsCopy).not.toContain("'Location Captured'");
    expect(gpsCopy).not.toContain('Mahali Pamehifadhiwa');
    // The three fields that actually say where the item was found are the drawn ones.
    expect(gpsCopy).toContain('County where you found it');
    expect(gpsCopy).toContain('Sub-county where you found it');
    expect(gpsCopy).toContain('Where exactly did you find it?');
  });
});




describe('homepage batch 1 CTA and discovery contracts', () => {
  // BATCH 5 (MF-3) supersedes the "Find My Lost Item" expectation that used to
  // live here. This Batch 1 test originally pinned the hero's primary recovery
  // label; Batch 5 relabelled that CTA to the canonical public-navigation label
  // `t.ownerBtn` ("I Lost Something") because "Find My Lost Item" was the only
  // occurrence of that phrase in the whole application and sat on a slide whose
  // heading addresses the person who FOUND something.
  //
  // What this test actually protected — and what is still protected below — is
  // the DESTINATION and the sibling relationship, not the exact wording:
  //   * the hero's lost action still goes to `view: 'owner'` (/lost)
  //   * the found action is still secondary and still goes to `view: 'finder'`
  //   * the Agent Portal is still not a homepage destination
  // The hero's own label is pinned here by the literal the hero renders — with one
  // shipped language `t.ownerBtn` resolves from the single dictionary, and the
  // sibling label is written out in the slide table.
  it('routes the hero primary to the owner/lost view and keeps Finder as secondary', () => {
    // GROUP A — this now asserts artboard markup: the hero's two journey CTAs are
    // the artboard's `.btn btn-o` (I lost something → owner) and `.btn btn-l`
    // (I found something → finder), in that order, with no agent entry point.
    expect(homeViewTsx).toContain('className="btn btn-o" onClick={() => setView(\'owner\')}');
    expect(homeViewTsx).toContain('className="btn btn-l" onClick={() => setView(\'finder\')}');
    expect(homeViewTsx).toContain("setView('owner')");
    expect(homeViewTsx).toContain("setView('finder')");
    expect(homeViewTsx).not.toMatch(/view: 'agent'/);
    expect(homeViewTsx).not.toMatch(/setView\('agent'\)/);
  });

  it('exposes a first-class found-item discovery action to the existing search view', () => {
    // Batch 4: the DISCOVERY SECTION's CTA is now named for what it has always
    // actually done — it opens the public found-item search (OwnerView at /lost),
    // it never reported a loss. Batch 5 later relabelled the hero's own CTA
    // (MF-3) but left this discovery CTA, and this section, untouched.
    expect(homeViewTsx).toContain('<HomeMarketplace');
    expect(homeMarketplaceTsx).toContain('Found items across Kenya');
    expect(homeMarketplaceTsx).toContain('href={`/item/${encodeURIComponent(item.id)}`}');
    expect(homeMarketplaceTsx).toContain('onOpenItem(item.id)');
  });

  it('keeps the truthful empty-state capability and public DTO boundaries', () => {
    expect(homeMarketplaceTsx).toContain('is_sensitive_document');
    for (const privateField of ['contact_phone', 'finder_phone', 'document_number', 'latitude', 'longitude']) {
      expect(homeMarketplaceTsx).not.toContain(privateField);
    }
  });
});

describe('public discovery structured geography', () => {
  it('keeps the existing search destination and canonical county source', () => {
    expect(ownerViewTsx).toContain("import { countiesByUxGroup } from '../config/kenyaCounties';");
    expect(ownerViewTsx).toContain('countiesByUxGroup()');
    expect(ownerViewTsx).toContain('verificationStep === \'search\'');
  });

  it('derives sub-county options from the selected county and resets on county change', () => {
    expect(ownerViewTsx).toContain("import { administrativeUnitsForCounty, resolveAdministrativeUnitId } from '../config/kenyaAdministrativeUnits';");
    expect(ownerViewTsx).toContain('administrativeUnitsForCounty(selectedCounty)');
    expect(ownerViewTsx).toContain("setSelectedAdministrativeUnit('')");
    expect(ownerViewTsx).toContain('disabled={!selectedCounty}');
    expect(ownerViewTsx).toContain('Select county first');
  });

  it('keeps the exact-place query independent and sends only validated unit IDs', () => {
    // GROUP B — the Browse artboard's "Reset all" has to clear the filters AND
    // re-run the one search in the same tick, so `handleSearch` reads its four
    // filter values from an optional override object that defaults to the live
    // state. The request itself is built exactly as before: the same `q`, `area`,
    // `categoryId`, `county` and validated `administrativeUnitId` parameters.
    expect(ownerViewTsx).toContain('const [selectedArea, setSelectedArea]');
    expect(ownerViewTsx).toContain("params.append('q', query)");
    expect(ownerViewTsx).toContain("params.append('area', area)");
    expect(ownerViewTsx).toContain("params.append('administrativeUnitId', validUnit)");
    expect(ownerViewTsx).toMatch(/if \(area\) params\.append\('area'/);
    expect(ownerViewTsx).not.toContain('administrativeUnitId: selectedAdministrativeUnit');
    expect(ownerViewTsx).toContain("setSelectedAdministrativeUnit('')");
  });

  it('clears structured geography atomically and uses the artboard filter card', () => {
    // GROUP B — the old inline "Clear Filters & Show All" link is gone; its
    // behaviour now lives in the artboard's "Reset all", which clears every
    // filter (query, area, category, county, sub-county and the quick chip) and
    // re-runs the search with the cleared values.
    const clearBlock = ownerViewTsx.slice(
      ownerViewTsx.indexOf('const resetSearchFilters = ()'),
      ownerViewTsx.indexOf('handleSearch(undefined, {'),
    );
    expect(clearBlock).toContain("setSelectedCounty('')");
    expect(clearBlock).toContain("setSelectedAdministrativeUnit('')");
    expect(clearBlock).toContain("setSearchQuery('')");
    expect(clearBlock).toContain("setSelectedArea('')");
    expect(clearBlock).toContain("setSelectedCat('')");
    expect(ownerViewTsx).toContain('className="fld"');
    expect(ownerViewTsx).toContain('flex: \'1 1 280px\'');
    expect(ownerViewTsx).not.toContain('flex flex-col md:flex-row gap-3');
  });
});
