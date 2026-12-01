import fs from 'node:fs';
import { describe, expect, it } from 'vitest';

const camera = fs.readFileSync(new URL('../components/customer/FoundItemCamera.tsx', import.meta.url), 'utf8');
const finder = fs.readFileSync(new URL('../components/FinderView.tsx', import.meta.url), 'utf8');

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
    expect(finder).toContain("actionLabel={'Use my current location'}");
    expect(finder).toContain('onDetect={getCoordinates}');
    expect(finder).toContain('setFoundCounty(result.location.county)');
    expect(finder).toContain('setFoundAdministrativeUnit(result.location.subCountyId ?? \'\')');
    expect(finder).toContain('onChange={(e) => setLocationDescription(e.target.value)}');
    expect(finder).toContain('setLatitude(null);');
    expect(finder).toContain('setLongitude(null);');
  });
});
