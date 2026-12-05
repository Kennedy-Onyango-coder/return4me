import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../../../..');
const read = (relative: string) => fs.readFileSync(path.join(root, relative), 'utf8');

describe('R1 public discovery artboard integration', () => {
  it('scopes Home, Browse and Item Detail to their own exact-design page roots', () => {
    expect(read('src/components/HomeView.tsx')).toContain('<R4mPage page="home"');
    expect(read('src/components/OwnerView.tsx')).toContain('<R4mPage page="browse"');
    expect(read('src/components/PublicItemView.tsx')).toContain('<R4mPage page="item"');
  });

  it('uses the shared ItemCard for the Home recently-found preview', () => {
    const home = read('src/components/HomeMarketplace.tsx');
    expect(home).toContain("import ItemCard from './r4m/ItemCard'");
    expect(home).toContain('<ItemCard');
    expect(home).toContain('onNavigate={(event)');
    expect(home).toContain('animationDelay: `${index * 0.06}s`');
  });

  it('fails closed for sensitive media and keeps real item destinations', () => {
    const home = read('src/components/HomeMarketplace.tsx');
    const card = read('src/components/r4m/ItemCard.tsx');
    const media = read('src/components/r4m/ItemMedia.tsx');
    expect(home).toContain('item.is_sensitive_document !== false');
    expect(home).toContain('photoUrl,');
    expect(card).toContain('href: string');
    expect(card).toContain('onNavigate?: MouseEventHandler<HTMLAnchorElement>');
    expect(media).toContain('sensitive = true');
    expect(media).toContain('if (sensitive)');
    expect(media).toContain('src={photoUrl}');
    expect(media.indexOf('if (sensitive)')).toBeLessThan(media.indexOf('src={photoUrl}'));
  });

  it('retains public item detail's server-backed public data boundary', () => {
    const item = read('src/components/PublicItemView.tsx');
    expect(item).toContain('/public');
    expect(item).toContain('onContinueClaim');
    expect(item).toContain('onRequireAuth');
    expect(item).toContain('Why some details stay private');
  });
});
