// Homepage marketplace regression contracts.
import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const root = path.resolve(__dirname, '../..');
const read = (file: string) => fs.readFileSync(path.resolve(root, file), 'utf8');
const home = read('src/components/HomeView.tsx');
const homeSections = read('src/components/HomeMockupSections.tsx');
const marketplace = read('src/components/HomeMarketplace.tsx');
const app = read('src/App.tsx');
const owner = read('src/components/OwnerView.tsx');
const publicItem = read('src/components/PublicItemView.tsx');
const routes = read('src/utils/publicRoutes.ts');
const navbar = read('src/components/Navbar.tsx');

describe('Homepage marketplace — real public found-item catalogue', () => {
  it('places the homepage preview in the artboard sequence after the handover explainer', () => {
    // GROUP A — this now asserts artboard markup: the PNG's category ticker is
    // the marquee (`.mq`), the explainer is still #how-it-works, and the found
    // items section still follows it. Only the ticker's class changed.
    const ticker = homeSections.indexOf('className="mq"');
    const how = homeSections.indexOf('id="how-it-works"');
    const catalogue = homeSections.indexOf('<HomeMarketplace');
    expect(ticker).toBeGreaterThan(-1);
    expect(how).toBeGreaterThan(ticker);
    expect(catalogue).toBeGreaterThan(how);
  });

  it('uses the existing public, masked found-item result set and keeps the complete set for client pagination', () => {
    expect(app).toContain("fetch('/api/items/search', { signal: controller.signal })");
    expect(app).toContain('setRecentItems(sorted);');
    expect(app).not.toContain('sorted.slice(0, 4)');
    expect(homeSections).toContain('items={recentItems}');
  });

  it('renders public recognition clues and opens the existing public item detail route', () => {
    for (const field of ['item.photo_url', 'item.description', 'item.location_description', 'item.found_county', 'item.administrative_unit_name', 'item.found_date', 'item.created_at', 'item.item_name', 'item.agent?.business_name', 'item.agent?.rough_area']) {
      expect(marketplace).toContain(field);
    }
    expect(marketplace).toContain('href={`/item/${encodeURIComponent(item.id)}`}');
    expect(marketplace).toContain('onOpenItem(item.id)');
    expect(marketplace).toContain('item.id');
  });

  it('keeps the public DTO privacy boundary and sensitive-document masking', () => {
    expect(marketplace).toContain('item.is_sensitive_document !== false');
    expect(marketplace).toContain('Date found not provided');
    expect(marketplace).toContain('Reported');
    expect(marketplace).toContain('Held by');
    expect(marketplace).toContain('Agent area:');
    expect(marketplace).toContain('Photo hidden for privacy');
    expect(marketplace).toContain('Details are kept private to protect document information.');
    for (const field of ['contact_phone', 'finder_phone', 'document_number', 'document_number_hash', 'latitude', 'longitude', 'ocr_extracted_name', 'finder_email']) {
      expect(marketplace).not.toContain(field);
    }
  });

  it('does not publish customer lost reports as public marketplace cards', () => {
    expect(marketplace).toContain('Lost reports are not public listings.');
    expect(marketplace).toContain('Your lost-item report stays private');
    expect(marketplace).not.toContain('/api/lost-reports');
    expect(marketplace).not.toContain('customer_id');
    expect(marketplace).not.toContain('lost_report_id');
  });

  it('offers distinct lost and found actions without adding a new route', () => {
    expect(marketplace).toContain('Report a lost item');
    expect(marketplace).toContain('Report a found item');
    expect(homeSections).toContain("onReportLost={() => setView('owner')}");
    expect(homeSections).toContain("onReportFound={() => setView('finder')}");
    expect(routes).not.toContain("'/browse'");
    expect(routes).toContain("{ path: LOST_PATH, view: 'owner' }");
  });

  it('keeps canonical county and sub-county filters dependent on the selected county', () => {
    expect(marketplace).toContain("import { KENYA_COUNTIES, resolveCountyName } from '../config/kenyaCounties';");
    expect(marketplace).toContain('administrativeUnitsForCounty(county)');
    expect(marketplace).toContain('resolveCountyName(item.found_county) !== county');
    expect(marketplace).toContain('resolveCountyName(item.found_county) || item.found_county');
    expect(marketplace).toContain('item.administrative_unit_id !== administrativeUnitId');
    expect(marketplace).toContain("setAdministrativeUnitId('')");
    expect(marketplace).toContain('disabled={!county}');
  });

  it('provides category, area, text search, responsive filters and pagination', () => {
    for (const field of ['category_id', 'location_description', 'administrative_unit_name', 'found_county']) {
      expect(marketplace).toContain(field);
    }
    expect(marketplace).toContain('aria-label="Filter found items"');
    expect(marketplace).toContain('home-marketplace-mobile-filters');
    expect(marketplace).toContain('PAGE_SIZE = 9');
    expect(marketplace).toContain('Page {page} of {pageCount}');
  });

  it('retains loading, error, empty and retry states', () => {
    expect(marketplace).toContain("loading ? 'Loading found items…'");
    expect(marketplace).toContain('Could not load found items');
    expect(marketplace).toContain('No matching found items');
    expect(marketplace).toContain('onClick={onRetry}');
    expect(marketplace).toContain('aria-live="polite"');
  });

  it('preserves the official wordmark in the existing navigation', () => {
    expect(navbar).toContain('/assets/logo_wordmark_transparent.png');
    expect(navbar).toContain('alt="Return4me Logo"');
    expect(marketplace).not.toContain('Return4me Logo');
  });

  it('leaves the existing claim and authentication handoff untouched', () => {
    expect(publicItem).toContain("fetch('/api/customer/me', { credentials: 'same-origin' })");
    expect(publicItem).toContain('onContinueClaim(item)');
    expect(publicItem).toContain('onRequireAuth()');
    expect(owner).toContain("fetch(`/api/items/search?${params.toString()}`)");
  });
});
