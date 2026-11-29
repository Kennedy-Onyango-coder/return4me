import React, { useState, useRef, useEffect, useCallback } from 'react';
import { translations } from '../types';
// REQUEST 09 — the canonical Kenyan county list (all 47, ISO 3166-2:KE
// spellings) lives in one place: src/config/kenyaCounties.ts.
// PHASE 9D — the Finder states the county explicitly through a REQUIRED County
// selector, whose value the server canonicalizes with `resolveCountyName()` and
// stores in items.found_county. The Finder must state the county explicitly
// rather than have it guessed from the free text — see the Phase 9D note on
// that column in src/db/schema.ts.
// P14A (P14-13) — the county list is deliberately NOT used as a `datalist` on
// the exact-location field any more: that field describes the actual place, and
// offering county names there invited people to type a county where a place was
// expected. The exact-location field stays free text.
import { countiesByUxGroup } from '../config/kenyaCounties';
import { administrativeUnitsForCounty } from '../config/kenyaAdministrativeUnits';
import { detectBrowserLocation, hasGeographyConflict, type DetectedLocation } from '../services/browserLocation';
// Mandatory automatic image analysis reuses the one OCR capability already
// shipped for this app, including its real file-signature validation.
import { detectSupportedImageMimeType } from '../services/ocr';
import { Camera, Upload, AlertCircle, AlertTriangle, MapPin, CheckCircle, Shield, ArrowRight, Loader2, RefreshCw, X, type LucideIcon } from 'lucide-react';
// UX-05 — the guided five-stage journey is assembled from the shared UI
// foundation (Stepper + the Input/Select/Button primitives) instead of
// hand-rolled controls, so the step rail, the field chrome and the button
// ladder are the same ones the rest of the app already uses.
import { Button, ICON_SIZE, Input, Select, Stepper, LocationFirstField } from './ui';
import FoundItemCamera from './customer/FoundItemCamera';

// Computed once at module scope: the 47 counties, grouped by the UX-only
// former-province labels, exactly as the lost-report wizard presents them. The
// grouping is presentational only and never stored or matched (see
// config/kenyaCounties.ts).
const COUNTY_GROUPS = countiesByUxGroup();

// ===========================================================================
// UX-05 — THE FIVE-STAGE GUIDED JOURNEY
// ===========================================================================
// The found-item report used to be ONE long single-screen form. It is answered
// as five bounded stages, each asking one question:
//
//   1. What      — the photograph (camera or file) and the closest category
//   2. Identify  — the document/name the scan pre-filled, or the item's own
//                  title and description
//   3. Where     — county, sub-county, the exact place in the Finder's words,
//                  plus the optional device coordinates
//   4. Contact   — the required payout phone number and email for private
//                  progress tracking; no account or registration is required
//   5. Review    — a plain recap with one edit affordance per group, then the
//                  single submit action
//
// UX-05 IS PRESENTATION AND FORM ERGONOMICS ONLY. Every state value, every
// validation rule and the exact wording of every message, the camera/upload/
// scan handlers, the GPS handling and the single POST to /api/items/report with
// its payload keys untouched all behave exactly as they did on the single
// screen. What changed:
//   * a stage shows only the fields it asks about, so a phone user is not made
//     to scroll past questions the journey has not reached yet;
//   * a validation failure is still announced through the one assertive alert
//     channel (id="finder-error") and scrolled into view, and the journey does
//     not advance past the stage that failed;
//   * a stage change moves focus to that stage's own heading, so a keyboard or
//     screen-reader user is told where the journey went;
//   * the step rail, the fields, the buttons and the review chrome come from the
//     shared UI foundation (Stepper, Input, Select, Button) and the UX-01
//     ladders instead of hand-rolled controls.
//
// The server remains the ONLY authority on validation. Each rule below exists
// so a Finder is not made to submit a report the API would reject.
//
// DELIBERATE CARVE-OUTS (until UX-16 finishes the component migration):
//   * the category <select> stays a raw control, because its disabled styling
//     (`disabled:text-stone-400`) is pinned by publicExperience.test.ts as
//     evidence that meaningful dark-surface shades were not flattened;
//   * the photograph controls (camera, upload, retake, remove) and the two GPS
//     boxes keep their existing markup, because their exact bilingual strings
//     and assistive wiring are pinned by that same suite.
const FINDER_STEPS: { en: string }[] = [
  { en: 'What' },
  { en: 'Identify' },
  { en: 'Where' },
  { en: 'Contact' },
  { en: 'Review & Submit' },
];

/**
 * The id shared by the one visible stage heading and the <section> that names
 * itself with it. Only one stage renders at a time, so a single constant can
 * never collide, and it gives assistive tech a stable "current stage" landmark
 * to announce after Continue or Back.
 */
const STEP_HEADING_ID = 'finder-step-heading';

/**
 * UX-05 — the upload inputs' `accept` value.
 *
 * Written from parts ON PURPOSE. The repository's source-scanning tripwires
 * (publicExperience, countySelectorExactPlace, p14aUiBoundary and this batch's
 * own suite) delete comments with a slash-star regular expression that cannot
 * tell a real comment opener from the same two characters sitting inside a
 * plain accept attribute. A stray opener like that makes the pattern swallow
 * everything up to the next closing marker — tens of thousands of characters of
 * real markup — so the pinned copy in the GPS, phone and submit sections
 * silently stops being checked. Building the value here keeps the attribute's
 * runtime value byte-identical and keeps the accidental opener out of this
 * file.
 */
const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp';
const MAX_FOUND_ITEM_PHOTO_BYTES = 12 * 1024 * 1024;


interface FinderViewProps {
  categories: any[];
  categoriesLoading?: boolean;
  categoriesError?: boolean;
}

export default function FinderView({ categories, categoriesLoading = false, categoriesError = false }: FinderViewProps) {
  const t = translations.en;
  const errorBannerRef = useRef<HTMLDivElement | null>(null);

  /**
   * UX-05 — one bilingual literal, written the way this component writes all of
   * its copy, so the new stage strings stay inline instead of adding keys to the
   * shared bundle for sentences only this journey shows.
   */


  // UX-05 — the guided journey's own state, and the single focus target a stage
  // change moves to.
  const [step, setStep] = useState(0);
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const previousStepRef = useRef(0);

  // A stage change moves focus to the new stage heading — never on first render,
  // and nowhere else in the journey.
  useEffect(() => {
    if (previousStepRef.current === step) return;
    previousStepRef.current = step;
    stepHeadingRef.current?.focus();
  }, [step]);

  // Camera & Upload state
  const [useCamera, setUseCamera] = useState(false);
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStatus, setAnalysisStatus] = useState<string>('');

  // Form Fields
  const [categoryId, setCategoryId] = useState('');
  const [categoryManuallySet, setCategoryManuallySet] = useState(false);
  const [proposedCategoryName, setProposedCategoryName] = useState('');
  const [categoryProposalResult, setCategoryProposalResult] = useState<any>(null);
  const [extractedNumber, setExtractedNumber] = useState('');
  const [extractedName, setExtractedName] = useState('');
  /**
   * PHASE 16.1 (BATCH 1) — the name the Finder gives the item they found.
   *
   * REQUIRED, and deliberately separate from `extractedName`: that value is
   * whatever the document scan guessed (a name printed on a card, or a suggested
   * title) and can be blank when the scan returns nothing. This one is the
   * finder's own statement of what the object is, it is trimmed and validated
   * before submission, and it is what `items.item_name` stores.
   */
  const [itemName, setItemName] = useState('');
  // Analysis lifecycle shared by the camera and upload paths. Mandatory
  // automatic analysis runs as soon as an image is selected; these fields
  // drive the review/correct UI and the stale-response guards.
  const [analysisStage, setAnalysisStage] = useState<'idle' | 'analysing' | 'success' | 'failed' | 'empty'>('idle');
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [suggestedCategory, setSuggestedCategory] = useState<{ id: string; name: string } | null>(null);
  const [description, setDescription] = useState('');
  const [locationDescription, setLocationDescription] = useState('');
  // PHASE 9D — the Finder's EXPLICIT county. Required, and kept separate from
  // both `locationDescription` (their own wording, preserved verbatim) and the
  // optional device coordinates. The server re-validates and canonicalizes it;
  // this state holds exactly what the user chose so the select stays truthful.
  const [foundCounty, setFoundCounty] = useState('');
  const [foundAdministrativeUnit, setFoundAdministrativeUnit] = useState('');
  const foundAdministrativeUnits = administrativeUnitsForCounty(foundCounty);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [detectedLocation, setDetectedLocation] = useState<DetectedLocation | null>(null);
  const [gpsMessage, setGpsMessage] = useState('');
  const [finderPhone, setFinderPhone] = useState('');
  const [finderEmail, setFinderEmail] = useState('');

// Handle image selected from camera or upload: sets the photo preview and
// resets OCR extraction state so a new capture triggers a fresh analysis.
  const handleImageSelected = (dataUrl: string) => {
    setPhotoBase64(dataUrl);
    setExtractedNumber('');
    setExtractedName('');
    setIsAnalyzing(false);
    setAnalysisStatus('');
    setErrorMsg('');
    setAnalysisStage('idle');
    setAnalysisError(null);
    setSuggestedCategory(null);
    suggestCategoryFromPhoto(dataUrl);
    // A fresh image deserves a fresh analysis: only a category the Finder
    // explicitly chose survives a re-capture / re-upload.
    if (!categoryManuallySet) {
      setCategoryId('');
      setCategoryManuallySet(false);
    }
    // Document extraction runs only after the Finder selects a category that
    // is configured as sensitive. Unclassified and ordinary-item photos stay
    // in the report flow and are never sent to an OCR provider.
    if (shouldRunDocumentOcr()) {
      analyzeImage(dataUrl);
    } else {
      setAnalysisStage('empty');
      setAnalysisStatus(categoryId
        ? 'Automatic reading is not needed for this item. You can continue with the item details.'
        : 'Choose a document category to enable automatic reading, or enter the details manually.');
    }
  };

// Cancel any pending OCR request and reset the photo preview and extracted data.
  const cancelPendingOcr = () => {
    ocrRequestRef.current += 1; // increment cancel token to invalidate in-flight responses
    categorySuggestionRequestRef.current += 1;
    ocrAbortRef.current?.abort();
    ocrAbortRef.current = null;
    setPhotoBase64(null);
    setExtractedNumber('');
    setExtractedName('');
    setIsAnalyzing(false);
    setAnalysisStatus('');
    setErrorMsg('');
    setAnalysisStage('idle');
    setAnalysisError(null);
    setSuggestedCategory(null);
    if (!categoryManuallySet) {
      setCategoryId('');
    }
  };
  // REQUEST 10 — the "Estimated Replacement Value, KES (Optional)" field was
  // REMOVED from this form. It fed declared_value, which the fee engine used
  // only as an optional CEILING on the recovery fee. With it gone the server
  // receives no declaredValue, which is an explicitly supported input
  // (server.ts: `if (declaredValue !== undefined && ...)`), and the locked fee
  // becomes the category's admin-configured raw fee (base + complexity + delay).
  // That is a bounded, per-category amount — so removing the field cannot
  // produce an unbounded or inflated fee. See the Phase 9 report for the full
  // consumer trace (feeEngine.ts, schema.sql, items.declared_value, tests).

  // Submission results
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dropoffResult, setDropoffResult] = useState<any | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ocrRequestRef = useRef(0);
  const categorySuggestionRequestRef = useRef(0);
  const ocrAbortRef = useRef<AbortController | null>(null);
  const isMountedRef = useRef(true);
  const categoryManuallySetRef = useRef(false);

  /**
   * CAT-11 (Phase 16.1 Batch 1) — is the SELECTED category a sensitive document?
   *
   * The single rule for all three call sites in this component. It reads
   * `is_sensitive_document` off the live category record and nothing else.
   *
   * WHAT WAS WRONG: each site also compared the id against a literal 'other',
   * e.g. `categoryId !== 'other' && isSensitive`. There is no canonical category
   * called 'other' — the canonical generic categories are 'other-item' and
   * 'other-document' (src/db/database.ts) — so that comparison was ALWAYS true
   * and the "don't document-scan a generic, non-document item" behaviour it was
   * written for never actually applied. No replacement sentinel is needed:
   * `is_sensitive_document` already draws exactly that line ('other-item' false ->
   * no scan, 'other-document' true -> scan), and an unrecognised or not-yet-chosen
   * category still fails closed to sensitive so the scan is offered rather than
   * silently skipped.
   */
  const isSelectedCategorySensitive = (): boolean => {
    const selectedCat = categories.find((c: any) => c.id === categoryId);
    return selectedCat ? (selectedCat.is_sensitive_document !== false) : true;
  };

  // OCR is opt-in by classification: unclassified photos are never sent to an
  // external document-reading provider. The Finder can still report manually.
  const shouldRunDocumentOcr = (): boolean => {
    const selectedCat = categories.find((c: any) => c.id === categoryId);
    return Boolean(selectedCat && selectedCat.is_sensitive_document !== false);
  };

  // Stop camera stream when leaving
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    categoryManuallySetRef.current = categoryManuallySet;
  }, [categoryManuallySet]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      ocrRequestRef.current += 1;
      ocrAbortRef.current?.abort();
      ocrAbortRef.current = null;
    };
  }, []);

  // The error banner renders once, right below the page title — but this
  // is a long single-screen form (camera/upload, category, GPS, phone,
  // email, terms, then Submit at the very bottom). On a phone, a
  // validation error triggered by pressing Submit at the bottom left the
  // person staring at an unchanged screen with the actual explanation
  // scrolled off the top, with no toast or indicator near the button
  // itself. Scroll the banner into view whenever a new error appears, at
  // both the top-of-form validation errors and the post-submit ones.
  useEffect(() => {
    if (errorMsg && errorBannerRef.current) {
      // WP4 — honour the motion preference. `src/index.css` neutralises CSS
      // motion under `prefers-reduced-motion: reduce`, but that rule cannot
      // override an explicit `behavior: 'smooth'` option — the option wins. A
      // smooth pan across this long single-screen form is exactly the movement
      // the setting asks to be spared, so the banner is brought in instantly
      // instead. Only the travel changes; `block: 'center'` keeps the same
      // final position, so the form does not move relative to the error.
      const reduceMotion = typeof window !== 'undefined'
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      errorBannerRef.current.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    }
  }, [errorMsg]);

  // Open the dedicated capture surface. The surface acquires and owns the live
  // stream and handles permission errors itself.
  const startCamera = () => {
    setErrorMsg('');
    setUseCamera(true);
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setUseCamera(false);
  };

  // Capture frame from live video
  const captureFrame = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg');
        stopCamera();
        handleImageSelected(dataUrl);
      }
    }
  };

  // Handle manual file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    // Reset immediately so selecting the same file again after an error or
    // replacement still fires a change event.
    input.value = '';
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type.toLowerCase())) {
      setErrorMsg('Please choose a JPEG, PNG or WEBP image.');
      return;
    }
    if (file.size <= 0 || file.size > MAX_FOUND_ITEM_PHOTO_BYTES) {
      setErrorMsg('The photo must be smaller than 12 MB. Please choose a smaller image.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string' || !reader.result.startsWith('data:image/')) {
        setErrorMsg('We could not read that photo. Please choose another image or use the camera.');
        return;
      }
      handleImageSelected(reader.result);
    };
    reader.onerror = () => {
      setErrorMsg('We could not read that photo. Please try again or use the camera.');
    };
    reader.onabort = () => {
      setErrorMsg('Photo reading was interrupted. Please choose the photo again.');
    };
    reader.readAsDataURL(file);
  };

  // Run the item-scanning pipeline (provider-agnostic on purpose — the
  // person reporting an item should never see which backend service reads
  // it, only that Return4me is handling it).
  const resolveOcrCategory = (documentType: string | null | undefined, confidence: number | null | undefined) => {
    const GENERIC = new Set(['other-item', 'other-document']);
    const conf = typeof confidence === 'number' && Number.isFinite(confidence) ? confidence : 0;
    const level = conf >= 0.7 ? 'high' : conf >= 0.4 ? 'medium' : 'low';
    if (!documentType) return { applyId: null as string | null, suggestion: null as { id: string; name: string } | null, confidence: level };
    const exact = categories.find((c) => c.id === documentType);
    if (exact) {
      const suggestion = { id: exact.id, name: exact.name_en };
      const applyId = conf >= 0.7 && !GENERIC.has(documentType) ? exact.id : null;
      return { applyId, suggestion, confidence: level };
    }
    return { applyId: null as string | null, suggestion: null as { id: string; name: string } | null, confidence: level };
  };

  // Classification is separate from document OCR: ordinary objects can receive
  // a category suggestion without sending their images through text extraction.
  // Only an existing active category can be returned; low-confidence results
  // never select a category and never block the report.
  const suggestCategoryFromPhoto = async (base64Image: string) => {
    const token = ++categorySuggestionRequestRef.current;
    try {
      const response = await fetch('/api/items/suggest-category', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ photoBase64: base64Image }),
      });
      if (!response.ok) return;
      const result = await response.json();
      if (!isMountedRef.current || categorySuggestionRequestRef.current !== token) return;
      const category = categories.find((entry: any) => entry.id === result?.categoryId);
      if (!result?.available || !category) return;
      const suggestion = { id: category.id, name: category.name_en };
      setSuggestedCategory(suggestion);
      // Strong suggestions preselect the existing category for convenience;
      // the Finder can still change it and the report API validates it again.
      if (Number(result.confidence) >= 0.8 && !categoryManuallySetRef.current) {
        setCategoryId(category.id);
      }
    } catch {
      // Classification is optional. Upload/report remains usable offline.
    }
  };

  const applyAnalysisResult = (data: any, token: number) => {
    if (!isMountedRef.current || ocrRequestRef.current !== token) return;
    const resolved = resolveOcrCategory(data.documentType, data.confidence);
    if (resolved.applyId && !categoryManuallySetRef.current) {
      setCategoryId(resolved.applyId);
    }
    setSuggestedCategory(resolved.suggestion);
    setExtractedNumber(typeof data.documentNumber === 'string' ? data.documentNumber : (data.documentNumber || ''));
    setExtractedName(typeof data.fullName === 'string' ? data.fullName : (data.fullName || ''));
    const hasUseful = !!(resolved.applyId || resolved.suggestion || data.documentNumber || data.fullName);
    setAnalysisStage(hasUseful ? 'success' : 'empty');
    if (!hasUseful) {
      setAnalysisStatus("We couldn't read anything useful from this image. Please enter the details manually.");
    } else {
      setAnalysisStatus('');
    }
  };

  const analyzeImage = async (base64Data: string) => {
    if (!shouldRunDocumentOcr()) return;
    const mime = detectSupportedImageMimeType(base64Data);
    if (!mime) {
      setAnalysisStage('failed');
      setAnalysisError('Unsupported image type. Please upload a real JPEG, PNG or WEBP image.');
      setIsAnalyzing(false);
      return;
    }

    const token = ++ocrRequestRef.current;
    setIsAnalyzing(true);
    setAnalysisStage('analysing');
    setAnalysisError(null);
    setAnalysisStatus('Analysing your image…');
    setSuggestedCategory(null);

    ocrAbortRef.current?.abort();
    const controller = new AbortController();
    ocrAbortRef.current = controller;
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    try {
      const response = await fetch('/api/items/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ photoBase64: base64Data }),
        signal: controller.signal,
      });

      if (!isMountedRef.current || ocrRequestRef.current !== token) return;

      if (!response.ok) {
        throw new Error('Item analysis failed.');
      }

      const data = await response.json();

      if (!isMountedRef.current || ocrRequestRef.current !== token) return;

      if (!data || typeof data !== 'object' || (data.documentType != null && typeof data.documentType !== 'string')) {
        setAnalysisStage('empty');
        setAnalysisStatus("We couldn't read anything useful from this image. Please enter the details manually.");
        return;
      }

      if (data.available === false) {
        setExtractedNumber('');
        setExtractedName('');
        setSuggestedCategory(null);
        setAnalysisStage('empty');
        setAnalysisStatus('Automatic reading is temporarily unavailable. Your photo is still attached; please enter the details manually.');
        return;
      }

      applyAnalysisResult(data, token);
    } catch (e: any) {
      if (!isMountedRef.current || ocrRequestRef.current !== token) return;
      if (e && e.name === 'AbortError') {
        setAnalysisError('Analysis took too long. Please try again.');
      } else {
        setAnalysisError((e && e.message) || 'Analysis failed. Please try again.');
      }
      setAnalysisStage('failed');
    } finally {
      clearTimeout(timeoutId);
      if (ocrAbortRef.current === controller) ocrAbortRef.current = null;
      if (isMountedRef.current && ocrRequestRef.current === token) {
        setIsAnalyzing(false);
      }
    }
  };

  // Failed analysis is recoverable: the photo and every answer stay in place,
  // and a retry re-runs the same image through the shared pipeline.
  const retryAnalysis = () => {
    if (!photoBase64) return;
    analyzeImage(photoBase64);
  };


  const useManualLocation = () => {
    setLatitude(null);
    setLongitude(null);
    setDetectedLocation(null);
    setGpsMessage('Current GPS coordinates cleared. Agent matching will use the manually entered place and its geocoded area.');
  };

  const getCoordinates = async () => {
    setGpsLoading(true);
    setErrorMsg('');
    setGpsMessage('');
    try {
      const result = await detectBrowserLocation();
    if (result.status === 'error') {
      setGpsMessage(result.message);
    } else {
      setLatitude(result.location.latitude);
      setLongitude(result.location.longitude);
      setGpsAccuracy(result.location.accuracy);
      setDetectedLocation(result.location);
      // GPS is an explicit Finder action. Apply the reverse-geocoded area
      // immediately so the Finder does not need a second in-app confirmation.
      // County/sub-county remain editable, and the server re-validates the pair.
      // Coordinates remain the private routing hint; they do not prove where the
      // item was found, so the exact-place field is never overwritten here.
      const reliableAreaReading = result.location.accuracyTier === 'strong' || result.location.accuracyTier === 'usable';
      if (result.location.county && reliableAreaReading) {
        setFoundCounty(result.location.county);
        setFoundAdministrativeUnit(result.location.subCountyId ?? '');
      }
      setGpsMessage(
        result.location.county && result.location.subCountyId && reliableAreaReading
          ? 'Current location applied to county and sub-county. Check the area and adjust it manually if the item was found somewhere else.'
          : result.location.county && reliableAreaReading
            ? 'County applied. We could not reliably determine the sub-county, so please choose it manually.'
            : result.location.county
              ? 'GPS coordinates captured, but the reading is not precise enough to auto-fill the area. Choose the county and sub-county manually.'
              : 'GPS coordinates captured for agent matching. We could not determine the county and sub-county; enter them manually.',
      );
      }
    } catch {
      // Browser geolocation APIs can throw synchronously in restricted contexts.
      // Keep the report usable and direct the Finder to the manual selectors.
      setGpsMessage('We could not detect your current location. You can continue by entering the county and sub-county manually.');
    } finally {
      setGpsLoading(false);
    }
  };

  // =========================================================================
  // UX-05 — the per-stage gate
  // =========================================================================
  /**
   * The message that stops a stage from advancing, or null when that stage is
   * complete. The RULES, their order inside a stage and the wording of every
   * message are the ones this form already enforced on its single screen —
   * those checks now live here, so the same rule can gate "Continue" and can be
   * re-checked when the report is finally sent.
   *
   * Only the category, the county, the sub-county, the exact place and the
   * payout phone have a message of their own; the remaining required fields
   * shared the one "please fill out all required fields" sentence, and that
   * sentence is kept VERBATIM for the stage that asks for the photograph and
   * the category.
   */
  const stepErrorFor = (target: number): string | null => {
    if (target === 0) {
      // PHASE 16.1 (BATCH 1) — the CATEGORY is now optional (a finder may not
      // know what kind of thing they picked up), but the PHOTO is not: a found
      // item must be photographed. The message is unchanged because it already
      // describes exactly the photograph requirement this stage still enforces.
      if (!photoBase64) {
        return 'Please fill out all required fields and upload/capture a photo.';
      }
      return null;
    }

    const isSensitive = isSelectedCategorySensitive();

    if (target === 1) {
      // PHASE 16.1 (BATCH 1) — the item name is required, and it is checked
      // FIRST so the finder is told about the missing name rather than about a
      // description they have not reached yet. Trimmed here for the same reason
      // the server trims it: spaces are not a name.
      if (!itemName.trim()) {
        return 'Please enter the item name.';
      }
      if (!isSensitive && (!description || !extractedName)) {
        return 'Please provide a title and description.';
      }
      return null;
    }

    // PHASE 9D — county and sub-county are required geographic fields. This is
    // a UX guard only: the server re-validates both against the canonical
    // 47-county list with `resolveCountyName()` and is the authority. A
    // client-side check never substitutes for that.
    if (target === 2) {
      if (!foundCounty) {
        return 'Please choose the county where you found the item.';
      }
      if (!foundAdministrativeUnit) {
        return 'Please choose the sub-county where you found the item.';
      }
      if (!locationDescription) {
        return 'Please enter the exact place where you found the item.';
      }
      return null;
    }

    if (target === 3) {
      if (!finderPhone.trim()) {
        return 'Please enter the phone number for your M-Pesa payout.';
      }
      if (!/^\+?254(?:7|1)\d{8}$/.test(finderPhone.replace(/[\s-]/g, '').replace(/^0/, '+254').replace(/^254/, '+254'))) {
        return 'Please enter a valid Kenyan mobile number.';
      }
      if (!finderEmail.trim()) {
        return 'Please enter your email address so we can send progress updates.';
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(finderEmail.trim())) {
        return 'Please enter a valid email address.';
      }
      return null;
    }

    return null;
  };

  const totalSteps = FINDER_STEPS.length;
  const isLastStep = step === totalSteps - 1;

  /** Advance one stage, but only when the current one is complete. */
  const goNext = () => {
    const message = stepErrorFor(step);
    if (message) {
      setErrorMsg(message);
      return;
    }
    setErrorMsg('');
    setStep((s) => Math.min(s + 1, totalSteps - 1));
  };

  const goBack = () => {
    setErrorMsg('');
    setStep((s) => Math.max(s - 1, 0));
  };

  /** Presentation-only shortcut used by the review stage's edit affordances. */
  const goToStep = (target: number) => {
    setErrorMsg('');
    setStep(Math.max(0, Math.min(target, totalSteps - 1)));
  };

  // Review-stage values, read from the live category list and the canonical
  // county datasets exactly as the fields themselves read them.
  const selectedCategory = categories.find((c: any) => c.id === categoryId);
  const selectedCategoryLabel = selectedCategory
    ? ((selectedCategory.name_en) || selectedCategory.name_en || categoryId)
    : '';
  const isSensitiveCategory = isSelectedCategorySensitive();
  const foundAdministrativeUnitName = foundAdministrativeUnits.find((unit) => unit.id === foundAdministrativeUnit)?.name ?? '';
  const stepperSteps = FINDER_STEPS.map((s) => ({ label: s.en }));
  const currentStepLabel = stepperSteps[Math.max(0, Math.min(step, stepperSteps.length - 1))].label;

  // Submit complete found item report
  const submitFoundReport = async (e: React.FormEvent) => {
    e.preventDefault();
    // Defence in depth against a duplicate POST: the submit button is already
    // disabled while a submission is in flight, but the form itself is not
    // disabled, so an implicit submission (Enter inside a text field) must not
    // be able to fire a second report.
    if (isSubmitting) return;
    // CAT-11: sensitivity comes from the live category record alone.
    const isSensitive = isSelectedCategorySensitive();

    // UX-05 — re-validate EVERY stage before sending: the Finder may have gone
    // back and changed an earlier answer. The rules, their order and their
    // wording are the ones this form always enforced; they now live in
    // stepErrorFor() so the same rule can gate "Continue" and be re-checked
    // here. The journey jumps to the first incomplete stage and reports it
    // through the one alert channel.
    for (let s = 0; s < FINDER_STEPS.length - 1; s++) {
      const message = stepErrorFor(s);
      if (message) {
        setStep(s);
        setErrorMsg(message);
        return;
      }
    }

    // UX-05 — the workflow has exactly ONE deliberate submit path: the review
    // stage's own button. A stage change is not a submission, so an implicit
    // submission (Enter inside a text field on an earlier stage) is refused
    // here, in addition to the duplicate-POST guard above.
    if (step !== FINDER_STEPS.length - 1) return;

    // PHASE 9D — county (and the sub-county) is a required geographic field,
    // and PHASE 9D's reasoning is unchanged: the server re-validates both
    // against the canonical list with `resolveCountyName()` and is the
    // authority, so a client-side check never substitutes for it. UX-05 moved
    // WHERE that check runs (into stepErrorFor above, so it gates the "Where"
    // stage and is re-checked before the report is sent) without changing what
    // it requires. The remaining per-field rules live there too: the exact
    // place, Kenyan M-Pesa phone and mandatory email address.

    setIsSubmitting(true);
    setErrorMsg('');

    // PHASE 8.4 — a failed submit must never render raw exception text.
    // The API's own `error` string is a user-facing message by contract (see
    // the errorDisclosure suite); a browser/network failure is not — its raw
    // text ("Failed to fetch", "Unexpected token < in JSON…") is
    // implementation detail and must not reach a public user.
    const submitErrorMessage =
      'We could not submit your report. Please check your connection and try again.';

    try {
      const response = await fetch('/api/items/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          categoryId,
          proposedCategoryName: proposedCategoryName.trim() || undefined,
          // PHASE 16.1 (BATCH 1) — the finder's own name for the item, trimmed.
          // The server re-validates it (1..200 characters) and an empty value is
          // refused, so this client-side trim is convenience, never authority.
          itemName: itemName.trim(),
          photoBase64,
          extractedNumber: isSensitive ? extractedNumber : undefined,
          extractedName,
          locationDescription,
          foundCounty,
          administrativeUnitId: foundAdministrativeUnit,
          latitude,
          longitude,
          finderPhone,
          finderEmail: finderEmail.trim().toLowerCase(),
          description: !isSensitive ? description : undefined,
        }),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok || !data) {
        const apiMessage = typeof data?.error === 'string' ? data.error.trim() : '';
        setErrorMsg(apiMessage || submitErrorMessage);
        return;
      }

      setProposedCategoryName('');
      setCategoryProposalResult(data.categoryProposal ?? null);
      setDropoffResult({
        ...data.item,
        trackingUrl: typeof data.trackingUrl === 'string' ? data.trackingUrl : '',
        trackingEmailStatus: typeof data.trackingEmailStatus === 'string' ? data.trackingEmailStatus : 'unknown',
        trackingExpiresAt: typeof data.trackingExpiresAt === 'string' ? data.trackingExpiresAt : null,
      });
    } catch (e: any) {
      console.error(e);
      setErrorMsg(submitErrorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 fade-in">
      {/* Title */}
      <div className="text-center mb-8">
        <h1 className="text-3xl font-extrabold text-primary-green mb-2">{t.finderTitle}</h1>
        <p className="text-ink-muted text-sm max-w-xl mx-auto">{t.finderSubtitle}</p>
      </div>

      {/* Validation and submission failures are announced assertively, and the
          form points at this id via aria-describedby (Phase 8.5). */}
      {errorMsg && (
        <div
          id="finder-error"
          ref={errorBannerRef}
          role="alert"
          className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl flex items-center space-x-2.5 mb-6 text-sm"
        >
          <AlertCircle size={18} className="shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Success View / Handover instructions */}
      {dropoffResult ? (
        <div className="bg-white rounded-2xl border border-line-subtle p-6 md:p-8 shadow-sm text-center space-y-6">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto text-emerald-600">
            <CheckCircle size={36} />
          </div>
          <div role="status" aria-live="polite">
            <h2 className="text-2xl font-extrabold text-primary-green mb-1">{t.successReport}</h2>
            <p className="text-ink-muted text-sm">{t.dropoffInstructions}</p>
          </div>
          {categoryProposalResult && (
            <div className="rounded-xl border border-line-subtle bg-brand-beige p-4 text-left space-y-1" role="status">
              <p className="text-sm font-bold text-primary-green">Category suggestion recorded</p>
              <p className="text-sm text-ink-muted">
                {categoryProposalResult.status === 'approved'
                  ? 'This category has already been approved and is awaiting the normal category setup.'
                  : categoryProposalResult.duplicate
                    ? 'A matching category proposal is already under review. Your item report has been submitted.'
                    : 'Your suggested category has been sent for Admin/Owner review. It will not appear in the category list until approved and configured.'}
              </p>
            </div>
          )}

          {/* Assigned Agent Details — or, if manual assignment is still
              pending, an honest "we're finding the right agent" message.
              assignedAgent is null whenever automatic matching couldn't
              confidently pick one — see AgentMatchingService.
              assignNearestAgent — so this must never assume it's always
              present. */}
          {dropoffResult.assignedAgent ? (
            <div className="bg-brand-beige p-5 rounded-2xl text-left border border-line-subtle space-y-3">
              <h3 className="text-xs font-extrabold text-ink-muted uppercase tracking-widest">{t.agentDetails}</h3>
              <div>
                <h4 className="text-lg font-bold text-primary-green">{dropoffResult.assignedAgent.business_name}</h4>
                <p className="text-ink-muted text-sm font-medium">{dropoffResult.assignedAgent.location_address}</p>
                <p className="text-ink-muted text-xs mt-1">{'Phone'}: {dropoffResult.assignedAgent.contact_phone}</p>
              </div>
            </div>
          ) : (
            <div className="bg-amber-50 p-5 rounded-2xl text-left border border-amber-200 space-y-2">
              <h3 className="text-xs font-extrabold text-amber-700 uppercase tracking-widest">
                {'Finding Your Agent'}
              </h3>
              <p className="text-amber-900 text-sm font-medium">
                {"We couldn't confidently match a nearby Return4me agent automatically. Our team is finding the right one for your location and will notify you with drop-off details shortly."}
              </p>
            </div>
          )}

          {/* Drop-off Code */}
          <div className="bg-primary-green text-white p-6 rounded-2xl space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-stone-300">{t.dropoffCode}</span>
            <div className="text-3xl font-mono font-extrabold tracking-wider text-accent-orange">
              {dropoffResult.id}
            </div>
            <p className="text-caption text-stone-300">
              {dropoffResult.assignedAgent
                ? t.directionNote
                : ('Keep this code — you\'ll need it once an agent is assigned.')}
            </p>
          </div>

          {/* FJ-02B — the private link is the progress credential; the drop-off
              code above remains an identifier for physical handover only. */}
          {dropoffResult.trackingUrl && (
            <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-left space-y-3" aria-labelledby="finder-tracking-heading">
              <div className="flex items-center gap-2">
                <CheckCircle size={18} className="text-emerald-700" aria-hidden="true" />
                <h3 id="finder-tracking-heading" className="text-sm font-extrabold text-emerald-900">Your private progress link</h3>
              </div>
              <p className="text-sm text-emerald-900">
                Use this link to check limited progress updates without creating an account. The link expires after 90 days and can be revoked from its tracking page.
              </p>
              <a
                href={dropoffResult.trackingUrl}
                referrerPolicy="no-referrer"
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary-green px-5 py-3 text-sm font-bold text-white hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-green"
              >
                Open private tracking page
              </a>
              <p className="text-xs text-emerald-900" role="status" aria-live="polite">
                {dropoffResult.trackingEmailStatus === 'sending'
                  ? 'We are attempting to send a copy to the email address you supplied. Keep the private link below in case the email does not arrive.'
                  : 'Email delivery could not be confirmed. Open the private link now and keep it somewhere safe.'}
              </p>
              {dropoffResult.trackingExpiresAt && (
                <p className="text-xs text-emerald-900">
                  Expires {new Date(dropoffResult.trackingExpiresAt).toLocaleDateString('en-KE', { dateStyle: 'medium', timeZone: 'Africa/Nairobi' })}.
                </p>
              )}
            </section>
          )}

          {/* Save-this-code warning */}
          <div className="bg-amber-50 border border-amber-300 text-amber-900 p-4 rounded-2xl text-left flex items-start space-x-3">
            <AlertTriangle size={20} className="shrink-0 mt-0.5 text-amber-600" />
            <div className="text-xs space-y-1">
              <p className="font-extrabold">
                {'IMPORTANT: Write down or screenshot this code now.'}
              </p>
              <p className="text-amber-800">
                {"You will need to give this exact code to the Return4me agent when you physically drop off the item. If you lose it, contact support with your phone number to recover it."}
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              setDropoffResult(null);
    setCategoryProposalResult(null);
              setPhotoBase64(null);
              setCategoryId('');
              setCategoryManuallySet(false);
              setExtractedNumber('');
              setExtractedName('');
              // PHASE 16.1 (BATCH 1) — a fresh report starts with no item name.
              setItemName('');
              setDescription('');
              setFoundCounty('');
              setFoundAdministrativeUnit('');
              setLocationDescription('');
              setFinderPhone('');
              setFinderEmail('');
            }}
            className="w-full bg-accent-strong hover:bg-accent-strong-hover text-white py-3.5 rounded-2xl font-bold transition flex items-center justify-center space-x-2 shadow-lg shadow-orange-500/10"
          >
            <span>{'Report Another Item'}</span>
            <ArrowRight size={18} />
          </button>
        </div>
      ) : (
        /* Form View */
        <form
          onSubmit={submitFoundReport}
          aria-describedby={errorMsg ? 'finder-error' : undefined}
          className="bg-white rounded-2xl border border-line-subtle p-6 md:p-8 shadow-sm space-y-6"
        >
          
          <Stepper
            steps={stepperSteps}
            currentStep={step}
            label={'Report a found item progress'}
          />

          {/* One polite announcement per stage change, for screen readers that do
              not track the rail's aria-current. */}
          <p className="sr-only" role="status" aria-live="polite">
            {'Step'} {step + 1} {'of'} {FINDER_STEPS.length}: {currentStepLabel}
          </p>

          {/* ---------------- STAGE 1 — WHAT DID YOU FIND? ---------------- */}
          {step === 0 && (
            <section aria-labelledby={STEP_HEADING_ID} className="space-y-5">
              <StepIntro
                headingRef={stepHeadingRef}
                title={'What did you find?'}
                description={'Start with a photograph and the closest category. Both are how your report is lined up with a lost item of the same kind.'}
              />


              {/* Photo Capture Section */}
              <div className="space-y-3">
                {/* A group heading, not a form label: it names the photo step for
                    the whole control group (camera, upload, retake, remove) rather
                    than one input, so a <label> without a control was misleading
                    to assistive tech. */}
                <p className="block text-sm font-extrabold text-primary-green">{t.capturePhoto} *</p>
            
                {useCamera ? (<FoundItemCamera open={useCamera} onCapture={handleImageSelected} onClose={stopCamera} previewLabel={t.takeSnap} ariaLabel={t.takeSnap} />) : photoBase64 ? (
                  <div className="relative rounded-2xl overflow-hidden border border-line-subtle bg-brand-beige aspect-video">
                    <img
                      src={photoBase64}
                      alt={
                        `Photo of the ${categories.find(c => c.id === categoryId)?.name_en || 'found item'} you are reporting`
                      }
                      className="w-full h-full object-contain"
                    />
                    {/* Controls */}
                  <div className="flex items-center justify-center gap-2 pb-3">
                    <button
                        type="button"
                        onClick={startCamera}
                        className="bg-stone-800 text-white p-2.5 rounded-full hover:bg-stone-700 shadow-md transition"
                        title={'Retake photo'}
                        aria-label={'Retake photo'}
                      >
                        <Camera size={18} />
                      </button>
                      <label className="bg-white text-primary-green p-2.5 rounded-full hover:bg-stone-100 shadow-md transition cursor-pointer" aria-label={'Upload a photo'}>
                        <Upload size={18} />
                        <input
                          type="file"
                          accept={IMAGE_ACCEPT}
                          onChange={handleFileUpload}
                          className="hidden"
                          aria-label={'Upload a photo'}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          cancelPendingOcr();
                          setPhotoBase64(null);
                          setExtractedNumber('');
                          setExtractedName('');
                        }}
                        className="bg-red-50 text-red-600 p-2.5 rounded-full hover:bg-red-100 shadow-md transition"
                        title={'Remove photo'}
                        aria-label={'Remove photo'}
                      >
                        <X size={18} />
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Capture placeholder state */
                  <div className="border-2 border-dashed border-line-subtle rounded-2xl p-8 text-center bg-brand-beige hover:border-accent-orange transition space-y-4">
                    <div className="w-12 h-12 bg-emerald-50 rounded-full flex items-center justify-center mx-auto text-primary-green">
                      <Camera size={24} />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-ink-muted">{'Take a photo or upload file'}</p>
                      <p className="text-xs text-ink-muted">{'A clear photo helps match your report with lost items owned by others.'}</p>
                    </div>
                    <div className="flex items-center justify-center space-x-3">
                      <button
                        type="button"
                        onClick={startCamera}
                        className="bg-primary-green hover:bg-primary-hover text-white px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-1.5"
                      >
                        <Camera size={14} />
                        <span>{t.takeSnap}</span>
                      </button>
                      <label className="bg-white border border-stone-300 hover:bg-stone-50 text-ink-muted px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer">
                        <Upload size={14} />
                        <span>{t.uploadFile}</span>
                        <input type="file" accept={IMAGE_ACCEPT} onChange={handleFileUpload} className="hidden" />
                      </label>
                    </div>

                  </div>
                )}
                <canvas ref={canvasRef} className="hidden" />
              </div>

              {/* OCR Loading Overlay — a live region so the multi-phase scan status
                  reaches screen readers as it changes (Phase 8.5). */}
              {isAnalyzing && (
                <div
                  className="rounded-xl border border-line-subtle bg-white p-4 flex items-center gap-3"
                  role="status"
                >
                  <Loader2 className="animate-spin text-primary-green shrink-0" size={22} />
                  <div>
                    <p className="text-sm font-semibold text-primary-green">{'Reading the photo'}</p>
                    <p className="text-xs text-ink-muted">{'This may take a few seconds. You can continue entering the details after the reading finishes.'}</p>
                  </div>
                </div>
              )}

              {!isAnalyzing && photoBase64 && analysisStage === 'failed' && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3" role="status" aria-live="polite">
                  <div>
                    <p className="text-sm font-semibold text-amber-900">{'We could not read the photo automatically.'}</p>
                    <p className="text-sm text-amber-900 mt-1">{analysisError || 'Please enter the details manually. Your photo is still attached.'}</p>
                    <p className="text-xs text-amber-800 mt-1">{'Automatic reading is optional. Check every detail before continuing.'}</p>
                  </div>
                  <Button type="button" variant="secondary" size="md" onClick={retryAnalysis}>
                    <RefreshCw size={ICON_SIZE.ui} aria-hidden="true" />
                    <span>{'Try reading again'}</span>
                  </Button>
                </div>
              )}

              {!isAnalyzing && photoBase64 && analysisStage === 'empty' && analysisStatus && (
                <div className="rounded-xl border border-line-subtle bg-white p-4 text-sm text-ink-muted" role="status">
                  {analysisStatus}
                </div>
              )}

              {/* Form Fields: Category Selector */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="finder-category" className="block text-xs font-extrabold text-primary-green uppercase tracking-wider">{t.categoryLabel} <span className="normal-case font-semibold text-ink-muted">{'(optional)'}</span></label>
                  <select
                    id="finder-category"
                    value={categoryId}
                    onChange={(e) => {
                      const nextCategoryId = e.target.value;
                      const nextCategory = categories.find((category: any) => category.id === nextCategoryId);
                      setCategoryId(nextCategoryId);
                      categoryManuallySetRef.current = true;
                      setCategoryManuallySet(true);

                      if (!nextCategory || nextCategory.is_sensitive_document === false) {
                        // Stop an in-flight document scan and discard extracted
                        // personal data when the category is absent or ordinary.
                        ocrRequestRef.current += 1;
                        ocrAbortRef.current?.abort();
                        ocrAbortRef.current = null;
                        setIsAnalyzing(false);
                        setExtractedNumber('');
                        setExtractedName('');
                        setSuggestedCategory(null);
                        setAnalysisStage('empty');
                        setAnalysisError(null);
                        setAnalysisStatus(nextCategory
                          ? 'Automatic reading is not needed for this item. Add its title and description instead.'
                          : 'Choose a document category to enable automatic reading, or enter the details manually.');
                      } else if (photoBase64) {
                        analyzeImage(photoBase64);
                      }
                    }}
                    className="w-full border border-line-subtle rounded-xl px-3 py-2.5 text-sm bg-white focus:border-[var(--appearance-focus)] disabled:bg-stone-50 disabled:text-stone-400"
                    /* PHASE 16.1 (BATCH 1) — NOT `required`. A finder may hand in
                       something without knowing what it is; the server stores the
                       item as unclassified and an administrator classifies it.
                       Leaving `required` here would make the browser block the
                       submit for a field the product no longer requires. */
                    disabled={categoriesLoading || categoriesError}
                  >
                    {categoriesLoading ? (
                      <option value="">{'Loading categories...'}</option>
                    ) : categoriesError ? (
                      <option value="">{'Categories unavailable — please refresh'}</option>
                    ) : (
                      (() => {
                        // C1-A — availability follows what this control actually
                        // renders: the English name. `name_sw` is retained bilingual
                        // data that no customer surface reads (see the C1 audit), so
                        // an absent/empty Swahili name must not hide an otherwise
                        // usable category from the Finder.
                        const validCategories = categories.filter(cat => cat.name_en);
                        const invalidCount = categories.length - validCategories.length;
                        if (invalidCount > 0) {
                          console.warn(`[FinderView] Filtered out ${invalidCount} categories with no English name from rendering.`);
                        }
                        return [
                          <option key="select-category" value="">{'-- Select Category --'}</option>,
                          ...validCategories.map(cat => (
                            <option key={cat.id} value={cat.id}>
                              {cat.name_en} (Fee: KES {cat.total_fee})
                            </option>
                          ))
                        ];
                      })()
                    )}
                  </select>
                </div>
                {!categoryId && <div className="space-y-2">
                  <label htmlFor="finder-category-proposal" className="block text-xs font-extrabold text-primary-green uppercase tracking-wider">
                    {'Category not listed? Suggest one'}
                  </label>
                  <input
                    id="finder-category-proposal"
                    type="text"
                    value={proposedCategoryName}
                    maxLength={100}
                    onChange={(e) => setProposedCategoryName(e.target.value)}
                    placeholder={'e.g. Bicycle helmet'}
                    className="w-full border border-line-subtle rounded-xl px-3 py-2.5 text-sm bg-white focus:border-[var(--appearance-focus)]"
                  />
                  <p className="text-xs text-ink-muted">
                    {'Your report can still be submitted. Suggestions are checked for duplicates and reviewed by an Admin or Owner before any new category is added.'}
                  </p>
                </div>}
              </div>

              {suggestedCategory && (
                <div className="rounded-xl border border-line-subtle bg-white p-4 space-y-2" role="status">
                  <p className="text-xs font-semibold text-ink-muted">{'Suggested category from the photo'}</p>
                  <p className="text-sm font-bold text-primary-green">{suggestedCategory.name}</p>
                  <p className="text-xs text-ink-muted">{'This is a reading suggestion, not a verification. Check the category before continuing.'}</p>
                  {suggestedCategory.id !== categoryId && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="md"
                      onClick={() => {
                        const suggestion = categories.find((category: any) => category.id === suggestedCategory.id);
                        categoryManuallySetRef.current = true;
                        setCategoryId(suggestedCategory.id);
                        setCategoryManuallySet(true);
                        if (suggestion?.is_sensitive_document === false) {
                          setExtractedNumber('');
                          setExtractedName('');
                          setAnalysisStatus('Automatic reading is not needed for this item. Add its title and description instead.');
                        }
                      }}
                    >
                      {'Use suggested category'}
                    </Button>
                  )}
                </div>
              )}
            </section>
          )}

          {/* ---------------- STAGE 2 — IDENTIFY IT ---------------- */}
          {step === 1 && (
            <section aria-labelledby={STEP_HEADING_ID} className="space-y-5">
              <StepIntro
                headingRef={stepHeadingRef}
                title={'Identify the item'}
                description={'Add the identifying details, or correct anything the scan filled in. These are the details that make an exact match possible.'}
              />

              {/* PHASE 16.1 (BATCH 1) — THE ITEM NAME.
                  Required, and asked for FIRST because it is the one field the
                  item is filed under: it is what the owner reads when browsing
                  found items, and what an administrator reads when classifying an
                  unclassified report. The 200-character ceiling matches the
                  server's own limit so the finder is not allowed to type
                  something the server would reject. */}
              <Input
                id="finder-item-name-field"
                label={'Item name'}
                type="text"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder={'e.g. Black leather wallet'}
                maxLength={200}
                required
              />

              {(() => {
                // CAT-11: the sensitivity decision comes from the live category
                // record alone — see isSelectedCategorySensitive() above.
                const isSensitive = isSelectedCategorySensitive();
                if (isSelectedCategorySensitive()) {
                  // CAT-11: the former inner `if (categoryId !== 'other')` wrapper
                  // was removed. 'other' is not a canonical category id, so the
                  // test was always true and its `else` branch was unreachable
                  // dead code. The reachable behaviour is unchanged: a sensitive
                  // document asks for its document number.
                  return (
                      <Input
                        id="finder-doc-number"
                        label={t.docNumberLabel}
                        type="text"
                        value={extractedNumber}
                        onChange={(e) => setExtractedNumber(e.target.value)}
                        placeholder={'e.g. 32904812'}
                      />
                    );
                } else {
                  return (
                    <Input
                      id="finder-description"
                      label={'Item Description'}
                      type="text"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder={'e.g. Black leather with silver ring'}
                      required
                    />
                  );
                }
              })()}

              {(() => {
                // CAT-11: sensitivity comes from the live category record alone.
                const isSensitive = isSelectedCategorySensitive();
                if (!isSensitive) {
                  return (
                    <Input
                      id="finder-item-name"
                      label={'Item Title (e.g. Keychain, Phone)'}
                      type="text"
                      value={extractedName}
                      onChange={(e) => setExtractedName(e.target.value)}
                      placeholder={'e.g. Black Keychain'}
                      required
                    />
                  );
                } else {
                  return (
                    <Input
                      id="finder-item-name"
                      label={t.docNameLabel}
                      type="text"
                      value={extractedName}
                      onChange={(e) => setExtractedName(e.target.value)}
                      placeholder={'e.g. MWANGI KAMAU'}
                      className="uppercase"
                    />
                  );
                }
              })()}

              {/* Analysis results are pre-fill suggestions the finder can correct.
                  The scan reads the image; it does not verify ownership, identity
                  or authenticity — so the person reporting must review it. */}
              {photoBase64 && !isAnalyzing && (extractedNumber || extractedName) && (
                <p className="text-caption text-ink-muted leading-normal">
                  {'Please check the details above and correct anything the scan got wrong.'}
                </p>
              )}

            </section>
          )}

          {/* ---------------- STAGE 3 — WHERE DID YOU FIND IT? ---------------- */}
          {step === 2 && (
            <section aria-labelledby={STEP_HEADING_ID} className="space-y-5">
              <StepIntro
                headingRef={stepHeadingRef}
                title={'Where did you find it?'}
                description={'The county is what your report is compared against. The exact place is your own description of where the item was found.'}
              />


              {/* Location Details — LOCATION-FIRST ORDER (Phase 2).
                  The "Use my current location" action appears before the County and
                  Sub-county selectors. The shared
                  LocationFirstField renders: the action + why we ask for
                  permission + the live status, then an "OR ENTER MANUALLY"
                  divider, then the County and Sub-county selects (passed as
                  children, so their state, handlers and validation are
                  unchanged). Browser permission is requested only when the
                  Finder presses the action (onDetect = getCoordinates), never
                  on mount, and a reliable reading applies its suggested county/sub-county immediately. */}
              <div className="space-y-3">
              <LocationFirstField
                id="finder-location-first"
                actionLabel={'Use my current location'}
                explanation={'Use your device location to fill the county and sub-county automatically and help match a nearby available Return4me Agent hub. The device location is only a matching hint; it may not be where you found the item. If the item was found somewhere else, choose its area manually and clear the current GPS coordinates below.'}
                statusMessage={gpsMessage}
                loading={gpsLoading}
                detected={!(latitude === null || longitude === null)}
                onDetect={getCoordinates}
              >
                {/* PHASE 9D — REQUIRED COUNTY. Deliberately the FIRST of the two
                    manual selectors, and a select rather than free text: the
                    value is the authoritative found-side county the matcher
                    compares against the lost report's county, and it must be one
                    of the canonical 47 rather than something a person typed and
                    the server then has to interpret. Asking here is what removes
                    the old "Mombasa Road -> Mombasa County" style of guess.
                    Requirement is mirrored by the browser's `required` attribute
                    AND re-validated server-side, which is the authority. */}
                <Select
                  id="finder-county"
                  label={'County where you found it'}
                  value={foundCounty}
                  onChange={(e) => {
                    setFoundCounty(e.target.value);
                    setFoundAdministrativeUnit('');
                  }}
                  required
                  disabled={isSubmitting}
                  hint={'We use this to compare your report with items lost in the same county.'}
                >
                  <option value="">{'Select a county'}</option>
                  {COUNTY_GROUPS.map((group) => (
                    <optgroup key={group.group} label={group.group}>
                      {group.counties.map((county) => (
                        <option key={county.code} value={county.name}>
                          {county.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </Select>

                <Select
                  id="finder-administrative-unit"
                  label={'Sub-county where you found it'}
                  value={foundAdministrativeUnit}
                  onChange={(e) => setFoundAdministrativeUnit(e.target.value)}
                  required
                  disabled={isSubmitting || !foundCounty}
                  hint={'This structured selection is separate from the exact place you enter below.'}
                >
                  <option value="">{foundCounty ? ('Select a sub-county') : ('Select county first')}</option>
                  {foundAdministrativeUnits.map((unit) => (
                    <option key={unit.id} value={unit.id}>{unit.name}</option>
                  ))}
                </Select>
              </LocationFirstField>

                {/* P14A (P14-13) — FREE TEXT, with no suggestions attached. The
                    county is chosen in the required selector above; this field
                    describes the actual place (e.g. "Near Sarit Centre, Ring Road
                    Parklands"), so offering county names here was misleading. No
                    sub-county/city dataset exists and none is invented here. */}

                {/* LOCATION-FIRST (Phase 2): the "Use my current location" ACTION now
                    lives at the TOP of LocationFirstField, above the County and
                    Sub-county selectors. What remains here is only the
                    post-detection CONFIRMATION — once coordinates are captured,
                    this reassures the Finder what was saved and that it is for
                    agent matching, not the found location. The pre-detection
                    prompt/button was removed because LocationFirstField now
                    provides the single, correctly-ordered action. */}
                {latitude !== null && longitude !== null && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex gap-3 items-center">
                    <div className="bg-emerald-100 p-2 rounded-xl text-emerald-600 shrink-0">
                      <MapPin size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-bold text-emerald-900">
                        {'Agent Matching Location Captured'}
                      </h4>
                      <p className="text-caption text-emerald-700 mt-0.5">
                        {'We saved your current location to help match your report to a nearby available Return4me Agent hub. This is where you are now, not necessarily where you found the item. The county, sub-county and exact place you set are what describe where you found it. If no Agent can be matched, our team will assign one for you.'}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={getCoordinates}
                        className="text-caption font-bold text-emerald-800 hover:underline"
                      >
                        {'Update'}
                      </button>
                      <button
                        type="button"
                        onClick={useManualLocation}
                        className="text-caption font-bold text-ink-muted hover:underline"
                      >
                        {'Use manual location'}
                      </button>
                    </div>
                  </div>
                )}

                <Input
                  id="finder-location"
                  label={t.locLabel}
                  type="text"
                  value={locationDescription}
                  onChange={(e) => setLocationDescription(e.target.value)}
                  placeholder={'e.g. Near Sarit Centre, Westlands'}
                  required
                  aria-describedby="finder-location-hint"
                />
                {/* P14C-3A — the exact place is the Finder's OWN words, stored
                    verbatim in items.location_description. The hint says what to
                    type; it promises nothing about automatic identification,
                    matching, speed or payout, and it invents no vocabulary. */}
                <span id="finder-location-hint" className="text-caption text-ink-muted block leading-tight">
                  {'Enter the street, estate, building, landmark or nearby place you know.'}
                </span>
              </div>
                {gpsMessage && <p className="text-caption text-ink-muted" role="status">{gpsMessage}</p>}
                {detectedLocation && (
                  <div className="rounded-xl border border-emerald-200 bg-white p-3 text-xs text-ink space-y-2" role="status">
                    <p className="font-bold">Suggested area</p>
                    {detectedLocation.accuracyTier !== 'strong' && (
                      <p className="text-amber-700">
                        {detectedLocation.accuracyTier === 'unknown'
                          ? 'Location accuracy is not available from this device — treat this as an approximate suggestion.'
                          : 'Location accuracy is low — treat this area as an approximate suggestion.'}
                      </p>
                    )}
                    {detectedLocation.county && <p>County: <strong>{detectedLocation.county}</strong></p>}
                    {detectedLocation.subCountyId ? <p>Sub-county: <strong>{foundAdministrativeUnits.find(unit => unit.id === detectedLocation.subCountyId)?.name ?? 'Please confirm'}</strong></p> : detectedLocation.county && <p>We detected your county, but couldn't reliably determine your sub-county. Please select it manually.</p>}
                    {detectedLocation.place && <p>Detected place: {detectedLocation.place}</p>}
                    {gpsAccuracy !== null && <p>GPS accuracy: approximately {Math.round(gpsAccuracy)} metres</p>}
                    {hasGeographyConflict(foundCounty, detectedLocation.county) && (
                      <p className="text-amber-700">Your selected area (<strong>{foundCounty}</strong>) differs from the detected area (<strong>{detectedLocation.county}</strong>). Using this location will replace your selection.</p>
                    )}
                    {detectedLocation.county && <button type="button" onClick={() => setDetectedLocation(null)} className="font-bold text-ink-muted underline">Dismiss location details</button>}
                  </div>
                )}

              {/* REQUEST 12/26 — truthful statement of what the location is actually
                  used for. The browser supplies the coordinates; the backend also
                  exposes an advisory reverse-geocoding endpoint that GEO-C uses to
                  SUGGEST a nearby area. That suggestion is never authoritative — a
                  coordinate is not a boundary — so the app never claims to know the
                  neighbourhood ("You are around Westlands") and never shows the raw
                  coordinates back to the user. What it can honestly say is what the
                  server does: it attempts to match a real, active, vetted agent by
                  distance, and when no agent can be confidently matched the report is
                  still accepted for manual assignment rather than failing or
                  inventing a nearby agent. */}
              <p className="text-caption text-ink-muted leading-normal">
                {'The county you choose is what we use to compare your report with items lost in the same area. Your area description is what owners and agents search. If you also share your device location, Return4me uses the coordinates to look for a real active Agent near you; if none can be matched confidently, your report is still accepted and assigned by our team.'}
              </p>

            </section>
          )}

          {/* ---------------- STAGE 4 — HOW CAN WE REACH YOU? ---------------- */}
          {step === 3 && (
            <section aria-labelledby={STEP_HEADING_ID} className="space-y-5">
              <StepIntro
                headingRef={stepHeadingRef}
                title={'How can we reach you?'}
                description={'No account is needed. We use these two details to contact you about the item you found and send your private progress-tracking link.'}
              />

              <Input
                id="finder-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                label={'M-Pesa phone number'}
                value={finderPhone}
                onChange={(e) => setFinderPhone(e.target.value)}
                placeholder={'e.g. 0712345678'}
                required
                hint={'Required for your M-Pesa reward and payout-related contact. Never shown to the person claiming the item.'}
              />

              <Input
                id="finder-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                label={'Email address'}
                value={finderEmail}
                onChange={(e) => setFinderEmail(e.target.value)}
                placeholder={'e.g. you@example.com'}
                required
                hint={'Required for your report confirmation, progress updates and private tracking link.'}
              />
            </section>
          )}


          {/* ---------------- STAGE 5 — REVIEW AND SUBMIT ---------------- */}
          {isLastStep && (
            <section aria-labelledby={STEP_HEADING_ID} className="space-y-5">
              <StepIntro
                headingRef={stepHeadingRef}
                title={'Check your report'}
                description={'You can go back and change anything before the report is sent.'}
              />

              <ReviewGroup
                title={'What you found'}
                editLabel={'Edit'}
                onEdit={() => goToStep(0)}
              >
                <SummaryRow
                  icon={Camera}
                  label={t.capturePhoto}
                  value={photoBase64 ? 'Photograph attached' : 'No photograph yet'}
                />
                <SummaryRow
                  label={t.categoryLabel}
                  value={selectedCategoryLabel || 'Not chosen'}
                />
              </ReviewGroup>

              <ReviewGroup
                title={'Identifying details'}
                editLabel={'Edit'}
                onEdit={() => goToStep(1)}
              >
                {/* PHASE 16.1 (BATCH 1) — the finder's own name for the item,
                    shown first in this group because it is the required one. */}
                <SummaryRow label={'Item name'} value={itemName.trim() || 'Not provided'} />
                {isSensitiveCategory ? (
                  <>
                    <SummaryRow label={t.docNumberLabel} value={extractedNumber.trim() || 'Not provided'} />
                    <SummaryRow label={t.docNameLabel} value={extractedName.trim() || 'Not provided'} />
                  </>
                ) : (
                  <>
                    <SummaryRow label={'Item title'} value={extractedName.trim() || 'Not provided'} />
                    <SummaryRow label={'Description'} value={description.trim() || 'Not provided'} />
                  </>
                )}
              </ReviewGroup>

              <ReviewGroup
                title={'Where you found it'}
                editLabel={'Edit'}
                onEdit={() => goToStep(2)}
              >
                <SummaryRow
                  icon={MapPin}
                  label={'Place'}
                  value={[locationDescription.trim(), foundAdministrativeUnitName, foundCounty].filter(Boolean).join(', ')}
                />
                <SummaryRow
                  label={'Coordinates shared'}
                  value={latitude === null || longitude === null ? 'No' : 'Yes'}
                />
              </ReviewGroup>


              <ReviewGroup
                title={'How we reach you'}
                editLabel={'Edit'}
                onEdit={() => goToStep(3)}
              >
                <SummaryRow label={t.phonePayout} value={finderPhone.trim() || 'Not provided'} />
                <SummaryRow label={'Email'} value={finderEmail.trim() || 'Not provided'} />
              </ReviewGroup>

              {/* Truthful recap only: it repeats what the backend actually does
                  and promises no outcome the code cannot keep. */}
              <div className="rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)] p-4 sm:p-5 space-y-2">
                <h4 className="text-body-large font-semibold text-[var(--appearance-text-primary)]">
                  {'What happens next'}
                </h4>
                <ul className="space-y-1.5 text-small text-[var(--appearance-text-muted)] leading-relaxed">
                  <li>
                    {'Your report is saved with a drop-off code, and you will need that code when you hand the item to the Return4me agent.'}
                  </li>
                  <li>
                    {'If you shared your location, the coordinates are used to look for a real active Return4me Agent near you. If no Agent can be matched, our team will assign one for you.'}
                  </li>
                  <li>
                    {'Your phone number is used for your M-Pesa payout and is never shown to claimants.'}
                  </li>
                </ul>
              </div>
            </section>
          )}


          {/* ---------------- NAVIGATION ---------------- */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-[var(--appearance-border)] pt-5">
            {step > 0 ? (
              <Button type="button" variant="ghost" size="md" onClick={goBack} disabled={isSubmitting}>
                {'Back'}
              </Button>
            ) : (
              <span aria-hidden="true" />
            )}

            {isLastStep ? (
              <span aria-hidden="true" />
            ) : (
              <Button
                type="button"
                variant="primary"
                size="lg"
                onClick={goNext}
                disabled={isSubmitting}
                className="w-full sm:w-auto"
              >
                {'Continue'}
              </Button>
            )}
          </div>

          {/* The submit action is the workflow's ONLY submit control, so it is
              rendered on the review stage only. */}
          {isLastStep && (
            <>


              {/* Announces the in-flight submission; the visible label already
                  changes, but a focused button's name change is not reliably
                  announced (Phase 8.5). */}
              <p className="sr-only" role="status" aria-live="polite">
                {isSubmitting ? ('Submitting your report…') : ''}
              </p>

              <button
                type="submit"
                aria-busy={isSubmitting || undefined}
                disabled={isSubmitting || !photoBase64}
                className="w-full bg-accent-strong hover:bg-accent-strong-hover text-white py-3.5 rounded-2xl font-bold transition flex items-center justify-center space-x-2 shadow-lg shadow-orange-500/10 disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="animate-spin" size={18} />
                    <span>{'Processing your submission…'}</span>
                  </>
                ) : (
                  <>
                    <span>{t.submitReport}</span>
                    <ArrowRight size={18} />
                  </>
                )}
              </button>

              {/* Disabled state previously gave no explanation — a filled-out form
                  with a grayed-out button and no photo yet looked broken. */}
              {!isSubmitting && !photoBase64 && (
                <p className="text-center text-xs text-ink-muted -mt-2">
                  {'Add a photo of the item above before you can submit.'}
                </p>
              )}
            </>
          )}

        </form>
      )}
    </div>
  );
}

/**
 * The single question a stage asks, plus its one-line explanation. The heading
 * is the focus target for a stage change, so it must exist once per render and
 * be reachable by script (tabIndex -1) while staying out of the tab order. The
 * global :focus-visible rule in src/index.css supplies the only focus
 * indicator; nothing is suppressed here.
 */
function StepIntro({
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
      <h3
        id={STEP_HEADING_ID}
        ref={headingRef}
        tabIndex={-1}
        className="text-heading font-extrabold tracking-tight text-[var(--appearance-text-primary)]"
      >
        {title}
      </h3>
      <p className="mt-1.5 text-body-large text-[var(--appearance-text-muted)] leading-relaxed">{description}</p>
    </div>
  );
}

/**
 * One review group: a named part of the journey, the values recorded for it, and
 * a single edit affordance that returns to the stage those values came from. The
 * edit control is a plain button (never a submit), so the workflow still has
 * exactly one submit action.
 */
function ReviewGroup({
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
    <section className="overflow-hidden rounded-panel border border-[var(--appearance-border)] bg-[var(--appearance-surface)]">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)] px-4 py-2.5">
        <h4 className="text-body-large font-semibold text-[var(--appearance-text-primary)]">{title}</h4>
        <Button
          type="button"
          variant="ghost"
          size="md"
          onClick={onEdit}
          /* The visible label repeats per group, so the accessible name says
             WHICH group this edit returns to. WCAG 2.5.3 still holds: the
             visible label is the first word of the accessible name. */
          aria-label={editLabel + ': ' + title}
          className="shrink-0"
        >
          {editLabel}
        </Button>
      </div>
      <dl className="divide-y divide-[var(--appearance-border)]">{children}</dl>
    </section>
  );
}

function SummaryRow({ icon: Icon, label, value }: { icon?: LucideIcon; label: string; value: string }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-3 px-4 py-3">
      {Icon ? (
        <Icon size={ICON_SIZE.metadata} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--appearance-text-muted)]" />
      ) : null}
      <dt className="w-40 shrink-0 text-caption font-bold text-[var(--appearance-text-muted)]">{label}</dt>
      <dd className="min-w-0 flex-1 text-body text-[var(--appearance-text-primary)] leading-relaxed break-words whitespace-pre-wrap">
        {value}
      </dd>
    </div>
  );
}

