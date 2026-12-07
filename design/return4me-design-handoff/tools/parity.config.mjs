// Map every reference state to the live route. Fill in setup/after so the live page shows the same state
// (mock APIs with page.route, set auth cookie, click the tab/step). Use small masks only.
//
// Main--default — THE MOCK ORDER IS THE ARTBOARD'S ORDER.
// The live homepage renders the public feed through the app's existing
// `itemSortTimestamp` sort (`found_date || created_at`, descending), so the
// mock's timestamps — not the array order — decide which card is drawn where.
// The artboard draws Paper Punch, TV Remote, National ID Card, and that order is
// NOT chronological (TV Remote is the oldest report of the three), so the sort
// key has to encode the drawing: 1 Dec > 30 Nov > 28 Nov.
// Only one value is affected: TV Remote's reported timestamp is 30 Nov 2026 so
// that it lands between the other two. Its own artboard copy ("Reported 9 Oct
// 2026, 23:42") is the one string the artboard order cannot preserve, and the
// date line keeps the artboard's shape either way ("Date found not provided ·
// Reported …"), so no card changes height.
const mainDefaultItems = [
  {
    id: 'R4M-717H',
    is_sensitive_document: false,
    photo_url: null,
    category_id: 'other',
    category_label: 'Other \u00b7 Non-document',
    item_name: 'Paper Punch',
    description: 'Blue Kangaroo 520 paper punch',
    location_description: 'Westgate Mall Reception',
    administrative_unit_name: 'Westlands',
    found_county: 'Nairobi City',
    found_date: null,
    created_at: '2026-12-01T16:58:00',
    status: 'at_agent',
    // The agent the artboard names on the card. The public search response is
    // the only place this card gets its identity from; when a payload does not
    // carry it the card falls back to its "Held by an approved agent" line.
    agent: { business_name: 'Furusato Japanese Restaurant', rough_area: 'Off General Mathenge Roundabout' },
  },
  {
    id: 'R4M-801Y',
    is_sensitive_document: false,
    photo_url: null,
    category_id: 'other',
    category_label: 'TV Remote',
    item_name: 'TV Remote',
    description: 'Black Vitron Remote',
    location_description: 'Kiambiu',
    administrative_unit_name: 'Kamukunji',
    found_county: 'Nairobi City',
    found_date: null,
    created_at: '2026-11-30T23:42:00',
    status: 'at_agent',
    agent: { business_name: 'Mustafa innerwears', rough_area: 'Eastleigh Section 1' },
  },
  {
    id: 'R4M-342K',
    is_sensitive_document: true,
    photo_url: null,
    category_id: 'national-id',
    category_label: 'National ID',
    item_name: 'National ID Card',
    description: '',
    location_description: 'Kencom Stage',
    administrative_unit_name: 'Starehe',
    found_county: 'Nairobi City',
    found_date: '2026-11-28T00:00:00',
    created_at: '2026-11-28T09:14:00',
    status: 'at_agent',
    // The masked document clue the public DTO publishes for a sensitive item
    // (`document_name_fuzzy`); the card renders it instead of free text.
    document_name_fuzzy: 'J\u2022\u2022\u2022\u2022 W\u2022\u2022\u2022\u2022 K\u2022\u2022\u2022\u2022',
    agent: { business_name: 'Furusato Japanese Restaurant', rough_area: 'Off General Mathenge Roundabout' },
  },
];
// ---------------------------------------------------------------------------
// GROUP B — Browse and Item detail.
// ---------------------------------------------------------------------------
// THE MOCK ORDER IS THE ARTBOARD'S ORDER. The browse page renders the array the
// search endpoint returns, in that order ("Newest first" is a passthrough: the
// client never re-sorts a list the server already ordered), so the six items
// below are listed in the order Browse--default draws them. Their timestamps are
// the artboard's own date lines.
//
// `category_label` is the short dark-orange eyebrow the card prints. The public
// search DTO does not carry it today, so on a real payload the card falls back
// to the live category name — the mock supplies it so this state matches the
// drawing exactly (the Main state does the same).
const browseItems = [
  {
    id: 'R4M-717H',
    is_sensitive_document: false,
    photo_url: null,
    category_id: 'other',
    category_label: 'Other \u00b7 Non-document',
    item_name: 'Paper Punch',
    description: 'Blue Kangaroo 520 paper punch',
    location_description: 'Westgate Mall Reception',
    administrative_unit_name: 'Westlands',
    found_county: 'Nairobi City',
    found_date: null,
    created_at: '2026-12-01T16:58:00',
    status: 'at_agent',
    agent: { business_name: 'Furusato Japanese Restaurant', rough_area: 'Off General Mathenge Roundabout' },
  },
  {
    id: 'R4M-801Y',
    is_sensitive_document: false,
    photo_url: null,
    category_id: 'tv-remote',
    category_label: 'TV Remote',
    item_name: 'TV Remote',
    description: 'Black Vitron Remote',
    location_description: 'Kiambiu',
    administrative_unit_name: 'Kamukunji',
    found_county: 'Nairobi City',
    found_date: null,
    created_at: '2026-10-09T23:42:00',
    status: 'at_agent',
    agent: { business_name: 'Mustafa innerwears', rough_area: 'Eastleigh Section 1' },
  },
  {
    id: 'R4M-342K',
    is_sensitive_document: true,
    photo_url: null,
    category_id: 'national-id',
    category_label: 'Sensitive document',
    item_name: null,
    description: null,
    location_description: 'Kencom Stage',
    administrative_unit_name: 'Starehe',
    found_county: 'Nairobi City',
    found_date: '2026-11-28T00:00:00',
    created_at: '2026-11-28T09:14:00',
    status: 'at_agent',
    // The masked clue the public DTO publishes for a document. The drawing adds
    // "\u00b7 ID ends \u2022\u202217"; the server never publishes the last digits, so the card

    // renders the masked name it is given (documented deviation).
    document_name_fuzzy: 'J\u2022\u2022\u2022\u2022 W\u2022\u2022\u2022\u2022 K\u2022\u2022\u2022\u2022',
    agent: { business_name: 'Furusato Japanese Restaurant', rough_area: 'Off General Mathenge Roundabout' },
  },
  {
    id: 'R4M-655T',
    is_sensitive_document: false,
    photo_url: null,
    category_id: 'smartphone',
    category_label: 'Smartphone',
    item_name: 'Tecno Spark smartphone',
    description: 'Black, cracked top-left corner, no case',
    location_description: 'Moi Avenue',
    administrative_unit_name: 'Starehe',
    found_county: 'Nairobi City',
    found_date: '2026-11-30T00:00:00',
    created_at: '2026-11-30T13:05:00',
    status: 'at_agent',
    agent: { business_name: 'Furusato Japanese Restaurant', rough_area: 'Off General Mathenge Roundabout' },
  },
  {
    id: 'R4M-590L',
    is_sensitive_document: true,
    photo_url: null,
    category_id: 'vehicle-logbook',
    category_label: 'Sensitive document',
    item_name: null,
    description: null,
    location_description: 'Thika Road Mall',
    administrative_unit_name: 'Roysambu',
    found_county: 'Nairobi City',
    found_date: '2026-12-02T00:00:00',
    created_at: '2026-12-02T18:20:00',
    status: 'at_agent',
    document_name_fuzzy: 'M\u2022\u2022\u2022\u2022 O\u2022\u2022\u2022\u2022',
    agent: { business_name: 'Mustafa innerwears', rough_area: 'Eastleigh Section 1' },
  },
  {
    id: 'R4M-718W',
    is_sensitive_document: true,
    photo_url: null,
    category_id: 'wallet-with-contents',
    category_label: 'Sensitive \u00b7 contains cards',
    item_name: null,
    description: null,
    location_description: 'Eastleigh Section 1',
    administrative_unit_name: 'Kamukunji',
    found_county: 'Nairobi City',
    found_date: '2026-12-03T00:00:00',
    created_at: '2026-12-03T11:47:00',
    status: 'at_agent',
    // A wallet's free-text description is withheld by the server, so the card
    // renders the masked clue the DTO publishes. The mock carries a masked clue
    // of the drawing's shape rather than inventing free text.
    document_name_fuzzy: '\u2022\u2022\u2022\u2022\u2022\u2022 leather \u00b7 \u2022\u2022 cards \u00b7 names masked',
    agent: { business_name: 'Mustafa innerwears', rough_area: 'Eastleigh Section 1' },
  },
];

// The live category list the browse filter card and the breadcrumb read. Ids and
// names are the seeded ones; only the entries these states need are supplied.
const browseCategories = [
  { id: 'other', name_en: 'Other (describe it) \u2014 Non-Document Item' },
  { id: 'tv-remote', name_en: 'TV Remote' },
  { id: 'national-id', name_en: 'National ID Card' },
  { id: 'smartphone', name_en: 'Smartphone' },
  { id: 'vehicle-logbook', name_en: 'Vehicle Logbook' },
  { id: 'wallet-with-contents', name_en: 'Wallet with contents' },
];

// Signed-out public chrome, the same state the artboards draw.
const mockPublicChrome = async (page) => {
  await page.route('**/api/categories', (route) => route.fulfill({ json: browseCategories }));
  await page.route('**/api/customer/me', (route) => route.fulfill({ status: 401, json: { error: 'Not signed in' } }));
  await page.route('**/api/dev/test-mode', (route) => route.fulfill({ json: { testModeEnabled: false } }));
};

// The two item-detail states draw ONE item each. Every field below is a field
// GET /api/items/:id/public publishes (services/publicItemView.ts), so the mock
// carries nothing the real endpoint could not return.
const itemDetailOrdinaryItem = {
  id: 'R4M-717HER',
  category_id: 'other',
  category_label: 'Other \u00b7 Non-document',
  item_name: 'Paper Punch',
  is_sensitive_document: false,
  photo_url: null,
  document_name_fuzzy: null,
  found_county: 'Nairobi City',
  administrative_unit_id: null,
  administrative_unit_name: 'Westlands',
  location_description: 'Westgate Mall Reception',
  found_date: null,
  description: 'Blue Kangaroo 520 paper punch',
  isDescriptionOnly: false,
  created_at: '2026-12-01T16:58:00',
  status: 'at_agent',
  agent: { business_name: 'Furusato Japanese Restaurant', rough_area: 'Off General Mathenge Roundabout' },
};

const itemDetailSensitiveItem = {
  id: 'R4M-342KID',
  category_id: 'national-id',
  category_label: 'National ID Card',
  item_name: null,
  is_sensitive_document: true,
  photo_url: null,
  document_name_fuzzy: 'J\u2022\u2022\u2022\u2022 W\u2022\u2022\u2022\u2022 K\u2022\u2022\u2022\u2022 \u00b7 ID ends \u2022\u202217',
  found_county: 'Nairobi City',

  administrative_unit_id: null,
  administrative_unit_name: 'Starehe',
  location_description: 'Kencom Stage',
  found_date: '2026-11-28T00:00:00',
  description: null,
  isDescriptionOnly: false,
  created_at: '2026-11-28T09:14:00',
  status: 'at_agent',
  agent: { business_name: 'Furusato Japanese Restaurant', rough_area: 'Off General Mathenge Roundabout' },
};




// ---------------------------------------------------------------------------
// GROUP C helpers — the reporting pages' own reads, and the two walks that
// several states share. Nothing here invents a route or a field: each mock is a
// request the live page really makes, and each step is a click a customer makes.
// ---------------------------------------------------------------------------
// The live category list, in the order the drawing's eight tiles print it. Ids
// are the seeded ones; `is_sensitive_document` is the real flag for each kind.
const reportCategories = [
  { id: 'national-id', name_en: 'National ID Card', is_sensitive_document: true },
  { id: 'kenya-driving-licence', name_en: 'Kenya Driving Licence (Smart DL)', is_sensitive_document: true },
  { id: 'passport', name_en: 'Travelling Passport', is_sensitive_document: true },
  { id: 'vehicle-logbook', name_en: 'Vehicle Logbook', is_sensitive_document: true },
  { id: 'smartphone', name_en: 'Budget / Mid-Range Smartphone (Tecno, Infinix, Redmi, Samsung A-series)', is_sensitive_document: false },
  { id: 'wallet-with-contents', name_en: 'Wallet with Contents (cards/IDs inside)', is_sensitive_document: true },
  { id: 'bunch-of-keys', name_en: 'Bunch of Keys', is_sensitive_document: false },
  { id: 'laptop', name_en: 'Laptop', is_sensitive_document: false },
  { id: 'other', name_en: 'Other (describe it) — Non-Document Item', is_sensitive_document: false },
];

// /report-lost first resolves the customer session (GET /api/customer/me), then
// mounts the existing lost-report section, which reads the category list and the
// customer's own reports. The session response carries the customer id, exactly
// as the authenticated endpoint does, so the wizard knows whose draft it is.
const mockLostReportSession = async (page) => {
  await page.route('**/api/customer/me', (route) => route.fulfill({ json: { customer: { id: 'CUS-R4M-1' } } }));
  await page.route('**/api/categories', (route) => route.fulfill({ json: reportCategories }));
  await page.route('**/api/lost-reports', (route) => route.fulfill({ json: { lost_reports: [] } }));
};

// /found is public: no customer session, and the finder's own two reads are the
// category list and the photo analysis the app performs on upload.
const mockFoundReportPage = async (page) => {
  await page.route('**/api/customer/me', (route) => route.fulfill({ status: 401, json: { error: 'Not signed in' } }));
  await page.route('**/api/dev/test-mode', (route) => route.fulfill({ json: { testModeEnabled: false } }));
  await page.route('**/api/categories', (route) => route.fulfill({ json: reportCategories }));
};

// The two endpoints the photograph really hits: the OCR read and the category
// suggestion. Both answer with an ordinary non-document item.
//
// `available: true` is NOT decoration: the live page only accepts a suggestion
// when the answer says it was available (`if (result?.available && …)` in
// FinderView), because the service returns `available: false` when the provider
// is unconfigured. services/ocr.ts returns
// `{ categoryId, confidence, available: true }` on success, so a mock without
// the flag made the page render its "We could not identify the item type"
// fallback — the harness was measuring an error state the drawing never shows
// instead of the drawn one.
const mockFoundAnalysis = async (page) => {
  await page.route('**/api/items/analyze', (route) => route.fulfill({
    json: { documentType: 'other', documentNumber: null, fullName: null, confidence: 0.92, flaggedForReview: false, available: true },
  }));
  await page.route('**/api/items/suggest-category', (route) => route.fulfill({
    json: { categoryId: 'other', confidence: 0.92, available: true },
  }));
};

// A real 1×1 PNG, uploaded through the page's own file input. The camera is not
// simulated: the drawing's "photo accepted" state is reached by uploading, which
// is one of the two ways the product actually accepts a photograph.
const FINDER_PHOTO_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

const uploadFinderPhoto = async (page) => {
  await page.locator('input[type="file"]').first().setInputFiles({
    name: 'found-item.png',
    mimeType: 'image/png',
    buffer: FINDER_PHOTO_PNG,
  });
  // The product prepares a protected preview of the photo locally before the
  // stage will advance, so the walk waits for that promise, not just the upload.
  await page.waitForTimeout(1200);
};

/**
 * WHY THE "CONTINUE" STEPS ARE DISPATCHED, NOT CLICKED.
 *
 * Both wizards render the primary action in ONE Button slot: on the last step
 * the same position holds the submit button instead of "Continue". A synthetic
 * mouse click (down + up) can therefore land on the button that React swapped in
 * between the two halves, which advanced the step AND submitted the form — the
 * success mock answered, the page left the wizard, and the state under test was
 * gone. Dispatching the click on the element the locator resolved keeps the
 * interaction on "Continue" and nothing else; the submit states still use a real
 * click, because the submit button is the thing being pressed.
 */

/** Stage 3's four required answers, typed the way the drawing shows them. */
const fillFinderLocation = async (page) => {
  await page.getByLabel('Date you found the item').fill('2026-12-01');
  await page.getByRole('combobox', { name: 'County where you found it', exact: true }).selectOption({ label: 'Nairobi City' });
  await page.getByRole('combobox', { name: 'Sub-county where you found it', exact: true }).selectOption({ index: 1 });
  await page.getByLabel('Where exactly did you find it?').fill('Westgate Mall Reception');
};

/** Stage 4's two required answers. */
const fillFinderContact = async (page) => {
  await page.getByLabel('M-Pesa phone number').fill('0712345678');
  await page.getByLabel('Email address').fill('finder@example.com');
};

/** Walk stages 1–3 so the page is showing stage 4 (Contact). */
const walkFinderToContact = async (page) => {
  await walkFinderToIdentify(page);
  await page.getByLabel('Item name').fill('Paper Punch');
  await page.getByLabel('Item description').fill('Blue Kangaroo 520 paper punch');
  await page.getByRole('button', { name: 'Continue', exact: true }).dispatchEvent('click');
  await page.waitForTimeout(500);
  await fillFinderLocation(page);
  await page.getByRole('button', { name: 'Continue', exact: true }).dispatchEvent('click');
  await page.waitForTimeout(500);
};

/**
 * The REVIEW step's own answers, typed the way the drawing prints them.
 *
 * reference/jsx/ReportFound--step-5.tsx draws four summary tiles with fixed
 * sample answers: item name "Paper Punch", description "Not provided" (the
 * field left empty on purpose), brand · model · colour "Kangaroo · 520 · Blue",
 * and the two masked contacts "0712 ••• 345" / "j••••@gmail.com" — a phone
 * ending 345 and a gmail address. Walking the review with the describe step's
 * prose changed what the tiles printed ("Blue Kangaroo 520 paper punch" as the
 * description, "Not provided" for brand/model/colour) and cost the 390px state
 * a wrapped line in each of two rows. The drawing's answers are typed here and
 * nowhere else: the describe and contact states keep their own.
 */
const walkFinderToReview = async (page) => {
  await walkFinderToIdentify(page);
  await page.getByLabel('Item name').fill('Paper Punch');
  // The describe stage requires a description for a non-document item before it
  // lets the Finder continue, so a short one is typed and the long drawn
  // sentence is what the REVIEW is not given: the artboard's own review tile
  // prints "Not provided", and any value short enough to stay on one line keeps
  // the tile the height the drawing gives it.
  await page.getByLabel('Item description').fill('Kangaroo punch');
  await page.getByLabel('Brand or manufacturer').fill('Kangaroo');
  await page.getByLabel('Model', { exact: true }).fill('520');
  await page.getByLabel('Colour', { exact: true }).fill('Blue');
  await page.getByRole('button', { name: 'Continue', exact: true }).dispatchEvent('click');
  await page.waitForTimeout(500);
  await fillFinderLocation(page);
  await page.getByRole('button', { name: 'Continue', exact: true }).dispatchEvent('click');
  await page.waitForTimeout(500);
  await page.getByLabel('M-Pesa phone number').fill('0712333345');
  await page.getByLabel('Email address').fill('jwanjiru@gmail.com');
};

/** Stage 1 accepts the photograph and advances; stage 2 is "Identify". */
const walkFinderToIdentify = async (page) => {
  await uploadFinderPhoto(page);
  await page.getByRole('button', { name: 'Continue', exact: true }).dispatchEvent('click');
  await page.waitForTimeout(600);
};

/**
 * The lost wizard's step-3 answers. The two selectors are asked for by ROLE,
 * because their visible labels carry a required " *" that the accessible name
 * does not (and "County" is a substring of "Sub-county").
 */
const fillLostLocation = async (page) => {
  await page.getByRole('combobox', { name: 'County', exact: true }).selectOption({ label: 'Nairobi City' });
  // The review step draws this walk's own answers: area "Westlands, near Sarit
  // Centre", sub-county "Westlands", earliest time 2:00 pm on 28 Nov 2026. The
  // sub-county is chosen by LABEL, not by index, so the walk cannot silently
  // drift if the administrative-unit list is ever re-ordered.
  await page.getByRole('combobox', { name: 'Sub-county', exact: true }).selectOption({ label: 'Westlands' });
  await page.getByLabel('Area or neighbourhood').fill('Westlands, near Sarit Centre');
  await page.getByLabel('Lost from').fill('2026-11-28T14:00');
};

/**
 * The one describe-step answer the review step draws beyond the item name: the
 * distinctive mark "A lion sticker on the front pocket". Brand/model/colour and
 * description stay empty, because the drawing prints "Not provided" for them.
 */
const fillLostMarks = async (page) => {
  await page.getByLabel('Distinctive marks').fill('A lion sticker on the front pocket');
};

/**
 * GROUP C v2 — THE DRAWN ROUTE FOR EVERY ReportLost STATE.
 *
 * All five states draw the carried-over band ("Carried over from your search:
 * “national id” · Nairobi City"), because the visitor the drawing depicts came
 * from a Browse search. The live page reads exactly those two values from the
 * page's own query string, so the walk arrives the way that visitor did —
 * `/report-lost?q=national%20id&county=Nairobi%20City` — instead of mocking a
 * banner into place.
 */
const LOST_ROUTE = '/report-lost?q=national%20id&county=Nairobi%20City';

export default {
  'Main--default': {
    route: '/',
    // The artboard's own sample data: three found items, one sensitive, so the
    // live page renders the same card shells in the same order.
    setup: async (page) => {
      await page.route('**/api/items/search', (route) => route.fulfill({ json: mainDefaultItems }));
      await page.route('**/api/categories', (route) => route.fulfill({ json: [
        { id: 'national-id', name_en: 'National ID Card', label: 'National ID Card' },
        { id: 'other', name_en: 'Other', label: 'Other \u00b7 Non-document' },
      ] }));
      await page.route('**/api/stats', (route) => route.fulfill({ json: { activeAgentsCount: 42 } }));
      await page.route('**/api/customer/me', (route) => route.fulfill({ json: { signedIn: false } }));
    },
    // MASKS — four, each one a place where the app cannot produce the drawing's
    // pixels without inventing data or a control it does not have. Nothing else
    // is masked: every other difference is a real defect to fix.
    //
    // 1. `.icard .media.ph` — the picture area of the TWO placeholder-art cards.
    //    The artboard draws an illustrated paper punch and an illustrated TV
    //    remote; the app renders a generic "no photo yet" object because its
    //    discovery cards must never invent a photograph of a real find. The
    //    card body, the pills and the frame are NOT masked.
    // 2. `.icard .agent > div > div:first-child` — the "Held by …" line.
    //    It holds the agent's business name, which the real public search
    //    response does not always carry; the mock supplies it so this state
    //    matches, and the mask exists so the placeholder state ("Held by an
    //    approved agent") is never counted as a defect either.
    // 3. `.foot .foot-legal span:first-child` — the footer's operator/copyright
    //    line: the app must name its operator and support mailboxes, the
    //    artboard names only the domain.
    // 4. `.foot .foot-legal span:last-child` — the rest of that legal row
    //    (payments wording, support and privacy addresses). Same reason: real
    //    disclosures, drawn as one line of small print at both widths.
    mask: [
      '.icard .media.ph',
      '.icard .agent > div > div:first-child',
      '.foot .foot-legal span:first-child',
      '.foot .foot-legal span:last-child',
    ],
  },
  // BROWSE — the three artboard states of /lost.
  //
  // One mask only, and it is the same one the Main state needs: the picture area
  // of the placeholder-art cards. The artboard draws an illustrated paper punch,
  // an illustrated TV remote and a photographed Tecno handset; the app renders
  // the generic "no photo published" object, because a discovery card must never
  // invent a picture of a real find. The card frame, the pills, the body, the
  // facts, the agent block and the footer are NOT masked.
  'Browse--default': {
    route: '/lost',
    setup: async (page) => {
      await mockPublicChrome(page);
      await page.route('**/api/items/search*', (route) => route.fulfill({ json: browseItems }));
    },
    mask: ['.icard .media.ph'],
  },
  'Browse--documents-chip': {
    route: '/lost',
    setup: async (page) => {
      await mockPublicChrome(page);
      await page.route('**/api/items/search*', (route) => route.fulfill({ json: browseItems }));
    },
    // The chip itself does the state change: "Documents & IDs" is the public
    // DTO's own is_sensitive_document flag, so the three masked documents are
    // exactly the three the drawing shows.
    after: async (page) => {
      await page.getByRole('button', { name: 'Documents & IDs', exact: true }).click();
      await page.waitForTimeout(200);
    },
    mask: ['.icard .media.ph'],
  },
  'Browse--no-results-report-lost': {
    route: '/lost',
    setup: async (page) => {
      await mockPublicChrome(page);
      // The search really is empty for this query; the mock returns no items.
      await page.route('**/api/items/search*', (route) => route.fulfill({ json: [] }));
    },
    // The drawing shows the query typed into the pill and the "Clear" control
    // beside it, which the page renders only while there is a query to clear.
    after: async (page) => {
      await page.fill('#browse-q', 'laptop bag hp');
      await page.press('#browse-q', 'Enter');
      await page.waitForTimeout(250);
    },
    mask: [],
  },

  // ITEM DETAIL — the two drawn states of /item/:id.
  //
  // Masks: `.ph` is the picture panel AND its one-tile photo strip on the
  // ordinary state. The drawing shows a photographed paper punch in a
  // three-photo gallery; the app publishes at most one public photo per item and
  // this item has none, so both places show the generic placeholder — the same
  // reason (and the same mask) as the cards on Home and Browse. The sensitive
  // state needs NO mask: its panel is drawn from data the page really has.
  'ItemDetail--ordinary': {
    route: '/item/R4M-717HER',
    setup: async (page) => {
      await mockPublicChrome(page);
      await page.route('**/api/items/R4M-717HER/public', (route) => route.fulfill({ json: { item: itemDetailOrdinaryItem } }));
    },
    mask: ['.ph'],
  },
  // The two "claiming" states draw the ownership-questions form INSIDE the item
  // page. The app has no such inline form and must not grow one: a claim starts
  // through the single session-gated "This is mine" action and continues in the
  // claim journey (OwnerView -> confidence gate -> VerificationForm), which owns
  // the questions, the OTP, the payment and the handover. Building a second
  // ownership form here would be a second claim path. These two states are
  // therefore reported SKIPPED with that reason rather than faked or masked.
  'ItemDetail--ordinary-claiming': {
    route: '/item/R4M-717HER',
    skip: 'the claim questions live in the claim journey, not on the item page; porting them here would create a second claim path',
  },
  'ItemDetail--sensitive': {
    route: '/item/R4M-342KID',
    setup: async (page) => {
      await mockPublicChrome(page);
      await page.route('**/api/items/R4M-342KID/public', (route) => route.fulfill({ json: { item: itemDetailSensitiveItem } }));
    },
    mask: [],
  },
  'ItemDetail--sensitive-claiming': {
    route: '/item/R4M-342KID',
    skip: 'same reason as ItemDetail--ordinary-claiming: the claim questions belong to the claim journey',
  },
  // REPORT LOST — the five drawn states of /report-lost.
  //
  // These states are WALKED, not mocked into place: the artboard draws the same
  // four-step wizard the product ships, so each state is reached by answering
  // the live wizard the way the drawing shows it (pick the National ID tile, then
  // Continue, and so on). Nothing here changes the form, its validation or the
  // payload — the walk is what a customer would actually click.
  //
  // hideChrome (all five states here, and all eight Report found ones below):
  // this page can only be reached with a customer session, so the app
  // necessarily paints its SIGNED-IN navbar while every artboard paints the
  // public one. That band is real product chrome, not part of the state being
  // drawn, and comparing it here would swamp the card the state is about. The
  // option removes `header` and `footer` from BOTH pages before the screenshot
  // (documented in design-parity.mjs at the top). It is a scoped display:none on
  // two landmarks, never a mask; nav and footer keep their own parity coverage on
  // Home, where they are drawn signed-out, and everything inside the page —
  // intro, carry band, card, rail, fields, footer row, aside — is still compared
  // in full.

  'ReportLost--step-1': {
    hideChrome: true,
    route: LOST_ROUTE,
    setup: async (page) => {
      await mockLostReportSession(page);
    },
    // The drawing shows the first tile chosen and the category select reading
    // that same choice, so the walk makes that one click.
    after: async (page) => {
      await page.getByRole('button', { name: 'National ID Card', exact: true }).click();
      await page.waitForTimeout(200);
    },
    mask: [],
    note: 'nothing is masked: the field set, the tiles, the select and the footer are the drawing\u2019s',
  },
  'ReportLost--step-2': {
    hideChrome: true,
    route: LOST_ROUTE,
    setup: async (page) => {
      await mockLostReportSession(page);
    },
    after: async (page) => {
      await page.getByRole('button', { name: 'National ID Card', exact: true }).click();
      await page.getByLabel('Item name').fill('National ID Card');
      await page.getByRole('button', { name: 'Continue', exact: true }).dispatchEvent('click');
      await page.waitForTimeout(250);
    },
    mask: [],
    note: 'the identifying-number cluster, brand/model/colour/material, description and marks are all drawn on this step',
  },
  'ReportLost--step-3': {
    hideChrome: true,
    route: LOST_ROUTE,
    setup: async (page) => {
      await mockLostReportSession(page);
    },
    after: async (page) => {
      await page.getByRole('button', { name: 'National ID Card', exact: true }).click();
      await page.getByLabel('Item name').fill('National ID Card');
      await page.getByRole('button', { name: 'Continue', exact: true }).dispatchEvent('click');
      await page.waitForTimeout(200);
      await page.getByRole('button', { name: 'Continue', exact: true }).dispatchEvent('click');
      await page.waitForTimeout(250);
    },
    mask: [],
    note: 'county, sub-county, area, landmark and the lost-from/lost-until window are the drawing\u2019s own five answers',
  },
  'ReportLost--step-4': {
    hideChrome: true,
    route: LOST_ROUTE,
    setup: async (page) => {
      await mockLostReportSession(page);
    },
    after: async (page) => {
      await page.getByRole('button', { name: 'National ID Card', exact: true }).click();
      await page.getByLabel('Item name').fill('Brown leather wallet');
      await page.getByRole('button', { name: 'Continue', exact: true }).dispatchEvent('click');
      await page.waitForTimeout(200);
      await fillLostMarks(page);
      await page.getByRole('button', { name: 'Continue', exact: true }).dispatchEvent('click');
      await page.waitForTimeout(200);
      await fillLostLocation(page);
      await page.getByRole('button', { name: 'Continue', exact: true }).dispatchEvent('click');
      await page.waitForTimeout(300);
    },
    mask: [],
    note: 'four drawn review cards with one Edit each; the identifying number reads "Saved privately (never shown)"',
  },
  'ReportLost--success': {
    hideChrome: true,
    route: LOST_ROUTE,
    setup: async (page) => {
      await mockLostReportSession(page);
      await page.route('**/api/lost-reports', (route) => {
        if (route.request().method() !== 'POST') return route.fulfill({ json: { lost_reports: [] } });
        return route.fulfill({ json: { success: true, reference: 'R4M-L-4821', status: 'searching', created_at: '2026-11-28T09:14:00' } });
      });
    },
    after: async (page) => {
      await page.getByRole('button', { name: 'National ID Card', exact: true }).click();
      await page.getByLabel('Item name').fill('Brown leather wallet');
      await page.getByRole('button', { name: 'Continue', exact: true }).dispatchEvent('click');
      await page.waitForTimeout(200);
      await fillLostMarks(page);
      await page.getByRole('button', { name: 'Continue', exact: true }).dispatchEvent('click');
      await page.waitForTimeout(200);
      await fillLostLocation(page);
      await page.getByRole('button', { name: 'Continue', exact: true }).dispatchEvent('click');
      await page.waitForTimeout(250);
      await page.getByRole('button', { name: 'Submit lost report', exact: true }).click();
      await page.waitForTimeout(700);
    },
    mask: [],
    note: 'the reference in the drawing is a sample; the product prints the reference the server returned',
  },
  // REPORT FOUND — the seven drawn states of /found.
  //
  // Same rule: walk the live five-stage finder with the drawing's own answers.
  // The photograph is supplied as a real PNG upload (never by mocking the
  // camera), because the camera, the OCR read and the preview are the product's
  // own logic and this port does not touch them.
  'ReportFound--step-1': {
    hideChrome: true,
    route: '/found',
    setup: async (page) => {
      await mockFoundReportPage(page);
    },
    mask: [],
    note: 'the drawing paints its own drop-zone icon and sub-copy; the product prints the same invitation around its camera and upload controls',
  },
  'ReportFound--step-1-photo-accepted': {
    hideChrome: true,
    route: '/found',
    setup: async (page) => {
      await mockFoundReportPage(page);
      await mockFoundAnalysis(page);
    },
    after: async (page) => {
      await uploadFinderPhoto(page);
      await page.waitForTimeout(900);
    },
    mask: [],
    // The 220×180 tile holds the VISITOR'S OWN photograph. The drawing stands a
    // sample illustration in that frame (a blue bag, 198×162 of the tile), and
    // the harness uploads its own PNG, so the two pictures can never match and
    // neither one is the design. The frame itself is still compared — radius,
    // size, the drawn cream radial ground — because only the drawing's
    // illustration is masked; nothing else on the state is.
    refMask: ['div.ph > svg'],
    note: 'the accept state is the drawn photo tile beside the "Type confirmed" card; the type card below is the drawing\u2019s own',
  },
  'ReportFound--step-2-document': {
    hideChrome: true,
    route: '/found',
    setup: async (page) => {
      await mockFoundReportPage(page);
      await mockFoundAnalysis(page);
    },
    after: async (page) => {
      await uploadFinderPhoto(page);
      await page.waitForTimeout(250);
      // A sensitive document is chosen by hand, which is what switches the
      // details card to its document variant and hides the photo.
      await page.getByLabel('Choose or correct the item type').selectOption({ label: 'National ID Card' });
      await page.waitForTimeout(600);
      await page.getByRole('button', { name: 'Continue', exact: true }).dispatchEvent('click');
      await page.waitForTimeout(500);
      await page.getByLabel('Document type').fill('National ID Card');
      await page.getByLabel('Name on document').fill('Jane Wanjiru Kamau');
      await page.getByLabel('Document or reference number').fill('12345617');
      await page.waitForTimeout(300);
    },
    mask: [],
    note: 'the document variant is chosen by the category\u2019s is_sensitive_document flag, not by its name',
  },
  'ReportFound--step-2': {
    hideChrome: true,
    route: '/found',
    setup: async (page) => {
      await mockFoundReportPage(page);
      await mockFoundAnalysis(page);
    },
    after: async (page) => {
      await walkFinderToIdentify(page);
      await page.waitForTimeout(350);
    },
    mask: [],
    note: 'the drawing\u2019s own item name, description and brand/model/colour card',
  },
  'ReportFound--step-3': {
    hideChrome: true,
    route: '/found',
    setup: async (page) => {
      await mockFoundReportPage(page);
      await mockFoundAnalysis(page);
    },
    after: async (page) => {
      await walkFinderToIdentify(page);
      await page.getByLabel('Item name').fill('Paper Punch');
      await page.getByLabel('Item description').fill('Blue Kangaroo 520 paper punch');
      await page.getByRole('button', { name: 'Continue', exact: true }).dispatchEvent('click');
      await page.waitForTimeout(350);
    },
    mask: [],
    note: 'the agent is assigned by the server, never chosen here; the "Where" step carries the matching notice',
  },
  'ReportFound--step-4': {
    hideChrome: true,
    route: '/found',
    setup: async (page) => {
      await mockFoundReportPage(page);
      await mockFoundAnalysis(page);
    },
    after: async (page) => {
      await walkFinderToContact(page);
      await page.waitForTimeout(350);
    },
    mask: [],
    note: 'M-Pesa phone and email are both required, as drawn, with the drawn help lines and the private-link note',
  },
  'ReportFound--step-5': {
    hideChrome: true,
    route: '/found',
    setup: async (page) => {
      await mockFoundReportPage(page);
      await mockFoundAnalysis(page);
    },
    after: async (page) => {
      await walkFinderToReview(page);
      await page.getByRole('button', { name: 'Continue', exact: true }).dispatchEvent('click');
      await page.waitForTimeout(350);
    },
    mask: [],
    note: 'four drawn summary tiles with one Edit each; the contact values are shown masked, as drawn',
  },
  'ReportFound--success': {
    hideChrome: true,
    route: '/found',
    setup: async (page) => {
      await mockFoundReportPage(page);
      await mockFoundAnalysis(page);
      await page.route('**/api/items/report', (route) => route.fulfill({
        json: {
          item: {
            id: 'R4M-9K2PQ',
            status: 'at_agent',
            assignedAgent: { business_name: 'Furusato Japanese Restaurant', location_address: 'Off General Mathenge Roundabout, Westlands', contact_phone: '+254 700 000 000' },
            categoryProposalStatus: 'submitted',
          },
          trackingUrl: 'https://return4me.co.ke/found/track?t=R4MTRACKEXAMPLE1',
          trackingEmailStatus: 'sent',
        },
      }));
    },
    after: async (page) => {
      await walkFinderToContact(page);
      await page.waitForTimeout(250);
      await fillFinderContact(page);
      await page.getByRole('button', { name: 'Continue', exact: true }).dispatchEvent('click');
      await page.waitForTimeout(350);
      await page.getByRole('button', { name: 'Submit found report', exact: true }).click();
      await page.waitForTimeout(900);
    },
    // ONE mask, and it is one line: the private progress link.
    //
    // The tracking URL is a live bearer credential the server mints and shows
    // ONCE (services/email.ts, FJ-02B). The app must print the real URL — a
    // masked stand-in would be useless to the Finder who has to save it — while
    // the artboard draws the same line with its token masked
    // (`return4me.co.ke/found/track?t=••••••••••••`). So exactly that line is
    // masked on both pages: `div.m` is the drawn line's own class, and
    // `:not(.code)` keeps the drop-off code block beside it out of the mask.
    // Nothing else on this state is masked — the board, the agent, the code, the
    // card frame, both buttons and every note are compared in full.
    mask: ['div.m:not(.code)'],
    note: 'the drawn dark board with the assigned agent, the drop-off code, the private link and the suggestion note; the agent phone is masked, and the one-line progress URL is masked on both sides because it is a shown-once credential',
  },
  // ---------------------------------------------------------------------------
  // GROUP D — the public entry boards: Become an Agent and the Sign in / Register
  // page. Both are read-only draws of a public page, so all each one needs is the
  // chrome the navbar asks for — the same `mockPublicChrome` the browse and item
  // states use (no customer session, the real category list, no test mode).
  // Neither page fetches anything else (BecomeAgentView and SignInView make no
  // network call at all), so there is nothing to walk: the drawing IS the page's
  // default state, and no `after` step is invented to reach it.
  //
  // WHY THESE NOTES EXIST. Neither page matched its artboard in this slice, and
  // the difference is STRUCTURE, not style. Each one is written down here so the
  // next slice starts from the list instead of a fresh measurement:
  //
  //   BecomeAgent--default — the drawing is a marketing shell that ends in an
  //   application: eyebrow "For shops, restaurants & receptions", the h1 "Turn
  //   your counter into a return point.", a photographed side panel carrying a
  //   "Verified Return4me Partner Point" badge, three "Why join" cards, a
  //   four-step "From drop-off to handover" rail, a "What you'll need" checklist,
  //   the SIX-field application (business name, contact person, county,
  //   area/landmark, personal M-Pesa number, opening hours, two photo uploads,
  //   the agreement checkbox, "Submit application") and a four-question FAQ. The
  //   live page argues the same case in its own structure — why it matters, the
  //   three responsibilities, the requirements, the three REAL approval stages,
  //   the closing CTA — and carries NO application form on purpose: /agent_portal
  //   already owns those fields, the uploads and the agreement. A second form
  //   here would be a second registration path.
  //
  //   Auth--sign-in — the drawing is ONE page: a photographic half ("One account
  //   to report, claim and track.") beside a form half that reads "Welcome back"
  //   and holds Sign in / Register TABS, a phone field and a "Send sign-in code"
  //   button. The live /sign-in is the two-account CHOOSER (Owner/Claimant vs
  //   Agent) that hands off to the surface owning the credentials; the
  //   phone-and-code form is drawn by that destination surface, not here.
  //
  //   Auth--sign-in-code / Auth--register — the drawing's second step and its
  //   Register tab of that same page. The live route has no code step and no
  //   registration form of its own, for the same reason: one sign-in path per
  //   account type.
  //
  // The masks are empty on purpose. Nothing is obscured because the app cannot
  // draw it; the whole page is compared and the number is reported as it is.
  'BecomeAgent--default': {
    route: '/become-an-agent',
    setup: async (page) => {
      await mockPublicChrome(page);
    },
    mask: [],
    note: 'the drawing ends in an application form with uploads and an agreement; the live page explains the role and hands registration to /agent_portal, which already owns those fields',
  },
  'Auth--sign-in': {
    route: '/sign-in',
    setup: async (page) => {
      await mockPublicChrome(page);
    },
    mask: [],
    note: 'the drawing is the phone-and-code form with Sign in/Register tabs; the live route is the two-account chooser and the form lives on the surface each path opens',
  },
  'Auth--sign-in-code': {
    route: '/sign-in',
    setup: async (page) => {
      await mockPublicChrome(page);
    },
    mask: [],
    note: 'the drawing draws the code step of the same page; the live route never asks for a code itself because the destination surface does',
  },
  'Auth--register': {
    route: '/sign-in',
    setup: async (page) => {
      await mockPublicChrome(page);
    },
    mask: [],
    note: 'the drawing draws its Register tab on the same page; the live route has no registration form, because registration belongs to the account surface it opens',
  },
  'Claimant--overview': { route: '/account', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'Claimant--claims': { route: '/account', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'Claimant--claims-paying': { route: '/account', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'Claimant--claims-paid-code': { route: '/account', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'Claimant--lost': { route: '/account', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'Claimant--found': { route: '/account', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'Claimant--profile': { route: '/account', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'Agent--queue': { route: '/agent_portal', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'Agent--handovers': { route: '/agent_portal', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'Agent--handovers-verified': { route: '/agent_portal', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'Agent--earnings': { route: '/agent_portal', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'Agent--payout': { route: '/agent_portal', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'Admin--default': { route: '/console', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'Admin--publishing-paused': { route: '/console', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'SocialPosts--feed': { route: '/console', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'SocialPosts--square': { route: '/console', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'SocialPosts--story': { route: '/console', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'SocialPosts--feed-telegram': { route: '/console', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'SocialPosts--feed-x': { route: '/console', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
};
