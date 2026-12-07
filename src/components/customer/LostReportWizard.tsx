import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Car, FileText, IdCard, KeyRound, Laptop, Smartphone, Wallet, type LucideIcon } from 'lucide-react';
import { Banner, Button, Stepper } from '../ui';
import { ICON_SIZE } from '../ui/iconSize';
import LocationFirstField from '../ui/LocationFirstField';
import { countiesByUxGroup } from '../../config/kenyaCounties';
import { administrativeUnitsForCounty } from '../../config/kenyaAdministrativeUnits';
// GROUP C v2 — THE DRAWING'S FIELD KIT.
// The ReportLost artboard (reference/jsx/ReportLost--step-*.tsx) prints each
// answer as a `.fld` > `.lbl` + `.in` + `.help` block, and every one of those
// classes already exists in src/styles/r4m-ui/base.css. The steps are therefore
// written in the drawing's own markup rather than through the Tailwind-shaped
// Input/Select/Textarea primitives: those render a 48px control with a 16px
// body face and a `space-y` wrapper, which is a different control from the
// drawing's 50px `.in` at 15px inside an 8px `.fld`.
//
// NOTHING BEHAVIOURAL MOVED WITH IT. Every control keeps the same id, the same
// value/onChange pair, the same `maxLength`, the same server-mirroring
// validation and the same per-field error channel — `aria-invalid`, an
// `aria-describedby` pointing at the error line, and `role="alert"` on that
// line. The focus contract (step change -> step heading, validation failure ->
// the field that failed) is unchanged, because the same refs are attached.
//
// LOCATION CONTROL, RESTORED (owner decision on the v2 port): the new artboard
// does not paint a "Use my current location" card on the lost report, but the
// product already ships one on Report found step 3 and the lost journey had it
// before this port, so it is back — THROUGH THE SHARED PRIMITIVE
// (`ui/LocationFirstField`, the same shell the Finder and Agent forms use), not
// as a second copy of the drawn card. This page therefore owns no new pattern,
// no new CSS, no new button and no second way of asking for permission: the
// action, its explanation, its live status line and the "Or enter manually"
// divider all come from the primitive, and the county / sub-county selectors
// are passed to it as children. What it does is what it does on the Finder:
// permission is requested only when the customer presses it, and a precise
// reading fills those two selectors, which remain the authoritative answer and
// stay editable. A lost report carries no coordinates on the wire
// (services/lostReportsApi.ts has no such field and this port adds none), so the
// reading is used for exactly what the drawing asks for: the area. This is the
// one block that makes step 3 taller than its artboard.
import {
  LOST_REPORT_FIELD_LIMITS,
  LOST_REPORT_FIELD_MINIMUMS,
  LOST_REPORT_IDENTIFIER_CLASSES,
  LOST_REPORT_MAX_WINDOW_DAYS,
  LOST_REPORT_WIZARD_STEPS,
  getLostReportCategoryTile,
  identifierClassForCategory,
  type LostReportCategoryIcon,
} from '../../config/lostReportPresentation';
import {
  createLostReport,
  type LostReportCreatePayload,
  type LostReportsApiErrorKind,
} from '../../services/lostReportsApi';
import { getAuthenticatedCustomerId } from '../../services/customerSessionApi';
import { detectBrowserLocation } from '../../services/browserLocation';

// ===========================================================================
// LOST-REPORT WIZARD (Phase 9C · UX-04 presentation pass)
// ===========================================================================
// Four bounded steps that mirror the server contract in routes/lostReports.ts:
//  1. What was lost   — category (required), item name (optional)
//  2. Describe it     — brand / model / colour / material / notes
//  3. Where and when  — county, area, landmark, and a lost TIME WINDOW
//  4. Review          — a plain summary, then submit
//
// UX-04 changed PRESENTATION AND FORM ERGONOMICS ONLY:
//  * the four steps, their order, the field set, every validation rule, the
//    payload and the single submit handler are unchanged (this batch is not
//    allowed to move the workflow's state machine or its business logic);
//  * each step now answers ONE question — a single step heading (18/26), one
//    short explanation, only the fields that belong to that step, one primary
//    action and one back action;
//  * the step heading is the programmatic focus target for a step change, so a
//    keyboard or screen-reader user is told where the journey moved to;
//  * a validation failure is reported AT THE FIELD it belongs to (the shared
//    Input/Select error channel, which already carries aria-invalid,
//    aria-describedby and role="alert"), and focus moves to that field. There
//    is therefore no duplicate "summary" message above the form;
//  * the review step is grouped (what / where / when / identifying details) and
//    every group offers an edit affordance that jumps back to its step;
//  * type, radius, spacing, surface, border and focus now come from the UX-01
//    ladders (src/index.css) instead of raw light-only values, so the workflow
//    is legible in both light and dark appearance.
//
// WHAT THIS FORM STILL DOES NOT DO
//  * It never sends a customer id or any contact detail. The report is bound to
//    the authenticated session server-side, and the account's own verified
//    number is the contact.
//  * It never claims a field is required that the server treats as optional,
//    and it never invents a requirement the server does not have. Only the
//    fields the server rejects when empty (item name, county, exact place,
//    lost-from) are required here. PHASE 16.1 (BATCH 1) moved the CATEGORY off
//    that list — an unclassified report is valid and is classified later — and
//    put the ITEM NAME on it.
//  * It never states a recovery outcome. Submitting a report starts a search
//    for possible matches; it does not guarantee anything.
//
// The server remains the ONLY authority on validation. The `maxLength` values
// and the local checks below exist so a customer is not made to submit a form
// the server will simply reject; every rule is re-checked server-side.
//
// NO INLINE DOCUMENT NUMBER IS EVER ECHOED BACK, including in the review step:
// the summary shows that an identifier was added and its class, never the value.

interface Props {
  categories: any[];
  categoriesLoading: boolean;
  onCancel: () => void;
  /** Fired with the new public reference and whether classification is pending. */
  onCreated: (reference: string, unclassified?: boolean) => void;
}

interface FormState {
  categoryId: string;
  documentType: string;
  documentNumber: string;
  itemName: string;
  brand: string;
  model: string;
  colour: string;
  material: string;
  description: string;
  distinctiveMarks: string;
  county: string;
  administrativeUnitId: string;
  locationArea: string;
  locationLandmark: string;
  lostAtFrom: string;
  lostAtTo: string;
}

/** A field the wizard validates before it will let a step advance. */
type WizardField = keyof FormState;

/** One validation failure: the message AND the field it belongs to. */
interface StepError {
  field: WizardField;
  message: string;
}

const EMPTY_FORM: FormState = {
  categoryId: '',
  documentType: '',
  documentNumber: '',
  itemName: '',
  brand: '',
  model: '',
  colour: '',
  material: '',
  description: '',
  distinctiveMarks: '',
  county: '',
  administrativeUnitId: '',
  locationArea: '',
  locationLandmark: '',
  lostAtFrom: '',
  lostAtTo: '',
};

// Only low-sensitivity item basics are retained in this tab for up to four hours.
// Free-text notes, document numbers, exact place/landmark, time window and GPS
// are deliberately excluded from browser storage.
// ---------------------------------------------------------------------------
// CATEGORY TILES — the drawing's icon chip
// ---------------------------------------------------------------------------
// config/lostReportPresentation.ts decides WHICH icon a category draws (a
// React-free descriptor, so the mapping is unit-testable and the fallback for an
// undrawn category is covered); this map is the only React-specific half — the
// token to the lucide component. The drawings paint a single 18px outline glyph
// inside a 36px cream chip, which is what `.tile .ic` in the reporting overrides
// already draws, and that chip was empty because the live tiles never rendered
// one at all.
const CATEGORY_TILE_ICONS: Record<LostReportCategoryIcon, LucideIcon> = {
  document: IdCard,
  licence: Car,
  passport: BookOpen,
  logbook: FileText,
  phone: Smartphone,
  wallet: Wallet,
  keys: KeyRound,
  laptop: Laptop,
};

const LEGACY_LOST_REPORT_DRAFT_KEY = 'return4me:lost-report-draft:v1';
const LOST_REPORT_DRAFT_KEY_PREFIX = 'return4me:lost-report-draft:v2:';
const LOST_REPORT_DRAFT_TTL_MS = 4 * 60 * 60 * 1000;

function lostReportDraftKey(customerId: string): string {
  return `${LOST_REPORT_DRAFT_KEY_PREFIX}${encodeURIComponent(customerId)}`;
}

function readSafeLostReportDraft(customerId: string): FormState {
  try {
    if (typeof window === 'undefined' || !customerId) return { ...EMPTY_FORM };
    // Never migrate the old unscoped key: it could have been written by a
    // different account on this shared browser profile.
    window.sessionStorage.removeItem(LEGACY_LOST_REPORT_DRAFT_KEY);
    const draftKey = lostReportDraftKey(customerId);
    const raw = window.sessionStorage.getItem(draftKey);
    if (!raw) return { ...EMPTY_FORM };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.savedAt !== 'number' || Date.now() - parsed.savedAt > LOST_REPORT_DRAFT_TTL_MS) {
      window.sessionStorage.removeItem(draftKey);
      return { ...EMPTY_FORM };
    }
    const safe = parsed.fields || {};
    const text = (value: unknown, max: number) => typeof value === 'string' ? value.slice(0, max) : '';
    return {
      ...EMPTY_FORM,
      itemName: text(safe.itemName, LOST_REPORT_FIELD_LIMITS.itemName),
      categoryId: text(safe.categoryId, 80),
      brand: text(safe.brand, LOST_REPORT_FIELD_LIMITS.brand),
      model: text(safe.model, LOST_REPORT_FIELD_LIMITS.model),
      colour: text(safe.colour, LOST_REPORT_FIELD_LIMITS.colour),
      material: text(safe.material, LOST_REPORT_FIELD_LIMITS.material),
      county: text(safe.county, 50),
      administrativeUnitId: text(safe.administrativeUnitId, 50),
    };
  } catch {
    return { ...EMPTY_FORM };
  }
}

function persistSafeLostReportDraft(form: FormState, customerId: string | null): void {
  try {
    if (typeof window === 'undefined' || !customerId) return;
    const draftKey = lostReportDraftKey(customerId);
    const fields = {
      itemName: form.itemName,
      categoryId: form.categoryId,
      brand: form.brand,
      model: form.model,
      colour: form.colour,
      material: form.material,
      county: form.county,
      administrativeUnitId: form.administrativeUnitId,
    };
    if (Object.values(fields).some((value) => Boolean(value.trim()))) {
      window.sessionStorage.setItem(draftKey, JSON.stringify({ savedAt: Date.now(), fields }));
    } else {
      window.sessionStorage.removeItem(draftKey);
    }
  } catch {
    // Storage can be disabled by the browser. The live form remains usable.
  }
}

function clearSafeLostReportDraft(customerId: string | null): void {
  try {
    if (typeof window !== 'undefined' && customerId) {
      window.sessionStorage.removeItem(lostReportDraftKey(customerId));
    }
  } catch {
    // A failed cleanup must not block report submission or navigation.
  }
}

/** `YYYY-MM-DDTHH:mm` in the customer's own timezone, for <input type="datetime-local">. */
function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Converts a datetime-local value to the ISO instant the API expects.
 * A local value with no offset is parsed as LOCAL time by `new Date`, so the
 * instant the customer picked is the instant that is sent — no silent UTC
 * reinterpretation.
 */
export function localInputToIso(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return isNaN(date.getTime()) ? null : date.toISOString();
}

/** The server's own past limit (five years), mirrored as an input `min`. */
const MIN_LOST_AT = (() => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 5);
  return d;
})();

/**
 * Per-step validation, mirroring the SERVER's required fields exactly.
 *
 * PHASE 16.1 (BATCH 1) changed WHICH fields those are:
 *   - the CATEGORY is now OPTIONAL (an unclassified report is valid and is
 *     classified later), so it is no longer gated here;
 *   - the ITEM NAME is now REQUIRED, so it is gated here;
 *   - county, exact place and lost-from remain required server-side and are
 *     unchanged.
 *
 * It returns the failing field TOGETHER WITH its message, so the message can be
 * rendered at that field (and focus moved to it) instead of being dumped into
 * one form-level box. The rules, their order and their wording are otherwise
 * unchanged from the original per-step check.
 */
function validateStep(step: number, form: FormState): StepError | null {
  if (step === 0) {
    // The one required field on this step. Trimmed first so a name of spaces is
    // not a name — exactly the rule the server applies before it stores it.
    const itemName = form.itemName.trim();
    if (!itemName) {
      return { field: 'itemName', message: 'Please enter the item name.' };
    }
    if (itemName.length > LOST_REPORT_FIELD_LIMITS.itemName) {
      return {
        field: 'itemName',
        message: `Please shorten the item name to ${LOST_REPORT_FIELD_LIMITS.itemName} characters or fewer.`,
      };
    }
    return null;
  }

  // Step 1 — every field here is optional server-side, and the category is no
  // longer required on any step, so there is nothing to gate.

  if (step === 2) {
    if (!form.county) {
      return {
        field: 'county',
        message: 'Please choose the county where you lost it.',
      };
    }
    if (!form.administrativeUnitId) {
      return {
        field: 'administrativeUnitId',
        message: 'Please choose the sub-county where you lost it.',
      };
    }
    const area = form.locationArea.trim();
    if (area.length < LOST_REPORT_FIELD_MINIMUMS.locationArea) {
      return {
        field: 'locationArea',
        message: 'Please enter the area or neighbourhood where you lost it.',
      };
    }
    if (area.length > LOST_REPORT_FIELD_LIMITS.locationArea) {
      return {
        field: 'locationArea',
        message: `Please shorten the exact place to ${LOST_REPORT_FIELD_LIMITS.locationArea} characters or fewer.`,
      };
    }

    if (!form.lostAtFrom) {
      return {
        field: 'lostAtFrom',
        message: 'Please tell us roughly when you lost it.',
      };
    }
    const fromIso = localInputToIso(form.lostAtFrom);
    if (!fromIso) {
      return { field: 'lostAtFrom', message: 'That date and time is not valid.' };
    }
    const now = Date.now();
    const from = new Date(fromIso).getTime();
    if (from > now) {
      return {
        field: 'lostAtFrom',
        message: 'The time you lost it cannot be in the future.',
      };
    }

    if (form.lostAtTo) {
      const toIso = localInputToIso(form.lostAtTo);
      if (!toIso) {
        return { field: 'lostAtTo', message: 'That end time is not valid.' };
      }
      const to = new Date(toIso).getTime();
      if (to < from) {
        return {
          field: 'lostAtTo',
          message: 'The end of the window has to come after the start.',
        };
      }
      if (to > now) {
        return {
          field: 'lostAtTo',
          message: 'The end of the window cannot be in the future.',
        };
      }
      if (to - from > LOST_REPORT_MAX_WINDOW_DAYS * 24 * 60 * 60 * 1000) {
        // Plain, non-technical: no engine tolerance is disclosed.
        return {
          field: 'lostAtTo',
          message: 'Please choose a window of about a month or less — for example, between 2pm and 5pm on the same day.',
        };
      }
    }
    return null;
  }

  return null;
}

/** Maps a submission failure to restrained, non-technical copy. */
function submitErrorCopy(
  kind: LostReportsApiErrorKind | undefined,
  serverMessage: string | undefined,
): string {
  switch (kind) {
    case 'auth':
      return 'Your session has ended. Please sign in again, then submit your report.';
    case 'forbidden':
      return 'This account cannot submit a report right now. Please contact support.';
    case 'rate_limited':
      return 'You have submitted several reports recently. Please wait a few minutes and try again.';
    case 'validation':
      // The server's own bilingual explanation is already customer-safe
      // (routes/lostReports.ts never returns an internal error).
      return serverMessage || 'Some details were not accepted. Please check them and try again.';
    default:
      return 'We could not submit your report. Please try again.';
  }
}

/**
 * The id shared by the one visible step heading and the <section> that names
 * itself with it. Only one step renders at a time, so a single constant id can
 * never collide, and it gives assistive tech a stable "current step" landmark
 * to announce after Next/Back.
 */
const STEP_HEADING_ID = 'lost-report-step-heading';

export default function LostReportWizard({
  categories, categoriesLoading, onCancel, onCreated,
}: Props) {



  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>({ ...EMPTY_FORM });
  const [draftCustomerId, setDraftCustomerId] = useState<string | null>(null);
  const draftCustomerIdRef = useRef<string | null>(null);
  const [stepError, setStepError] = useState<StepError | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // GROUP C v2 — the drawn device-location action, restored (see the note at the
  // top of this file). It reports progress, never blocks the manual answer, and
  // forgets the reading when the customer asks it to.
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsMessage, setGpsMessage] = useState('');

  // Drafts are scoped to the authenticated customer id returned by the server.
  // The id is never accepted from form input or persisted in the draft itself.
  // When the authenticated account changes, the previous draft is deleted
  // before the new account's scoped draft is loaded.
  useEffect(() => {
    let active = true;
    let sessionEpoch = 0;
    let identityRequestId = 0;
    const resolveDraftOwner = async () => {
      const requestEpoch = sessionEpoch;
      const requestId = ++identityRequestId;
      try {
        const nextCustomerId = await getAuthenticatedCustomerId();
        if (!active || requestEpoch !== sessionEpoch || requestId !== identityRequestId) return;
        const previousCustomerId = draftCustomerIdRef.current;
        if (previousCustomerId && previousCustomerId !== nextCustomerId) {
          clearSafeLostReportDraft(previousCustomerId);
        }
        if (nextCustomerId !== previousCustomerId) {
          draftCustomerIdRef.current = nextCustomerId;
          setDraftCustomerId(nextCustomerId);
          setForm((previousForm) => {
            // Do not discard keystrokes if the identity request resolves after
            // the customer has already started entering the report.
            const untouched = Object.values(previousForm).every((value) => value === '');
            if (previousCustomerId || untouched) {
              return nextCustomerId ? readSafeLostReportDraft(nextCustomerId) : { ...EMPTY_FORM };
            }
            return previousForm;
          });
        }
      } catch {
        if (!active || requestEpoch !== sessionEpoch || requestId !== identityRequestId) return;
        const previousCustomerId = draftCustomerIdRef.current;
        if (previousCustomerId) clearSafeLostReportDraft(previousCustomerId);
        draftCustomerIdRef.current = null;
        setDraftCustomerId(null);
        setForm({ ...EMPTY_FORM });
      }
    };
    const onSessionEnded = () => {
      // Invalidate an in-flight identity lookup so a late response cannot
      // restore a draft after logout has already cleared it.
      sessionEpoch += 1;
      identityRequestId += 1;
      const currentCustomerId = draftCustomerIdRef.current;
      if (currentCustomerId) clearSafeLostReportDraft(currentCustomerId);
      draftCustomerIdRef.current = null;
      setDraftCustomerId(null);
      setForm({ ...EMPTY_FORM });
    };
    const onFocus = () => { void resolveDraftOwner(); };
    void resolveDraftOwner();
    window.addEventListener('return4me:customer-session-ended', onSessionEnded);
    window.addEventListener('focus', onFocus);
    return () => {
      active = false;
      window.removeEventListener('return4me:customer-session-ended', onSessionEnded);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  // Save only non-sensitive basics in this tab. Never persist until the server
  // has identified the authenticated account; this prevents cross-account reuse.
  useEffect(() => { persistSafeLostReportDraft(form, draftCustomerId); }, [form, draftCustomerId]);

  /**
   * Focus contract (UX-04): a step change moves focus to the new step heading,
   * a validation failure moves focus to the field that failed. Both are
   * predictable, single-purpose movements — nothing else in this workflow takes
   * focus away from the customer.
   */
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const fieldRefs = useRef<Partial<Record<WizardField, HTMLElement | null>>>({});
  const setFieldRef = <T extends HTMLElement>(field: WizardField) => (node: T | null) => {
    fieldRefs.current[field] = node;
  };

  const previousStepRef = useRef(step);
  useEffect(() => {
    if (previousStepRef.current === step) return;
    previousStepRef.current = step;
    stepHeadingRef.current?.focus();
  }, [step]);

  useEffect(() => {
    if (!stepError) return;
    fieldRefs.current[stepError.field]?.focus();
  }, [stepError]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const countyGroups = useMemo(() => countiesByUxGroup(), []);

  /**
   * The drawn "Use my current location" action. Permission is asked for only
   * here, on the customer's press. A reading precise enough to trust fills the
   * county (and the sub-county when the reverse geocoder named one); an imprecise
   * one fills nothing and says so. Every sentence keeps the manual answer in
   * charge, because the selectors are what the report is actually filed against.
   */
  const getCoordinates = async () => {
    setGpsLoading(true);
    setGpsMessage('');
    try {
      const result = await detectBrowserLocation();
      if (result.status === 'error') {
        setGpsMessage(result.message);
        return;
      }
      const reliable = result.location.accuracyTier === 'strong' || result.location.accuracyTier === 'usable';
      if (result.location.county && reliable) {
        setForm((prev) => ({
          ...prev,
          county: result.location.county as string,
          administrativeUnitId: result.location.subCountyId ?? '',
        }));
      }
      setGpsMessage(
        result.location.county && result.location.subCountyId && reliable
          ? 'Current location applied to county and sub-county. Check the area below and adjust it if you lost the item somewhere else.'
          : result.location.county && reliable
            ? 'County applied. We could not reliably determine the sub-county, so please choose it below.'
            : result.location.county
              ? 'Your reading is not precise enough to fill the area. Choose the county and sub-county below.'
              : 'We could not determine the county from your location. Enter it below.',
      );
    } catch {
      setGpsMessage('We could not detect your current location. You can continue by choosing the county and sub-county below.');
    } finally {
      setGpsLoading(false);
    }
  };

  /**
   * Choosing a category also preselects the matching identifier class when the
   * category IS one (a lost national ID is identified by a national-ID number).
   * It never overwrites a class the customer already chose by hand.
   */
  const handleCategoryChange = (categoryId: string) => {
    setForm((prev) => {
      const preset = identifierClassForCategory(categoryId);
      const choseByHand = prev.documentType && prev.documentType !== identifierClassForCategory(prev.categoryId);
      return { ...prev, categoryId, documentType: choseByHand ? prev.documentType : (preset || '') };
    });
  };

  /** The message for one field, or undefined when that field is fine. */
  const fieldError = (field: WizardField) =>
    stepError && stepError.field === field ? stepError.message : undefined;

  const goNext = () => {
    const error = validateStep(step, form);
    if (error) { setStepError(error); return; }
    setStepError(null);
    setStep((s) => Math.min(s + 1, LOST_REPORT_WIZARD_STEPS.length - 1));
  };

  const goBack = () => {
    setStepError(null);
    if (step === 0) { clearSafeLostReportDraft(draftCustomerId); onCancel(); return; }
    setStep((s) => Math.max(s - 1, 0));
  };

  /** Presentation-only shortcut used by the review step's edit affordances. */
  const goToStep = (target: number) => {
    setStepError(null);
    setSubmitError(null);
    setStep(Math.max(0, Math.min(target, LOST_REPORT_WIZARD_STEPS.length - 1)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    // Re-validate every step before sending: the customer may have gone back.
    for (let s = 0; s <= 2; s++) {
      const error = validateStep(s, form);
      if (error) { setStep(s); setStepError(error); return; }
    }

    // Only non-empty optionals are sent; the server treats omitted and empty
    // identically and stores NULL either way.
    const payload: LostReportCreatePayload = {
      // PHASE 16.1 (BATCH 1) — an empty selection is sent as NULL, which the
      // server stores as an UNCLASSIFIED report. It is not sent as '' because
      // "no category chosen" is a state, not an absent string.
      categoryId: form.categoryId ? form.categoryId : null,
      county: form.county,
      // Required, and trimmed here exactly as the server trims it.
      itemName: form.itemName.trim(),
      administrativeUnitId: form.administrativeUnitId,
      locationArea: form.locationArea.trim(),
      locationLandmark: form.locationLandmark.trim() || null,
      lostAtFrom: localInputToIso(form.lostAtFrom) as string,
      lostAtTo: localInputToIso(form.lostAtTo),
      brand: form.brand.trim() || null,
      model: form.model.trim() || null,
      colour: form.colour.trim() || null,
      material: form.material.trim() || null,
      description: form.description.trim() || null,
      distinctiveMarks: form.distinctiveMarks.trim() || null,
      documentType: form.documentType || null,
      documentNumber: form.documentNumber.trim() || null,
    };

    setSubmitting(true);
    const result = await createLostReport(payload);
    setSubmitting(false);

    if (result.ok && result.data) {
      clearSafeLostReportDraft(draftCustomerId);
      onCreated(result.data.reference, !form.categoryId);
      return;
    }
    setSubmitError(submitErrorCopy(result.error?.kind, result.error?.message));
  };

  const stepperSteps = LOST_REPORT_WIZARD_STEPS.map((s) => ({ label: s.en }));
  const nowLocal = toLocalInputValue(new Date());
  const minLocal = toLocalInputValue(MIN_LOST_AT);
  const administrativeUnits = administrativeUnitsForCounty(form.county);
  const isLastStep = step === LOST_REPORT_WIZARD_STEPS.length - 1;
  const currentStepLabel = stepperSteps[Math.max(0, Math.min(step, stepperSteps.length - 1))].label;
  const selectedUnitName = administrativeUnits.find((unit) => unit.id === form.administrativeUnitId)?.name ?? '';
  const categoryLabel = form.categoryId ? (categoryName(categories, form.categoryId) || form.categoryId) : 'Unclassified';

  return (
    <form onSubmit={handleSubmit} noValidate className="r4m-lost-report-wizard" aria-busy={submitting}>
      {!draftCustomerId && (
        <p className="help" role="status">
          {'Your report details will not be saved in this browser until your account session is confirmed.'}
        </p>
      )}
      <Stepper
        steps={stepperSteps}
        currentStep={step}
        label={'Report a lost item progress'}
        className="r4m-artboard-stepper"
      />

      {/* One polite announcement per step change, for screen readers that do not
          track the progress rail's aria-current. */}
      <p className="sr-only" role="status" aria-live="polite">
        {'Step'} {step + 1} {'of'} {LOST_REPORT_WIZARD_STEPS.length}: {currentStepLabel}
      </p>

      {submitError && <Banner kind="error">{submitError}</Banner>}

      {/* ---------------- STEP 1 — WHAT WAS LOST ---------------- */}
      {step === 0 && (
        <section aria-labelledby={STEP_HEADING_ID} className="rv" style={STACK_22}>
          <StepHeading
            headingRef={stepHeadingRef}
            title={'What did you lose?'}
            description={'Name the item, then choose the closest category if you know it. The category helps us compare your report with found items of the same kind.'}
          />

          <LostField
            id="ln"
            label={'Item name'}
            required
            help={'What you would call it: the kind of thing it is, not who owns it.'}
            error={fieldError('itemName')}
          >
            <input
              id="ln"
              className="in"
              ref={setFieldRef<HTMLInputElement>('itemName')}
              value={form.itemName}
              onChange={(e) => set('itemName', e.target.value)}
              maxLength={LOST_REPORT_FIELD_LIMITS.itemName}
              placeholder={'e.g. Brown leather wallet'}
              disabled={submitting}
              aria-invalid={fieldError('itemName') ? true : undefined}
              aria-describedby={describedBy('ln', Boolean(fieldError('itemName')), true)}
            />
          </LostField>

          <div style={TILE_GRID}>
            {(categories || []).slice(0, 8).map((category: any) => {
              const categoryId = String(category.id);
              const categoryNameText = String(category.name_en || category.name || category.id);
              const selected = form.categoryId === categoryId;
              // GROUP C — the drawing's tile is an icon chip over a one-or-two-word
              // label. The visible word comes from the presentation descriptor and
              // the FULL category name stays on the control as its accessible name
              // and title, so shortening what is printed never shortens what a
              // screen reader announces or what the parity walk clicks.
              const tile = getLostReportCategoryTile(categoryId, categoryNameText);
              const TileIcon = tile.icon ? CATEGORY_TILE_ICONS[tile.icon] : null;
              return (
                <Button
                  key={categoryId}
                  variant={selected ? 'secondary' : 'outline'}
                  className={selected ? 'tile on' : 'tile'}
                  aria-pressed={selected}
                  aria-label={categoryNameText}
                  title={categoryNameText}
                  onClick={() => handleCategoryChange(categoryId)}
                  disabled={submitting}
                >
                  {TileIcon && (
                    <span className="ic" aria-hidden="true">
                      <TileIcon size={ICON_SIZE.emphasis} aria-hidden="true" />
                    </span>
                  )}
                  <span>{tile.label}</span>
                </Button>
              );
            })}
          </div>

          <LostField
            id="lc"
            label={'Item category (optional)'}
            help={'Optional. If you skip it, an administrator will classify the report. Possible matches are checked after classification.'}
            error={fieldError('categoryId')}
          >
            <select
              id="lc"
              className="in"
              value={form.categoryId}
              onChange={(e) => handleCategoryChange(e.target.value)}
              disabled={categoriesLoading || submitting}
              ref={setFieldRef<HTMLSelectElement>('categoryId')}
              aria-invalid={fieldError('categoryId') ? true : undefined}
              aria-describedby={describedBy('lc', Boolean(fieldError('categoryId')), true)}
            >
              <option value="">
                {categoriesLoading ? 'Loading categories…' : 'Not sure / let an administrator classify it'}
              </option>
              {(categories || []).map((c: any) => (
                <option key={c.id} value={c.id}>
                  {(c.name_en) || c.name_en || c.id}
                </option>
              ))}
            </select>
          </LostField>
        </section>
      )}
      {/* ---------------- STEP 2 — DESCRIBE IT ---------------- */}
      {step === 1 && (
        <section aria-labelledby={STEP_HEADING_ID} className="rv" style={STACK_20}>
          <StepHeading
            headingRef={stepHeadingRef}
            title={'Describe the item'}
            description={'Everything here is optional. The more detail you give, the easier it is to tell your item apart from similar ones.'}
          />

          <div style={{ padding: '14px 16px', borderRadius: '14px', background: '#E3EFE6', display: 'flex', gap: '10px', fontSize: '13.5px', color: '#0B3B26', fontWeight: 600 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" style={{ flex: 'none' }}>
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            {'Private to you, the holding agent and Return4me reviewers.'}
          </div>

          {/* The identifying number is a real server field (`documentType` +
              `documentNumber`), still optional, still stored as a one-way
              fingerprint, and still never echoed back. The drawing asks for it
              on every report rather than only after a category is chosen, so the
              cluster is no longer gated on `form.categoryId`. */}
          <fieldset style={IDENTIFIER_FIELDSET}>
            <legend className="lbl" style={{ padding: '0 6px', fontSize: '15px' }}>
              {'Identifying number (optional)'}
            </legend>
            <p className="help" style={{ margin: 0, fontSize: '13.5px' }}>
              {'If your item has a number on it, we can match it exactly.'}
            </p>
            <div style={GRID_AUTO_240}>
              <LostField id="k1" label={'What kind of number is it?'}>
                <select
                  id="k1"
                  className="in"
                  value={form.documentType}
                  onChange={(e) => set('documentType', e.target.value)}
                  disabled={submitting}
                >
                  <option value="">{'Not sure / prefer not to say'}</option>
                  {LOST_REPORT_IDENTIFIER_CLASSES.map((entry) => (
                    <option key={entry.value} value={entry.value}>
                      {entry.en}
                    </option>
                  ))}
                </select>
              </LostField>
              <LostField
                id="k2"
                label={'The number'}
                help={'Stored only as a one-way fingerprint. It is never shown back to you, to a finder, or to an agent.'}
              >
                <input
                  id="k2"
                  className="in m"
                  type="text"
                  inputMode="text"
                  autoComplete="off"
                  maxLength={LOST_REPORT_FIELD_LIMITS.documentNumber}
                  value={form.documentNumber}
                  onChange={(e) => set('documentNumber', e.target.value)}
                  disabled={submitting}
                  placeholder={'e.g. 12345678'}
                  aria-describedby="k2-hint"
                />
              </LostField>
            </div>
          </fieldset>
          <div style={GRID_AUTO_240}>
            <LostField id="d1" label={'Brand (optional)'}>
              <input id="d1" className="in" value={form.brand} onChange={(e) => set('brand', e.target.value)} maxLength={LOST_REPORT_FIELD_LIMITS.brand} disabled={submitting} placeholder={'e.g. Samsung'} />
            </LostField>
            <LostField id="d2" label={'Model (optional)'}>
              <input id="d2" className="in" value={form.model} onChange={(e) => set('model', e.target.value)} maxLength={LOST_REPORT_FIELD_LIMITS.model} disabled={submitting} placeholder={'e.g. Galaxy A54'} />
            </LostField>
            <LostField id="d3" label={'Colour (optional)'}>
              <input id="d3" className="in" value={form.colour} onChange={(e) => set('colour', e.target.value)} maxLength={LOST_REPORT_FIELD_LIMITS.colour} disabled={submitting} placeholder={'e.g. Black'} />
            </LostField>
            <LostField id="d4" label={'Material (optional)'}>
              <input id="d4" className="in" value={form.material} onChange={(e) => set('material', e.target.value)} maxLength={LOST_REPORT_FIELD_LIMITS.material} disabled={submitting} placeholder={'e.g. Leather'} />
            </LostField>
          </div>

          <LostField id="d5" label={'Description (optional)'}>
            <textarea
              id="d5"
              className="in"
              rows={3}
              style={{ padding: '12px 14px', minHeight: '96px', resize: 'vertical' }}
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              maxLength={LOST_REPORT_FIELD_LIMITS.description}
              disabled={submitting}
              placeholder={'e.g. Brown leather wallet, worn on one corner, contains a bank card'}
            />
          </LostField>

          <LostField id="d6" label={'Distinctive marks (optional)'}>
            <input
              id="d6"
              className="in"
              value={form.distinctiveMarks}
              onChange={(e) => set('distinctiveMarks', e.target.value)}
              maxLength={LOST_REPORT_FIELD_LIMITS.distinctiveMarks}
              disabled={submitting}
              placeholder={'e.g. A lion sticker on the front pocket'}
            />
          </LostField>
        </section>
      )}
      {/* ---------------- STEP 3 — WHERE AND WHEN ---------------- */}
      {step === 2 && (
        <section aria-labelledby={STEP_HEADING_ID} className="rv" style={STACK_20}>
          <StepHeading
            headingRef={stepHeadingRef}
            title={'Where and when did you lose it?'}
            description={'A rough answer is fine. This is used to compare your report with items found in the same area and around the same time.'}
          />

          {/* The drawn location action, rendered by the shared primitive. Both
              report artboards paint this block; the county / sub-county pair
              below is passed to it as children, so the manual answer stays in
              charge. The card's title and its button are two different strings
              in the drawing ("Use my current location" / "Use my location"). */}
          <LocationFirstField
            id="lost-location-first"
            actionLabel={'Use my current location'}
            buttonLabel={'Use my location'}
            explanation={'Optional. Your browser asks permission only when you press this. It fills in the county and area for you.'}
            statusMessage={gpsMessage || undefined}
            loading={gpsLoading}
            detected={Boolean(form.county)}
            onDetect={getCoordinates}
          >
            <div style={GRID_AUTO_240}>
              <LostField id="w1" label={'County'} required error={fieldError('county')}>
                <select
                  id="w1"
                  className="in"
                  value={form.county}
                  onChange={(e) => {
                    set('county', e.target.value);
                    set('administrativeUnitId', '');
                  }}
                  disabled={submitting}
                  ref={setFieldRef<HTMLSelectElement>('county')}
                  aria-invalid={fieldError('county') ? true : undefined}
                  aria-describedby={describedBy('w1', Boolean(fieldError('county')), false)}
                >
                  <option value="">{'Select a county'}</option>
                  {countyGroups.map((group) => (
                    <optgroup key={group.group} label={group.group}>
                      {group.counties.map((county) => (
                        <option key={county.code} value={county.name}>
                          {county.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </LostField>
              <LostField id="w2" label={'Sub-county'} required error={fieldError('administrativeUnitId')}>
                <select
                  id="w2"
                  className="in"
                  value={form.administrativeUnitId}
                  onChange={(e) => set('administrativeUnitId', e.target.value)}
                  disabled={submitting || !form.county}
                  ref={setFieldRef<HTMLSelectElement>('administrativeUnitId')}
                  aria-invalid={fieldError('administrativeUnitId') ? true : undefined}
                  aria-describedby={describedBy('w2', Boolean(fieldError('administrativeUnitId')), false)}
                >
                  <option value="">{form.county ? 'Select a sub-county' : 'Select county first'}</option>
                  {administrativeUnits.map((unit) => (
                    <option key={unit.id} value={unit.id}>{unit.name}</option>
                  ))}
                </select>
              </LostField>
            </div>
          </LocationFirstField>

          <LostField id="w3" label={'Area or neighbourhood'} required error={fieldError('locationArea')}>
            <input
              id="w3"
              className="in"
              value={form.locationArea}
              onChange={(e) => set('locationArea', e.target.value)}
              maxLength={LOST_REPORT_FIELD_LIMITS.locationArea}
              disabled={submitting}
              ref={setFieldRef<HTMLInputElement>('locationArea')}
              placeholder={'e.g. Westlands, near Sarit Centre'}
              aria-invalid={fieldError('locationArea') ? true : undefined}
              aria-describedby={describedBy('w3', Boolean(fieldError('locationArea')), false)}
            />
          </LostField>

          <LostField id="w5" label={'Public landmark (optional)'}>
            <input
              id="w5"
              className="in"
              value={form.locationLandmark}
              onChange={(e) => set('locationLandmark', e.target.value)}
              maxLength={LOST_REPORT_FIELD_LIMITS.locationLandmark}
              disabled={submitting}
              placeholder={'e.g. Sarit Centre main entrance'}
            />
          </LostField>

          <div style={GRID_AUTO_240}>
            <LostField id="w4" label={'Lost from'} required help={'The earliest time you could have lost it.'} error={fieldError('lostAtFrom')}>
              <input
                id="w4"
                className="in"
                type="datetime-local"
                value={form.lostAtFrom}
                min={minLocal}
                max={nowLocal}
                onChange={(e) => set('lostAtFrom', e.target.value)}
                disabled={submitting}
                ref={setFieldRef<HTMLInputElement>('lostAtFrom')}
                aria-invalid={fieldError('lostAtFrom') ? true : undefined}
                aria-describedby={describedBy('w4', Boolean(fieldError('lostAtFrom')), true)}
              />
            </LostField>
            <LostField id="w6" label={'Lost until (optional)'} help={'The latest time. Leave empty if you are not sure.'} error={fieldError('lostAtTo')}>
              <input
                id="w6"
                className="in"
                type="datetime-local"
                value={form.lostAtTo}
                min={form.lostAtFrom || minLocal}
                max={nowLocal}
                onChange={(e) => set('lostAtTo', e.target.value)}
                disabled={submitting}
                ref={setFieldRef<HTMLInputElement>('lostAtTo')}
                aria-invalid={fieldError('lostAtTo') ? true : undefined}
                aria-describedby={describedBy('w6', Boolean(fieldError('lostAtTo')), true)}
              />
            </LostField>
          </div>
        </section>
      )}
      {/* ---------------- STEP 4 — REVIEW ---------------- */}
      {step === 3 && (
        <section aria-labelledby={STEP_HEADING_ID} className="rv" style={STACK_16}>
          <StepHeading
            headingRef={stepHeadingRef}
            title={'Check your report'}
            description={'You can go back and change anything before submitting.'}
          />

          <ReviewCard title={'What you lost'} editLabel={'Edit'} onEdit={() => goToStep(0)}>
            <ReviewRow label={'Item name'} value={form.itemName.trim() || 'Not provided'} />
            <ReviewRow label={'Item category'} value={categoryLabel} />
          </ReviewCard>

          <ReviewCard title={'Identifying details'} editLabel={'Edit'} onEdit={() => goToStep(1)}>
            <ReviewRow label={'Classification'} value={form.documentType ? identifierClassLabel(form.documentType) : 'Not chosen'} />
            {/* The number itself is never echoed back — not even here — so it
                cannot end up in a screenshot. */}
            <ReviewRow label={'Identifying number'} value={'Saved privately (never shown)'} />
            <ReviewRow
              label={'Brand, model, colour'}
              value={[form.brand, form.model, form.colour].map((v) => v.trim()).filter(Boolean).join(' · ') || 'Not provided'}
            />
            <ReviewRow label={'Distinctive marks'} value={form.distinctiveMarks.trim() || 'Not provided'} />
          </ReviewCard>

          <ReviewCard title={'Where you lost it'} editLabel={'Edit'} onEdit={() => goToStep(2)}>
            <ReviewRow
              label={'Place'}
              value={[form.locationArea.trim(), form.locationLandmark.trim(), selectedUnitName, form.county].filter(Boolean).join(' · ')}
            />
          </ReviewCard>

          <ReviewCard title={'When you lost it'} editLabel={'Edit'} onEdit={() => goToStep(2)}>
            <ReviewRow label={'Time window'} value={formatWindow(form.lostAtFrom, form.lostAtTo)} />
          </ReviewCard>

          <p style={{ margin: 0, fontSize: '13.5px', color: '#56655C', lineHeight: 1.55 }}>
            {"Your report is linked to your signed-in account. We never ask for contact details here, and you'll get an email as soon as something looks like a match."}
            {!form.categoryId && (
              <>
                {' '}
                {'This report will be saved as unclassified, so possible matches cannot be checked until an administrator assigns a category.'}
              </>
            )}
          </p>
        </section>
      )}

      {/* ---------------- NAVIGATION ---------------- */}
      {/* The drawing's own footer: a 30px gap above a 22px-padded row separated
          by a 1px #EFE9DB rule, Back on the left and the primary action on the
          right, with the arrow that slides on hover. The reference draws no
          Cancel on step 1; the live wizard still needs its exit (it is the only
          control that clears the saved draft), so it keeps that slot and reads
          "Cancel" there, "Back" on every later step — which is exactly the
          drawing's own label from step 2 on. */}
      <div style={{ marginTop: '30px', paddingTop: '22px', borderTop: '1px solid #EFE9DB', display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-g" onClick={goBack} disabled={submitting}>
          {step === 0 ? 'Cancel' : 'Back'}
        </button>

        {isLastStep ? (
          <button type="submit" className="btn btn-p" disabled={submitting} aria-busy={submitting || undefined}>
            {submitting ? 'Submitting…' : 'Submit lost report'}
            {!submitting && (
              <svg className="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            )}
          </button>
        ) : (
          <button type="button" className="btn btn-p" onClick={goNext} disabled={submitting}>
            {'Continue'}
            <svg className="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        )}
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------------
// THE DRAWING'S OWN VALUES
// ---------------------------------------------------------------------------
// Every number and colour below is copied from reference/jsx/ReportLost--*.tsx.
// They are inline because the drawing states them inline; nothing here is a new
// design decision.
const STACK_22: React.CSSProperties = { marginTop: '30px', display: 'flex', flexDirection: 'column', gap: '22px' };
const STACK_20: React.CSSProperties = { marginTop: '30px', display: 'flex', flexDirection: 'column', gap: '20px' };
const STACK_16: React.CSSProperties = { marginTop: '30px', display: 'flex', flexDirection: 'column', gap: '16px' };
const TILE_GRID: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '10px' };
const GRID_AUTO_240: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' };
const IDENTIFIER_FIELDSET: React.CSSProperties = {
  margin: 0, padding: '18px 18px 20px', border: '1px solid #E4DDCC', borderRadius: '18px',
  display: 'flex', flexDirection: 'column', gap: '14px',
};

/**
 * The single question a step asks, plus its one-line explanation, exactly as the
 * drawing prints them: 26px Bricolage at weight 700 with a 6px gap over a 14px
 * #56655C line. The heading is the focus target for a step change, so it must
 * exist once per render and be reachable by script (tabIndex -1) while staying
 * out of the tab order.
 */
function StepHeading({
  headingRef,
  title,
  description,
}: {
  headingRef: React.Ref<HTMLHeadingElement>;
  title: string;
  description: string;
}) {
  return (
    <div>
      <h2
        id={STEP_HEADING_ID}
        ref={headingRef}
        tabIndex={-1}
        className="d"
        style={{ margin: 0, fontSize: '26px', fontWeight: 700 }}
      >
        {title}
      </h2>
      <p className="help" style={{ margin: '6px 0 0', fontSize: '14px' }}>{description}</p>
    </div>
  );
}

/**
 * One drawn answer: `.lbl`, the control the caller supplies, then a single
 * `help` line — which doubles as the field's error channel, so a validation
 * failure is still announced AT THE FIELD it belongs to (`role="alert"`) and is
 * still what `aria-describedby` points at.
 */
function LostField({
  id,
  label,
  required = false,
  help,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  help?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="fld">
      <label className="lbl" htmlFor={id}>
        {label}
        {required && <span style={{ color: '#B42318' }} aria-hidden="true"> *</span>}
      </label>
      {children}
      {error ? (
        <span className="help" id={`${id}-error`} role="alert" style={{ color: '#B42318', fontWeight: 700 }}>
          {error}
        </span>
      ) : help ? (
        <span className="help" id={`${id}-hint`}>{help}</span>
      ) : null}
    </div>
  );
}

/** `aria-describedby` for a control: its error line, else its help line. */
function describedBy(id: string, hasError: boolean, hasHint: boolean): string | undefined {
  if (hasError) return `${id}-error`;
  return hasHint ? `${id}-hint` : undefined;
}

/** One review card: the drawn title, its single edit action, and its rows. */
function ReviewCard({
  title,
  editLabel,
  onEdit,
  children,
}: {
  title: string;
  editLabel: string;
  onEdit: () => void;
  children: React.ReactNode;
}) {
  return (
    <div style={{ padding: '18px 20px', borderRadius: '18px', background: '#F7F4EC', border: '1px solid #E4DDCC' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontWeight: 800, fontSize: '15px' }}>{title}</div>
        {/* The visible label is one word and repeats per card, so the accessible
            name says WHICH card this edit returns to. WCAG 2.5.3 still holds:
            the visible label is the first word of the name. */}
        <button type="button" className="rvedit" onClick={onEdit} aria-label={`${editLabel}: ${title}`}>
          {editLabel}
        </button>
      </div>
      <dl style={{ margin: '10px 0 0', display: 'grid', gridTemplateColumns: '150px 1fr', gap: '8px 16px', fontSize: '14px' }}>
        {children}
      </dl>
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt style={{ color: '#56655C' }}>{label}</dt>
      <dd style={{ margin: 0, fontWeight: 700 }}>{value}</dd>
    </>
  );
}

/** Category name from the live list, or '' when it is not loaded. */
export function categoryName(categories: any[], categoryId: string): string {
  const match = (categories || []).find((c: any) => c && c.id === categoryId);
  if (!match) return '';
  return (match.name_en) || match.name_en || '';
}

/** Label for one identifier class. */
export function identifierClassLabel(value: string): string {
  const entry = LOST_REPORT_IDENTIFIER_CLASSES.find((candidate) => candidate.value === value);
  if (!entry) return value;
  return entry.en;
}

/**
 * The drawing's own time-window sentence, e.g. "28 Nov 2026, 2:00 pm until not
 * sure" — a single 12-hour stamp for the start, then the end stamp or the word
 * the drawing uses when the customer left it empty.
 */
function formatWindow(fromLocal: string, toLocal: string): string {
  const fmt = (value: string) => {
    const d = new Date(value);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: 'numeric', minute: '2-digit', hour12: true,
    });
  };
  const from = fmt(fromLocal);
  if (!from) return '';
  const to = fmt(toLocal);
  return to ? `${from} until ${to}` : `${from} until not sure`;
}
