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

  it('preserves the Home hero, search and existing customer journeys during the visual migration', () => {
    // GROUP A — this now asserts artboard markup: the visual migration landed as
    // the artboard's single hero (no carousel), so the carousel pins are replaced
    // by the artboard's own markers for the same things: the hero, its search,
    // and both customer journeys.
    const home = read('src/components/HomeView.tsx');
    expect(home).toContain('className="heroimg"');
    expect(home).toContain('className="search rv d3"');
    expect(home).toContain('scrollIntoView');
    expect(home).toContain("setView('owner')");
    expect(home).toContain("setView('finder')");
    // The customers journeys stay on the two public destinations, and the
    // carousel it replaced is really gone.
    expect(home).not.toContain('role="tablist"');
    expect(home).not.toContain('rotationStopped');
  });

  it('keeps the shared item-card and media primitives privacy-safe and navigable', () => {
    const card = read('src/components/r4m/ItemCard.tsx');
    const media = read('src/components/r4m/ItemMedia.tsx');
    expect(card).toContain('href: string');
    expect(card).toContain('onNavigate?: MouseEventHandler<HTMLAnchorElement>');
    expect(card).toContain('onClick={onNavigate}');
    expect(media).toContain('sensitive = true');
    expect(media).toContain('if (sensitive)');
    expect(media).toContain('src={photoUrl}');
    expect(media.indexOf('if (sensitive)')).toBeLessThan(media.indexOf('src={photoUrl}'));
  });

  it('fails closed for sensitive media in Browse and Item Detail', () => {
    const browse = read('src/components/OwnerView.tsx');
    const detail = read('src/components/PublicItemView.tsx');
    // Browse uses an inline artboard card. Its photo guard must be computed
    // from the public DTO with a fail-closed default, and the image may render
    // only when that guard has excluded sensitive categories.
    expect(browse).toContain('const isSensitive = item.is_sensitive_document !== false;');
    expect(browse).toContain('const hasPhoto = Boolean(item.photo_url) && !isSensitive;');
    const photoBranch = browse.slice(browse.indexOf('const isSensitive ='), browse.indexOf('const categoryTitle ='));
    expect(photoBranch).toContain('const hasPhoto = Boolean(item.photo_url) && !isSensitive;');
    expect(browse).toContain('{hasPhoto ? (');
    expect(browse).toContain('<img className="obj" src={item.photo_url}');
    expect(browse).toContain(') : isSensitive ? (');
    expect(detail).toContain('const itemIsSensitive = item?.is_sensitive_document !== false;');
    expect(detail).toContain("const safePhotoUrl = !itemIsSensitive && typeof item?.photo_url === 'string' ? item.photo_url : null;");
    expect(detail).toContain('src={safePhotoUrl}');
    expect(detail).toContain('Photo hidden for privacy');
  });

  it('retains the public item detail server-backed data and claim boundary', () => {
    const item = read('src/components/PublicItemView.tsx');
    expect(item).toContain('/public');
    expect(item).toContain('onContinueClaim');
    expect(item).toContain('onRequireAuth');
    expect(item).toContain('Why some details stay private');
  });
});
