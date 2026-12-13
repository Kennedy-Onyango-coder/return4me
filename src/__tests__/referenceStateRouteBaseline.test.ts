import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

type ReferenceState = {
  id: string;
  route: string;
};

const states = JSON.parse(
  readFileSync(
    join(process.cwd(), 'design/return4me-design-handoff/reference/states.json'),
    'utf8',
  ),
) as ReferenceState[];

describe('approved reference state routes', () => {
  it('keeps the five FinderExtra camera states on the drawn /found/track route', () => {
    const expected = [
      'FinderExtra--cam-permission',
      'FinderExtra--cam-viewfinder',
      'FinderExtra--cam-captured',
      'FinderExtra--cam-uploading',
      'FinderExtra--cam-blocked',
    ];

    for (const id of expected) {
      const state = states.find((entry) => entry.id === id);
      expect(state, `missing approved reference state: ${id}`).toBeDefined();
      expect(state?.route).toBe('/found/track');
    }
  });
});
