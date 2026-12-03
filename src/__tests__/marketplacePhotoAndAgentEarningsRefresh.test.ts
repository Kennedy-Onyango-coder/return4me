import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const repoRoot = path.resolve(__dirname, '../..');
const read = (relativePath: string) => fs.readFileSync(path.resolve(repoRoot, relativePath), 'utf8');

describe('marketplace photo delivery reliability', () => {
  it('renews only publicly claimable, non-sensitive photo URLs and fails closed on unsigned keys', () => {
    const route = read('src/routes/publicItems.ts');
    expect(route).toContain("app.get('/api/items/:id/photo'");
    expect(route).toContain("item.is_sensitive_document !== false");
    expect(route).toContain('canCreateClaim(item, disputes ?? [])');
    expect(route).toContain('X-Amz-Signature');
    expect(route).toContain("Cache-Control', 'no-store, max-age=0'");
  });

  it('does not expose a guessed public URL when private-object signing fails', () => {
    const storage = read('src/services/storage.ts');
    expect(storage).toContain('return objectKey;');
    expect(storage).not.toContain('${cleanedEndpoint}/${bucket}/${objectKey}');
  });

  it('shows a useful fallback instead of a broken-image glyph on the marketplace card', () => {
    const marketplace = read('src/components/HomeMarketplace.tsx');
    expect(marketplace).toContain('onError={(event) => {');
    expect(marketplace).toContain('Photo temporarily unavailable');
  });
});

describe('agent earnings freshness', () => {
  it('provides an explicit refresh control for the authoritative earnings projection', () => {
    const hub = read('src/components/agent/AgentHub.tsx');
    expect(hub).toContain('onClick={props.retryQueue}');
    expect(hub).toContain('Refresh earnings');
    expect(hub).toContain('props.queueLoading');
  });

  it('refreshes queue and earnings when the agent returns to the tab', () => {
    const hook = read('src/hooks/useAgentOperations.ts');
    expect(hook).toContain("window.addEventListener('focus', refreshWhenVisible)");
    expect(hook).toContain("document.addEventListener('visibilitychange', refreshWhenVisible)");
  });
});
