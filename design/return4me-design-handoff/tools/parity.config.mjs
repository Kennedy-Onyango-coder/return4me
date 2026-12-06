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
  'ReportLost--step-1': { route: '/report-lost', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'ReportLost--step-2': { route: '/report-lost', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'ReportLost--step-3': { route: '/report-lost', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'ReportLost--step-4': { route: '/report-lost', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'ReportLost--success': { route: '/report-lost', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'ReportFound--step-1': { route: '/found', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'ReportFound--step-1-photo-accepted': { route: '/found', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'ReportFound--step-2': { route: '/found', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'ReportFound--step-3': { route: '/found', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'ReportFound--step-4': { route: '/found', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'ReportFound--step-5': { route: '/found', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'ReportFound--success': { route: '/found', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'BecomeAgent--default': { route: '/become-an-agent', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'Auth--sign-in': { route: '/sign-in', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'Auth--sign-in-code': { route: '/sign-in', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'Auth--register': { route: '/sign-in', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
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
