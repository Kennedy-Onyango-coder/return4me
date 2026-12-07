// =============================================================================
// RETURN4ME UX-04 — REPORT-A-LOST-ITEM JOURNEY: STEP FOCUS, FIELD-LEVEL ERRORS,
// GROUPED REVIEW, INLINE COPY AND TOUCH ERGONOMICS
// =============================================================================
// Source-level tripwires, matching this repository's other UX batches
// (homepageUx03Hierarchy, publicChromeUx02, designSystemPrimitives): there is no
// jsdom / React Testing Library harness here, so every contract below is
// asserted against the source that actually ships — with comments removed, so
// prose can neither satisfy a "must exist" pin nor defeat a "must never come
// back" tripwire.
//
// WHAT THIS SUITE PINS (and what a later change would trip):
//   * the journey is STILL the same four-step machine with the same single
//     submit path: UX-04 moved presentation and form ergonomics only;
//   * focus moves deliberately exactly TWICE in the whole workflow — to the new
//     step heading on a step change, and to the failing field on a validation
//     failure — and the heading it moves to exists once per render, is
//     script-reachable (tabIndex -1) while staying out of the tab order, and
//     names the step region it sits in;
//   * a failure is reported AT the field it belongs to, through the shared
//     Input/Select error channel — never as a second form-level summary;
//   * there is exactly ONE submit action, and both "Continue" and the review's
//     edit affordances are plain buttons, so pressing Enter in a text field can
//     never submit a half-finished report;
//   * every customer-visible string is plain English and written inline in this
//     component: the Swahili half of the UI was removed product-wide after UX-04,
//     and the journey still owns every string it shows rather than inheriting one;
//   * the journey sits on the UX-01 ladders (type, icon, radius, appearance) in
//     BOTH themes, every control clears the 44px target floor, nothing
//     suppresses the global focus indicator, and no raw palette survives;
//   * no private field, no overclaim and no matching logic — the deeper boundary
//     pins live in components/customer/__tests__/lostReportUxBoundary.test.ts.
//
// SCOPE: presentation contracts only. The payload, the validation rules and the
// endpoint stay pinned by accountGateAndWizard.test.ts and lostReportRoutes.test.ts;
// this suite deliberately does not restate them, so the two cannot contradict
// each other.
import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { identifierClassLabel } from '../components/customer/LostReportWizard';
import {
  LOST_REPORT_IDENTIFIER_CLASSES,
  LOST_REPORT_WIZARD_STEPS,
} from '../config/lostReportPresentation';

const repoRoot = path.resolve(__dirname, '../..');
const read = (rel: string) => fs.readFileSync(path.resolve(repoRoot, rel), 'utf8');

/**
 * Source with comments removed (see the note above) and line endings
 * normalised, so an assertion can quote a two-line JSX block without depending
 * on the file's CRLF/LF style.
 */
const stripComments = (src: string) =>
  src
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1')
    .replace(/\r\n/g, '\n');

/** The review's item value: the live category name, falling back to the id. */
const categoryNameCall = 'categoryName(categories, form.categoryId) || form.categoryId';

const WIZARD_TSX = read('src/components/customer/LostReportWizard.tsx');
const WIZARD = stripComments(WIZARD_TSX);
const SECTION = stripComments(read('src/components/customer/LostReportsSection.tsx'));
const STEPPER_TSX = read('src/components/ui/Stepper.tsx');
/* GROUP C v2 — the page shell that draws the lost-report aside (the matching
   steps and the "Recovery is not guaranteed" guarantee), and the matches surface
   that carries the ownership caveat. The wizard's review no longer restates those
   promises; it links to where the product makes them, and these two slices keep
   them pinned. */
const REPORT_LOST_VIEW = stripComments(read('src/components/ReportLostView.tsx'));
const POSSIBLE_MATCHES = stripComments(read('src/components/customer/PossibleMatches.tsx'));

/** One copy literal, written the way the component writes it. */
const copy = (en: string) => `'${en}'`;

/* The three data-entry steps as ONE slice, cut on RENDERED anchors rather than
   on comment markers (comment stripping removes those): from the first step
   heading to the review heading. A rule asserted here can therefore never be
   satisfied by markup belonging to the review step or the footer.
   The anchors are the `title={...}` the shared StepIntro actually renders, so
   the slice follows the component's own step headings. */
const QUESTIONS = WIZARD.slice(
  WIZARD.indexOf(`title={${copy('What did you lose?')}}`),
  WIZARD.indexOf(`title={${copy('Check your report')}}`),
);
/* The footer itself (back / continue / submit). GROUP C moved the footer to the
   drawing's own geometry — a 30px gap over a 22px-padded row behind a 1px
   #EFE9DB rule — and its two actions are the drawing's `btn btn-g` / `btn btn-p`
   markup instead of the shared <Button>, because the artboard specifies the
   element, its classes and its arrow. The marker below is that row's border.
   The slice STOPS where the review's own primitives begin: ReviewCard /
   ReviewRow are declared below the component in this file, and their edit button
   is not a footer action — without that end the footer's button count silently
   counted a primitive's control. */
const FOOTER_MARKER = "borderTop: '1px solid #EFE9DB'";
const REVIEW = WIZARD.slice(
  WIZARD.indexOf(`title={${copy('Check your report')}}`),
  WIZARD.indexOf(FOOTER_MARKER),
);
const FOOTER = WIZARD.slice(WIZARD.indexOf(FOOTER_MARKER), WIZARD.indexOf('function ReviewCard'));
/* Everything above the footer: the steps and their primitives. */
const STEP_BODY = WIZARD.slice(0, WIZARD.indexOf(FOOTER_MARKER));
/* The review's own primitives are declared BELOW the component in this file, so
   the footer separates them from the step markup. GROUP C v2 renamed them to the
   drawing's ReviewCard / ReviewRow, which is what the found flow ships too. */
const PRIMITIVES = WIZARD.slice(WIZARD.indexOf('function ReviewCard'));

describe('UX-04 the journey is still the same four-step machine', () => {
  it('renders one bounded step per LOST_REPORT_WIZARD_STEPS entry', () => {
    expect(LOST_REPORT_WIZARD_STEPS).toHaveLength(4);
    expect(WIZARD).toContain('const [step, setStep] = useState(0);');
    for (let i = 0; i < 4; i++) {
      expect(WIZARD, `step ${i} is no longer rendered`).toContain(`{step === ${i} && (`);
    }
  });

  it('still derives the progress rail from the shared step list', () => {
    expect(WIZARD).toContain(
      'const stepperSteps = LOST_REPORT_WIZARD_STEPS.map((s) => ({ label: s.en }));',
    );
    // The rail is labelled from the same shared list, and the live status line
    // reads the current label out of it rather than keeping a second copy.
    expect(WIZARD).toContain(copy('Report a lost item progress'));
    expect(WIZARD).toContain('const currentStepLabel = stepperSteps[Math.max(0, Math.min(step, stepperSteps.length - 1))].label;');
  });

  it('keeps ONE submit path: re-validate every step, then one API call', () => {
    expect((WIZARD.match(/await createLostReport\(payload\)/g) || []).length).toBe(1);
    // Re-validated from step 0 before sending, because the customer may have
    // gone back and changed an earlier answer.
    expect(WIZARD).toContain('for (let s = 0; s <= 2; s++) {');
    expect(WIZARD).toContain('const error = validateStep(s, form);');
    expect(WIZARD).toContain('if (error) { setStep(s); setStepError(error); return; }');
    expect(WIZARD).toContain('e.preventDefault();');
    // The browser's own validation UI can never interrupt a step.
    expect(WIZARD).toContain('<form onSubmit={handleSubmit} noValidate');
    // ...and the form reports itself busy for the whole submission.
    expect(WIZARD).toContain('aria-busy={submitting}');
  });

  it('hands the new reference and classification state to its host', () => {
    expect(WIZARD).toContain('onCreated(result.data.reference, !form.categoryId);');
    expect(WIZARD).not.toContain('navigate(');
    expect(WIZARD).not.toContain('localStorage');
  });
});

describe('L-02 safe draft recovery and one-tap location prefill', () => {
  it('stores only a small allow-list of non-sensitive fields in tab-scoped session storage', () => {
    expect(WIZARD).toContain('window.sessionStorage.setItem(draftKey');
    expect(WIZARD).toContain('LOST_REPORT_DRAFT_TTL_MS = 4 * 60 * 60 * 1000');
    const persistence = WIZARD.slice(
      WIZARD.indexOf('function persistSafeLostReportDraft'),
      WIZARD.indexOf('function clearSafeLostReportDraft'),
    );
    for (const field of ['itemName', 'categoryId', 'brand', 'model', 'colour', 'material', 'county', 'administrativeUnitId']) {
      expect(persistence).toContain(field);
    }
    for (const privateField of ['documentNumber', 'description', 'distinctiveMarks', 'locationArea', 'locationLandmark', 'lostAtFrom', 'lostAtTo', 'latitude', 'longitude']) {
      expect(persistence).not.toContain(privateField);
    }
    expect(WIZARD).toContain('function lostReportDraftKey(customerId: string)');
    expect(WIZARD).toContain('getAuthenticatedCustomerId()');
    expect(WIZARD).toContain("from '../../services/customerSessionApi'");
    expect(WIZARD).toContain('return4me:customer-session-ended');
    expect(WIZARD).toContain('window.sessionStorage.removeItem(LEGACY_LOST_REPORT_DRAFT_KEY)');
    expect(WIZARD).not.toContain('localStorage');
  });

  it('applies a validated county/sub-county suggestion after the one explicit location action', () => {
    expect(WIZARD).toContain('const result = await detectBrowserLocation();');
    // The applied form values, as the live handler writes them.
    expect(WIZARD).toContain('county: result.location.county as string,');
    expect(WIZARD).toContain('administrativeUnitId: result.location.subCountyId ?? \'\'');
    expect(WIZARD).not.toContain('applyDetectedLocation');
    expect(WIZARD).not.toContain('Use this location</Button>');
    expect(WIZARD).not.toContain('latitude');
    expect(WIZARD).not.toContain('longitude');
  });

  it('uses broad area guidance and asks for a neighbourhood, not an address', () => {
    expect(WIZARD).toContain("label={'Area or neighbourhood'}");
    // The drawn artboard prints the field, its placeholder and its required mark,
    // and no "do not enter a home address" sentence — so the field is pinned by
    // what it asks for. The dropped sentence is listed for the owner in the PR's
    // decision table (decision 5: a promise that is gone from the UI and has no
    // reference copy is reported, never silently re-invented).
    expect(WIZARD).toContain("placeholder={'e.g. Westlands, near Sarit Centre'}");
    expect(WIZARD).toContain("label={'Public landmark (optional)'}");
  });
});

describe('UX-04 focus moves deliberately, twice, and nowhere else', () => {
  it('moves focus to the step heading on a step CHANGE only', () => {
    expect(WIZARD).toContain('stepHeadingRef.current?.focus();');
    // Guarded, so mounting the wizard does not yank focus off the page.
    expect(WIZARD).toContain('if (previousStepRef.current === step) return;');
    expect(WIZARD).toContain('}, [step]);');
  });

  it('moves focus to the field that failed validation', () => {
    expect(WIZARD).toContain(
      'const fieldRefs = useRef<Partial<Record<WizardField, HTMLElement | null>>>({});',
    );
    expect(WIZARD).toContain('fieldRefs.current[stepError.field]?.focus();');
    expect(WIZARD).toContain('}, [stepError]);');
  });

  it('takes focus nowhere else in the whole workflow', () => {
    // Exactly two .focus() calls: the step heading and the failing field.
    expect((WIZARD.match(/\.focus\(\)/g) || []).length).toBe(2);
    // ...and no autoFocus attribute, which would fight them.
    expect(WIZARD).not.toContain('autoFocus');
  });

  it('focuses a heading that exists once, is script-reachable and names its step', () => {
    expect(WIZARD).toContain("const STEP_HEADING_ID = 'lost-report-step-heading';");
    // One heading per render (the shared StepHeading), so the id cannot collide.
    // GROUP C v2 moved the step heading to the drawing's own <h2>.
    expect((WIZARD.match(/<h2/g) || []).length).toBe(1);
    expect(WIZARD).toContain('id={STEP_HEADING_ID}');
    expect(WIZARD).toContain('tabIndex={-1}');
    expect(WIZARD).toContain('ref={headingRef}');
    // Every step region is named by that same heading, so a step change lands
    // the customer inside a landmark that announces WHERE they now are.
    expect((WIZARD.match(/aria-labelledby=\{STEP_HEADING_ID\}/g) || []).length).toBe(4);
  });

  it('points its refs at real controls, not at wrappers', () => {
    // One ref per addressable field, each attached to the Input/Select itself:
    // the five validated fields plus the optional window end and the item name.
    expect((WIZARD.match(/ref=\{setFieldRef</g) || []).length).toBe(7);
    expect(WIZARD).toContain("ref={setFieldRef<HTMLSelectElement>('categoryId')}");
    expect(WIZARD).toContain("ref={setFieldRef<HTMLInputElement>('itemName')}");
    expect(WIZARD).toContain("ref={setFieldRef<HTMLSelectElement>('county')}");
    expect(WIZARD).toContain("ref={setFieldRef<HTMLSelectElement>('administrativeUnitId')}");
    expect(WIZARD).toContain("ref={setFieldRef<HTMLInputElement>('locationArea')}");
    expect(WIZARD).toContain("ref={setFieldRef<HTMLInputElement>('lostAtFrom')}");
    expect(WIZARD).toContain("ref={setFieldRef<HTMLInputElement>('lostAtTo')}");
  });
});

describe('UX-04 a failure is reported at the field it belongs to', () => {
  it('routes every validation message through the field error channel', () => {
    expect(WIZARD).toContain('const fieldError = (field: WizardField) =>');
    // PHASE 16.1 (BATCH 1): SEVEN fields now carry the inline error slot — the
    // item name joined the list (it is required) while the category kept its slot
    // (it is optional, so the slot renders nothing, but the field keeps the same
    // error/focus contract as the rest).
    expect((WIZARD.match(/error=\{fieldError\('/g) || []).length).toBe(7);
    expect(WIZARD).toContain("error={fieldError('itemName')}");
    expect(WIZARD).toContain("error={fieldError('categoryId')}");
    expect(WIZARD).toContain("error={fieldError('county')}");
    expect(WIZARD).toContain("error={fieldError('administrativeUnitId')}");
    expect(WIZARD).toContain("error={fieldError('locationArea')}");
    expect(WIZARD).toContain("error={fieldError('lostAtFrom')}");
    expect(WIZARD).toContain("error={fieldError('lostAtTo')}");
  });

  it('holds ONE failure at a time, together with the field it belongs to', () => {
    expect(WIZARD).toContain('interface StepError {\n  field: WizardField;\n  message: string;\n}');
    expect(WIZARD).toContain('const [stepError, setStepError] = useState<StepError | null>(null);');
    // The field's own primitives (LostField) own the alert semantics — exactly one
    // `role="alert"` channel, rendered by the field that failed, and the wizard
    // itself adds no second live region and no error colour of its own. The guard
    // is now positive because GROUP C v2 moved that channel into the wizard's own
    // field primitive (it used to live in the shared Input/Select).
    expect((WIZARD.match(/role="alert"/g) || []).length).toBe(1);
    expect(WIZARD).not.toMatch(/\b(?:text|bg|border)-(?:status|state)-[a-z]+/);
  });

  it('keeps the required set to what the server itself rejects', () => {
    // PHASE 16.1 (BATCH 1): the five fields the API refuses when empty are item
    // name, county, sub-county, exact place and lost-from. The CATEGORY moved OFF
    // this list (an unclassified report is valid and is classified later) and the
    // ITEM NAME moved ON to it. Marking anything else required here would invent a
    // rule the server does not have. Counted as the `required` prop rather than by
    // line shape, because the drawn fields carry it on their own opening tag.
    expect((QUESTIONS.match(/\brequired\b/g) || []).length).toBe(5);
  });

  it('clears a stale failure when the customer moves instead of stranding it', () => {
    // Advancing past a valid step clears the previous failure...
    expect(WIZARD).toContain('if (error) { setStepError(error); return; }\n    setStepError(null);');
    // ...and so do Back, the review's edit jumps, and a new submission.
    expect(WIZARD).toContain('setStepError(null);\n    if (step === 0) { clearSafeLostReportDraft(draftCustomerId); onCancel(); return; }');
    expect(WIZARD).toContain('setStepError(null);\n    setSubmitError(null);');
    expect(WIZARD).toMatch(/setSubmitError\(null\);\s*for \(let s = 0; s <= 2; s\+\+\) \{/);
  });
});

describe('UX-04 the review step is grouped, editable and honest', () => {
  it('groups the summary by the part of the journey each value came from', () => {
    expect(REVIEW).toContain(copy('What you lost'));
    expect(REVIEW).toContain(copy('Identifying details'));
    expect(REVIEW).toContain(copy('Where you lost it'));
    expect(REVIEW).toContain(copy('When you lost it'));
    // GROUP C v2 — the drawn review closes with the reassurance paragraph rather
    // than a "What happens next" group (same promise, the artboard's words).
    expect(REVIEW).toContain('Your report is linked to your signed-in account.');
    expect(REVIEW).toContain("you'll get an email as soon as something looks like a match");
    // Four groups. (Identifying details renders only once something was typed,
    // so the value list is driven by the form, never by a fixed template.)
    expect((REVIEW.match(/<ReviewCard/g) || []).length).toBe(4);
    expect(REVIEW).toContain('[form.brand, form.model, form.colour].map((v) => v.trim()).filter(Boolean).join(\' · \') || \'Not provided\'');
  });

  it('offers exactly one edit per group, returning to that group\'s step', () => {
    const targets = (REVIEW.match(/onEdit=\{\(\) => goToStep\((\d)\)\}/g) || [])
      .map((call) => call.replace(/^.*goToStep\((\d)\)\}$/, '$1'));
    // What you lost -> step 1; identifying details -> step 2; where and when ->
    // step 3. Neither half of "where and when" can jump to the wrong half.
    expect(targets).toEqual(['0', '1', '2', '2']);
    // The control itself is the shared Button in "button" mode, never a submit.
    expect(PRIMITIVES).toContain('onClick={onEdit}');
  });

  it('gives every repeated edit control a distinct accessible name', () => {
    expect((REVIEW.match(/editLabel=\{'Edit'\}/g) || []).length).toBe(4);
    // The visible label is one word and repeats per group, so the accessible
    // name states WHICH group this edit returns to...
    expect(PRIMITIVES).toContain('aria-label={`${editLabel}: ${title}`}');
    // ...while the visible label stays the first word of that name, so WCAG
    // 2.5.3 (Label in Name) still holds for voice control.
    expect(PRIMITIVES).toContain('{editLabel}');
    expect(PRIMITIVES).toContain('type="button"');
  });

  it('reads the summary as a description list with the values the customer entered', () => {
    // The list semantics live in the review's own primitives — the drawing's
    // two-column `dl` grid of label / value pairs…
    expect(PRIMITIVES).toContain('<dl style={{ margin: \'10px 0 0\', display: \'grid\', gridTemplateColumns: \'150px 1fr\', gap: \'8px 16px\', fontSize: \'14px\' }}>');
    expect(PRIMITIVES).toContain('<dt style={{ color: \'#56655C\' }}>{label}</dt>');
    expect(PRIMITIVES).toContain('<dd style={{ margin: 0, fontWeight: 700 }}>{value}</dd>');
    // ...and the values come from the live form, not from a fixed template.
    // PHASE 16.1 (BATCH 1): the review shows the item NAME and the item
    // CATEGORY as separate rows. GROUP C v2 moved the category lookup out of the
    // row and above the markup (`categoryLabel`), because the same value now also
    // decides whether the drawn unclassified note prints at all. So the live
    // lookup and its drawn "Unclassified" fallback are pinned where they are
    // written, and the review is pinned to the value it prints — a fixed template
    // still cannot satisfy either.
    expect(REVIEW).toContain(copy('Item name'));
    expect(REVIEW).toContain(copy('Item category'));
    expect(REVIEW).toContain('value={categoryLabel}');
    expect(REVIEW).toContain('form.itemName.trim()');
    expect(REVIEW).toContain(copy('Place'));
    expect(REVIEW).toContain(copy('Time window'));
    expect(REVIEW).toContain('formatWindow(form.lostAtFrom, form.lostAtTo)');
    expect(WIZARD).toContain(categoryNameCall);
    expect(WIZARD).toContain(": 'Unclassified';");
  });

  it('shows that an identifier was recorded WITHOUT echoing the number', () => {
    expect(REVIEW).toContain('identifierClassLabel(form.documentType)');
    // The drawn row, printed whether or not a number was typed (the artboard's
    // own line is static: "Saved privately (never shown)").
    expect(REVIEW).toContain("value={'Saved privately (never shown)'}");
    // The number itself never reaches the summary, the DOM or a screenshot.
    expect(REVIEW).not.toContain('${form.documentNumber}');
    expect(REVIEW).not.toContain('form.documentNumber}');
    expect(REVIEW).not.toContain('value={form.documentNumber');
  });

  it('states what happens next without promising recovery or leaking a detail', () => {
    // GROUP C v2 — the drawn reassurance paragraph in the review, plus the page
    // shell's own guarantees (the artboard's aside) and the matches surface's
    // ownership caveat. Each promise is still made somewhere the customer reads it.
    expect(REVIEW).toContain('Your report is linked to your signed-in account.');
    expect(REVIEW).toContain('We never ask for contact details here');
    expect(REVIEW).toContain('This report will be saved as unclassified');
    expect(REPORT_LOST_VIEW).toContain('<b>Recovery is not guaranteed.</b>');
    expect(REPORT_LOST_VIEW).toContain('We compare each new item with your private report.');
    expect(POSSIBLE_MATCHES).toContain('This does not confirm ownership.');
    for (const line of ['signed-in account', 'We never ask for contact details', 'saved as unclassified', 'Recovery is not guaranteed', 'private report', 'does not confirm ownership']) {
      expect(REVIEW + REPORT_LOST_VIEW + POSSIBLE_MATCHES, `missing reassurance: ${line}`).toContain(line);
    }
  });
});

describe('UX-04 every identifier class has a plain, non-technical label', () => {
  it('labels each class and never shows the raw value', () => {
    expect(LOST_REPORT_IDENTIFIER_CLASSES.length).toBeGreaterThan(1);
    for (const entry of LOST_REPORT_IDENTIFIER_CLASSES) {
      expect(identifierClassLabel(entry.value), entry.value).toBe(entry.en);
      expect(identifierClassLabel(entry.value)).not.toBe(entry.value);
    }
  });

  it('falls back to the stored value for a class it does not know', () => {
    expect(identifierClassLabel('not-a-real-class')).toBe('not-a-real-class');
    expect(identifierClassLabel('')).toBe('');
  });
});

describe('UX-04 one submit action, and nothing that can submit early', () => {
  it('keeps exactly one submit control in the whole component', () => {
    expect((WIZARD.match(/type="submit"/g) || []).length).toBe(1);
    // The one submit is the drawing's primary action (`btn` + `btn-p`), not the
    // shared <Button>: the artboard names the element, its classes and its arrow.
    // Both the submit and Continue carry `btn-p`; the back action carries `btn-g`.
    expect((WIZARD.match(/className="btn btn-p"/g) || []).length).toBe(2);
    expect((WIZARD.match(/className="btn btn-g"/g) || []).length).toBe(1);
    expect(FOOTER).toContain(copy('Submit lost report'));
    expect(FOOTER).toContain(copy('Submitting…'));
  });

  it('makes Continue and every review edit a plain button', () => {
    // Back, Continue and the review edit primitive are plain buttons. The
    // location-first action is owned by its shared component, not duplicated here.
    expect((WIZARD.match(/type="button"/g) || []).length).toBe(3);
    expect(FOOTER).toContain(copy('Continue'));
    expect(FOOTER).toContain('onClick={goNext}');
    expect(PRIMITIVES).toContain('type="button"');
  });

  it('swaps the action on the last step and keeps a way back on every step', () => {
    expect(FOOTER).toContain('{isLastStep ? (');
    expect(FOOTER).toContain(
      `{step === 0 ? ${copy('Cancel')} : ${copy('Back')}}`,
    );
    expect(FOOTER).toContain('onClick={goBack}');
  });

  it('blocks the footer while a submission is in flight', () => {
    // Three actions live in the drawn footer row: Back/Cancel, Continue and the
    // final Submit. Every one of them is disabled while a submission is in flight.
    expect((FOOTER.match(/disabled=\{submitting\}/g) || []).length).toBe(3);
    // The drawing's primary action has no spinner; it reports its busy state
    // through `aria-busy` and the "Submitting…" label, and is disabled meanwhile.
    expect(FOOTER).toContain('aria-busy={submitting || undefined}');
  });

  it('announces the step change politely as well as moving focus', () => {
    expect(WIZARD).toContain('className="sr-only" role="status" aria-live="polite"');
    expect(WIZARD).toContain(
      `{'Step'} {step + 1} {'of'} {LOST_REPORT_WIZARD_STEPS.length}: {currentStepLabel}`,
    );
  });
});

describe('UX-04 every customer-visible string in the wizard is present and inline', () => {
  it('carries its copy as English literals, with no translator left over', () => {
    // UX-04 originally pinned a `t(en, sw)` helper because the product was
    // bilingual. The Swahili half of the UI has since been removed product-wide,
    // so the journey writes its copy inline in English — but it still OWNS every
    // string it shows: nothing is imported from a dictionary and no wording is
    // left to a primitive's default.
    expect(WIZARD).not.toContain('const t = (en: string, swText: string) =>');
    expect(WIZARD).not.toContain("const sw = lang === 'sw';");
    // Copy-bearing attributes are expressions rather than bare literals, so this
    // file is the single source of the wording the customer reads.
    expect((WIZARD.match(/\blabel=\{'/g) || []).length).toBeGreaterThan(10);
    expect((WIZARD.match(/\bplaceholder=\{'/g) || []).length).toBeGreaterThan(5);
  });

  it('has no hard-coded English in a copy-bearing attribute', () => {
    // label / hint / placeholder / aria-label / title are always expressions.
    // (Comments are stripped first, so prose in a comment cannot hide a miss.)
    expect(WIZARD).not.toMatch(/\b(?:label|hint|placeholder|aria-label|title)=(?:"|')/);
  });

  it('names every step, group, field and action in the copy it shows', () => {
    // The whole inventory of strings a customer can read in this journey. Kept as
    // a list so a string that is quietly dropped or reworded fails here, rather
    // than disappearing from the product unnoticed.
    const strings: string[] = [
      // The progress rail and the four step headings.
      'Report a lost item progress',
      'What did you lose?',
      'Describe the item',
      'Where and when did you lose it?',
      'Check your report',
      // Field and group labels for what was lost.
      'Item category (optional)',
      'Item name',
      'Identifying number (optional)',
      'What kind of number is it?',
      'The number',
      'Brand (optional)',
      'Model (optional)',
      'Colour (optional)',
      'Material (optional)',
      'Description (optional)',
      'Distinctive marks (optional)',
      // Field labels for where and when it was lost.
      'County',
      'Sub-county',
      'Area or neighbourhood',
      'Public landmark (optional)',
      'Lost from',
      'Lost until (optional)',
      // Empty states and option copy.
      'Not sure / let an administrator classify it',
      'Select a county',
      'Select county first',
      'Select a sub-county',
      'Not sure / prefer not to say',
      // Hints.
      'What you would call it: the kind of thing it is, not who owns it.',
      'Optional. If you skip it, an administrator will classify the report. Possible matches are checked after classification.',
      'If your item has a number on it, we can match it exactly.',
      'Stored only as a one-way fingerprint. It is never shown back to you, to a finder, or to an agent.',
      'The earliest time you could have lost it.',
      'The latest time. Leave empty if you are not sure.',
      // Placeholders.
      'e.g. 12345678',
      'e.g. Samsung',
      'e.g. Galaxy A54',
      'e.g. Black',
      'e.g. Leather',
      'e.g. Westlands, near Sarit Centre',
      // Group headings inside the steps and the review.
      'Where you lost it',
      'When you lost it',
      'What you lost',
      'Identifying details',
      // Review rows and their group titles.
      // PHASE 16.1 (BATCH 1): the single "Item" row became two explicit rows —
      // the item's NAME (now required) and its CATEGORY (now optional, so it has
      // to be able to say "Unclassified" instead of rendering a blank value).
      'Item category',
      'Unclassified',
      'Classification',
      'Identifying number',
      'Brand, model, colour',
      'Distinctive marks',
      'Place',
      'Time window',
      'Saved privately (never shown)',
      // Actions, the live status line and the identifier marker.
      'Continue',
      'Cancel',
      'Back',
      'Edit',
      'Submit lost report',
      'Submitting…',
      'Step',
      'of',
    ];
    expect(strings.length).toBeGreaterThan(45);
    for (const en of strings) {
      expect(en).not.toBe('');
      expect(WIZARD, `missing copy: ${en}`).toContain(copy(en));
    }
  });
});

describe('UX-04 the journey sits on the drawing\'s own visual system, in both themes', () => {
  it('uses the drawing\'s type classes and never an off-ladder size or an arbitrary pixel value', () => {
    // GROUP C v2 — the reporting pages moved off the Tailwind type ladder and onto
    // the artboard's own stylesheet (`.d` display type, `.help` support copy,
    // `.lbl`/`.in` fields), which the drawing's HTML and the live pages share
    // class for class.
    expect(WIZARD).toContain('className="d"');
    expect(WIZARD).toContain('className="help"');
    expect(WIZARD).toContain('className="lbl"');
    expect(WIZARD).toContain('className="in"');
    // Tailwind's default sizes and hand-picked pixel classes are both off the
    // system; the drawn sizes are inline values on the drawing's own blocks.
    expect(WIZARD).not.toMatch(/\btext-(?:xs|sm|base|lg|xl|2xl|3xl|4xl)\b/);
    expect(WIZARD).not.toMatch(/text-\[\d+px\]/);
    expect(WIZARD).not.toMatch(/leading-\[/);
  });

  it('uses the drawn panel radii, the icon ladder and nothing below the touch floor', () => {
    expect(WIZARD).toContain("borderRadius: '18px'");
    expect(WIZARD).toContain("borderRadius: '14px'");
    expect(WIZARD).not.toMatch(/\brounded-(?:sm|md|lg|xl|2xl|3xl|full|none)\b/);
    // The category-tile glyph is the only lucide icon, sized and decorative from
    // the shared ladder; every other glyph on the page is the drawing's own SVG.
    expect(WIZARD).toContain('size={ICON_SIZE.emphasis}');
    expect(WIZARD).not.toMatch(/size=\{\d+\}/);
    expect((WIZARD.match(/aria-hidden="true"/g) || []).length).toBe(6);
    // Every control the journey itself owns clears the 44px floor: the drawn
    // footer actions are `.btn` (48px minimum on this page) and the location
    // card's action is `minHeight: 44px`. No compact size survives anywhere.
    expect(WIZARD).not.toMatch(/size="xs"/);
    expect(WIZARD).not.toMatch(/size="sm"/);
    // Location detection is a single explicit action, and its status line is the
    // drawn one.
    expect(WIZARD).toContain('Current location applied to county and sub-county. Check the area below and adjust it if you lost the item somewhere else.');
  });

  it('takes its ink from the drawing\'s palette, which the reporting stylesheet owns', () => {
    // GROUP C v2 — the artboards are drawn in one palette (ink, support ink, the
    // two rules, the panel and the note), and the reporting stylesheet ships it;
    // the appearance tokens still govern every other surface in the app. The
    // tokens are the hexes this component actually writes: the drawing names its
    // support ink #56655C and its footer rule #EFE9DB (the older #3D4D44 / #F1ECDF
    // pair belonged to a drawing revision this flow no longer renders).
    for (const token of ['#0B3B26', '#56655C', '#E4DDCC', '#EFE9DB', '#F7F4EC', '#E3EFE6', '#B42318']) {
      expect(WIZARD, `missing drawn colour ${token}`).toContain(token);
    }
    expect(WIZARD).not.toMatch(
      /\b(?:bg|text|border|ring|from|to|via)-(?:white|black|slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)(?:-\d{2,3})?\b/,
    );
    expect(WIZARD).not.toMatch(/\b(?:text|bg|border)-(?:status|state)-[a-z]+/);
    // The two one-off utilities earlier revisions leaned on must not come back.
    expect(WIZARD).not.toContain('accent-orange');
    expect(WIZARD).not.toContain('brand-dark-text');
  });

  it('leaves the global focus indicator alone', () => {
    for (const cls of ['outline-none', 'focus:outline', 'focus:ring', 'ring-2', 'focus-visible:']) {
      expect(WIZARD, `the wizard must not restyle focus with ${cls}`).not.toContain(cls);
    }
  });
});

describe('UX-04 the host contract and the shared primitives are unchanged', () => {
  it('is still mounted by the lost-reports section with the same four props', () => {
    expect(SECTION).toContain('<LostReportWizard');
    expect(SECTION).toContain('categories={categories}');
    expect(SECTION).toContain('categoriesLoading={categoriesLoading}');
    expect(SECTION).toContain('onCancel={() => setWizardOpen(false)}');
    expect(SECTION).toContain('onCreated={handleCreated}');
    // The customer entry point still opens the surface the wizard lives in.
    expect(read('src/components/ReportLostView.tsx')).toContain('startInWizard');
  });

  it('keeps the heading hierarchy it inherits from the host, skipping no level', () => {
    // The page names the surface (its h1 is the intro heading); GROUP C v2 moved
    // the wizard's step heading to the drawing's own <h2>, so the wizard owns
    // exactly one heading level below the page and adds no h1 of its own. The
    // within-step groups are the drawing's bold labels, not headings, so no level
    // is skipped between the page's h1 and the step's h2.
    expect(SECTION).toContain('<h2');
    expect((WIZARD.match(/<h2/g) || []).length).toBe(1);
    expect(WIZARD).not.toMatch(/<h1/);
    expect(WIZARD).not.toMatch(/<h3/);
    expect(WIZARD).not.toMatch(/<h4/);
  });

  it('builds on the shared primitives instead of forking raw controls', () => {
    expect(WIZARD).toContain("import { Banner, Button, Stepper } from '../ui';");
    expect(WIZARD).toContain("import LocationFirstField from '../ui/LocationFirstField';");
    // The progress rail keeps marking the current step for assistive tech.
    expect(STEPPER_TSX).toContain("aria-current={isCurrent ? 'step' : undefined}");
    // Every field is wrapped by the wizard's own LostField primitive — the label,
    // the control, and ONE error/hint channel per field. GROUP C v2 writes those
    // controls in the drawing's own `.fld`/`.lbl`/`.in` markup (the shared
    // Input/Select are Tailwind-shaped and cannot render the artboard), so the
    // guard pins the wrapper count and the single channel instead of the
    // primitive's import.
    expect((WIZARD.match(/<LostField/g) || []).length).toBe(16);
    expect((WIZARD.match(/<\/LostField>/g) || []).length).toBe(16);
    expect((WIZARD.match(/role="alert"/g) || []).length).toBe(1);
    expect(STEP_BODY, 'only the drawn footer may hand-build a button').not.toContain('<button');
    expect((FOOTER.match(/<button/g) || []).length).toBe(3);
  });
});
