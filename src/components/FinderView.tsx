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
import { getFoundReportCategoryTile, getFoundReportTypeTile } from '../config/foundReportPresentation';
import { detectBrowserLocation, hasGeographyConflict, type DetectedLocation } from '../services/browserLocation';
// Mandatory automatic image analysis reuses the one OCR capability already
// shipped for this app, including its real file-signature validation.
import { detectSupportedImageMimeType, normalizeSupportedImageDataUrl } from '../utils/imageMimeType';
import { createSensitiveBlurredPreviewDataUrl } from '../utils/sensitiveBlurredPreview';
// GROUP C v2 — the stage markup is the ReportFound artboard's own (`.fld`,
// `.lbl`, `.in`, `.help`, `.drop`, `.rvedit`), so the Tailwind-shaped Input /
// Select / LocationFirstField primitives are no longer used here. Every one of
// those classes already exists in src/styles/r4m-ui/base.css and the page's own
// stylesheet, and nothing about the fields, their handlers or their validation
// moved with the markup.
import { AlertCircle, RefreshCw, Shield } from 'lucide-react';
import { Button, ICON_SIZE, Stepper } from './ui';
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
// The rail's last label is the drawing's own: ReportFound step 1 draws
// `Review &amp; submit` — lower-case "submit" — and the rail is compared as text, so
// the label follows the drawing rather than the title case the app used before.
const FINDER_STEPS: { en: string }[] = [
  { en: 'What' },
  { en: 'Identify' },
  { en: 'Where' },
  { en: 'Contact' },
  { en: 'Review & submit' },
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
  // True once a "Continue" was refused, so the failing stage can show its
  // message at the field that caused it instead of only in the banner.
  const [showFieldErrors, setShowFieldErrors] = useState(false);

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
  const [sensitivePreviewBase64, setSensitivePreviewBase64] = useState<string | null>(null);
  const [sensitivePreviewError, setSensitivePreviewError] = useState('');
  const sensitivePreviewRequestRef = useRef(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStatus, setAnalysisStatus] = useState<string>('');

  // Form Fields
  const [categoryId, setCategoryId] = useState('');
  const [categoryManuallySet, setCategoryManuallySet] = useState(false);
  const [suggestedCategoryId, setSuggestedCategoryId] = useState('');
  const [categorySuggestionStatus, setCategorySuggestionStatus] = useState('');
  const [documentDetailsReviewed, setDocumentDetailsReviewed] = useState(false);
  const [extractedNumber, setExtractedNumber] = useState('');
  const [extractedName, setExtractedName] = useState('');
  const [extractedDocumentType, setExtractedDocumentType] = useState('');
  const [itemBrand, setItemBrand] = useState('');
  const [itemModel, setItemModel] = useState('');
  const [itemColour, setItemColour] = useState('');
  const [documentInstitution, setDocumentInstitution] = useState('');
  const [documentQualification, setDocumentQualification] = useState('');
  const [documentIssueYear, setDocumentIssueYear] = useState('');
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
  const [description, setDescription] = useState('');
  const [proposedCategoryName, setProposedCategoryName] = useState('');
  const [locationDescription, setLocationDescription] = useState('');
  const [foundDate, setFoundDate] = useState('');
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
    const previewToken = ++sensitivePreviewRequestRef.current;
    setSensitivePreviewBase64(null);
    setSensitivePreviewError('');
    void createSensitiveBlurredPreviewDataUrl(dataUrl).then((previewDataUrl) => {
      if (sensitivePreviewRequestRef.current === previewToken) setSensitivePreviewBase64(previewDataUrl);
    }).catch(() => {
      if (sensitivePreviewRequestRef.current === previewToken) setSensitivePreviewError('A protected photo preview could not be prepared. Please retake or upload the photo again.');
    });
    setExtractedNumber('');
    setExtractedName('');
    setExtractedDocumentType('');
    setDocumentDetailsReviewed(false);
    categoryRequestRef.current += 1;
    setSuggestedCategoryId('');
    setCategorySuggestionStatus('');
    setItemBrand('');
    setItemModel('');
    setItemColour('');
    setDocumentInstitution('');
    setDocumentQualification('');
    setDocumentIssueYear('');
    setIsAnalyzing(false);
    setAnalysisStatus('');
    setErrorMsg('');
    setAnalysisStage('idle');
    setAnalysisError(null);
    // A fresh image deserves a fresh analysis: only a category the Finder
    // explicitly chose survives a re-capture / re-upload.
    if (!categoryManuallySet) {
      setCategoryId('');
      setCategoryManuallySet(false);
    }
    // Every photo receives an allow-listed category suggestion. Document OCR
    // remains a separate request and runs only for a selected or suggested
    // sensitive-document category.
    const categoryToken = ++categoryRequestRef.current;
    void suggestPhotoCategory(dataUrl, categoryToken);
    if (shouldRunDocumentOcr()) analyzeImage(dataUrl);
    else {
      setAnalysisStage('empty');
      setAnalysisStatus('Photo received. You can continue while we identify the item type.');
    }
  };

// Cancel any pending OCR request and reset the photo preview and extracted data.
  const cancelPendingOcr = () => {
    sensitivePreviewRequestRef.current += 1;
    setSensitivePreviewBase64(null);
    setSensitivePreviewError('');
    ocrRequestRef.current += 1; // increment cancel token to invalidate in-flight responses
    categoryRequestRef.current += 1;
    ocrAbortRef.current?.abort();
    ocrAbortRef.current = null;
    setPhotoBase64(null);
    setExtractedNumber('');
    setExtractedName('');
    setExtractedDocumentType('');
    setDocumentDetailsReviewed(false);
    setSuggestedCategoryId('');
    setCategorySuggestionStatus('');
    setItemBrand('');
    setItemModel('');
    setItemColour('');
    setDocumentInstitution('');
    setDocumentQualification('');
    setDocumentIssueYear('');
    setIsAnalyzing(false);
    setAnalysisStatus('');
    setErrorMsg('');
    setAnalysisStage('idle');
    setAnalysisError(null);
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
  const ocrAbortRef = useRef<AbortController | null>(null);
  const isMountedRef = useRef(true);
  const categoryManuallySetRef = useRef(false);
  const categoryRequestRef = useRef(0);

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
    // The CONFIRMED type is what the select shows and what the card names: the
    // Finder's own choice once they have made one, otherwise the type the photo
    // suggested. Reading only `categoryId` here meant a suggested non-document
    // item still failed closed to sensitive, so the accepted photograph was
    // replaced by the lock panel and the drawing's accepted state could never
    // render.
    const effectiveCategoryId = categoryManuallySet ? categoryId : suggestedCategoryId;
    const selectedCat = categories.find((c: any) => c.id === effectiveCategoryId);
    return selectedCat ? (selectedCat.is_sensitive_document !== false) : true;
  };

  // OCR is opt-in by classification: unclassified photos are never sent to an
  // external document-reading provider. The Finder can still report manually.
  // Same confirmed type as above: a suggested non-document item is already
  // classified and is not document-scanned.
  const shouldRunDocumentOcr = (): boolean => {
    const effectiveCategoryId = categoryManuallySet ? categoryId : suggestedCategoryId;
    const selectedCat = categories.find((c: any) => c.id === effectiveCategoryId);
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

    if (file.size <= 0 || file.size > MAX_FOUND_ITEM_PHOTO_BYTES) {
      setErrorMsg('The photo must be smaller than 12 MB. Please choose a smaller image.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setErrorMsg('We could not read that photo. Please choose another image or use the camera.');
        return;
      }
      const normalizedPhoto = normalizeSupportedImageDataUrl(reader.result);
      if (!normalizedPhoto) {
        setErrorMsg('This photo format is not supported. Please use a JPEG, PNG or WEBP image, or take a photo with the camera.');
        return;
      }
      handleImageSelected(normalizedPhoto);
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

  const applyAnalysisResult = (data: any, token: number) => {
    if (!isMountedRef.current || ocrRequestRef.current !== token) return;
    const resolved = resolveOcrCategory(data.documentType, data.confidence);
    // OCR output never assigns a category. The Agent makes the final decision.
    setExtractedNumber(typeof data.documentNumber === 'string' ? data.documentNumber : (data.documentNumber || ''));
    setExtractedName(typeof data.fullName === 'string' ? data.fullName : (data.fullName || ''));
    setExtractedDocumentType(typeof data.documentType === 'string' ? data.documentType.slice(0, 100) : '');
    setDocumentDetailsReviewed(false);
    const hasUseful = !!(resolved.applyId || resolved.suggestion || data.documentType || data.documentNumber || data.fullName);
    setAnalysisStage(hasUseful ? 'success' : 'empty');
    if (!hasUseful) {
      setAnalysisStatus("We couldn't read anything useful from this image. Please enter the details manually.");
    } else {
      setAnalysisStatus('');
    }
  };

  const analyzeImage = async (base64Data: string, explicitlySelected = false) => {
    if (!explicitlySelected && !shouldRunDocumentOcr()) return;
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

  // Category suggestions are constrained to active server-side categories.
  // Failure is non-blocking and never changes the Finder's own item description.
  const suggestPhotoCategory = async (base64Data: string, token: number) => {
    setCategorySuggestionStatus('Checking the item type…');
    try {
      const response = await fetch('/api/items/suggest-category', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ photoBase64: base64Data }),
      });
      if (!response.ok) throw new Error('Category suggestion unavailable');
      const result = await response.json();
      if (!isMountedRef.current || token !== categoryRequestRef.current) return;
      if (result?.available && typeof result.categoryId === 'string') {
        const match = categories.find((category: any) => category.id === result.categoryId);
        if (match) {
          setSuggestedCategoryId(match.id);
          setCategorySuggestionStatus(`Possible item type: ${match.name_en}. Please confirm or change it.`);
          if (match.is_sensitive_document !== false && !categoryId && !categoryManuallySetRef.current) await analyzeImage(base64Data, true);
          return;
        }
      }
      setCategorySuggestionStatus('We could not identify the item type. You can choose it below.');
    } catch {
      if (isMountedRef.current && token === categoryRequestRef.current) setCategorySuggestionStatus('Item identification is unavailable. You can choose the item type below.');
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
      if (!sensitivePreviewBase64) {
        return sensitivePreviewError || 'Please wait while we prepare the protected photo preview.';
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
      if (!isSensitive && !description.trim()) {
        return 'Please provide a description for this item.';
      }
      if (isSensitive && (extractedDocumentType || extractedName || extractedNumber) && !documentDetailsReviewed) {
        return 'Please confirm or correct the document details before continuing.';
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
      if (!locationDescription.trim()) {
        return 'Please enter the exact place where you found the item.';
      }
      if (!foundDate) {
        return 'Please enter the date you found the item.';
      }
      const todayInKenya = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi' }).format(new Date());
      if (foundDate > todayInKenya) {
        return 'The date found cannot be in the future.';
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
      setShowFieldErrors(true);
      setErrorMsg(message);
      return;
    }
    setShowFieldErrors(false);
    setErrorMsg('');
    setStep((s) => Math.min(s + 1, totalSteps - 1));
  };

  const goBack = () => {
    setShowFieldErrors(false);
    setErrorMsg('');
    setStep((s) => Math.max(s - 1, 0));
  };

  /** Presentation-only shortcut used by the review stage's edit affordances. */
  const goToStep = (target: number) => {
    setShowFieldErrors(false);
    setErrorMsg('');
    setStep(Math.max(0, Math.min(target, totalSteps - 1)));
  };

  /**
   * Choosing an item type by hand: records the choice, clears the "reviewed"
   * flag the document fields set, and — for a sensitive document — asks for the
   * document read, exactly as the single-screen form always did.
   */
  const selectCategory = (nextId: string) => {
    setCategoryId(nextId);
    setCategoryManuallySet(true);
    setDocumentDetailsReviewed(false);
    if (nextId && categories.find((category: any) => category.id === nextId)?.is_sensitive_document !== false && photoBase64) {
      void analyzeImage(photoBase64, true);
    } else {
      ocrRequestRef.current += 1;
      ocrAbortRef.current?.abort();
      setIsAnalyzing(false);
      setAnalysisStage('idle');
      setAnalysisError(null);
      setExtractedName('');
      setExtractedNumber('');
    }
  };

  /** Remove the attached photo and everything that was read from it. */
  const removePhoto = () => {
    cancelPendingOcr();
    setPhotoBase64(null);
    setExtractedNumber('');
    setExtractedName('');
  };

  /** Start a fresh report after a successful submission. */
  const resetReport = () => {
    setDropoffResult(null);
    setShowFieldErrors(false);
    setStep(0);
    setPhotoBase64(null);
    setCategoryId('');
    setCategoryManuallySet(false);
    setExtractedNumber('');
    setExtractedName('');
    setExtractedDocumentType('');
    setDocumentDetailsReviewed(false);
    setItemBrand('');
    setItemModel('');
    setItemColour('');
    setItemName('');
    setDescription('');
    setProposedCategoryName('');
    setFoundCounty('');
    setFoundAdministrativeUnit('');
    setLocationDescription('');
    setFoundDate('');
    setFinderPhone('');
    setFinderEmail('');
    setAnalysisStage('idle');
    setAnalysisStatus('');
    setAnalysisError(null);
    setIsAnalyzing(false);
  };

  // Review-stage values, read from the live category list and the canonical
  // county datasets exactly as the fields themselves read them.
  const foundAdministrativeUnitName = foundAdministrativeUnits.find((unit) => unit.id === foundAdministrativeUnit)?.name ?? '';
  const stepperSteps = FINDER_STEPS.map((s) => ({ label: s.en }));
  const currentStepLabel = stepperSteps[Math.max(0, Math.min(step, stepperSteps.length - 1))].label;

  // -------------------------------------------------------------------------
  // GROUP C v2 — the drawn stage's derived values
  // -------------------------------------------------------------------------
  // A field-level error is only ever RENDERED after an attempt to move on has
  // failed (`showFieldErrors`), so a stage the Finder has not answered yet is
  // never painted red. The messages are the words this journey already used.
  const confirmedCategory = categories.find((c: any) => c.id === (categoryManuallySet ? categoryId : suggestedCategoryId));
  const isSensitiveCategory = confirmedCategory ? confirmedCategory.is_sensitive_document !== false : true;
  const todayInKenya = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi' }).format(new Date());
  // The 24px heading prints the SHORT word (the drawing's one line), and the
  // 13.5px note beneath it carries the full taxonomy name — see
  // config/foundReportPresentation.ts for why the two are split.
  const confirmedTypeName = confirmedCategory?.name_en || 'Item type not chosen yet';
  const confirmedTypeHeading = confirmedCategory
    ? getFoundReportCategoryTile(confirmedCategory.id, confirmedCategory.name_en).label
    : 'Item type not chosen yet';
  const confirmedTypeNote = confirmedCategory
    ? `${confirmedTypeName}. An agent checks this at drop-off.`
    : 'Pick the closest type. An agent checks it at drop-off.';
  const reviewTypeLabel = confirmedCategory
    ? getFoundReportTypeTile(confirmedCategory.id, confirmedCategory.name_en, isSensitiveCategory)
    : 'Not chosen';
  const phoneIsValid = /^\+?254(?:7|1)\d{8}$/.test(finderPhone.replace(/[\s-]/g, '').replace(/^0/, '+254').replace(/^254/, '+254'));
  const emailIsValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(finderEmail.trim());

  const fieldError = (message: string | undefined) => (showFieldErrors ? message : undefined);
  const itemNameError = fieldError(itemName.trim() ? undefined : 'Please enter the item name.');
  const descriptionError = fieldError(isSensitiveCategory || description ? undefined : 'Please provide a description for this item.');
  const countyError = fieldError(foundCounty ? undefined : 'Please choose the county where you found the item.');
  const subCountyError = fieldError(foundAdministrativeUnit ? undefined : 'Please choose the sub-county where you found the item.');
  const exactPlaceError = fieldError(locationDescription ? undefined : 'Please enter the exact place where you found the item.');
  const foundDateError = fieldError(
    !foundDate
      ? 'Please enter the date you found the item.'
      : foundDate > todayInKenya
        ? 'The date found cannot be in the future.'
        : undefined,
  );
  const phoneError = fieldError(!finderPhone.trim()
    ? 'Please enter the phone number for your M-Pesa payout.'
    : phoneIsValid ? undefined : 'Please enter a valid Kenyan mobile number.');
  const emailError = fieldError(!finderEmail.trim()
    ? 'Please enter your email address so we can send progress updates.'
    : emailIsValid ? undefined : 'Please enter a valid email address.');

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
        setShowFieldErrors(true);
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
          // PHASE 16.1 (BATCH 1) — the finder's own name for the item, trimmed.
          // The server re-validates it (1..200 characters) and an empty value is
          // refused, so this client-side trim is convenience, never authority.
          itemName: itemName.trim(),
          reportedDocumentType: documentDetailsReviewed ? extractedDocumentType.trim() || undefined : undefined,
          finderSelectedCategoryId: categoryManuallySet ? categoryId || undefined : undefined,
          documentDetailsReviewed,
          confirmedDocumentNumber: documentDetailsReviewed ? extractedNumber.trim() || undefined : undefined,
          photoBase64,
          sensitivePreviewBase64,
          foundDate,
          locationDescription: locationDescription.trim(),
          foundCounty,
          administrativeUnitId: foundAdministrativeUnit,
          latitude,
          longitude,
          finderPhone,
          finderEmail: finderEmail.trim().toLowerCase(),
          description: description.trim() || undefined,
          itemAttributes: {
            brand: itemBrand.trim() || undefined, model: itemModel.trim() || undefined,
            colour: itemColour.trim() || undefined,
            institution: documentInstitution.trim() || undefined, qualification: documentQualification.trim() || undefined,
            issueYear: documentIssueYear.trim() || undefined,
          },
          proposedCategoryName: proposedCategoryName.trim() || undefined,
        }),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok || !data) {
        const apiMessage = typeof data?.error === 'string' ? data.error.trim() : '';
        setErrorMsg(apiMessage || submitErrorMessage);
        return;
      }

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
    <div className="r4m-finder-layout">
      {/* Title */}
      <div className="r4m-finder-heading">
        <p className="r4m-finder-eyebrow">{'I found something'}</p>
        <h1>{t.finderTitle}</h1>
        <p>{t.finderSubtitle}</p>
      </div>

      {/* Validation and submission failures are announced assertively, and the
          form points at this id via aria-describedby (Phase 8.5). */}
      {errorMsg && (
        <div id="finder-error" ref={errorBannerRef} role="alert" className="r4m-finder-error">
          <AlertCircle size={18} className="shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {dropoffResult ? (
        <FinderSuccess result={dropoffResult} onReset={resetReport} />
      ) : (
        /* Form View */
        <form
          onSubmit={submitFoundReport}
          aria-describedby={errorMsg ? 'finder-error' : undefined}
          className="r4m-finder-form"
        >
          <Stepper
            steps={stepperSteps}
            currentStep={step}
            label={'Report a found item progress'}
            className="r4m-artboard-stepper"
          />

          {/* One polite announcement per stage change, for screen readers that do
              not track the rail's aria-current. */}
          <p className="sr-only" role="status" aria-live="polite">
            {'Step'} {step + 1} {'of'} {FINDER_STEPS.length}: {currentStepLabel}
          </p>

          {/* ---------------- STAGE 1 — WHAT DID YOU FIND? ---------------- */}
          {step === 0 && (
            <section aria-labelledby={STEP_HEADING_ID} className="rv" style={STACK_22}>
              <StepHeading
                headingRef={stepHeadingRef}
                title={'What did you find?'}
                description={"Take or upload a clear photo. You don't need to know the category; our system suggests an item type and an agent verifies it."}
              />

              {useCamera ? (
                <FoundItemCamera open={useCamera} onCapture={handleImageSelected} onClose={stopCamera} previewLabel={t.takeSnap} ariaLabel={t.takeSnap} />
              ) : photoBase64 ? (
                <div style={{ display: 'flex', gap: '18px', flexWrap: 'wrap', alignItems: 'stretch' }}>
                  <div className="ph r4m-finder-photo-tile">
                    {isAnalyzing && <div className="scan" aria-hidden="true" />}
                    {isSelectedCategorySensitive() ? (
                      /* A document photo is never shown, not even here: the tile
                         is the drawn lock panel and the values below are read
                         from the scan. */
                      <span className="r4m-finder-photo-lock" aria-hidden="true">
                        <Shield size={34} />
                      </span>
                    ) : (
                      <img src={photoBase64} alt={`Photo of the ${confirmedCategory?.name_en || 'found item'} you are reporting`} />
                    )}
                  </div>
                  <div className="rv" style={PHOTO_CARD}>
                    {/* The drawn header line — `Type confirmed` on the left — with
                        the live's own "Remove photo" action on the right. The
                        drawing's card ends with exactly two buttons (Confirmed /
                        Retake photo); as a third control "Remove photo" wrapped
                        onto a 26px row of its own at 390px and pushed the state
                        past its artboard. Same control, same handler, on the card
                        that holds the photograph's verdict, off the drawn row. */}
                    <div className="eyebrow" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <span>{'Type confirmed'}</span>
                      <button
                        type="button"
                        onClick={removePhoto}
                        style={{
                          border: 0,
                          background: 'none',
                          padding: 0,
                          font: 'inherit',
                          fontSize: '12px',
                          letterSpacing: 0,
                          textTransform: 'none',
                          color: '#56655C',
                          textDecoration: 'underline',
                          cursor: 'pointer',
                        }}
                      >
                        {'Remove photo'}
                      </button>
                    </div>
                    <div className="d" style={{ fontSize: '24px', fontWeight: 700 }}>{confirmedTypeHeading}</div>
                    <div className="help" style={{ fontSize: '13.5px' }}>{confirmedTypeNote}</div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: 'auto' }}>
                      <button type="button" className="btn btn-p" style={{ minHeight: '44px' }} onClick={goNext}>{'Confirmed'}</button>
                      <button type="button" className="btn btn-g" style={{ minHeight: '44px' }} onClick={startCamera}>{'Retake photo'}</button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="drop">
                  <span className="r4m-finder-drop-icon" aria-hidden="true">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                      <circle cx="12" cy="13" r="3.5" />
                    </svg>
                  </span>
                  <div style={{ fontWeight: 800, fontSize: '16px' }}>
                    {'Take a photo or upload a file '}
                    <span style={{ color: '#B65410' }} aria-hidden="true">*</span>
                  </div>
                  <div className="help">{'A clear photo helps match your report with lost items owned by others.'}</div>
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '6px' }}>
                    <button type="button" className="btn btn-p" onClick={startCamera}>{t.takeSnap}</button>
                    <label className="btn btn-g" style={{ cursor: 'pointer' }}>
                      {'Upload image file'}
                      <input type="file" accept={IMAGE_ACCEPT} onChange={handleFileUpload} className="sr-only" aria-label={'Upload image file'} />
                    </label>
                  </div>
                </div>
              )}
              <canvas ref={canvasRef} className="hidden" />
              {sensitivePreviewError && <p role="alert" className="help" style={{ color: '#B42318' }}>{sensitivePreviewError}</p>}

              {/* The drawing's item-type card: the eyebrow, the label, the select,
                  the one help line, then the optional category suggestion. It sits
                  INSIDE this stage's `.rv` column, because the artboard draws it as
                  the second child of that column: the column's 22px gap is what
                  separates it from the photograph block. Rendered as a sibling of
                  the section instead it collapsed to the wrap's block flow and sat
                  22px too high, which is why "Item type" and everything under it
                  measured -14px (=-22 + the header's +8) at 1440. */}
              <div style={ITEM_TYPE_CARD}>
                <div className="fld">
                  <span className="eyebrow" style={{ color: '#56655C' }}>{'Item type'}</span>
                  <label className="lbl" htmlFor="finder-category-choice">{'Choose or correct the item type'}</label>
                  <select
                    id="finder-category-choice"
                    className="in"
                    value={categoryManuallySet ? categoryId : suggestedCategoryId}
                    onChange={(event) => selectCategory(event.target.value)}
                    disabled={isSubmitting || categoriesLoading}
                  >
                    <option value="">{'Select item type'}</option>
                    {categories.map((category: any) => <option key={category.id} value={category.id}>{category.name_en}</option>)}
                  </select>
                  <span className="help">
                    {"The suggested type isn't final. You can change it at any time. Recovery fees are configured by Return4me and aren't shown during finder reporting."}
                  </span>
                  {categorySuggestionStatus ? (
                    /* The suggestion notice is ANNOUNCED, not painted: the drawn
                       card above already names the confirmed type and the select
                       already shows it, while the 12.5px line cost this state
                       56px at 390px that the artboard does not have. The notices
                       the Finder has to SEE — nothing identified, identification
                       unavailable — still print at full size. */
                    <span
                      className={categorySuggestionStatus.startsWith('Possible item type:') ? 'help sr-only' : 'help'}
                      role="status"
                      aria-live="polite"
                    >{categorySuggestionStatus}</span>
                  ) : null}
                </div>
                <div className="fld">
                  <label className="lbl" htmlFor="finder-category-proposal">{'Category not listed? Suggest one (optional)'}</label>
                  <input
                    id="finder-category-proposal"
                    className="in"
                    type="text"
                    value={proposedCategoryName}
                    onChange={(event) => setProposedCategoryName(event.target.value.slice(0, 100))}
                    maxLength={100}
                    placeholder={'e.g. musical instrument, umbrella, bicycle'}
                    disabled={isSubmitting}
                  />
                  <span className="help">
                    {"Your suggestion goes to Return4me review. It doesn't create a category or set a price, and you can submit without it."}
                  </span>
                </div>
              </div>
            </section>
          )}

          {step === 0 && !isAnalyzing && photoBase64 && analysisStage === 'failed' && (
            <div className="r4m-finder-note" role="status" aria-live="polite">
              <p style={{ fontWeight: 700 }}>{'We could not read the photo automatically.'}</p>
              <p className="help">{analysisError || 'Please enter the details manually. Your photo is still attached.'}</p>
              <Button type="button" variant="secondary" size="md" onClick={retryAnalysis}>
                <RefreshCw size={ICON_SIZE.ui} aria-hidden="true" />
                <span>{'Try reading again'}</span>
              </Button>
            </div>
          )}

          {/* ---------------- STAGE 2 — IDENTIFY IT ---------------- */}
          {step === 1 && (
            <section aria-labelledby={STEP_HEADING_ID} className="rv" style={STACK_20}>
              <StepHeading
                headingRef={stepHeadingRef}
                title={'Help us identify it'}
                description={'Describe what people can see. For documents, the full name and number stay private.'}
              />

              <FinderField
                id="i1"
                label={'Item name'}
                required
                help={'What you would call it.'}
                error={itemNameError}
              >
                <input
                  id="i1"
                  className="in"
                  type="text"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder={'e.g. Paper punch'}
                  maxLength={200}
                  disabled={isSubmitting}
                  aria-invalid={itemNameError ? true : undefined}
                  aria-describedby={describedBy('i1', Boolean(itemNameError), true)}
                />
              </FinderField>

              <FinderField id="i4" label={'Item description (optional)'} error={descriptionError}>
                <textarea
                  id="i4"
                  className="in"
                  rows={3}
                  style={{ padding: '12px 14px', minHeight: '90px', resize: 'vertical' }}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={'Condition, what was with it…'}
                  maxLength={2000}
                  disabled={isSubmitting}
                  aria-invalid={descriptionError ? true : undefined}
                  aria-describedby={descriptionError ? 'i4-error' : undefined}
                />
              </FinderField>

              {/* The drawn details card. Its title and its fields are the
                  category's own variant: a sensitive document asks for the
                  printed name and the reference number, anything else asks for
                  brand, model and colour. The variant is chosen from the live
                  category record's `is_sensitive_document` flag, never from the
                  category's name. */}
              <div style={DETAILS_CARD}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <div className="eyebrow" style={{ color: '#56655C' }}>
                    {isSensitiveCategory ? 'Document details' : 'Item details'}
                  </div>
                  {/* The drawing's pill, made operable: it is how the Finder
                      says the scanned values are right, which is the same
                      `documentDetailsReviewed` gate the journey already
                      enforced — no rule is added or removed. */}
                  <button
                    type="button"
                    aria-pressed={documentDetailsReviewed}
                    onClick={() => setDocumentDetailsReviewed((reviewed) => !reviewed)}
                    className="pill"
                    style={{ fontSize: '12px', fontWeight: 700, color: '#0B3B26', background: '#E3EFE6', padding: '5px 10px', borderRadius: '999px', border: 0, cursor: 'pointer' }}
                  >
                    {'Read from your photo. Check it.'}
                  </button>
                </div>
                {isSensitiveCategory ? (
                  <>
                    <div style={GRID_AUTO_240}>
                      <FinderField id="x1" label={'Document type'}>
                        <input
                          id="x1"
                          className="in"
                          type="text"
                          value={extractedDocumentType}
                          onChange={(event) => { setExtractedDocumentType(event.target.value.slice(0, 100)); setDocumentDetailsReviewed(false); }}
                          maxLength={100}
                        />
                      </FinderField>
                      <FinderField id="x2" label={'Name on document'} help={'Shown publicly only in masked form, like J•••• W•••• K••••.'}>
                        <input
                          id="x2"
                          className="in"
                          type="text"
                          value={extractedName}
                          onChange={(event) => { setExtractedName(event.target.value.slice(0, 200)); setDocumentDetailsReviewed(false); }}
                          maxLength={200}
                          aria-describedby="x2-hint"
                        />
                      </FinderField>
                      <FinderField id="x3" label={'Document or reference number'} help={'Shown publicly only as the last digits, like ••17.'}>
                        <input
                          id="x3"
                          className="in m"
                          type="text"
                          value={extractedNumber}
                          onChange={(event) => { setExtractedNumber(event.target.value.slice(0, 120)); setDocumentDetailsReviewed(false); }}
                          maxLength={120}
                          aria-describedby="x3-hint"
                        />
                      </FinderField>
                    </div>
                    {/* The academic-document extras in their OWN drawn row:
                        ReportFound--step-2-document.tsx paints "Document type /
                        Name on document / Document or reference number" as one
                        grid, then "Institution / Qualification / Year of issue"
                        as a second grid separated by the card's own 14px gap.
                        institution, qualification and issueYear are part of the
                        shipped attribute allow-list
                        (services/foundItemAttributes.ts), they are already sent
                        in the payload below, and they are shown to the holding
                        agent and to administrators. Same `.fld`/`.lbl`/`.in`
                        classes, no new CSS, and optional exactly as the server
                        treats them. */}
                    <div style={GRID_AUTO_240}>
                      <FinderField id="x7" label={'Institution (academic documents)'} help={'Only for a certificate or transcript. Shown to the holding agent and reviewers.'}>
                        <input
                          id="x7"
                          className="in"
                          type="text"
                          value={documentInstitution}
                          onChange={(event) => setDocumentInstitution(event.target.value.slice(0, 160))}
                          maxLength={160}
                          disabled={isSubmitting}
                          aria-describedby="x7-hint"
                        />
                      </FinderField>
                      <FinderField id="x8" label={'Qualification'}>
                        <input
                          id="x8"
                          className="in"
                          type="text"
                          value={documentQualification}
                          onChange={(event) => setDocumentQualification(event.target.value.slice(0, 160))}
                          maxLength={160}
                          disabled={isSubmitting}
                        />
                      </FinderField>
                      <FinderField id="x9" label={'Year of issue'}>
                        <input
                          id="x9"
                          className="in"
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          value={documentIssueYear}
                          onChange={(event) => setDocumentIssueYear(event.target.value.slice(0, 4))}
                          maxLength={4}
                          disabled={isSubmitting}
                          placeholder={'e.g. 2025'}
                        />
                      </FinderField>
                    </div>
                    </>
                  ) : (
                    <div style={GRID_AUTO_240}>
                      <FinderField id="x4" label={'Brand or manufacturer'}>
                        <input id="x4" className="in" type="text" value={itemBrand} onChange={(event) => setItemBrand(event.target.value.slice(0, 100))} maxLength={100} />
                      </FinderField>
                      <FinderField id="x5" label={'Model'}>
                        <input id="x5" className="in" type="text" value={itemModel} onChange={(event) => setItemModel(event.target.value.slice(0, 120))} maxLength={120} />
                      </FinderField>
                      <FinderField id="x6" label={'Colour'}>
                        <input id="x6" className="in" type="text" value={itemColour} onChange={(event) => setItemColour(event.target.value.slice(0, 60))} maxLength={60} />
                      </FinderField>
                    </div>
                  )}
              </div>
            </section>
          )}
          {/* ---------------- STAGE 3 — WHERE DID YOU FIND IT? ---------------- */}
          {step === 2 && (
            <section aria-labelledby={STEP_HEADING_ID} className="rv" style={STACK_20}>
              <StepHeading
                headingRef={stepHeadingRef}
                title={'Where did you find it?'}
                description={'The county is what your report is compared against. The exact place is your own description of where the item was found.'}
              />

              {/* The drawn location action: permission is requested only when the
                  Finder presses it, and the county/sub-county selectors below
                  remain the authoritative answer. */}
              <div style={GPS_CARD}>
                <span style={GPS_ICON} aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z" />
                    <circle cx="12" cy="10" r="2.5" />
                  </svg>
                </span>
                <div style={{ flex: 1, minWidth: 220 }}>
                  {/* The drawing sets only the weight and lets the line inherit
                      the page's 16px, so the size is spelled out here: the
                      product's 14px base made this line 3px short. */}
                  <div style={{ fontWeight: 800, fontSize: '16px' }}>{'Use my current location'}</div>
                  <div className="help" style={{ fontSize: '13.5px' }}>
                    {'Optional. Your browser asks permission only when you press this. It helps match you to a nearby agent hub.'}
                  </div>
                </div>
                <button type="button" className="btn btn-g" style={{ minHeight: '44px' }} onClick={getCoordinates} disabled={gpsLoading || isSubmitting}>
                  {gpsLoading ? 'Locating…' : 'Use my location'}
                </button>
              </div>
              {gpsMessage && <p className="help" role="status">{gpsMessage}</p>}

              <div style={OR_DIVIDER} aria-hidden="true">
                <span style={{ flex: 1, height: '1px', background: '#E4DDCC' }} />
                {'OR ENTER MANUALLY'}
                <span style={{ flex: 1, height: '1px', background: '#E4DDCC' }} />
              </div>

              <div style={GRID_AUTO_240}>
                <FinderField id="finder-county" label={'County where you found it'} required error={countyError}>
                  <select
                    id="finder-county"
                    className="in"
                    value={foundCounty}
                    onChange={(e) => {
                      setFoundCounty(e.target.value);
                      setFoundAdministrativeUnit('');
                    }}
                    disabled={isSubmitting}
                    aria-invalid={countyError ? true : undefined}
                    aria-describedby={countyError ? 'finder-county-error' : undefined}
                  >
                    <option value="">{'Select a county'}</option>
                    {COUNTY_GROUPS.map((group) => (
                      <optgroup key={group.group} label={group.group}>
                        {group.counties.map((county) => (
                          <option key={county.code} value={county.name}>{county.name}</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </FinderField>
                <FinderField id="w2" label={'Sub-county where you found it'} required error={subCountyError}>
                  <select
                    id="w2"
                    className="in"
                    value={foundAdministrativeUnit}
                    onChange={(e) => setFoundAdministrativeUnit(e.target.value)}
                    disabled={isSubmitting || !foundCounty}
                    aria-invalid={subCountyError ? true : undefined}
                    aria-describedby={subCountyError ? 'w2-error' : undefined}
                  >
                    <option value="">{foundCounty ? ('Select a sub-county') : ('Select county first')}</option>
                    {foundAdministrativeUnits.map((unit) => (
                      <option key={unit.id} value={unit.id}>{unit.name}</option>
                    ))}
                  </select>
                </FinderField>
              </div>

              <FinderField
                id="finder-location"
                label={'Where exactly did you find it?'}
                required
                error={exactPlaceError}
              >
                <input
                  id="finder-location"
                  className="in"
                  type="text"
                  value={locationDescription}
                  onChange={(e) => setLocationDescription(e.target.value)}
                  placeholder={'e.g. Westgate Mall Reception'}
                  disabled={isSubmitting}
                  aria-invalid={exactPlaceError ? true : undefined}
                  aria-describedby="finder-location-hint"
                />
                {/* The hint line is written here rather than through FinderField's
                    `help` prop so its id is the literal `finder-location-hint` the
                    control's static aria-describedby names. It occupies exactly the
                    slot `help` used to: shown alone, and replaced by the field's own
                    role="alert" error line when validation fails. */}
                {!exactPlaceError && (
                  <span className="help" id="finder-location-hint">{'Owners and agents search this description.'}</span>
                )}
              </FinderField>

              <FinderField
                id="w4"
                label={'Date you found the item'}
                required
                help={'You can pick today or an earlier day.'}
                error={foundDateError}
              >
                <input
                  id="w4"
                  className="in"
                  type="date"
                  value={foundDate}
                  max={todayInKenya}
                  onChange={(event) => setFoundDate(event.target.value)}
                  disabled={isSubmitting}
                  aria-invalid={foundDateError ? true : undefined}
                  aria-describedby={describedBy('w4', Boolean(foundDateError), true)}
                />
              </FinderField>

              <div style={WHERE_NOTE}>
                {'After you submit, we match you to the nearest available approved agent. If none is available we say so, and an administrator assigns one.'}
              </div>

              {/* Shown only after a reading was actually captured, so it never
                  appears in a state where no location was requested. */}
              {detectedLocation && (
                <div className="r4m-finder-note" role="status">
                  <p style={{ fontWeight: 700 }}>{'Suggested area'}</p>
                  {/* The advisory band of the reading. It renders only when the
                      device's own accuracy is worse than the band that is allowed
                      to fill the fields, so an approximate fix is never presented
                      as an exact area. */}
                  {detectedLocation.accuracyTier !== 'strong' && (
                    <p className="r4m-finder-warn">
                      {detectedLocation.accuracyTier === 'unknown'
                        ? 'Location accuracy is not available from this device — treat this as an approximate suggestion.'
                        : 'Location accuracy is low — treat this area as an approximate suggestion.'}
                    </p>
                  )}
                  {detectedLocation.county && <p className="help">{'County: '}<strong>{detectedLocation.county}</strong></p>}
                  {detectedLocation.place && <p className="help">{'Detected place: '}{detectedLocation.place}</p>}
                  {gpsAccuracy !== null && <p className="help">{'GPS accuracy: approximately '}{Math.round(gpsAccuracy)}{' metres'}</p>}
                  {/* An explicit county choice is never silently replaced by the
                      reading. When the two name different counties the Finder is
                      told, and told what taking the suggestion would do — it still
                      only writes the county when the Finder presses the action. */}
                  {hasGeographyConflict(foundCounty, detectedLocation.county) && (
                    <p className="r4m-finder-warn">
                      {'Your selected area ('}<strong>{foundCounty}</strong>{') differs from the detected area ('}<strong>{detectedLocation.county}</strong>{'). Using this location will replace your selection.'}
                    </p>
                  )}
                  <button type="button" className="rvedit" onClick={() => setDetectedLocation(null)}>{'Dismiss location details'}</button>
                </div>
              )}
            </section>
          )}

          {/* ---------------- STAGE 4 — HOW CAN WE REACH YOU? ---------------- */}
          {step === 3 && (
            <section aria-labelledby={STEP_HEADING_ID} className="rv" style={STACK_20}>
              <StepHeading
                headingRef={stepHeadingRef}
                title={'Where should we send your reward?'}
                description={'Paid by M-Pesa after the owner collects the item. No account or registration is needed.'}
              />

              <div style={GRID_AUTO_240}>
                <FinderField
                  id="p2"
                  label={'M-Pesa phone number'}
                  required
                  help={'Personal M-Pesa numbers only.'}
                  error={phoneError}
                >
                  <input
                    id="p2"
                    className="in"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={finderPhone}
                    onChange={(e) => setFinderPhone(e.target.value)}
                    placeholder={'07XX XXX XXX'}
                    disabled={isSubmitting}
                    aria-invalid={phoneError ? true : undefined}
                    aria-describedby={describedBy('p2', Boolean(phoneError), true)}
                  />
                </FinderField>
                <FinderField
                  id="p3"
                  label={'Email address'}
                  required
                  help={'For your private progress link and drop-off updates.'}
                  error={emailError}
                >
                  <input
                    id="p3"
                    className="in"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={finderEmail}
                    onChange={(e) => setFinderEmail(e.target.value)}
                    placeholder={'you@example.com'}
                    disabled={isSubmitting}
                    aria-invalid={emailError ? true : undefined}
                    aria-describedby={describedBy('p3', Boolean(emailError), true)}
                  />
                </FinderField>
              </div>

              <div style={CONTACT_NOTE}>
                {'Your number is never shown to the owner. We email you a private link to follow your report.'}
              </div>
            </section>
          )}
          {/* ---------------- STAGE 5 — REVIEW AND SUBMIT ---------------- */}
          {isLastStep && (
            <section aria-labelledby={STEP_HEADING_ID} className="rv" style={STACK_16}>
              <StepHeading
                headingRef={stepHeadingRef}
                title={'Review and submit'}
                description={'You can go back and change anything before submitting.'}
              />

              <ReviewCard title={'What you found'} editLabel={'Edit'} onEdit={() => goToStep(0)}>
                <ReviewRow label={'Photo'} value={isSensitiveCategory ? 'Not shown for a document' : (photoBase64 ? 'Attached' : 'Not attached')} />
                <ReviewRow label={'Item type'} value={reviewTypeLabel} />
              </ReviewCard>

              <ReviewCard title={'Identify'} editLabel={'Edit'} onEdit={() => goToStep(1)}>
                <ReviewRow label={'Item name'} value={itemName.trim() || 'Not provided'} />
                <ReviewRow label={'Description'} value={description.trim() || 'Not provided'} />
                {isSensitiveCategory ? (
                  <>
                    <ReviewRow label={'Document type'} value={extractedDocumentType.trim() || 'Not provided'} />
                    {/* The printed name and the number are never echoed in full. */}
                    <ReviewRow label={'Name on document'} value={extractedName.trim() ? maskDocumentName(extractedName) : 'Not provided'} />
                    <ReviewRow label={'Document number'} value={extractedNumber.trim() ? maskDocumentNumber(extractedNumber) : 'Not provided'} />
                  </>
                ) : (
                  <ReviewRow
                    label={'Brand · Model · Colour'}
                    value={[itemBrand, itemModel, itemColour].map((v) => v.trim()).filter(Boolean).join(' · ') || 'Not provided'}
                  />
                )}
              </ReviewCard>

              <ReviewCard title={'Where'} editLabel={'Edit'} onEdit={() => goToStep(2)}>
                <ReviewRow
                  label={'Place'}
                  value={[locationDescription.trim(), foundAdministrativeUnitName, foundCounty].filter(Boolean).join(' · ') || 'Not provided'}
                />
                <ReviewRow label={'Date found'} value={formatFoundDate(foundDate) || 'Not provided'} />
                <ReviewRow label={'Coordinates shared'} value={latitude === null || longitude === null ? 'No' : 'Yes'} />
              </ReviewCard>

              <ReviewCard title={'Contact'} editLabel={'Edit'} onEdit={() => goToStep(3)}>
                <ReviewRow label={'M-Pesa phone'} value={finderPhone.trim() ? maskPhone(finderPhone) : 'Not provided'} />
                <ReviewRow label={'Email'} value={finderEmail.trim() ? maskEmail(finderEmail) : 'Not provided'} />
              </ReviewCard>

              {/* The drawn consent and notice block (ReportFound--step-5.tsx):
                  the panel is #F1ECDF at 12.5px, and the three notices sit on
                  their own bold line. The notices stay real links — the drawing
                  prints them as one line, and an anchor keeps them operable and
                  announced. */}
              <div style={{ padding: '16px 18px', borderRadius: '16px', background: '#F1ECDF', fontSize: '12.5px', color: '#3D4D44', lineHeight: 1.6 }}>
                {'By submitting this report, you confirm that the details are true and that you found this item.'}
                <span style={{ display: 'block', marginTop: '8px', fontWeight: 700, color: '#145236' }}>
                  <a href="/legal/index.html#finder">Finder Privacy Notice</a>
                  {' · '}
                  <a href="/legal/index.html#privacy">How we use your information</a>
                  {' · '}
                  <a href="/legal/index.html#listings">Public Listing and Image Disclosure Notice</a>
                </span>
              </div>
            </section>
          )}

          {/* ---------------- NAVIGATION ---------------- */}
          <div style={{ marginTop: '30px', paddingTop: '22px', borderTop: '1px solid #EFE9DB', display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            {step > 0 ? (
              <button type="button" className="btn btn-g" onClick={goBack} disabled={isSubmitting}>{'Back'}</button>
            ) : (
              <span />
            )}

            {isLastStep ? (
              <button
                type="submit"
                className="btn btn-p"
                aria-busy={isSubmitting || undefined}
                disabled={isSubmitting || !photoBase64}
              >
                {isSubmitting ? 'Submitting…' : 'Submit found report'}
                {!isSubmitting && (
                  <svg className="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                )}
              </button>
            ) : (
              <button type="button" className="btn btn-p" onClick={goNext} disabled={isSubmitting}>
                {'Continue'}
                <svg className="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
            )}
          </div>

          {/* Announces the in-flight submission; the visible label already
              changes, but a focused button's name change is not reliably
              announced (Phase 8.5). */}
          <p className="sr-only" role="status" aria-live="polite">
            {isSubmitting ? 'Submitting your report…' : ''}
          </p>
          {isLastStep && !isSubmitting && !photoBase64 && (
            <p className="help" style={{ textAlign: 'center' }}>{'Add a photo of the item above before you can submit.'}</p>
          )}
        </form>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// THE DRAWING'S OWN VALUES (reference/jsx/ReportFound--*.tsx)
// ---------------------------------------------------------------------------
const STACK_22: React.CSSProperties = { marginTop: '30px', display: 'flex', flexDirection: 'column', gap: '22px' };
const STACK_20: React.CSSProperties = { marginTop: '30px', display: 'flex', flexDirection: 'column', gap: '20px' };
const STACK_16: React.CSSProperties = { marginTop: '30px', display: 'flex', flexDirection: 'column', gap: '16px' };
const GRID_AUTO_240: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' };
const ITEM_TYPE_CARD: React.CSSProperties = { padding: '22px', borderRadius: '20px', border: '1px solid #E4DDCC', display: 'flex', flexDirection: 'column', gap: '16px' };
const DETAILS_CARD: React.CSSProperties = { padding: '18px', borderRadius: '18px', background: '#F7F4EC', border: '1px solid #E4DDCC', display: 'flex', flexDirection: 'column', gap: '14px' };
const PHOTO_CARD: React.CSSProperties = { flex: '1 1 260px', padding: '20px', borderRadius: '20px', background: '#F7F4EC', border: '1px solid #E4DDCC', display: 'flex', flexDirection: 'column', gap: '10px' };
const GPS_CARD: React.CSSProperties = { padding: '18px', borderRadius: '18px', border: '1px solid #E4DDCC', display: 'flex', gap: '14px', alignItems: 'center', flexWrap: 'wrap' };
const GPS_ICON: React.CSSProperties = { width: '44px', height: '44px', borderRadius: '12px', background: '#E3EFE6', color: '#0B3B26', display: 'grid', placeItems: 'center', flex: 'none' };
const OR_DIVIDER: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: '12px', color: '#6B786F', fontSize: '12px', fontWeight: 800, letterSpacing: '.14em' };
const WHERE_NOTE: React.CSSProperties = { padding: '16px', borderRadius: '14px', background: '#F1ECDF', fontSize: '13.5px', color: '#3D4D44', lineHeight: 1.55 };
const CONTACT_NOTE: React.CSSProperties = { padding: '16px', borderRadius: '14px', background: '#E3EFE6', fontSize: '13.5px', color: '#0B3B26', lineHeight: 1.55, fontWeight: 600 };

/** The single question a stage asks, plus its one-line explanation. */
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
      <h2 id={STEP_HEADING_ID} ref={headingRef} tabIndex={-1} className="d" style={{ margin: 0, fontSize: '26px', fontWeight: 700 }}>
        {title}
      </h2>
      <p className="help" style={{ margin: '6px 0 0', fontSize: '14px' }}>{description}</p>
    </div>
  );
}

/** One drawn answer: `.lbl`, the control, then a help line that doubles as the
 *  field's own error channel (`role="alert"`), so a failure is still reported
 *  at the field it belongs to. */
function FinderField({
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
        <span className="help" id={`${id}-error`} role="alert" style={{ color: '#B42318', fontWeight: 700 }}>{error}</span>
      ) : help ? (
        <span className="help" id={`${id}-hint`}>{help}</span>
      ) : null}
    </div>
  );
}

function describedBy(id: string, hasError: boolean, hasHint: boolean): string | undefined {
  if (hasError) return `${id}-error`;
  return hasHint ? `${id}-hint` : undefined;
}
/** One drawn review card: the title, its single edit action, and its rows. */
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
    <div className="r4m-finder-review-card" style={{ padding: '18px 20px', borderRadius: '18px', background: '#F7F4EC', border: '1px solid #E4DDCC' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontWeight: 800, fontSize: '15px' }}>{title}</div>
        <button type="button" className="rvedit" onClick={onEdit} aria-label={`${editLabel}: ${title}`}>{editLabel}</button>
      </div>
      <dl style={{ margin: '10px 0 0', display: 'grid', gridTemplateColumns: 'minmax(96px, 160px) minmax(0, 1fr)', overflowWrap: 'anywhere', gap: '8px 16px', fontSize: '14px' }}>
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

/** `0712345678` -> `0712 ••• 678`, the drawing's own shape. */
export function maskPhone(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.length < 7) return '•••';
  return `${digits.slice(0, 4)} ••• ${digits.slice(-3)}`;
}

/** `jane@gmail.com` -> `j••••@gmail.com`. */
export function maskEmail(value: string): string {
  const at = value.lastIndexOf('@');
  if (at < 1) return '••••';
  return `${value[0]}••••${value.slice(at)}`;
}

/** A printed name in the drawing's masked form: `Jane Wanjiru` -> `J•••• W••••`. */
export function maskDocumentName(value: string): string {
  const words = value.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '••••';
  return words.map((word) => `${word[0]}••••`).join(' ');
}

/** A document number in the drawing's masked form: `12345617` -> `••17`. */
export function maskDocumentNumber(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length <= 4) return '••••';
  return `••${trimmed.slice(-4)}`;
}

/** `2026-12-01` -> `1 Dec 2026`, the drawing's review date. */
export function formatFoundDate(value: string): string {
  if (!value) return '';
  const date = new Date(`${value}T00:00:00`);
  if (isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
/**
 * The drawn success panel (reference/jsx/ReportFound--success.tsx): the dark
 * thank-you board with the assigned agent, the drop-off code, the private
 * progress link the server minted, and the category-suggestion note. Every
 * value is the server's own — the agent, the code and the link are never
 * invented here, and the agent's phone is shown masked.
 */
function FinderSuccess({ result, onReset }: { result: any; onReset: () => void }) {
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);
  const agent = result?.assignedAgent ?? null;
  const trackingUrl = typeof result?.trackingUrl === 'string' ? result.trackingUrl : '';
  const code = String(result?.id ?? '');

  const copy = async (value: string, kind: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(kind);
    } catch {
      // A browser that refuses clipboard access leaves the value on screen,
      // which is where the Finder can still select it by hand.
      setCopied(null);
    }
  };

  return (
    <div className="r4m-finder-success rv" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ padding: '44px 36px', borderRadius: '28px', background: '#0B3B26', color: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '16px' }}>
        <div className="pop" style={{ width: '80px', height: '80px', borderRadius: '50%', background: '#EA7A1C', color: '#1F1003', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </div>
        <h2 className="d" style={{ margin: 0, fontSize: '38px', fontWeight: 800 }} role="status">{'Thank you. Now drop it off.'}</h2>
        <p style={{ margin: 0, maxWidth: '480px', color: '#CFE3D6', lineHeight: 1.6, fontSize: '16px' }}>
          {'Take the item to the agent below and show this drop-off code. The agent confirms it and your reward is booked.'}
        </p>

        <div style={{ width: '100%', maxWidth: '460px', padding: '18px 20px', borderRadius: '18px', background: 'rgba(255,255,255,.07)', textAlign: 'left' }}>
          <div style={{ fontSize: '12px', fontWeight: 800, letterSpacing: '.12em', color: '#F5A25C' }}>{'ASSIGNED AGENT'}</div>
          <div className="d" style={{ fontSize: '22px', fontWeight: 700, marginTop: '4px' }}>
            {agent ? agent.business_name : 'Being assigned by our team'}
          </div>
          <div style={{ fontSize: '14px', color: '#CFE3D6', marginTop: '2px' }}>
            {agent
              ? agent.location_address
              : "We couldn't confidently match a nearby agent automatically. Our team is finding the right one and will send you the drop-off details."}
          </div>
          {agent?.contact_phone && (
            <div style={{ fontSize: '13px', color: '#A9C4B3', marginTop: '2px' }}>{'Phone: '}{maskPhone(String(agent.contact_phone))}</div>
          )}
        </div>

        <div style={{ fontSize: '12px', fontWeight: 800, letterSpacing: '.14em', color: '#A9C4B3' }}>{'DROP-OFF CODE'}</div>
        <div className="m code" style={{ padding: '22px 30px', borderRadius: '20px', background: '#F7F4EC', color: '#0B3B26', fontSize: '44px', fontWeight: 600, letterSpacing: '.08em' }}>
          {code.split('').map((character, index) => (
            <span key={`${character}-${index}`} style={{ animationDelay: `${(index * 0.05).toFixed(2)}s` }}>{character}</span>
          ))}
        </div>
        {/* The drawn order is code block → "write this down" → Copy code, and the
            line stays the live region for the copy confirmation. */}
        <p role="status" aria-live="polite" style={{ margin: 0, fontSize: '13px', color: '#CFE3D6', maxWidth: '440px', lineHeight: 1.55 }}>
          {copied === 'code' ? 'Code copied.' : 'Write this code down or screenshot it now. The agent needs it to confirm your drop-off.'}
        </p>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
          <button type="button" className="btn btn-o" onClick={() => copy(code, 'code')}>{'Copy code'}</button>
        </div>
      </div>

      {trackingUrl ? (
        <div style={{ padding: '22px', borderRadius: '22px', background: '#E3EFE6', border: '1px solid #B9D8C4', display: 'flex', gap: '14px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '240px' }}>
            <div style={{ fontWeight: 800, fontSize: '16px', color: '#0B3B26' }}>{'Your private progress link'}</div>
            <p style={{ margin: '4px 0 0', fontSize: '14px', color: '#0B3B26', lineHeight: 1.55 }}>
              {"Save it now. Anyone with this link can see your report's progress, and it is shown only once."}
            </p>
            <div className="m" style={{ marginTop: '10px', fontSize: '13px', color: '#145236', wordBreak: 'break-all' }}>
              <a href={trackingUrl} referrerPolicy="no-referrer">{trackingUrl}</a>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-p" onClick={() => copy(trackingUrl, 'link')}>{'Copy link'}</button>
            <a
              className="btn btn-g"
              href={`mailto:?subject=${encodeURIComponent('Your Return4me progress link')}&body=${encodeURIComponent(trackingUrl)}`}
            >
              {'Email it to me'}
            </a>
          </div>
        </div>
      ) : null}

      {/* The delivery note is its own drawn panel below the link card
          (ReportFound--success.tsx), not a line inside it, and it is still the
          polite live region for the copy confirmation. */}
      {trackingUrl ? (
        <div
          role="status"
          aria-live="polite"
          style={{ padding: '16px 18px', borderRadius: '16px', background: '#F1ECDF', fontSize: '13.5px', color: '#3D4D44', lineHeight: 1.55 }}
        >
          {copied === 'link'
            ? 'Link copied.'
            : result?.trackingEmailStatus === 'sending'
              ? 'We are also attempting to email a copy to the address you supplied.'
              : 'Email delivery could not be confirmed, so keep this page or copy your link now.'}
        </div>
      ) : null}

      <div style={{ display: 'flex', justifyContent: 'center', paddingTop: '4px' }}>
        <button type="button" className="btn btn-g" onClick={onReset}>{'Report another item'}</button>
      </div>

      {result?.categoryProposalStatus && result.categoryProposalStatus !== 'not_requested' ? (
        <div style={{ padding: '16px 18px', borderRadius: '16px', background: '#F1ECDF', fontSize: '13.5px', color: '#3D4D44', lineHeight: 1.55 }} role="status">
          {result.categoryProposalStatus === 'already_pending'
            ? 'A similar category suggestion is already awaiting Return4me review. Your report is saved.'
            : result.categoryProposalStatus === 'already_available'
              ? 'That category is already available. The assigned agent will confirm the correct category.'
              : result.categoryProposalStatus === 'not_submitted'
                ? 'Your report is saved, but the category suggestion could not be sent. The agent can submit it for review from their dashboard.'
                : "Your category suggestion was sent to Return4me for review. It doesn't change the price."}
        </div>
      ) : null}
    </div>
  );
}
