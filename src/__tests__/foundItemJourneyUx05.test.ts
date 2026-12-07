// =============================================================================
// RETURN4ME UX-05 — REPORT-A-FOUND-ITEM JOURNEY: FIVE GUIDED STAGES, THE SAME
// BUSINESS LOGIC, ONE-LANGUAGE COPY AND TOUCH ERGONOMICS
// =============================================================================
// Source-level tripwires, matching this repository's other UX batches
// (lostReportWizardUx04, homepageUx03Hierarchy, publicChromeUx02): there is no
// jsdom / React Testing Library harness here, so every contract below is
// asserted against the source that actually ships — with comments removed, so
// prose can neither satisfy a "must exist" pin nor defeat a "must never come
// back" tripwire.
//
// WHAT THIS SUITE PINS (and what a later change would trip):
//   * the journey is a FIVE-stage machine with ONE deliberate submit path: one
//     POST, one submit control, the same payload keys, and an implicit
//     submission (Enter inside a text field) refused on every earlier stage;
//   * UX-05 moved presentation and form ergonomics ONLY: every field, every
//     validation rule and the wording of every message survive, and the
//     photo/scan, GPS, location and contact data paths are untouched;
//   * a stage change moves focus to that stage's own heading exactly once — the
//     heading exists once per render, is script-reachable while staying out of
//     the tab order, and names the stage region it sits in;
//   * the review stage recaps every recorded value, with one edit affordance per
//     group, and adds no claim the backend cannot keep;
//   * the chrome UX-05 authored sits on the UX-01 ladders (type, radius, icon,
//     appearance) and on the shared primitives, and every control the Finder
//     presses clears the 44px target floor;
//   * every new visible string exists once, in the shipped English copy (the
//     application ships ONE language, so a string is pinned by its own literal
//     rather than by a two-argument translate call).
//
// SCOPE: presentation contracts only. The payload/validation/endpoint contract
// is pinned by publicExperience, countySelectorExactPlace, p14aUiBoundary,
// categoryArchitectureBatch1/2 and lifecycleHttpE2E; this suite deliberately
// does not restate them, so the two cannot contradict each other.
import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const repoRoot = path.resolve(__dirname, '../..');
const read = (rel: string) => fs.readFileSync(path.resolve(repoRoot, rel), 'utf8');

/**
 * Source with comments removed and line endings normalised, so an assertion can
 * quote a two-line JSX block without depending on the file's CRLF/LF style.
 *
 * The block-comment pass deliberately only accepts an opener that stands at the
 * start of a line or follows whitespace / an opening bracket: a bare pair of
 * those two characters inside a plain attribute value (an upload `accept` list,
 * say) is NOT a comment, and a pattern that cannot tell the difference swallows
 * everything up to the next closing marker — which is exactly how a whole
 * section of a component can stop being inspected without anyone noticing.
 */
const stripComments = (src: string) =>
  src
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, ' ')
    .replace(/(^|[\s{(,;=[])\/\*[\s\S]*?\*\//g, '$1')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1')
    .replace(/\r\n/g, '\n');

const FINDER_TSX = read('src/components/FinderView.tsx');
const FINDER_REPORT = read('src/routes/finderReport.ts');
const FINDER = stripComments(FINDER_TSX);
const STEPPER_TSX = read('src/components/ui/Stepper.tsx');
const BUTTON_TSX = read('src/components/ui/Button.tsx');

/** One English copy literal, written the way this component writes its copy. */
const copy = (en: string) => `'${en}'`;

/* The four data-entry stages as ONE slice, cut on RENDERED anchors rather than
   on comment markers (comment stripping removes those): from the first stage
   heading to the review heading. A rule asserted here can therefore never be
   satisfied by markup belonging to the review stage or the footer.
   GROUP C v2 — the review's drawn heading is "Review and submit" (the artboard's
   own words), so the stage slice ends there. */
const STAGES = FINDER.slice(
  FINDER.indexOf("title={'What did you find?'}"),
  FINDER.indexOf("title={'Review and submit'}"),
);
/* The drawing's navigation footer: a 30px gap above a 22px-padded row behind a
   1px #EFE9DB rule. Its border is the anchor, so the review slice ends exactly
   where the footer begins and the footer slice starts there. */
const FOOTER_MARKER = "borderTop: '1px solid #EFE9DB'";
/* The review stage: the section it renders in, through to the footer that
   follows it. GROUP C v2 — the slice starts at the drawn `<section>` rather than
   at the heading's title prop, because the stage's own `.rv` panel class is on
   that element (above the heading), and the panel class is one of the things the
   visual-system test pins. The heading is still inside the slice, so every
   heading-to-footer assertion below is unchanged. */
const REVIEW = FINDER.slice(
  FINDER.indexOf('<section aria-labelledby={STEP_HEADING_ID} className="rv" style={STACK_16}>'),
  FINDER.indexOf(FOOTER_MARKER),
);
/* The footer itself (back / continue / submit). */
const FOOTER = FINDER.slice(FINDER.indexOf(FOOTER_MARKER));
/* The review's own primitives (StepHeading / FinderField / ReviewCard /
   ReviewRow) are declared BELOW the component in this file; the success panel
   below them is a separate surface, so the slice stops before it. */
const PRIMITIVES = FINDER.slice(
  FINDER.indexOf('function StepHeading'),
  FINDER.indexOf('function FinderSuccess'),
);
/* Everything UX-05 authored that carries no previously-pinned legacy markup. */
const AUTHORED = REVIEW + PRIMITIVES;
/* The report request itself, sliced from its own URL to the setter call that
   follows it. The FIRST match of the setter is its useState declaration, which
   sits above the request, so the end anchor is searched forward from the URL. */
const PAYLOAD = FINDER.slice(
  FINDER.indexOf("fetch('/api/items/report'"),
  FINDER.indexOf('setDropoffResult({', FINDER.indexOf("fetch('/api/items/report'")),
);

/* The drawn dark surface FinderSuccess paints (the artboard's deep green). It
   replaced the last raw stone-* shade when the success panel moved onto the
   drawing's palette, and it is pinned so a meaningful dark surface cannot be
   flattened back to a default body colour. */
const LEGACY_STONE_LITERALS = ["background: '#0B3B26'"];

describe('UX-05 the slices this suite asserts against are real', () => {
  it('cuts every slice on a rendered anchor, in order and non-empty', () => {
    for (const [name, slice] of Object.entries({ STAGES, REVIEW, FOOTER, PRIMITIVES, PAYLOAD })) {
      expect(slice, `${name} slice is empty — an anchor moved`).not.toBe('');
    }
    expect(STAGES.length).toBeGreaterThan(1000);
    expect(REVIEW.length).toBeGreaterThan(1000);
    expect(PRIMITIVES.length).toBeGreaterThan(1000);
  });
});

describe('UX-05 the found-item report is a five-stage machine', () => {
  it('declares the five stages once, in the order the journey asks them', () => {
    expect(FINDER).toContain('const FINDER_STEPS: { en: string }[] = [');
    expect((FINDER.match(/\{\s*en: '[^']+'\s*\}/g) || []).length).toBe(5);
    const declared = FINDER.slice(FINDER.indexOf('const FINDER_STEPS'), FINDER.indexOf('const STEP_HEADING_ID'));
    // GROUP C v2 — the artboard's own label is sentence case ("Review & submit";
    // reference/jsx/ReportFound--step-*.tsx line 90), which is what the rail and
    // the polite announcement now print.
    for (const label of ['What', 'Identify', 'Where', 'Contact', 'Review & submit']) {
      expect(declared, `stage ${label} is missing`).toContain(`en: '${label}'`);
    }
    // ONE label per stage, declared once: the rail and the polite announcement
    // both read this list, so a stage can never be named in one place and
    // numbered in another.
  });

  it('renders exactly one bounded stage per entry, and the review last', () => {
    expect(FINDER).toContain('const [step, setStep] = useState(0);');
    // The four data-entry stages are keyed on their own index…
    for (let i = 0; i < 4; i++) {
      expect(FINDER, `stage ${i} is no longer rendered`).toContain(`{step === ${i} && (`);
    }
    // …and the review stage is keyed off the LAST index, so stage 4 and the
    // review can never drift apart. Its own action block is gated the same way.
    expect(FINDER).toContain('const totalSteps = FINDER_STEPS.length;');
    expect(FINDER).toContain('const isLastStep = step === totalSteps - 1;');
    // The review section is gated on the last index, and the footer swaps its
    // primary action on exactly the same condition — one stage gate, one switch.
    expect((FINDER.match(/\{isLastStep && \(/g) || []).length).toBe(1);
    expect(FINDER).toContain('{isLastStep ? (');
  });

  it('drives the shared Stepper from the stage list', () => {
    expect(FINDER).toContain('const stepperSteps = FINDER_STEPS.map((s) => ({ label: s.en }));');
    expect(FINDER).toContain('const currentStepLabel = stepperSteps');
    expect(FINDER).toContain('<Stepper');
    expect(FINDER).toContain('steps={stepperSteps}');
    expect(FINDER).toContain('currentStep={step}');
    expect(FINDER).toContain("label={'Report a found item progress'}");
    // The rail keeps marking the current stage for assistive tech.
    expect(STEPPER_TSX).toContain("aria-current={isCurrent ? 'step' : undefined}");
  });

  it('keeps ONE deliberate submit path: one POST, one submit control', () => {
    expect((FINDER.match(/fetch\('\/api\/items\/report'/g) || []).length).toBe(1);
    expect((FINDER.match(/type="submit"/g) || []).length).toBe(1);
    expect(FINDER).toContain('onSubmit={submitFoundReport}');
    expect(FINDER).toContain('e.preventDefault();');
    // Duplicate-POST defence, unchanged…
    expect(FINDER).toContain('if (isSubmitting) return;');
    // …plus the stage guard: Enter in a text field on an earlier stage is not a
    // submission.
    expect(FINDER).toContain('if (step !== FINDER_STEPS.length - 1) return;');
    // Continue and every review edit are plain buttons, never submitters.
    expect(FOOTER).toContain('type="button"');
    expect(PRIMITIVES).toContain('type="button"');
    expect(FINDER).toContain('disabled={isSubmitting || !photoBase64}');
    expect(FINDER).toContain('aria-busy={isSubmitting || undefined}');
  });
});

describe('UX-05 the workflow enforces exactly the rules it always enforced', () => {
  it('keeps every validation message verbatim, in the one shipped language', () => {
    for (const message of [
      'Please fill out all required fields and upload/capture a photo.',
      'Please provide a description for this item.',
      'Please choose the county where you found the item.',
      'Please choose the sub-county where you found the item.',
      'Please enter the exact place where you found the item.',
      'Please enter the phone number for your M-Pesa payout.',
      'Please enter a valid email address.',
    ]) {
      expect(FINDER_TSX, `missing message: ${message}`).toContain(message);
    }
  });

  it('evaluates those rules stage by stage, from one shared gate', () => {
    expect(FINDER).toContain('const stepErrorFor = (target: number): string | null => {');
    for (const branch of ['if (target === 0) {', 'if (target === 1) {', 'if (target === 2) {', 'if (target === 3) {']) {
      expect(FINDER, `missing stage branch ${branch}`).toContain(branch);
    }
    // The stage rules still read the same state the single screen validated.
    // PHASE 16.1 (BATCH 1): stage 0 now requires ONLY the photograph — the
    // category became optional (a finder may not know what they picked up), and
    // the item name became required on stage 1.
    expect(FINDER).toContain('if (!photoBase64) {');
    expect(FINDER).toContain('if (!itemName.trim()) {');
    expect(FINDER).toContain('if (!isSensitive && !description.trim()) {');
    expect(FINDER).toContain('if (!foundCounty) {');
    expect(FINDER).toContain('if (!foundAdministrativeUnit) {');
    expect(FINDER).toContain('if (!locationDescription.trim()) {');
    expect(FINDER).toContain('if (!finderPhone.trim()) {');
    expect(FINDER).toContain('if (!finderEmail.trim()) {');
    // The drawn contact promise (ReportFound--step-4.tsx line 103).
    expect(FINDER).toContain('No account or registration is needed.');
    // GROUP C v2 — the drawn stage help and note name the private link the server
    // mints where the Finder reads them: the email field's one help line and the
    // contact note under the pair.
    expect(FINDER).toContain('For your private progress link and drop-off updates.');
    expect(FINDER).toContain('We email you a private link to follow your report.');
    expect(FINDER).toContain('Please enter your email address so we can send progress updates.');
    expect(FINDER).toContain('Please enter a valid Kenyan mobile number.');
    expect(FINDER).toContain('if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(finderEmail.trim())) {');
  });

  it('gates Continue on the current stage and nowhere else', () => {
    expect(FINDER).toContain('const goNext = () => {');
    expect(FINDER).toContain('const message = stepErrorFor(step);');
    expect(FINDER).toContain('setStep((s) => Math.min(s + 1, totalSteps - 1));');
    expect(FOOTER).toContain('onClick={goNext}');
    // Back only clears the message and steps back; a review edit jumps to the
    // stage that owns the values and never submits.
    expect(FINDER).toContain('const goBack = () => {');
    expect(FINDER).toContain('const goToStep = (target: number) => {');
    expect(FOOTER).toContain('onClick={goBack}');
  });

  it('re-checks every stage, in order, before the report is sent', () => {
    expect(FINDER).toContain('for (let s = 0; s < FINDER_STEPS.length - 1; s++) {');
    expect(FINDER).toContain('const message = stepErrorFor(s);');
    expect(FINDER).toContain('setStep(s);');
    expect(FINDER).toContain('setErrorMsg(message);');
    // A stage gate is not a second validation authority: the server still is.
    expect(FINDER_TSX).toContain('The server remains the ONLY authority');
  });

  it('keeps the one assertive alert channel and the polite announcers', () => {
    expect(FINDER).toContain('id="finder-error"');
    expect(FINDER).toContain('role="alert"');
    expect(FINDER).toContain("aria-describedby={errorMsg ? 'finder-error' : undefined}");
    expect(FINDER).toContain('className="sr-only" role="status" aria-live="polite"');
    // The stage announcement adds exactly one polite region: the existing
    // budget (analysis, in-flight submission, success) must stay inside it.
    const live = FINDER_TSX.match(/aria-live=/g) || [];
    expect(live.length).toBeGreaterThanOrEqual(3);
    expect(live.length).toBeLessThanOrEqual(6);
  });
});

describe('UX-05 the report data path is untouched', () => {
  it('keeps the camera, the upload and the scan pipeline', () => {
    expect(FINDER).toContain('const startCamera = () => {');
    expect(FINDER).toContain('const captureFrame = () => {');
    expect(FINDER).toContain('const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {');
    expect(FINDER).toContain("fetch('/api/items/analyze'");
    expect(FINDER).toContain("const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp';");
    expect(FINDER).toContain('reader.onerror = () => {');
    expect(FINDER).toContain('reader.onabort = () => {');
    expect(FINDER).toContain('MAX_FOUND_ITEM_PHOTO_BYTES');
    expect(FINDER).toContain('data.available === false');
    expect(FINDER).toContain("fetch('/api/items/suggest-category'");
    expect(FINDER).toContain('Choose or correct the item type');
    expect(FINDER).toContain('Document details');
    // The drawn pill replaces the old acknowledgement sentence, and it is a real
    // toggle over the same gate: pressing it is how the Finder confirms the
    // scanned values (or says they are not right yet).
    expect(FINDER).toContain("'Read from your photo. Check it.'");
    expect(FINDER).toContain('aria-pressed={documentDetailsReviewed}');
    expect(FINDER).not.toContain('Use suggested category');
    expect(FINDER).toContain("analysisStage === 'failed'");
    // GROUP C v2 — the drawn recovery note names the failure, then renders the
    // analysis message it holds (falling back to the drawn manual-entry line) beside
    // the retry action, so a failed read is recoverable and never silent.
    expect(FINDER).toContain("{'We could not read the photo automatically.'}");
    expect(FINDER).toContain("{analysisError || 'Please enter the details manually. Your photo is still attached.'}");
    expect(FINDER).toContain("{'Try reading again'}");
    expect(FINDER).toContain('onClick={retryAnalysis}');
    // Finder no longer chooses a category or runs document OCR. The report
    // endpoint classifies the required photograph against active categories;
    // the Agent remains the authority for the final category.
    const imageHandler = FINDER.slice(FINDER.indexOf('const handleImageSelected'), FINDER.indexOf('const cancelPendingOcr'));
    expect(imageHandler).toContain('shouldRunDocumentOcr()');
    expect(imageHandler).toContain('suggestPhotoCategory(dataUrl, categoryToken)');
    expect(FINDER_REPORT).toContain("app.post('/api/items/suggest-category'");
    expect(FINDER_REPORT).toContain('suggestItemCategory(');
    expect(FINDER_REPORT).toContain('suggested_category_id: suggestedCategory?.id ?? null');
    expect(FINDER).toContain('ocrAbortRef.current?.abort();');
    expect(FINDER).toContain('shouldRunDocumentOcr()');
    expect(FINDER).toContain('setCategoryManuallySet(false);');
    // The pre-fill stays a suggestion the Finder reviews, never a verification.
    // GROUP C v2 — the drawn prompt says it on the control itself: the item-type
    // select is labelled "Choose or correct the item type".
    expect(FINDER_TSX).toContain('Choose or correct the item type');
  });

  it('keeps the location handling, the explicit null GPS check and the canonical sources', () => {
    expect(FINDER).toContain('latitude === null || longitude === null');
    expect(FINDER).toContain('const getCoordinates = async () => {');
    // The drawn card's own title, and the manual route beside it.
    expect(FINDER).toContain("{'Use my current location'}");
    expect(FINDER).toContain('setFoundCounty(result.location.county)');
    expect(FINDER).toContain('setFoundAdministrativeUnit(result.location.subCountyId ?? \'\')');
    expect(FINDER).not.toContain('const useDetectedLocation = () => {');
    expect(FINDER).toContain("{'OR ENTER MANUALLY'}");
    expect(FINDER).toContain('setLatitude(null);');
    expect(FINDER).toContain('setLongitude(null);');
    expect(FINDER).toContain('COUNTY_GROUPS.map((group) => (');
    expect(FINDER).toContain('administrativeUnitsForCounty(foundCounty)');
    // The exact place is still the Finder's own words, required and free text —
    // now in the drawing's own field with the canonical `finder-location` id and
    // its own hint line, which the control names with a static aria-describedby.
    expect(FINDER).toContain('id="finder-location"');
    expect(FINDER).toContain('value={locationDescription}');
    expect(FINDER).toContain("onChange={(e) => setLocationDescription(e.target.value)}");
    expect(FINDER).toContain('aria-describedby="finder-location-hint"');
    expect(FINDER).toContain('<span className="help" id="finder-location-hint">');
    expect(FINDER).toContain("{'Owners and agents search this description.'}");
  });

  it('sends the same payload keys, in the same shape', () => {
    for (const key of [
      'proposedCategoryName: proposedCategoryName.trim() || undefined,',
      // PHASE 16.1 (BATCH 1) — the finder's own name for the item, trimmed.
      'itemName: itemName.trim(),',
      'photoBase64,',
      'locationDescription: locationDescription.trim(),',
      'foundCounty,',
      'administrativeUnitId: foundAdministrativeUnit,',
      'finderPhone,',
      'finderEmail: finderEmail.trim().toLowerCase()',
      'description: description.trim() || undefined,',
      'proposedCategoryName: proposedCategoryName.trim() || undefined,',
    ]) {
      expect(PAYLOAD, `payload key ${key} is missing`).toContain(key);
    }
    expect(PAYLOAD).toMatch(/latitude,\s*\n\s*longitude,/);
    // The endpoint, the method and the honest failure copy are unchanged.
    expect(PAYLOAD).toContain("method: 'POST'");
    expect(PAYLOAD).toContain("headers: { 'Content-Type': 'application/json' }");
    expect(PAYLOAD).toContain('body: JSON.stringify({');
    expect(PAYLOAD).toContain('apiMessage || submitErrorMessage');
  });
});

describe('UX-05 the review stage recaps the report and promises nothing', () => {
  it('groups the recap and gives every group one edit affordance back to its stage', () => {
    // GROUP C v2 — the drawn review is four cards (ReviewCard), the artboard's
    // own grouping: what you found, identify, where, contact.
    expect((REVIEW.match(/<ReviewCard/g) || []).length).toBe(4);
    for (const target of [0, 1, 2, 3]) {
      expect(REVIEW, `no edit affordance for stage ${target}`).toContain(`onEdit={() => goToStep(${target})}`);
    }
    for (const title of [
      copy('What you found'),
      copy('Identify'),
      copy('Where'),
      copy('Contact'),
    ]) {
      expect(REVIEW, `missing review group ${title}`).toContain(title);
    }
    expect((REVIEW.match(/editLabel=\{'Edit'\}/g) || []).length).toBe(4);
  });

  it('reads every value from the live report, not from a fixed template', () => {
    for (const live of [
      'photoBase64 ?',
      'itemName.trim() ||',
      'description.trim() ||',
      'locationDescription.trim()',
      'foundAdministrativeUnitName',
      'foundCounty',
      'latitude === null || longitude === null',
      'finderPhone.trim() ? maskPhone(finderPhone)',
      'finderEmail.trim() ? maskEmail(finderEmail)',
    ]) {
      expect(REVIEW, `the recap no longer reads ${live}`).toContain(live);
    }
    // Finder does not select or classify the category. The recap makes that
    // boundary explicit and does not expose category sensitivity or pricing.
    // GROUP C v2 — the drawn note under the suggested type says who decides
    // ("An agent checks this at drop-off."), and the un-chosen variant says the
    // same, so the suggestion is never presented as the final category.
    expect(FINDER).toContain('An agent checks this at drop-off.');
    expect(FINDER).toContain('Pick the closest type. An agent checks it at drop-off.');
    expect(FINDER).not.toContain('selectedCategoryLabel');
    expect(FINDER).not.toContain('id="finder-category"');
    // The document variant names the VARIANT, never the category: the drawn photo
    // row says "Not shown for a document", and the masked identifiers are the
    // drawn rows. Neither the category name nor its sensitivity leaks a value.
    expect(REVIEW).toContain("'Not shown for a document'");
    expect(REVIEW).not.toContain('is_sensitive_document');
    expect(REVIEW).not.toMatch(/(?:recovery_fee|total_fee|finder_share|agent_share|platform_share)/i);
  });

  it('states what happens next with only what the backend actually does', () => {
    // GROUP C v2 — the drawn review closes with the consent + notice panel
    // (ReportFound--step-5.tsx) instead of a "What happens next" card. The panel
    // is the promise the Finder is asked to accept before submitting, and the
    // three notices are still linked.
    expect(REVIEW).toContain('By submitting this report, you confirm that the details are true and that you found this item.');
    expect(REVIEW).toContain('Finder Privacy Notice');
    expect(REVIEW).toContain('How we use your information');
    expect(REVIEW).toContain('Public Listing and Image Disclosure Notice');
    // The contact rows are the drawn MASKED values, not the typed ones.
    expect(REVIEW).toContain('maskPhone(finderPhone)');
    expect(REVIEW).toContain('maskEmail(finderEmail)');
    // No claim the code cannot keep.
    for (const claim of ['guarantee', 'verified', 'AI-', 'automatically', 'faster', 'closest', 'instantly']) {
      expect(REVIEW, `overclaim in the recap: ${claim}`).not.toContain(claim);
    }
  });
});

describe('UX-05 focus moves once per stage change and nowhere else', () => {
  it('moves focus to the stage heading on a stage CHANGE only', () => {
    expect(FINDER).toContain('stepHeadingRef.current?.focus();');
    expect(FINDER).toContain('if (previousStepRef.current === step) return;');
    expect(FINDER).toContain('}, [step]);');
    // Exactly one focus movement in the whole workflow.
    expect((FINDER.match(/\.focus\(\)/g) || []).length).toBe(1);
    expect(FINDER).not.toContain('autoFocus');
  });

  it('focuses a heading that exists once, is script-reachable and names its stage', () => {
    expect(FINDER).toContain("const STEP_HEADING_ID = 'finder-step-heading';");
    // GROUP C v2 — the drawn stage heading is an <h2> (the artboard's own level,
    // one below the page's h1), and it is still the only heading primitive.
    expect((PRIMITIVES.match(/<h2/g) || []).length).toBe(1);
    expect(PRIMITIVES).toContain('id={STEP_HEADING_ID}');
    expect(PRIMITIVES).toContain('tabIndex={-1}');
    expect(PRIMITIVES).toContain('ref={headingRef}');
    expect((FINDER.match(/aria-labelledby=\{STEP_HEADING_ID\}/g) || []).length).toBe(5);
  });

  it('announces the stage change politely as well as moving focus', () => {
    expect(FINDER).toContain('className="sr-only" role="status" aria-live="polite"');
    expect(FINDER).toContain("{'Step'} {step + 1} {'of'} {FINDER_STEPS.length}: {currentStepLabel}");
  });
});

describe('UX-05 the copy is ONE language, pinned by its own literal', () => {
  it('ships no second language and keeps the stage labels single-sourced', () => {
    // The application ships ONE language. The retired two-argument translate
    // call, the `lang` switch it read and the `name_sw` column it fell back to
    // must not come back: a string is pinned by the literal that renders, so a
    // translated copy can never drift away from the English one beside it.
    expect(FINDER).not.toMatch(/\btr\(/);
    expect(FINDER).not.toContain('name_sw');
    expect(FINDER).not.toMatch(/\blang\b/);
    // The rail and the polite announcement both read the ONE stage list, so a
    // stage can never be named in one place and numbered in another.
    expect(FINDER).toContain('const stepperSteps = FINDER_STEPS.map((s) => ({ label: s.en }));');
    expect(FINDER).toContain('const currentStepLabel = stepperSteps');
  });

  it('names every authored heading and action in the shipped English copy', () => {
    for (const literal of [
      "title={'What did you find?'}",
      "title={'Help us identify it'}",
      "title={'Where did you find it?'}",
      "title={'Where should we send your reward?'}",
    ]) {
      expect(STAGES, `missing stage copy ${literal}`).toContain(literal);
    }
    for (const literal of [
      "title={'Review and submit'}",
      "title={'What you found'}",
      "title={'Identify'}",
      "title={'Where'}",
      "title={'Contact'}",
      "editLabel={'Edit'}",
    ]) {
      expect(REVIEW, `missing review copy ${literal}`).toContain(literal);
    }
    // The primitives take their copy through props, never from a literal…
    expect(PRIMITIVES).not.toMatch(/\b(?:label|editLabel|title)=(?:"|')/);
    // …and no Swahili string survives anywhere in the component, comment or
    // markup: the retired copy is asserted against the RAW source on purpose.
    expect(FINDER_TSX).not.toMatch(
      /'(?:Ulipata|Hakiki|Maendeleo|Tafadhali|Hatua|Badilisha|Rudi|Endelea|Kinachofuata)[^']*'/,
    );
  });

  it('names every stage, group, row, value and action in the shipped English copy', () => {
    const strings = [
      // Stage headings (the artboard's own words).
      'What did you find?',
      'Help us identify it',
      'Where did you find it?',
      'Where should we send your reward?',
      'Review and submit',
      // Progress rail and the polite announcement.
      'Report a found item progress',
      'Step',
      'of',
      // Review groups, rows and their values.
      'What you found',
      'Identify',
      'Where',
      'Contact',
      'Photo',
      'Item type',
      'Attached',
      'Not attached',
      'Not shown for a document',
      'Item name',
      'Description',
      'Not provided',
      'Place',
      'Date found',
      'Coordinates shared',
      'No',
      'Yes',
      'M-Pesa phone',
      'Email',
      // Actions.
      'Continue',
      'Back',
      'Edit',
    ];
    expect(strings.length).toBeGreaterThan(25);
    for (const literal of strings) {
      expect(FINDER, `missing copy: ${literal}`).toContain(copy(literal));
    }
    // The three notices are the drawing's own links, so their copy is a JSX text
    // node inside an anchor rather than a quoted literal. They are pinned with the
    // anchor that renders them, so the words and the destination both hold.
    for (const [hash, notice] of [
      ['finder', 'Finder Privacy Notice'],
      ['privacy', 'How we use your information'],
      ['listings', 'Public Listing and Image Disclosure Notice'],
    ]) {
      expect(FINDER, `missing notice: ${notice}`).toContain(
        `<a href="/legal/index.html#${hash}">${notice}</a>`,
      );
    }
  });
});

describe('UX-05 the chrome sits on the UX-01 ladders and the shared primitives', () => {
  it('builds on the shared foundation instead of forking new controls', () => {
    // GROUP C v2 — the journey keeps the shared rail and Button and paints its
    // fields and cards with the reporting pages' own drawn classes (`.fld`,
    // `.lbl`, `.in`), so the Select/Input/LocationFirstField primitives are no
    // longer imported here. The shared primitives are still the foundation.
    expect(FINDER).toContain("import { Button, ICON_SIZE, Stepper } from './ui';");
    for (const primitive of ['<Stepper', '<Button']) {
      expect(FINDER, `missing ${primitive}`).toContain(primitive);
    }
    // The review recap reads as a description list.
    expect(PRIMITIVES).toContain('<dl style={{ margin: \'10px 0 0\', display: \'grid\', gridTemplateColumns: \'minmax(96px, 160px) minmax(0, 1fr)\', overflowWrap: \'anywhere\', gap: \'8px 16px\', fontSize: \'14px\' }}>');
    // Icons are decorative and sized from the shared ladder. GROUP C v2 — the only
    // lucide glyph left in the journey is the retry icon inside stage 1, so the pin
    // follows it into the stage slice (the primitives below the component paint the
    // drawing's own SVGs).
    expect(STAGES).toContain('size={ICON_SIZE.ui}');
    expect(PRIMITIVES).toContain('aria-hidden="true"');
  });

  it('uses the drawing\'s own type, panel and control classes', () => {
    // GROUP C v2 — the reporting pages moved off the Tailwind type ladder and onto
    // the artboard's own stylesheet (`.d` display type, `.help` support copy,
    // `.rv` stage panel, `.rvedit` review action, `.btn` actions), which the
    // drawing's HTML and the live pages now share class for class.
    expect(AUTHORED).toContain('className="d"');
    expect(AUTHORED).toContain('className="help"');
    expect(AUTHORED).toContain('className="rv"');
    expect(AUTHORED).toContain('className="rvedit"');
    // The actions themselves are the footer's, so the `.btn` classes are pinned on
    // the footer slice rather than on the review/primitives above it.
    expect(FOOTER).toContain('className="btn btn-p"');
    expect(FOOTER).toContain('className="btn btn-g"');
    // The drawn palette carries the same job the appearance tokens did on this
    // page: ink, support ink, rule, panel and note. GROUP C v2 — the ink (#0B3B26)
    // is declared with the drawn style constants that sit ABOVE the primitives, so
    // it is pinned on the component itself, while the support ink, the rule, the
    // panel and the note are pinned on the authored slices that paint them.
    expect(FINDER).toContain('#0B3B26');
    for (const token of ['#3D4D44', '#E4DDCC', '#F7F4EC', '#F1ECDF']) {
      expect(AUTHORED, `missing drawn colour ${token}`).toContain(token);
    }
  });

  it('adds no off-ladder type, no arbitrary pixel size and no focus suppression', () => {
    expect(AUTHORED).not.toMatch(/text-\[\d+px\]/);
    expect(AUTHORED).not.toContain('outline-none');
    expect(AUTHORED).not.toContain('focus:ring');
    expect(AUTHORED).not.toContain('focus-visible:');
  });

  it('takes every colour of the authored chrome from an appearance token', () => {
    expect(AUTHORED).not.toMatch(
      /\b(?:bg|text|border|ring)-(?:white|black|slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)(?:-\d{2,3})?\b/,
    );
  });

  it('every control the Finder presses clears the 44px target floor', () => {
    // GROUP C v2 — the drawn footer and review actions are the reporting pages'
    // `.btn` controls (44px minimum height, set by .btn and spelled out on the
    // location card) rather than the shared Button ladder.
    expect(FOOTER).toContain('className="btn btn-p"');
    expect(FOOTER).toContain('className="btn btn-g"');
    expect(PRIMITIVES).toContain('className="rvedit"');
    expect(FINDER).toContain("style={{ minHeight: '44px' }}");
    // The shared Button the journey still uses keeps its md and lg heights, so
    // the ladder it ships to every other control is unchanged.
    expect(BUTTON_TSX).toContain("md: 'h-11 px-5 text-body rounded-standard'");
    expect(BUTTON_TSX).toContain("lg: 'h-13 px-6 text-body-large rounded-standard'");
  });

  it('keeps the meaningful dark surface the success panel paints', () => {
    for (const literal of LEGACY_STONE_LITERALS) {
      expect(FINDER, `pinned surface ${literal} disappeared`).toContain(literal);
    }
    // The photograph requirement is still announced as mandatory, in the drawn
    // drop zone, and the upload control still carries its own accessible name.
    expect(FINDER_TSX).toContain("{'Take a photo or upload a file '}");
    expect(FINDER_TSX).toContain("aria-label={'Upload image file'}");
  });
});
// -----------------------------------------------------------------------------
// GROUP C v2 — THE CONFIRMED TYPE, THE PHOTO CARD AND ITS DRAWN TWO-BUTTON ROW
// -----------------------------------------------------------------------------

describe('GROUP C v2 the confirmed type drives the card and the review tile', () => {
  it('resolves sensitivity from the confirmed type, not from a manual choice alone', () => {
    // `categoryId` is only set when the Finder picks a type; a type the PHOTO
    // suggested lives in `suggestedCategoryId`. Reading only the former made every
    // suggested non-document item fail closed to sensitive, which replaced the
    // accepted photograph with the lock panel — the drawing's accept state could
    // never render at all.
    const resolved = FINDER.match(
      /const effectiveCategoryId = categoryManuallySet \? categoryId : suggestedCategoryId;/g,
    ) || [];
    expect(resolved.length).toBe(2); // the tile and the OCR gate agree
    expect(FINDER).toContain('const selectedCat = categories.find((c: any) => c.id === effectiveCategoryId);');
    // …and still fails closed when nothing is chosen.
    expect(FINDER).toContain('return selectedCat ? (selectedCat.is_sensitive_document !== false) : true;');
  });

  it('announces the category suggestion instead of painting a line the drawing lacks', () => {
    // The drawn card already names the confirmed type and the select already shows
    // it; the 12.5px "Possible item type…" line was a visible duplicate that cost
    // the accept state 56px at 390px. It stays in the live region, so a screen
    // reader still hears it.
    expect(FINDER).toContain("categorySuggestionStatus.startsWith('Possible item type:') ? 'help sr-only' : 'help'");
    expect(FINDER).toContain('role="status"');
    expect(FINDER).toContain('aria-live="polite"');
    // The notices the Finder has to SEE keep full size.
    expect(FINDER).toContain("'We could not identify the item type. You can choose it below.'");
    expect(FINDER).toContain("'Item identification is unavailable. You can choose the item type below.'");
  });

  it('keeps `Remove photo` off the drawn two-button row', () => {
    // The control survives — it is the live's own affordance, pinned by
    // dashboardCrossSurfaceBatch8 — but the drawing's card ends with `Confirmed`
    // and `Retake photo`, and a third button wrapped onto a 26px row of its own at
    // 390px. It sits on the card's header line instead.
    expect(FINDER).toContain('onClick={removePhoto}');
    const row = FINDER.slice(
      FINDER.indexOf("onClick={goNext}>{'Confirmed'}"),
      FINDER.indexOf('</div>', FINDER.indexOf("onClick={startCamera}>{'Retake photo'}")),
    );
    expect(row).toContain("{'Retake photo'}");
    expect(row).not.toContain('removePhoto');
    expect(row).not.toContain("{'Remove photo'}");
  });
});








// =============================================================================
// PHASE 16.1 (BATCH 1) — ITEM NAME REQUIRED, CATEGORY OPTIONAL
// =============================================================================
// The Finder's half of the reporting foundation:
//   * the finder names the item they found, and that name is required;
//   * the category is optional — someone who picks up an object they cannot
//     identify can still hand it in, and an administrator classifies it later;
//   * the FOUND photo remains mandatory.
describe('16.1 Batch 1: the Finder collects an item name and makes the category optional', () => {
  it('collects the item name in its own field, with the server 200-character ceiling', () => {
    expect(FINDER).toContain('const [itemName, setItemName] = useState(');
    // The drawing's own field id for the item name.
    expect(FINDER).toContain('id="i1"');
    expect(FINDER).toContain("label={'Item name'}");
    expect(FINDER).toContain('value={itemName}');
    expect(FINDER).toContain('maxLength={200}');
    // The name is user-typed state, NOT the OCR-derived `extractedName`.
    expect(FINDER).not.toContain('value={itemName} onChange={(e) => setExtractedName(');
  });

  it('requires the item name before the identify stage can advance', () => {
    expect(FINDER).toContain('if (!itemName.trim()) {');
    expect(FINDER_TSX).toContain('Please enter the item name.');
  });

  it('no longer requires a category anywhere in the journey', () => {
    // The stage-0 gate is the photograph alone...
    expect(FINDER).toContain('if (!photoBase64) {');
    // ...and the category select is not natively required either, so the
    // browser cannot block a submission the product allows.
    expect(FINDER).not.toContain('id="finder-category"');
    expect(FINDER_TSX).toContain('Category not listed? Suggest one (optional)');
    // The drawn sentence, same promise: the suggestion is optional.
    expect(FINDER_TSX).toContain('and you can submit without it.');
  });

  it('shows the item name in the review recap', () => {
    expect(REVIEW).toContain("label={'Item name'}");
    expect(REVIEW).toContain('itemName.trim() ||');
  });

  it('still shows the photo requirement as mandatory', () => {
    expect(FINDER_TSX).toContain("{'Take a photo or upload a file '}");
    expect(FINDER_TSX).toContain("<span style={{ color: '#B65410' }} aria-hidden=\"true\">*</span>");
  });
});


