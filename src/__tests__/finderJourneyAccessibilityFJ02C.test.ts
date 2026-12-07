import fs from 'node:fs';
import { describe, expect, it } from 'vitest';

// Line endings are normalised at the read: this checkout hands the files over
// with CRLF, while every multi-line pin below is written with '\n'. Without this
// the assertions that quote two or three consecutive lines (the capture
// acceptance, the `finally` that clears the loading flag, the effect cleanup)
// report a missing snippet that is in fact present, so the tripwire stops
// guarding anything on Windows. Normalising cannot weaken a pin — it only makes
// the literal compare against the same bytes on every platform.
const readSource = (relative: string) =>
  fs.readFileSync(new URL(relative, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

const camera = readSource('../components/customer/FoundItemCamera.tsx');
const finder = readSource('../components/FinderView.tsx');

describe('FJ-02C — Finder camera keyboard and focus lifecycle', () => {
  it('moves focus into the camera dialog and restores the opener on close', () => {
    expect(camera).toContain('const dialogRef = useRef<HTMLDivElement | null>(null);');
    expect(camera).toContain('const previouslyFocused = document.activeElement instanceof HTMLElement');
    expect(camera).toContain('window.requestAnimationFrame');
    expect(camera).toContain("querySelector<HTMLElement>('button:not([disabled])')");
    expect(camera).toContain('if (previouslyFocused?.isConnected) previouslyFocused.focus();');
    expect(camera).toContain('role="dialog"');
    expect(camera).toContain('aria-modal="true"');
    expect(camera).toContain('ref={dialogRef}');
  });

  it('traps forward and reverse Tab navigation and closes on Escape', () => {
    expect(camera).toContain("if (event.key === 'Escape')");
    expect(camera).toContain("if (event.key !== 'Tab') return;");
    expect(camera).toContain("event.shiftKey && document.activeElement === first");
    expect(camera).toContain("!event.shiftKey && document.activeElement === last");
    expect(camera).toContain('last.focus();');
    expect(camera).toContain('first.focus();');
    expect(camera).toContain('onKeyDown={handleDialogKeyDown}');
  });

  it('keeps camera stream teardown on close, capture acceptance and effect cleanup', () => {
    expect(camera).toContain('const stopTracks = useCallback(() => {');
    expect(camera).toContain('stream.getTracks().forEach((track) => track.stop());');
    expect(camera).toContain('const acceptCapture = () => {');
    expect(camera).toContain('stopTracks();\n    onCapture(dataUrl);\n    onClose();');
    expect(camera).toContain('return () => {\n      cancelled = true;\n      stopTracks();');
    expect(camera).toContain('const close = () => {\n    stopTracks();\n    onClose();');
  });
});

describe('FJ-02C — Finder GPS failure recovery', () => {
  it('always clears the loading state when browser location detection fails', () => {
    const start = finder.indexOf('const getCoordinates = async () => {');
    const end = finder.indexOf('// UX-05 — the per-stage gate', start);
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);
    const handler = finder.slice(start, end);
    expect(handler).toContain('try {');
    expect(handler).toContain('await detectBrowserLocation()');
    expect(handler).toContain('catch {');
    expect(handler).toContain('You can continue by entering the county and sub-county manually.');
    expect(handler).toContain('finally {\n      setGpsLoading(false);');
  });

  it('keeps GPS opt-in and preserves the exact place field independently', () => {
    // GROUP C v2 — the drawn card replaces the shared LocationFirstField on this
    // page (the artboard names the element, its icon tile and its two labels), so
    // the pin follows the same two guarantees in their drawn form: the card's own
    // title, and ONE handler bound to ONE explicit click.
    expect(finder).toContain("{'Use my current location'}");
    expect(finder).toContain('onClick={getCoordinates}');
    expect(finder).toContain('setFoundCounty(result.location.county)');
    expect(finder).toContain('setFoundAdministrativeUnit(result.location.subCountyId ?? \'\')');
    expect(finder).toContain('onChange={(e) => setLocationDescription(e.target.value)}');
    expect(finder).toContain('setLatitude(null);');
    expect(finder).toContain('setLongitude(null);');
  });
});
