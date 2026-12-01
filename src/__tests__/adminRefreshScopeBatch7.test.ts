import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const read = (relative: string) => fs.readFileSync(path.join(root, relative), 'utf8');
const topBar = read('src/components/admin/shell/AdminTopBar.tsx');
const adminView = read('src/components/AdminView.tsx');

describe('Batch 7 — Admin refresh scope is explicit', () => {
  it('labels the top-bar action as an overview refresh', () => {
    expect(topBar).toContain("{'Refresh overview'}");
    expect(topBar).toContain('loadingLabel="Refreshing overview data"');
  });

  it('keeps the existing overview endpoint and handler without implying section refresh', () => {
    expect(adminView).toContain('onRefresh={fetchDashboardData}');
    expect(adminView).toContain("fetch('/api/admin/dashboard'");
    expect(topBar).not.toContain("'Refresh all'");
  });
});
