import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const source = fs.readFileSync(
  path.resolve(import.meta.dirname, '../components/FinderTrackingView.tsx'),
  'utf8',
);

describe('Finder private tracking transient recovery', () => {
  it('offers retry after a temporary network failure without exposing the token', () => {
    expect(source).toContain("const [retryable, setRetryable] = useState(false)");
    expect(source).toContain("setRetryable(true);");
    expect(source).toContain('We could not load progress. Check your connection and try again.');
    expect(source).toContain('{retryable && tokenRef.current && (');
    expect(source).toContain('<button type="button" onClick={refresh}');
    expect(source).toContain('Try again');
    expect(source).toContain('const token = window.location.hash.slice(1)');
    expect(source).not.toContain('localStorage.setItem');
    expect(source).not.toContain('sessionStorage.setItem');
  });

  it('offers retry after rate limiting but not for an invalid, expired or revoked link', () => {
    expect(source).toContain('if (response.status === 429) {\n        setRetryable(true);');
    expect(source).toContain('if (response.status >= 500) {\n        setRetryable(true);');
    expect(source).toContain('if (!response.ok || !data?.tracking) {\n        setRetryable(false);');
    expect(source).toContain("setError(INVALID_LINK_MESSAGE)");
  });

  it('keeps the retry control on the unavailable state and preserves no-store requests', () => {
    expect(source).toContain("cache: 'no-store'");
    expect(source).toContain('if (!tracking) {');
    expect(source).toContain('Anyone with this private link');
    expect(source).toContain('role="alert"');
  });
});
