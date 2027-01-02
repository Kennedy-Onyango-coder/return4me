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

// ---------------------------------------------------------------------------
// GROUP H — THE SIGNED-IN SURFACES (/account, /console, the appearance theme)
// ---------------------------------------------------------------------------
// Everything below is a HARNESS fixture: it is registered on the page's own
// network and never touches src/. Each payload mirrors a contract that already
// exists in the repository — /api/customer/me (services/customerAuth.ts),
// /api/customer/claims, /api/admin/dashboard and the read-only console windows —
// and the shapes are the ones scripts/audit-responsive.mjs asserts against those
// same contracts (claimListRow / agentRow / dashboardPayload / agentQueuePayload).
// Nothing is invented to make a page look finished: a state whose data the live
// console cannot draw is left NOT MAPPED with its reason.

// The console's identity chip derives the administrator from the session token
// (src/services/adminSession.ts). This is a syntactically valid, unverified,
// display-only session with no privileges, the same one the responsive audit
// uses, so the chip renders exactly as it does for a real one.
const ADMIN_JWT = (() => {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ username: 'design.parity.admin', role: 'admin' })}.paritysignature`;
})();

// One claim row exactly as GET /api/customer/claims publishes it. Only `status`
// changes between the drawn Claimant states, so the frames differ for the reason
// the designer drew them apart — a claim awaiting payment, a claim held in
// escrow, a claim settled — and not because the fixture changed shape.
const claimRow = (n, status, overrides = {}) => ({
  // The six Claimant artboards all depict the same single claim. Keep the
  // fixture aligned to that drawing instead of adding a second synthetic row.
  id: 'C-20931',
  status,
  is_active: true,
  created_at: '2026-12-03T10:12:00.000Z',
  updated_at: '2026-12-03T10:12:00.000Z',
  claimant_phone: '0712***678',
  verification_tier: 'standard',
  has_paid: status !== 'pending_payment',
  paid_at: status === 'pending_payment' ? null : '2026-12-05T11:20:00.000Z',
  payment_state: status === 'pending_payment' ? 'unpaid' : 'paid',
  financial_state: status === 'pending_payment' ? 'unpaid' : 'escrow_held',
  agent_confirmed_at: '2026-12-03T10:12:00.000Z',
  // Synthetic parity-only code; the production customer-safe claim projection
  // intentionally never includes collection credentials.
  collection_code: '482917',
  item: {
    id: 'R4M-342KID',
    category_id: 'national-id',
    category_name: 'National ID',
    category_name_en: 'National ID',
    item_name: 'National ID Card',
    recovery_fee: 300,
    location_description: 'Off General Mathenge Roundabout',
    status: 'at_agent',
    is_sensitive_document: true,
    flagged_for_review: false,
  },
  agent: {
    id: 'AGENT-1',
    business_name: 'Furusato Japanese Restaurant',
    location_address: 'Off General Mathenge Roundabout',
  },
  dispute: { state: 'none', id: null, role: null, snapshot_incomplete: false },
  ...overrides,
});

const CUSTOMER_ME = {
  customer: {
    id: 'PARITY-CUSTOMER',
    full_name: 'Jane Wanjiku',
    phone: '+254712345678',
    email: 'claimant@example.test',
    status: 'active',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  },
};
// Signed-out public chrome, the same state the artboards draw.
const mockPublicChrome = async (page) => {
  await page.route('**/api/categories', (route) => route.fulfill({ json: browseCategories }));
  await page.route('**/api/customer/me', (route) => route.fulfill({ status: 401, json: { error: 'Not signed in' } }));
  await page.route('**/api/dev/test-mode', (route) => route.fulfill({ json: { testModeEnabled: false } }));
};



/**
 * The signed-in claimant session.
 *
 * The real session is an httpOnly cookie (services/customerAuth.ts) resolved
 * through GET /api/customer/me, so the harness answers THAT endpoint the way the
 * server would for a signed-in browser. No token is written and no auth code is
 * touched: the page cannot tell this apart from a real session.
 */
const CLAIMANT_LOST_REPORT = {
  id: 'R4M-L-4790',
  status: 'active',
  category_id: 'electronics',
  item_name: 'Tecno smartphone',
  photo_url: null,
  county: 'Nairobi City',
  administrative_unit_id: null,
  administrative_unit_name: 'Starehe',
  location_area: 'Moi Avenue',
  location_landmark: null,
  lost_at_from: '2026-11-29T08:00:00.000Z',
  lost_at_to: null,
  brand: 'Tecno',
  model: 'Spark',
  colour: 'Black',
  material: null,
  description: 'Tecno smartphone with a dark case',
  distinctive_marks: 'Small scratch near the charging port',
  document_type: null,
  has_document_number: false,
  created_at: '2026-11-29T10:00:00.000Z',
  updated_at: '2026-11-29T10:00:00.000Z',
};
const CLAIMANT_MATCHES = {
  lost_report_id: CLAIMANT_LOST_REPORT.id,
  ownership_confirmed: false,
  notice: 'possible_matches_do_not_confirm_ownership',
  disclosure: {
    en: 'These are possible matches only. Similar details do not confirm ownership.',
    sw: 'Hizi ni zinazoweza kufanana pekee. Maelezo yanayofanana hayathibitishi umiliki.',
  },
  matches: [
    {
      id: 'R4M-717HER',
      category_id: 'electronics',
      item_name: 'Tecno Spark smartphone',
      photo_url: null,
      is_sensitive_document: false,
      document_name_fuzzy: null,
      found_county: 'Nairobi City',
      location_description: 'Moi Avenue · Starehe',
      description: 'Dark smartphone with a case',
      isDescriptionOnly: false,
      found_at: '2026-11-30T10:00:00.000Z',
      match_reasons: ['same_category', 'similar_location', 'similar_brand', 'similar_model'],
    },
    {
      id: 'R4M-801YER',
      category_id: 'electronics',
      item_name: 'Smartphone, grey',
      photo_url: null,
      is_sensitive_document: false,
      document_name_fuzzy: null,
      found_county: 'Nairobi City',
      location_description: 'Kencom · Starehe',
      description: 'Grey smartphone',
      isDescriptionOnly: false,
      found_at: '2026-12-01T10:00:00.000Z',
      match_reasons: ['same_category', 'similar_location'],
    },
  ],
};
const mockClaimantSession = async (page, claims = [claimRow(1, 'escrow_held')]) => {
  await page.route('**/api/customer/me', (route) => route.fulfill({ json: CUSTOMER_ME }));
  await page.route('**/api/customer/claims', (route) => route.fulfill({ json: { claims } }));
  await page.route('**/api/customer/notifications', (route) => route.fulfill({ json: { notifications: [] } }));
  // Playwright glob `*` does not cross `/`; keep the nested matches endpoint
  // on its own explicit route so it cannot escape to the real API during parity.
  await page.route('**/api/lost-reports/*/matches', (route) =>
    route.fulfill({ json: CLAIMANT_MATCHES }),
  );
  await page.route('**/api/lost-reports', (route) =>
    route.fulfill({ json: { lost_reports: [CLAIMANT_LOST_REPORT] } }),
  );
  await page.route('**/api/categories', (route) => route.fulfill({ json: browseCategories }));
  await page.route('**/api/dev/test-mode', (route) => route.fulfill({ json: { testModeEnabled: false } }));
};

/**
 * GROUP F — the signed-in AGENT session (`/agent_portal`).
 *
 * An agent's session is a localStorage token (`agent_token` — written by
 * `App.tsx:428`, the same key the app itself reads) plus one queue read. The mock
 * below writes that one key and answers the endpoint the server answers, exactly
 * as `mockAdminConsole` seeds `admin_token` above: no auth code, role guard or
 * endpoint is touched, and nothing here ships in the bundle.
 *
 * The queue payload is the real `AgentQueueResponse` (`src/types/agent.ts`):
 * `{ agent, earnings, pendingDropoffs, holdingItems }`. Every amount is a server
 * input here — the browser never derives money — and the row fields are the ones
 * `AgentHub.itemContextLabel` / `itemLocationLabel` / `ItemMetadata` read.
 */
const AGENT_SELF = {
  business_name: 'Furusato Japanese Restaurant',
  location_address: 'Off General Mathenge Roundabout, Westlands',
  payout_method_type: 'Personal M-Pesa',
  mpesa_till_or_paybill: '0722 ••• 410',
  shop_photo_url: null,
  has_shop_photo: true,
  has_id_document: true,
};

const AGENT_EARNINGS = {
  totalEarned: 12400,
  completedPayoutsCount: 9,
  pendingSettlementEarnings: 1600,
  pendingSettlementsCount: 1,
  disputedSettlementEarnings: 0,
  disputedSettlementsCount: 0,
  reviewRequiredEarnings: 0,
  reviewRequiredCount: 0,
};

const agentQueueRow = (n, over = {}) => ({
  id: `R4M-71${n}HQR`,
  status: 'awaiting_dropoff',
  category_id: 'national-id',
  category_name: 'National ID Card',
  description: 'National ID card in a navy wallet',
  location_description: 'Outside the market gate',
  county: 'Nairobi',
  found_area: 'Kamukunji',
  created_at: '2026-12-05T09:20:00.000Z',
  ...over,
});

const AGENT_QUEUE = {
  agent: AGENT_SELF,
  earnings: AGENT_EARNINGS,
  pendingDropoffs: [
    agentQueueRow(1),
    agentQueueRow(2, { id: 'R4M-712HQR', description: 'Paper punch', found_area: 'Starehe' }),
  ],
  holdingItems: [
    agentQueueRow(3, {
      id: 'R4M-713HQR',
      status: 'at_agent',
      category_name: 'Wallet',
      description: 'Brown leather wallet',
      associatedClaim: {
        id: 'CLAIM-7',
        status: 'awaiting_agent_confirmation',
        agent_confirmed_at: null,
        owner_identifying_details: null,
        security_answers: {},
      },
    }),
  ],
};

/** A payout destination on file, masked, with no change request in flight. */
const AGENT_PAYOUT_SETTINGS = {
  payout: {
    method: 'Personal M-Pesa',
    masked_destination: '0722 ••• 410',
    eligible: true,
    risk_class: 'standard',
    format_check_only: true,
    phone_ownership_verified: true,
    phone_ownership_verified_at: '2026-01-04T08:00:00.000Z',
    admin_call_attested: true,
    admin_call_attested_at: '2026-01-04T09:30:00.000Z',
  },
  verification: {
    verification_available: false,
    channel: 'none',
    configured_channel: 'none',
    reason: 'no_delivery_channel_configured',
    message: 'Phone verification is not available in this deployment: no SMS or WhatsApp delivery channel is configured. No verification code has been sent.',
  },
  pending_request: null,
  latest_request: null,
};

/**
 * The one agent session the GROUP F states share.
 *
 * `queue` is the whole answer to `GET /api/agents/queue`, so a state can stand in
 * an ACTIVE agent (the hub), or an applicant the server refuses with
 * `AGENT_PENDING_APPROVAL` (the vetting screen), without a second mock helper.
 */
const mockAgentSession = async (page, { queue = AGENT_QUEUE, queueFailure = null, payoutSettings = AGENT_PAYOUT_SETTINGS } = {}) => {
  await page.addInitScript(() => {
    try { window.localStorage.setItem('agent_token', 'parity.agent.token'); } catch { /* restricted storage */ }
  });
  await page.route('**/api/agents/queue', (route) => (
    queueFailure
      ? route.fulfill({ status: queueFailure.status || 403, json: { error: queueFailure.message, code: queueFailure.code } })
      : route.fulfill({ json: queue })
  ));
  await page.route('**/api/agents/payout-settings', (route) => route.fulfill({ json: payoutSettings }));
  await page.route('**/api/customer/me', (route) => route.fulfill({ json: { signedIn: false } }));
  await page.route('**/api/categories', (route) => route.fulfill({ json: browseCategories }));
  await page.route('**/api/dev/test-mode', (route) => route.fulfill({ json: { testModeEnabled: false } }));
};

/**
 * The appearance the artboard's DarkMode frames draw.
 *
 * The live AppearanceControl persists `return4me.appearance` through
 * persistAppearance() (src/utils/appearancePreference.ts) and the root element
 * carries `data-theme`. Writing the same key with the same accepted value before
 * the first paint is the app's own mechanism — not a style injected by the
 * harness — so the dark frame is measured against the app's dark theme.
 */
const mockAppearance = async (page, preference) => {
  await page.addInitScript((value) => {
    try { window.localStorage.setItem('return4me.appearance', value); } catch { /* restricted storage */ }
  }, preference);
  await page.route('**/api/items/search', (route) => route.fulfill({ json: mainDefaultItems }));
  await page.route('**/api/categories', (route) => route.fulfill({ json: browseCategories }));
  await page.route('**/api/stats', (route) => route.fulfill({ json: { activeAgentsCount: 42 } }));
  await page.route('**/api/customer/me', (route) => route.fulfill({ status: 401, json: { error: 'Not signed in' } }));
  await page.route('**/api/dev/test-mode', (route) => route.fulfill({ json: { testModeEnabled: false } }));
};

// ---------------------------------------------------------------------------
// THE ADMIN CONSOLE (/console)
// ---------------------------------------------------------------------------
// The console reads ONE dashboard payload for its counts and lists, plus the
// read-only window each section opens on entry. The rows below are the ones
// scripts/audit-responsive.mjs already exercises against those same endpoints, so
// a section is measured with the data the live console really renders — never
// with a guessed shape. The harness only opens screens; it never issues a POST.
/**
 * The verdict + owed-money fields a hub row carries on the Payout integrity
 * board, in the shape `adminSafeViews.ts` really ships (a whitelisted
 * `payout_eligibility`: `eligible`, `reason`, `risk_class`, `masked_destination`,
 * `summary` — the destination is ALREADY masked, and `'***'` is what the server
 * substitutes for anything unmasked).
 *
 * `eligible: true` with `risk_class: 'eligible'` is the ONLY way this console
 * renders a hub as payable, so the fixture states exactly that instead of a
 * sentence the mapping is expected to interpret.
 */
const eligibleHubFixture = {
  payout_eligibility: {
    eligible: true,
    reason: null,
    risk_class: 'eligible',
    masked_destination: '254712***678',
    summary: 'Format and method only. This is not a verification that the destination belongs to this hub.',
  },
  pending_earnings: 450,
  pending_earnings_count: 1,
};

const adminAgentRow = (n, status, payout = null) => ({
  id: `AGENT-${n}`,
  business_name: `Umoja Handover Hub ${n} Ltd`,
  contact_phone: '+254700000001',
  contact_email: 'hub@example.test',
  location_address: 'Kimathi Street, Nairobi',
  location_source: 'gps',
  coordinate_source: 'device',
  latitude: -1.2833,
  longitude: 36.8167,
  mpesa_till_or_paybill: '123456',
  payout_method_type: 'Till Number',
  status,
  refundable_deposit: 500,
  rating: 4.5,
  rating_count: 12,
  needs_manual_geocoding: false,
  warning_count: 2,
  last_warning_reason: 'Late handover',
  last_warning_at: '2026-02-02T00:00:00.000Z',
  created_at: '2026-01-01T00:00:00.000Z',
  total_earned: 3400,
  completed_payouts_count: 6,
  // A hub row carries its launch-policy verdict and the money already owed only
  // when the caller supplies them (`adminSafeViews.ts` maps `metrics` to
  // `payout_eligibility` / `pending_earnings`). The parity fixture supplies them
  // for the ONE state whose drawing shows a readable verdict (Payout integrity:
  // "Hub eligibility · Eligible"), so the live board renders the state the
  // artboard draws instead of its fail-closed "this console cannot read a
  // verdict" state — which is a real state, just not the one being compared.
  ...(payout || {}),
});


const adminItemRow = (n, status) => ({
  id: `ITEM-${n}`,
  category_id: 'national-id',
  category_name_en: 'National ID',
  photo_url: 'photo-key.jpg',
  ocr_extracted_number: `1234567${n}`,
  ocr_extracted_name: 'JOHN DOE',
  verified_category_id: 'national-id',
  verified_name: 'JOHN KAMAU',
  verified_document_number: `1234567${n}`,
  verification_status: 'verified',
  location_description: 'Kimathi Street, Nairobi CBD',
  found_county: 'Nairobi',
  finder_phone: '+254712345678',
  assigned_agent_id: 'AGENT-1',
  status,
  flaggedForReview: true,
  isDescriptionOnly: false,
  description: 'Found near the bus stop matatu stage',
  is_sensitive_document: true,
  agent_assignment_method: 'gps',
  agent_assignment_distance_km: 1.2,
  needs_manual_agent_reassignment: false,
  created_at: '2026-01-01T09:15:00.000Z',
  reputation: { total_reports: 3, rejected_reports: 0, autoFlag: false },
  admin_reputation: { total_reports: 3, rejected_reports: 0, autoFlag: false },
});

const adminDashboardPayload = ({ socialPublishingPaused = false, payoutVerdicts = false } = {}) => ({
  stats: {
    pendingAgentsCount: 2, itemsInReviewCount: 1, itemsAtAgentCount: 3,
    escrowHeldAmount: 2400, escrowHeldCount: 2, disputesOpenCount: 1, totalRevenue: 18600,
    // The server's own unresolved-payout count, which the Payout integrity tiles
    // print through the shared read-out module (an absent figure prints as the em
    // dash). Supplied for the one state that shows those tiles, so the tiles read a
    // figure the way the drawing's do.
    ...(payoutVerdicts ? { unresolvedPayoutsCount: 1 } : {}),
  },
  agents: [
    adminAgentRow(1, 'pending', payoutVerdicts ? eligibleHubFixture : null),
    adminAgentRow(2, 'active', payoutVerdicts ? eligibleHubFixture : null),
  ],
  disputes: [{
    id: 'DISPUTE-1',
    item_id: 'ITEM-1',
    created_at: '2026-02-12T08:00:00.000Z',
    resolved_by: null,
    resolved_claim_id: null,
    resolved_at: null,
    claimants: [
      { role: 'original', claim_id: 'CLAIM-1', owner_phone: '0712***678', claim_status: 'escrow_held', has_paid_escrow: true },
      { role: 'contesting', claim_id: 'CLAIM-2', owner_phone: '0700***321', claim_status: 'pending_payment', has_paid_escrow: false },
    ],
  }],
  items: [adminItemRow(1, 'awaiting_dropoff'), adminItemRow(2, 'at_agent'), adminItemRow(3, 'verified')],
  ledger: [1, 2, 3].map((n) => ({
    id: `LED-${n}`, claim_id: `CLAIM-${n}`, type: n === 1 ? 'platform_fee' : 'agent_payout',
    amount: 1200 + n, status: 'completed', created_at: '2026-02-11T12:00:00.000Z',
  })),
  pendingSettlements: [{
    claim_id: 'CLAIM-3', item_id: 'ITEM-3', settle_at: '2026-02-16T10:00:00.000Z',
    agent_business_name: 'Umoja Handover Hub 1 Ltd', agent_id: 'AGENT-1', finder_share: 800, amount: 1600,
  }],
  auditLogs: [{
    id: 'AUD-1', action: 'AGENT_APPROVED', admin_user: 'audit.admin',
    created_at: '2026-02-11T13:00:00.000Z', details: 'Approved agent AGENT-1',
  }],
  currentAdminTopEnabled: true,
  socialPublishingPaused,
});

/**
 * The signed-in console.
 *
 * `admin_token` is the app's own persistence (App.tsx handleSetAdminToken), so it
 * is written by an init script before the first paint rather than by reaching into
 * React. Every other answer below is a read-only endpoint the console calls on
 * entry; the console decides what to render from them exactly as it does in
 * production, and a section missing its data still renders missing.
 */
/**
 * The stranded-item queue the drawing paints (`AdminOps--stranded`).
 *
 * The console's default fixture answers this endpoint with an EMPTY queue, which is
 * an honest state but not the one the artboard draws: an empty queue cannot show the
 * six-column board, the panel or the pager, so the harness would be comparing a
 * populated drawing against a screen with nothing on it. This is the same documented
 * reason `payoutVerdicts` exists for the payout board - make the fixture supply the
 * state the drawing is actually in. Two rows, in the queue DTO's own shape, carrying
 * the two verdicts the drawing prints.
 */
const DRAWN_STRANDED_QUEUE = {
  headline: '2 items are stranded at hubs that cannot act.',
  generated_at: '2026-12-09T09:00:00.000Z',
  totals: { stranded: 2, releasable: 1, custody_review_required: 1, hubs: 1 },
  rows: [
    {
      item_id: 'R4M-512ABD', status: 'awaiting_dropoff', county: 'Nairobi',
      administrative_unit_id: 'Kamukunji', agent_id: 'hub-kamukunji',
      agent_business_name: 'Kamukunji Print Hub', agent_status: 'suspended',
      agent_actionable: false, agent_found: true,
      assigned_at: '2026-12-03T08:30:00.000Z', assignment_age_hours: 144,
      custody: 'not_yet_received',
      custody_note: 'The hub never recorded receiving this item.',
      releasable: true, refusal: null, review_required: false,
    },
    {
      item_id: 'R4M-498DEF', status: 'at_agent', county: 'Nairobi',
      administrative_unit_id: 'Kamukunji', agent_id: 'hub-kamukunji',
      agent_business_name: 'Kamukunji Print Hub', agent_status: 'suspended',
      agent_actionable: false, agent_found: true,
      assigned_at: '2026-12-01T09:00:00.000Z', assignment_age_hours: 192,
      custody: 'received_at_hub',
      custody_note: 'The hub recorded receiving this item on 1 December.',
      releasable: false,
      refusal: 'A hub that has recorded receiving this item cannot be released from here.',
      review_required: true,
    },
  ],
};

/**
 * The lost reports the drawing paints (`AdminOps--lost-reports`).
 *
 * Two things are fixed by this fixture. First, the console's default answer to
 * `GET /api/admin/lost-reports` was the WRONG SHAPE — `{ reports: [], total: 0 }`,
 * which is not what routes/adminLostReports.ts returns (`{ data, pagination }`),
 * so the section rendered its "latest read failed" state and the board was never
 * compared with the drawing at all. Second, the drawing is a POPULATED list: an
 * empty page cannot show the six-column table, the panel or the pager. Same
 * documented reason as `strandedQueue` / `payoutVerdicts` above.
 *
 * Every field below is one the admin-safe DTO publishes
 * (services/lostReportView.ts). No figure is invented: the four possible-match
 * states the board can print are all represented — one match, no matches, not
 * applicable (a closed report, whose count is null) and archived.
 */
const DRAWN_LOST_REPORTS = {
  data: [
    {
      id: 'LR-5521', status: 'active', category_id: 'wallet-with-contents',
      item_name: 'Brown leather wallet', photo_url: null,
      county: 'Nairobi City', administrative_unit_id: 'westlands',
      administrative_unit_name: 'Westlands',
      location_area: 'Sarit Centre', location_landmark: 'Main entrance',
      lost_at_from: '2025-11-28T14:00:00.000Z', lost_at_to: null,
      has_document_number: false, possible_match_count: 1,
      created_at: '2025-11-28T16:10:00.000Z', updated_at: null, archived_at: null,
    },
    {
      id: 'LR-5519', status: 'active', category_id: null,
      item_name: 'National ID Card', photo_url: null,
      county: 'Kiambu', administrative_unit_id: 'kikuyu',
      administrative_unit_name: 'Kikuyu',
      location_area: 'Kikuyu town', location_landmark: null,
      lost_at_from: '2025-12-05T08:30:00.000Z', lost_at_to: null,
      has_document_number: true, possible_match_count: 0,
      created_at: '2025-12-05T09:02:00.000Z', updated_at: null, archived_at: null,
    },
    {
      id: 'LR-5512', status: 'active', category_id: 'other',
      item_name: 'Laptop bag', photo_url: null,
      county: 'Mombasa', administrative_unit_id: 'nyali',
      administrative_unit_name: 'Nyali',
      location_area: 'City Mall', location_landmark: 'Parking',
      lost_at_from: '2025-12-04T18:00:00.000Z', lost_at_to: null,
      has_document_number: false, possible_match_count: 0,
      created_at: '2025-12-04T19:20:00.000Z', updated_at: null, archived_at: null,
    },
    {
      id: 'LR-5490', status: 'cancelled', category_id: 'smartphone',
      item_name: 'Phone', photo_url: null,
      county: 'Nairobi City', administrative_unit_id: 'starehe',
      administrative_unit_name: 'Starehe',
      location_area: 'Tom Mboya Street', location_landmark: null,
      lost_at_from: '2025-12-02T11:00:00.000Z', lost_at_to: null,
      has_document_number: false, possible_match_count: null,
      created_at: '2025-12-02T12:15:00.000Z', updated_at: null,
      archived_at: '2025-12-08T10:00:00.000Z',
    },
  ],
  pagination: { limit: 25, offset: 0, hasMore: false },
};

/**
 * The notification failure rows the drawing paints (`AdminOps--outbox`).
 *
 * Two things are fixed by this fixture. First, the console's default answer to
 * `GET /api/admin/notifications` carried `status: 'delivered'` and no `createdAt`,
 * and the route only ever returns the four FAILURE statuses (src/server.ts:6231),
 * so the console rendered `Unrecognised status — delivered` and `Not recorded` in
 * every cell: the harness was comparing a drawn board with a screen no operator can
 * reach. Second, the drawing is a POPULATED board - an empty window cannot show the
 * six-column table, the panel or the footer strip. Same documented reason as
 * `strandedQueue` / `lostReports` above.
 *
 * The two rows are the drawing's own two (`Today 09:58` / `Payment received` /
 * `a••••@gmail.com` / `3` / `Failed`, and `Today 08:12` / `Possible match` /
 * `w••••@yahoo.com` / `2` / `Bounced`), expressed in the vocabulary the console
 * actually has: a retryable failure on a type the server rebuilds, and a permanent
 * failure (the state a provider bounce is stored as). Both recipients are the
 * server's MASKED reference form; nothing here is a real address or number.
 */
const DRAWN_NOTIFICATION_OUTBOX = {
  notifications: [
    {
      id: 'MSG-88101', eventType: 'PAYMENT_RECEIVED', channel: 'email', provider: 'resend',
      status: 'retryable_failure', recipientReference: 'a••••@gmail.com',
      lastError: 'provider_550_mailbox_full', businessReference: 'CLM-2031',
      retryClass: 'reconstructable', retryable: true,
      attemptCount: 3, retryAttemptCount: 0,
      createdAt: '2026-12-09T09:58:00.000Z', updatedAt: '2026-12-09T09:58:00.000Z',
      sentAt: null, nextAttemptAt: '2026-12-09T10:30:00.000Z',
    },
    {
      id: 'MSG-88094', eventType: 'ITEM_HANDED_OVER', channel: 'email', provider: 'resend',
      status: 'permanent_failure', recipientReference: 'w••••@yahoo.com',
      lastError: 'provider_bounce_hard_mailbox_unavailable', businessReference: 'CLM-2028',
      retryClass: 'reconstructable', retryable: true,
      attemptCount: 2, retryAttemptCount: 0,
      createdAt: '2026-12-09T08:12:00.000Z', updatedAt: '2026-12-09T08:40:00.000Z',
      sentAt: null, nextAttemptAt: null,
    },
  ],
  retryableEventTypes: ['PAYMENT_RECEIVED', 'ITEM_HANDED_OVER', 'PICKUP_CODE', 'PICKUP_CODE_EMAIL'],
};

/**
 * The category rows the drawing paints (`AdminOps--categories-fees`).
 *
 * Two things are fixed by this fixture. First, the default answer to
 * `GET /api/admin/categories` is `browseCategories`, which is the PUBLIC shape
 * (`id` / `name_en` / `is_sensitive_document` / `sort_order`); the admin board reads
 * the complete record plus the derived `item_count` and `is_canonical`, so against
 * the public shape every fee, item count and lifecycle state would render as an em
 * dash. Second, the drawing is a POPULATED board - an empty list cannot show the
 * six-column table, the footer strip or the panel. Same documented reason as
 * `strandedQueue` / `lostReports` / `notificationOutbox` above.
 *
 * The three categories are the drawing's own (`National ID Card` 212 items and
 * sensitive, `Phones` 168, `Stationery` 0 and inactive) at its own KES 300 fee. Each
 * row is a FLAT admin override (`is_admin_modified: true` with explicit shares), so
 * the locked fee is the stored 300 and no ceiling arithmetic is implied by the
 * fixture. The fourth drawn row is the proposal below - a live board's proposal is a
 * real Finder/Agent suggestion, not a category row.
 */
const DRAWN_CATEGORIES = [
  {
    id: 'national-id-card', name_en: 'National ID Card', name_sw: '',
    total_fee: '300.00', finder_share: '99.00', agent_share: '75.00', platform_share: '126.00',
    is_sensitive_document: true, is_admin_modified: true, is_active: true,
    base_fee: '150.00', complexity_fee: '100.00', delay_fee: '50.00',
    ceiling_percent: '10.00', replacement_value_reference: '1500.00',
    finder_pct: '33.00', agent_pct: '25.00', platform_pct: '42.00',
    elevated_review: false, public_clue_style: 'national_id', sort_order: 1,
    item_count: 212, is_canonical: true,
  },
  {
    id: 'phones', name_en: 'Phones', name_sw: '',
    total_fee: '300.00', finder_share: '99.00', agent_share: '75.00', platform_share: '126.00',
    is_sensitive_document: false, is_admin_modified: true, is_active: true,
    base_fee: '150.00', complexity_fee: '100.00', delay_fee: '50.00',
    ceiling_percent: '10.00', replacement_value_reference: '0.00',
    finder_pct: '33.00', agent_pct: '25.00', platform_pct: '42.00',
    elevated_review: false, public_clue_style: 'generic', sort_order: 2,
    item_count: 168, is_canonical: true,
  },
  {
    id: 'stationery', name_en: 'Stationery', name_sw: '',
    total_fee: '300.00', finder_share: '99.00', agent_share: '75.00', platform_share: '126.00',
    is_sensitive_document: false, is_admin_modified: true, is_active: false,
    base_fee: '150.00', complexity_fee: '100.00', delay_fee: '50.00',
    ceiling_percent: '10.00', replacement_value_reference: '0.00',
    finder_pct: '33.00', agent_pct: '25.00', platform_pct: '42.00',
    elevated_review: false, public_clue_style: 'card', sort_order: 24,
    item_count: 0, is_canonical: false,
  },
];

/** The drawing's fourth row: a pending suggestion for a `Stationery` category. */
const DRAWN_CATEGORY_PROPOSALS = [
  {
    id: 'PROP-19', proposed_name: 'Stationery', status: 'pending',
    description: 'Reporters keep asking for a stationery bucket.',
    source_role: 'finder', source_item_id: 'R4M-90213',
    submitted_at: '2026-12-08T10:12:00.000Z',
  },
];

/**
 * The strike records the drawing paints (`AdminOps--payment-strikes`).
 *
 * The default answer to `GET /api/admin/payment-strikes` in this file was an EMPTY
 * list, so the state could never show the four-tile strip, the six-column table or
 * the panel - the same documented reason as `strandedQueue` / `lostReports` /
 * `notificationOutbox` / `DRAWN_CATEGORIES` above.
 *
 * The shapes are exactly what `db.getAllPaymentStrikes()` returns: the
 * `claim_payment_strikes` row (`phone_number`, `strike_count`, `last_strike_at`,
 * `is_cleared_by_admin`, the frozen `legacy_*` snapshot) PLUS the derived
 * `active_strike_count` the claims gate enforces. The two rows are the drawing's
 * own: three active strikes (blocked, last strike `4 Dec`) and two (one away from
 * the limit, last strike `3 Dec`). The second row's legacy baseline is null, which
 * is what a phone whose strikes were all recorded after the migration carries.
 */
const DRAWN_STRIKES = [
  {
    phone_number: '+254733123551', strike_count: 3, active_strike_count: 3,
    last_strike_at: '2026-12-04T09:20:00.000Z', is_cleared_by_admin: false,
    legacy_strike_count: 3, legacy_last_strike_at: '2026-12-04T09:20:00.000Z',
  },
  {
    phone_number: '+254711456220', strike_count: 2, active_strike_count: 2,
    last_strike_at: '2026-12-03T16:05:00.000Z', is_cleared_by_admin: false,
    legacy_strike_count: null, legacy_last_strike_at: null,
  },
];

const mockAdminConsole = async (
  page,
  {
    socialPublishingPaused = false,
    payoutVerdicts = false,
    strandedQueue = null,
    lostReports = null,
    notificationOutbox = null,
    categories = null,
    categoryProposals = null,
    strikes = null,
  } = {},
) => {
  await page.addInitScript((token) => {
    try { window.localStorage.setItem('admin_token', token); } catch { /* restricted storage */ }
  }, ADMIN_JWT);
  await page.route('**/api/admin/dashboard', (route) => route.fulfill({
    json: adminDashboardPayload({ socialPublishingPaused, payoutVerdicts }),
  }));
  await page.route('**/api/admin/settings/pause-status', (route) => route.fulfill({
    json: { success: true, statuses: { claimsPaused: false, socialPublishingPaused } },
  }));
  await page.route('**/api/admin/social-publications*', (route) => route.fulfill({ json: { publications: [] } }));
  await page.route('**/api/admin/audit-logs*', (route) => route.fulfill({
    json: { limit: 50, action: null, count: 0, items: [] },
  }));
  // GROUP H item 6 - the drawn `AdminOps--webhooks` board shows three attempts:
  // one authenticated and resolved, one authenticated but never completed with an
  // unresolved session, and one rejected. The shapes below are exactly what
  // `toAdminWebhookDeliveryView` emits; nothing here is a figure the endpoint does
  // not return (there is no total, so the board states none).
  await page.route('**/api/admin/webhook-deliveries*', (route) => route.fulfill({
    json: {
      success: true,
      data: [{
        id: 'WH-7710', provider: 'intasend', eventTopic: 'payment.complete',
        eventCategory: 'collection_complete', authenticated: true, status: 'reconciled',
        outcomeCode: 'matched_claim', retryable: false, httpStatus: 200, claimId: 'CLM-4821',
        paymentSessionId: 'PS-4821', providerInvoiceId: 'INV-9931', providerReference: 'REF-9931',
        payloadFingerprint: null, diagnostic: null, receivedAt: '2026-02-11T10:42:00.000Z',
        processedAt: '2026-02-11T10:42:01.000Z', incomplete: false,
        sessionResolution: 'resolved_by_this_delivery',
      }, {
        id: 'WH-7709', provider: 'intasend', eventTopic: 'payment.complete',
        eventCategory: 'collection_complete', authenticated: true, status: 'received',
        outcomeCode: null, retryable: true, httpStatus: 200, claimId: null,
        paymentSessionId: 'PS-7712', providerInvoiceId: null, providerReference: null,
        payloadFingerprint: null,
        diagnostic: 'Session PS-7712 has no matching claim yet; the callback was recorded and left open.',
        receivedAt: '2026-02-11T09:12:00.000Z', processedAt: null, incomplete: true,
        sessionResolution: 'session_not_found',
      }, {
        id: 'WH-7702', provider: 'intasend', eventTopic: 'payout.update',
        eventCategory: 'payout_update', authenticated: false, status: 'authentication_rejected',
        outcomeCode: 'signature_mismatch', retryable: false, httpStatus: 401, claimId: null,
        paymentSessionId: null, providerInvoiceId: null, providerReference: null,
        payloadFingerprint: null, diagnostic: 'Signature did not match the configured webhook secret.',
        receivedAt: '2026-02-10T22:05:00.000Z', processedAt: '2026-02-10T22:05:00.000Z',
        incomplete: false, sessionResolution: 'not_applicable',
      }],
      pagination: { limit: 25, offset: 0, hasMore: false },
    },
  }));
  await page.route('**/api/admin/agent-payout-destination-changes*', (route) => route.fulfill({
    json: { requests: [], has_more: false },
  }));
  await page.route('**/api/admin/stranded-items*', (route) => route.fulfill({
    json: strandedQueue ?? {
      headline: 'No items are currently stranded at inactive hubs.',
      generated_at: '2026-01-01T00:00:00.000Z',
      totals: { stranded: 0, releasable: 0, custody_review_required: 0, hubs: 0 },
      rows: [],
    },
  }));
  await page.route('**/api/admin/category-proposals*', (route) => route.fulfill({
    // GROUP H item 13 - the drawn board's fourth row IS a proposal, so the scene
    // supplies one; every other scene keeps the empty answer.
    json: categoryProposals ?? [],
  }));
  await page.route('**/api/admin/categories', (route) => route.fulfill({
    // GROUP H item 13 - `browseCategories` is the PUBLIC shape (id / name_en /
    // is_sensitive_document / sort_order). The admin board reads the COMPLETE
    // record plus `item_count` and `is_canonical` (db.getCategoriesWithUsage), so
    // the drawn scene supplies a fixture in that shape; without it the board would
    // print an em dash for every fee, item count and lifecycle state.
    json: categories ?? browseCategories,
  }));
  await page.route('**/api/admin/notifications', (route) => route.fulfill({
    // GROUP H item 12 — the endpoint's own envelope (`{ notifications, retryableEventTypes }`,
    // src/server.ts:6269-6289) and ONLY failure statuses. The earlier fixture answered a
    // delivered status the route never returns, so the board rendered "Unrecognised status".
    json: notificationOutbox ?? { notifications: [], retryableEventTypes: [] },
  }));
  await page.route('**/api/admin/payment-strikes', (route) => route.fulfill({
    // GROUP H item 14 - the drawn board is POPULATED (two people with active
    // strikes). Every other scene keeps the empty answer, which is what the route
    // returns for a platform with no strikes.
    json: { success: true, strikes: strikes ?? [] },
  }));

  await page.route('**/api/admin/refund-reconciliation', (route) => route.fulfill({
    json: { success: true, reclaimable: [], completed: [] },
  }));
  await page.route('**/api/admin/claims*', (route) => route.fulfill({
    json: { claims: [claimRow(1, 'escrow_held')], total: 1, page: 1, pageSize: 20, totalPages: 1 },
  }));
  await page.route('**/api/admin/agents*', (route) => route.fulfill({
    json: { agents: [adminAgentRow(1, 'pending'), adminAgentRow(2, 'active')], success: true, documents: [] },
  }));
  // GROUP H item 10 — the drawn `AdminOps--lost-reports` board. The shape is the
  // endpoint's own (`{ data, pagination }`, routes/adminLostReports.ts): the
  // earlier `{ reports, total, page }` answer was not a shape this client could
  // read, so the board only ever rendered its failed-read state under the harness.
  await page.route('**/api/admin/lost-reports*', (route) => route.fulfill({
    json: lostReports ?? { data: [], pagination: { limit: 25, offset: 0, hasMore: false } },
  }));
  // The section resolves category ids to names through the PUBLIC category list.
  await page.route('**/api/categories', (route) => route.fulfill({ json: browseCategories }));
  await page.route('**/api/customer/me', (route) => route.fulfill({ status: 401, json: { error: 'Not signed in' } }));
  await page.route('**/api/dev/test-mode', (route) => route.fulfill({ json: { testModeEnabled: false } }));
};

/**
 * The console mounts a section from `activeTab`, and the sidebar that sets it is
 * `.r4m-admin-nav > button`, in the order of ADMIN_SECTION_IDS
 * (src/adminNavRegistry.ts) — the audit navigates by the same index. The click
 * goes through the DOM so a collapsed drawer at 390 still switches section.
 */
const ADMIN_NAV = {
  stats: 0, claims: 1, ledger: 2, disputes: 3, payouts: 4, webhook_deliveries: 5,
  agents: 6, found_items: 7, stranded_items: 8, lost_reports: 9, review: 10,
  notifications: 11, social: 12, categories: 13, strikes: 14, security: 15, audit: 16,
};

const openAdminSection = async (page, section) => {
  const index = ADMIN_NAV[section];
  // The section strip is rendered from the admin session, so it can still be SHORT
  // when the route resolves. A click on an index that is not there yet is a silent
  // no-op: the console stays on Overview and the capture measures Overview against
  // the drawing - a failure that looks like the board's, not the harness's. Wait for
  // the button to exist, exactly as artifacts/probe-*.mjs learned to.
  await page.waitForFunction(
    (i) => document.querySelectorAll('.r4m-admin-nav > button').length > i,
    index,
    { timeout: 15000 },
  );
  await page.evaluate((i) => {
    const button = document.querySelectorAll('.r4m-admin-nav > button')[i];
    if (button) button.click();
  }, index);
  await page.waitForTimeout(400);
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

// ---------------------------------------------------------------------------
// THE CONSOLE'S STATES — AdminOps, AdminPublishing, SocialPosts
// ---------------------------------------------------------------------------
// The console is ONE route (/console) whose section is React state, so a state is
// reached by opening the section the drawing was taken from. The mapping is the
// section registry's own vocabulary (src/adminNavRegistry.ts) against the
// artboard's `sec` override:
//
//   overview → stats      claims → claims        ledger → ledger
//   disputes → disputes   payout → payouts       webhooks → webhook_deliveries
//   agents → agents       found → found_items    stranded → stranded_items
//   lost → lost_reports   review → review        outbox → notifications
//   categories → categories   strikes → strikes  admins → security
//   audit → audit
//
// Frames that are a row-level DETAIL or a DIALOG rather than a section are not
// measured here: the harness can open a section, but it has no row/dialog helper,
// so measuring one would report its parent section's pixels against a detail
// drawing — a number that says nothing about either. They are listed with that
// reason instead of being quietly dropped.
const consoleSection = (section, extra = {}) => ({
  route: '/console',
  setup: async (page) => { await mockAdminConsole(page); },
  after: async (page) => { await openAdminSection(page, section); },
  mask: [],
  ...extra,
});

const consoleNotMapped = (reason) => ({
  route: '/console',
  setup: async (page) => { await mockAdminConsole(page); },
  skip: reason,
  mask: [],
});

const CONSOLE_DETAIL_REASON = 'the drawing is a row-level detail/dialog opened from inside its section; the harness has section helpers but no row/dialog helper, so it is not measured rather than measured as its parent section';

const adminOpsStates = () => ({
  'AdminOps--overview': consoleSection('stats'),
  'AdminOps--claims': consoleSection('claims'),
  'AdminOps--ledger': consoleSection('ledger'),
  'AdminOps--disputes': consoleSection('disputes'),
  // The drawn board is NOT the state the section opens in: the drawing has its
  // right-hand panel OPEN on a selected row (PDC-031), not dashed and empty. The
  // harness therefore selects the first hub row before it measures, so the aside
  // renders the "hub selected" state instead of the empty one. The row the drawing
  // selects is a destination-change row - a queue this build's table does not hold
  // (see artifacts/mockup-corrections/payout-integrity.md) - so the reachable
  // equivalent is a hub row, and the correction is the drawing's, not the page's.
  //
  // `payoutVerdicts` is the one fixture difference this state asks for: the drawing
  // stacks hubs whose verdict it can PRINT ("Eligible · Till 5••••21 · 450 earned,
  // not paid"). A hub row only carries that verdict when the payload supplied it,
  // and the fail-closed reading ("this console cannot read a verdict") is a
  // different state - a true one, covered by the rendering tests, not the one the
  // artboard draws.
  'AdminOps--payout-integrity': consoleSection('payouts', {
    setup: async (page) => { await mockAdminConsole(page, { payoutVerdicts: true }); },
    after: async (page) => {
      await openAdminSection(page, 'payouts');
      await page.locator('table tbody tr:first-child th button').first().click();
      await page.waitForTimeout(150);
    },
  }),

  // The drawn board is NOT the state the section opens in: the drawing has its
  // right-hand panel OPEN on a delivery (WH-7710, "Processed and matched."), not
  // dashed and empty. As with payout-integrity above, the harness selects a row
  // before it measures, so the aside renders the "delivery selected" state the
  // artboard draws; the page itself still opens with nothing selected, and the
  // dashed empty panel is covered by the rendering tests.
  'AdminOps--webhooks': consoleSection('webhook_deliveries', {
    after: async (page) => {
      await openAdminSection(page, 'webhook_deliveries');
      await page.locator('table tbody tr:first-child td button').first().click();
      await page.waitForTimeout(150);
    },
  }),
  // The drawn board opens with its panel ALREADY filled (AGT-0121, "Awaiting a
  // decision."), not dashed and empty - and so does the port: `AdminView` keeps
  // "nobody has chosen yet" (`undefined`) apart from "closed by the
  // administrator" (`null`), so the board opens on the first hub the filters
  // return and the capture needs only the section opened. No row click, because
  // the drawn state is now the default state. `payoutVerdicts` is the one fixture
  // difference the state asks for: the panel prints the hub's launch-policy
  // verdict, and a hub row only carries one when the payload supplied it (the
  // fail-closed "cannot read a verdict" reading is a real state, just not a
  // drawn one).
  'AdminOps--agent-hub': consoleSection('agents', {
    setup: async (page) => { await mockAdminConsole(page, { payoutVerdicts: true }); },
    after: async (page) => {
      await openAdminSection(page, 'agents');
      await page.waitForTimeout(150);
    },
  }),

  'AdminOps--found-items': consoleSection('found_items'),
  'AdminOps--stranded': consoleSection('stranded_items', {
    // The drawing is a POPULATED queue; the console fixture's empty answer cannot
    // show the board it paints. Same documented reason as `payoutVerdicts` below.
    setup: async (page) => { await mockAdminConsole(page, { strandedQueue: DRAWN_STRANDED_QUEUE }); },
  }),
  'AdminOps--lost-reports': consoleSection('lost_reports', {
    // The drawing is a POPULATED page of reports, in all four match states; the
    // default fixture answers with an empty one. Same documented reason as
    // `strandedQueue` above.
    setup: async (page) => { await mockAdminConsole(page, { lostReports: DRAWN_LOST_REPORTS }); },
  }),
  'AdminOps--manual-review': consoleSection('review'),
  'AdminOps--outbox': consoleSection('notifications', {
    // The drawing is a POPULATED failure window; the default fixture answers with an
    // empty one (and used to answer a status the route never returns). Same documented
    // reason as `strandedQueue` / `lostReports` above.
    setup: async (page) => { await mockAdminConsole(page, { notificationOutbox: DRAWN_NOTIFICATION_OUTBOX }); },
  }),
  'AdminOps--categories-fees': consoleSection('categories', {
    // The drawing is a POPULATED taxonomy with a pending proposal as its fourth row;
    // the default fixture answers the public category shape, which carries no fee,
    // item count or lifecycle state. Same documented reason as `strandedQueue` above.
    setup: async (page) => {
      await mockAdminConsole(page, {
        categories: DRAWN_CATEGORIES,
        categoryProposals: DRAWN_CATEGORY_PROPOSALS,
      });
    },
  }),
  'AdminOps--payment-strikes': consoleSection('strikes', {
    // The drawing is a POPULATED strike board (two people, one blocked); the default
    // fixture answers an empty list, which can only paint the empty state. Same
    // documented reason as `strandedQueue` / `DRAWN_CATEGORIES` above.
    setup: async (page) => { await mockAdminConsole(page, { strikes: DRAWN_STRIKES }); },
  }),

  'AdminOps--administrators': consoleSection('security'),
  'AdminOps--audit-log': consoleSection('audit'),
  'AdminOps--claims-settle-dialog': consoleNotMapped(`${CONSOLE_DETAIL_REASON} (Ledger → settle)`),
  'AdminOps--dispute-adjudication': consoleNotMapped(`${CONSOLE_DETAIL_REASON} (Disputes → DSP-212)`),
  'AdminOps--payout-reauth-dialog': consoleNotMapped(`${CONSOLE_DETAIL_REASON} (Payout integrity → destination approve, which also needs the console re-authentication step)`),
  'AdminOps--agent-hub-detail': consoleNotMapped(`${CONSOLE_DETAIL_REASON} (Agent hub → AGT-0014)`),
  'AdminOps--agent-hub-pending-detail': consoleNotMapped(`${CONSOLE_DETAIL_REASON} (Agent hub → AGT-0120)`),
  'AdminOps--agent-warn-dialog': consoleNotMapped(`${CONSOLE_DETAIL_REASON} (Agent hub → warn)`),
  'AdminOps--found-item-detail': consoleNotMapped(`${CONSOLE_DETAIL_REASON} (Found items → R4M-342KFJ)`),
  'AdminOps--found-photo-zoom': consoleNotMapped(`${CONSOLE_DETAIL_REASON} (Found items → uploaded photo, full size)`),
  'AdminOps--found-reassign-dialog': consoleNotMapped(`${CONSOLE_DETAIL_REASON} (Found items → reassign)`),
  'AdminOps--found-withdraw-dialog': consoleNotMapped(`${CONSOLE_DETAIL_REASON} (Found items → withdraw)`),
  'AdminOps--lost-classify-dialog': consoleNotMapped(`${CONSOLE_DETAIL_REASON} (Lost reports → classify)`),
  'AdminOps--manual-review-detail': consoleNotMapped(`${CONSOLE_DETAIL_REASON} (Manual review → R4M-801YAI)`),
  'AdminOps--categories-form-dialog': consoleNotMapped(`${CONSOLE_DETAIL_REASON} (Categories → catalogue form)`),
});

// GROUP F — the agent portal (`/agent_portal`). The hub is a single page, so its
// five drawn frames have no per-frame live counterpart to compare against (see the
// note at the states that use this). Each entry now NAMES the section it draws, so
// the reason records which part of the live page the frame maps onto instead of one
// blanket sentence, and `mockAgentSession` supplies the session the frames need.
// Removing a `skip:` line after the restyle lands turns that entry into a measured
// state; leaving it in place is what keeps the run comparable today.
const agentFrameReason = (section) => ({
  route: '/agent_portal',
  setup: async (page) => { await mockAgentSession(page); },
  skip: `the agent hub is one page — queue, drop-offs, handovers, earnings and payout settings are stacked sections, not tabs — so a full-page capture cannot be compared with the "${section}" frame alone; the hub is measured once, as the page it is, by scripts/audit-responsive.mjs`,
  mask: [],
});

// AgentStates — the drawn board's own screens. Each one states what the live page
// really has (audit: artifacts/audit/AgentStates.md).
const agentStateReason = (reason, options = {}) => ({
  route: '/agent_portal',
  setup: async (page) => { await mockAgentSession(page, options); },
  skip: reason,
  mask: [],
});

// AdminPublishing and SocialPosts are drawn as a publishing workspace with its own
// tri-tab queue and feed/square/story/Telegram/X previews. The live console mounts
// ONE Social section, and the only publication envelope asserted anywhere in the
// repo is the empty one (`{ publications: [] }`), so a filled queue here would be
// a fixture being measured, not the app. Both boards are listed with that reason
// and become measurable when the workspace itself ships.
const PUBLISHING_REASON = 'the drawing is the publications workspace (queue / published / failed tabs with a selected document); the live console mounts one Social section, and the only publication envelope the repo asserts is the empty one — a filled queue would be a fixture, not the app';

const adminPublishingStates = () => ({
  'AdminPublishing--queue-awaiting': consoleNotMapped(PUBLISHING_REASON),
  'AdminPublishing--document-selected': consoleNotMapped(PUBLISHING_REASON),
  'AdminPublishing--published': consoleNotMapped(PUBLISHING_REASON),
  'AdminPublishing--failed': consoleNotMapped(PUBLISHING_REASON),
  'AdminPublishing--reject-dialog': consoleNotMapped(PUBLISHING_REASON),
  'AdminPublishing--takedown-dialog': consoleNotMapped(PUBLISHING_REASON),
});

// GROUP F — SocialPosts. The five frames are not five screens: they are the feed
// (4:5), square (1:1) and story (9:16) canvases of a social-art EXPORT STUDIO, plus
// the Telegram and X caption variants of the same canvas. The title is "Social post
// templates" and the strip under the controls says "Exports at 1080 × 1350"
// (reference/jsx/SocialPosts--feed.tsx:16-62). Nothing live renders a template, stores
// a caption or exports an image: the admin Social section is a publication DELIVERY
// monitor (`SocialPublicationMonitor`, AdminView.tsx:200) plus a server-enforced
// emergency pause (AdminView.tsx:3809-3825). See artifacts/audit/SocialPosts.md.
const SOCIAL_POSTS_REASON = 'the drawing is a social-art export studio (feed/square/story canvases plus per-platform captions, exported at 1080 × 1350); the live admin Social section is a delivery monitor and an emergency pause, and no image renderer, caption store or export route exists in this build';

const socialPostsStates = () => ({
  'SocialPosts--feed': consoleNotMapped(SOCIAL_POSTS_REASON),
  'SocialPosts--square': consoleNotMapped(SOCIAL_POSTS_REASON),
  'SocialPosts--story': consoleNotMapped(SOCIAL_POSTS_REASON),
  'SocialPosts--feed-telegram': consoleNotMapped(SOCIAL_POSTS_REASON),
  'SocialPosts--feed-x': consoleNotMapped(SOCIAL_POSTS_REASON),
});

// GROUP J — FinderExtra live-state fixtures. Tracking uses the real public route
// and the component's bearer-fragment contract; every token here is synthetic.
const FINDER_PARITY_TOKEN = 'A'.repeat(43);
const finderTrackingPayload = (statusLabel, completedCount) => ({
  tracking: {
    item_reference: 'R4M-717H',
    item_name: 'Blue paper punch',
    status_label: statusLabel,
    expires_at: '2027-01-01T12:00:00.000Z',
    milestones: [
      { key: 'received', label: 'Report received', completed: completedCount >= 1, occurred_at: '2026-12-01T09:00:00.000Z' },
      { key: 'assigned', label: 'Agent assigned', completed: completedCount >= 2, occurred_at: completedCount >= 2 ? '2026-12-01T10:00:00.000Z' : null },
      { key: 'dropped', label: 'Item dropped off', completed: completedCount >= 3, occurred_at: completedCount >= 3 ? '2026-12-02T09:00:00.000Z' : null },
      { key: 'collected', label: 'Item collected', completed: completedCount >= 4, occurred_at: completedCount >= 4 ? '2026-12-03T09:00:00.000Z' : null },
    ],
  },
});
const finderTrackingState = (statusLabel, completedCount, revoke = false) => ({
  route: `/found/track#${FINDER_PARITY_TOKEN}`,
  setup: async (page) => {
    await page.route('**/api/finder/tracking', (route) => route.fulfill({
      json: finderTrackingPayload(statusLabel, completedCount),
    }));
    if (revoke) {
      await page.route('**/api/finder/tracking/revoke', (route) => route.fulfill({
        status: 200,
        json: { success: true },
      }));
    }
  },
  ...(revoke ? {
    after: async (page) => {
      await page.getByRole('button', { name: 'Revoke this private link' }).click();
      await page.getByRole('button', { name: 'Confirm revocation' }).click();
      await page.getByRole('heading', { name: 'Tracking link revoked' }).waitFor();
    },
  } : {}),
  mask: [],
});

const finderCameraSetup = async (page, mode) => {
  await mockPublicChrome(page);
  await page.addInitScript((cameraMode) => {
    const track = { stop() {}, getCapabilities: () => ({}) };
    const stream = {
      getTracks: () => [track],
      getVideoTracks: () => [track],
    };
    const mediaDevices = {
      getUserMedia: async () => {
        if (cameraMode === 'permission-pending') return new Promise(() => {});
        if (cameraMode === 'permission-denied') throw new DOMException('Permission denied', 'NotAllowedError');
        if (cameraMode === 'unavailable') throw new DOMException('No camera', 'NotFoundError');
        return stream;
      },
      enumerateDevices: async () => [{ kind: 'videoinput' }],
    };
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: mediaDevices });
    // The fixture stream is intentionally synthetic. Stub only the media
    // element boundary so the production component still owns acquisition,
    // capture, preview, accept and teardown.
    Object.defineProperty(HTMLMediaElement.prototype, 'srcObject', {
      configurable: true,
      get() { return this.__parityStream ?? null; },
      set(value) { this.__parityStream = value; },
    });
    HTMLMediaElement.prototype.play = async () => {};
    if (cameraMode === 'captured') {
      Object.defineProperty(HTMLVideoElement.prototype, 'videoWidth', { configurable: true, get: () => 640 });
      Object.defineProperty(HTMLVideoElement.prototype, 'videoHeight', { configurable: true, get: () => 480 });
      Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
        configurable: true,
        value: () => ({ drawImage() {} }),
      });
      Object.defineProperty(HTMLCanvasElement.prototype, 'toDataURL', {
        configurable: true,
        value: () => 'data:image/jpeg;base64,ZmFrZQ==',
      });
    }
  }, mode);
};
const openFinderCamera = async (page) => {
  await page.getByRole('button', { name: /take.*photo/i }).click();
};

const EMAILS_PARITY_REASON = 'transactional emails are rendered and delivered by server-side builders, not as browser routes; comparing the homepage against inbox artboards would be a false parity result. Verify each builder as HTML/plain-text output and the three social preview image outputs in dedicated service tests instead.';
const emailsNotMapped = () => ({ route: '/', skip: EMAILS_PARITY_REASON, mask: [] });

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
  // The Auth page is the one page here that DOES make network calls: the drawn
  // form runs the customer flow /account already runs (`POST /api/customer/login`
  // then `/api/customer/login/verify`, and `/api/customer/register`). The code
  // step and the Register tab therefore need an `after` step that uses the drawn
  // controls, and the code step needs the login endpoint answered the way the
  // server answers it — a `message`, and no session (verification issues the
  // httpOnly cookie). No token is written and no auth code is touched.
  //
  // GROUP D audit and correction record. The drawing is a public marketing
  // shell, not a second authentication or registration surface:
  //
  //   BecomeAgent--default — the drawing is the specification and the page now
  //   prints it: the hero with its "Apply to become an agent" action, the three
  //   "Why join" cards, the four-step rail, the five requirements, the drawn
  //   #apply card (frame, eyebrow, heading, paragraph) and the FAQ head/answer,
  //   plus the board's own partner footer. The three reference copies are the
  //   immutable 612ccb6f artboard.
  //
  //   The drawn application FORM is not built (DRAWN-NOT-LIVE, bucket (c)):
  //   its six fields, its two uploads and its consent checkbox are recorded in
  //   docs/drawing-corrections.md with their line numbers in all three copies,
  //   and the live card replaces them with the three real registration steps and
  //   one primary real link to /agent_portal — the only registration, sign-in,
  //   consent and document-upload surface. That is the one band of this board
  //   allowed to differ; every other band is the drawing.
  //
  //   Auth--sign-in / Auth--sign-in-code / Auth--register — three states of the
  //   SAME live page (/sign-in), reached by the drawn controls: the phone field
  //   and "Send sign-in code", then the code field; and the Register tab. The
  //   page is the drawing's full-bleed split artboard and runs the customer flow
  //   in place (the same endpoints, bodies, rate limits and cookie session as the
  //   /account gate). The live-only account copy the drawing does not carry is
  //   kept verbatim in the collapsed "Agent or administrator?" disclosure at the
  //   foot of the form half, so the page keeps the drawn height.
  //
  // The masks remain empty. The complete element inventory, LIVE-ONLY copy and
  // DRAWN-NOT-LIVE copy/file/line evidence are recorded in docs/group-d-audit.md
  // and docs/drawing-corrections.md.
  'BecomeAgent--default': {
    route: '/become-an-agent',
    setup: async (page) => {
      await mockPublicChrome(page);
    },
    mask: [],
    note: 'the drawing is the specification again: the page prints the drawn hero Apply action, the three drawn responsibility cards, the drawn five requirements, the drawn #apply card (frame, heading, paragraph) and the drawn FAQ answer; the drawn application FORM is NOT built (DRAWN-NOT-LIVE, documented) so the page hands registration to /agent_portal and the card carries the three real registration steps plus one real link to that surface, the only registration, sign-in, consent and document-upload surface',
  },
  'Auth--sign-in': {
    route: '/sign-in',
    setup: async (page) => {
      await mockPublicChrome(page);
    },
    mask: [],
    note: 'the drawn split artboard as a whole page: the photo half with the logo on it, and the form half carrying the heading, the sub line, the Sign in / Register tabs, the phone field, the Send button, its helper and the drawn account note. The live-only account copy the drawing does not carry sits in the collapsed "Agent or administrator?" disclosure at the foot of the form half. Step 2f applied the recorded bucket-b correction to the LEFT-PANEL PARAGRAPH on all three Auth boards (docs/drawing-corrections.md): the artboard used to draw "Owners, finders, agents and administrators all sign in here. You are taken to the right dashboard for your role.", which is false of this page — administrators sign in at /console, agents at /agent_portal (src/App.tsx:266-271), and /sign-in signs customers in with a phone and a one-time code — so the seven drawn copies now print the sentence the page really prints (src/components/SignInView.tsx:254-261) inside the same paragraph box. Nothing on the page changed. Measured 0.09% at 1440 (900 ref / 900 live) and 0.30-0.39% at 390 (1061 ref / 1061 live) on three consecutive runs, nothing masked, threshold untouched',
  },
  'Auth--sign-in-code': {
    route: '/sign-in',
    setup: async (page) => {
      await mockPublicChrome(page);
      // The drawn "Send sign-in code" posts the phone number; the server answers
      // with the message the page prints and issues no session until the code is
      // verified, so only the message is answered here. The string is the one the
      // /api/customer/login handler in src/server.ts really returns — an earlier
      // version of this mock answered with a shorter message the endpoint never
      // sends, which measured a panel production cannot produce. Printing a
      // shortened version of that sentence in the CLIENT instead was measured too
      // (0.84% at 1440, 2.38% at 390) and rejected: the sentence is the endpoint's
      // designed guidance to the account itself (src/server.ts:2069-2071), so
      // re-wording it in the page would drop the "otherwise verify your email
      // address first" branch for exactly the visitors who need it.
      // The drawing is corrected to draw that same sentence, inside the panel div
      // it already had (bucket b, docs/drawing-corrections.md): Step 2e changed
      // mockup-source/Auth.dc.html:62, reference/html/Auth--sign-in-code.html:53
      // and reference/jsx/Auth--sign-in-code.tsx:45-47 from the false one-line
      // sample ("Code sent to j••••@gmail.com. It expires in 10 minutes.") to the
      // endpoint sentence, so the artboard no longer promises an address the
      // endpoint never names or a ten-minute life that is really five. Nothing
      // here masks anything.
      await page.route('**/api/customer/login', (route) => route.fulfill({
        json: { message: 'If this account has a verified email address, a sign-in code has been sent to it. Otherwise, verify your email address first.' },
      }));
    },
    after: async (page) => {
      await page.fill('#auth-phone', '0712345678');
      await page.getByRole('button', { name: 'Send sign-in code' }).click();
      await page.waitForSelector('#auth-code');
    },
    mask: [],
    note: 'the same drawn page on its code step, reached by the drawn phone field and Send button: the sent panel, the "6-digit code" field with Change number, Verify and sign in, and the drawn resend line with its countdown. The panel prints what /api/customer/login answers, verbatim (src/server.ts:2069-2071), and the drawing now draws the endpoint sentence: Step 2e applied that bucket-b correction to the three drawing files (docs/drawing-corrections.md), so the artboard no longer claims an address the endpoint never names or a ten-minute life that is really five. The sample it replaced, kept in the record so the change is reversible, was "Code sent to j****@gmail.com. It expires in 10 minutes." Two of its claims cannot be printed — the endpoint deliberately does not name the address a code went to, because that would confirm the account exists, and the drawn ten-minute life is really five (src/services/customerAuth.ts:38) — which is why the correction is applied to the drawing and never to the page. The statement is two lines at 440px and three at 310px where the sample is one line, so the drawn and live panels are now the same height at both widths: the 390 artboard grew 21px to 1143px, the height the live page already had. The live-only account copy the drawing does not carry stays recorded LIVE-ONLY. Step 2f also applied the recorded bucket-b left-panel caption correction (docs/drawing-corrections.md), the same edit on all three Auth boards. Measured 0.13-0.16% at 1440 (900 ref / 900 live) and 0.37-0.46% at 390 (1143 ref / 1143 live) on three consecutive runs, nothing masked, threshold untouched',
  },
  'Auth--register': {
    route: '/sign-in',
    setup: async (page) => {
      await mockPublicChrome(page);
    },
    after: async (page) => {
      await page.getByRole('tab', { name: 'Register' }).click();
      await page.waitForSelector('#auth-first');
    },
    mask: [],
    note: 'the same drawn page on its Register tab: First / Last name, phone, email with its helper, the Terms / Privacy line and Create account. The register row is a statement, not a control — no register contract accepts a consent field, so a tick could do nothing or add a refusal the server does not have — and the restored drawing still draws that control: Step 1 put the approved artboards back byte-for-byte (612ccb6f, docs/drawing-corrections.md), so the artboard carries the 20px consent checkbox labelled "I agree to the Terms of Use and Privacy Policy." while the page keeps the truthful statement, which measures 411.5px in the drawing own 440px column against the old label 454.5px. The earlier edit that drew the statement in the same 26px row (0.64% at 1440, 1.51% at 390) stays recorded and unapplied. Step 2f applied the OTHER recorded bucket-b correction on this board — the left-panel paragraph — to all seven Auth drawing copies (docs/drawing-corrections.md): at 390 the drawn caption was 6 350 of this board differing pixels (1.22% of the page), the same three lines with different words, and it was the one band that held the register above the gate. Nothing on the page changed. Measured 0.31% at 1440 (900/900) and 0.86 / 0.78 / 0.86% on three consecutive runs at 390 (1331/1331), nothing masked, threshold untouched',
  },
  // ---------------------------------------------------------------------------
  // GROUP G — StaffAuth and Support. Each state uses the existing route and
  // endpoint; API responses below are Playwright-only fixtures and never ship.
  // ---------------------------------------------------------------------------
  'StaffAuth--admin-password': {
    route: '/console',
    setup: async (page) => { await mockPublicChrome(page); },
    mask: [],
  },
  'StaffAuth--admin-2fa': {
    route: '/console',
    setup: async (page) => {
      await mockPublicChrome(page);
      await page.route('**/api/auth/admin-login', (route) => route.fulfill({
        status: 200,
        json: { requiresTwoFactor: true, pendingToken: 'parity-admin-pending-token' },
      }));
    },
    after: async (page) => {
      await page.locator('#admin-username').fill('parity.admin');
      await page.locator('#admin-passcode').fill('fixture-password');
      await page.locator('.r4m-staff-auth-card form').evaluate((form) => form.requestSubmit());
      await page.waitForSelector('#admin-2fa-code');
    },
    mask: [],
  },
  'StaffAuth--admin-error': {
    route: '/console',
    setup: async (page) => {
      await mockPublicChrome(page);
      await page.route('**/api/auth/admin-login', (route) => route.fulfill({
        status: 401,
        json: { error: 'Incorrect administrator credentials.' },
      }));
    },
    after: async (page) => {
      await page.locator('#admin-username').fill('parity.admin');
      await page.locator('#admin-passcode').fill('wrong-password');
      await page.locator('.r4m-staff-auth-card form').evaluate((form) => form.requestSubmit());
      await page.getByText('Incorrect administrator credentials.').waitFor();
    },
    mask: [],
  },
  'StaffAuth--admin-locked': {
    route: '/console',
    setup: async (page) => {
      await mockPublicChrome(page);
      await page.route('**/api/auth/admin-login', (route) => route.fulfill({
        status: 429,
        headers: { 'Retry-After': '900' },
        json: { error: 'Too many administrator sign-in attempts. Please wait 15 minutes and try again.' },
      }));
    },
    after: async (page) => {
      await page.locator('#admin-username').fill('parity.admin');
      await page.locator('#admin-passcode').fill('fixture-password');
      await page.locator('.r4m-staff-auth-card form').evaluate((form) => form.requestSubmit());
      await page.waitForSelector('.r4m-staff-auth-lockout-timer');
    },
    mask: [],
    note: 'The live limiter is IP/network-scoped, not account-scoped. The timer comes from the real Retry-After response header; the heading therefore says sign-in temporarily limited rather than claiming an account-level lock.',
  },
  'StaffAuth--admin-expired': {
    route: '/console',
    setup: async (page) => {
      await mockAdminConsole(page);
      // Replace the helper's normal dashboard success fixture with a 401. This
      // is the same authenticated request; only its test response changes.
      await page.unroute('**/api/admin/dashboard');
      await page.route('**/api/admin/dashboard', (route) => route.fulfill({
        status: 401,
        json: { error: 'Administrator session expired.' },
      }));
    },
    after: async (page) => { await page.waitForSelector('.r4m-staff-auth-expired'); },
    mask: [],
  },
  'StaffAuth--agent-phone': {
    route: '/agent_portal',
    setup: async (page) => { await mockPublicChrome(page); },
    mask: [],
  },
  'StaffAuth--agent-code': {
    route: '/agent_portal',
    setup: async (page) => {
      await mockPublicChrome(page);
      await page.route('**/api/auth/request-otp', (route) => route.fulfill({
        status: 200,
        json: { success: true, message: 'Verification code sent.' },
      }));
    },
    after: async (page) => {
      await page.locator('#agent-phone').fill('0712345678');
      await page.getByRole('button', { name: 'Sign in', exact: true }).click();
      await page.waitForSelector('#agent-otp');
    },
    mask: [],
  },
  'StaffAuth--agent-error': {
    route: '/agent_portal',
    setup: async (page) => {
      await mockPublicChrome(page);
      await page.route('**/api/auth/request-otp', (route) => route.fulfill({
        status: 200,
        json: { success: true, message: 'Verification code sent.' },
      }));
      await page.route('**/api/auth/verify-otp', (route) => route.fulfill({
        status: 400,
        json: { error: 'Invalid or expired verification code. Please request a new code.' },
      }));
    },
    after: async (page) => {
      await page.locator('#agent-phone').fill('0712345678');
      await page.getByRole('button', { name: 'Sign in', exact: true }).click();
      await page.waitForSelector('#agent-otp');
      await page.locator('#agent-otp').fill('1234');
      await page.getByRole('button', { name: 'Verify and continue' }).click();
      await page.getByText('Invalid or expired verification code. Please request a new code.').waitFor();
    },
    mask: [],
    note: 'The live agent OTP is four digits and the verification endpoint does not return a remaining-attempt count. The four-digit input and server error are retained; the artboard six-digit/2-attempt counter is not fabricated.',
  },
  'Support--help': {
    route: '/help',
    setup: async (page) => { await mockPublicChrome(page); },
    mask: [],
  },
  'Support--privacy': {
    route: '/privacy',
    setup: async (page) => { await mockPublicChrome(page); },
    mask: [],
  },
  'Support--terms': {
    route: '/terms',
    setup: async (page) => { await mockPublicChrome(page); },
    mask: [],
  },
  'Support--activate-loading': {
    route: '/activate-email?token=parity-customer-token',
    setup: async (page) => {
      await mockPublicChrome(page);
      // A pending promise creates the real loading state without an outstanding
      // network request, so the parity runner can still reach network-idle.
      await page.addInitScript(() => {
        const original = window.fetch.bind(window);
        window.fetch = (input, init) => {
          const url = typeof input === 'string' ? input : input?.url || '';
          if (url.endsWith('/api/customer/activate')) return new Promise(() => {});
          return original(input, init);
        };
      });
    },
    mask: [],
  },
  'Support--activate-success': {
    route: '/activate-email?token=parity-customer-token',
    setup: async (page) => {
      await mockPublicChrome(page);
      await page.route('**/api/customer/activate', (route) => route.fulfill({
        status: 200,
        json: { success: true },
      }));
    },
    mask: [],
  },
  'Support--activate-expired': {
    route: '/activate-email?token=parity-customer-token',
    setup: async (page) => {
      await mockPublicChrome(page);
      await page.route('**/api/customer/activate', (route) => route.fulfill({
        status: 400,
        json: { error: 'Invalid or expired activation token.' },
      }));
    },
    mask: [],
  },
  'Support--agent-activated': {
    route: '/activate-agent-email?token=parity-agent-token',
    setup: async (page) => {
      await mockPublicChrome(page);
      await page.route('**/api/agents/activate', (route) => route.fulfill({
        status: 200,
        json: { operational: true },
      }));
    },
    mask: [],
  },
  'Support--not-found': {
    route: '/__parity_not_found__',
    mask: [],
  },
  'Support--crash': {
    route: '/help',
    setup: async (page) => {
      await mockPublicChrome(page);
      // Abort only the lazy HelpView chunk. React.lazy rejects and the real
      // App ErrorBoundary catches it; no production-only crash switch is added.
      await page.route('**/assets/HelpView-*.js', (route) => route.abort());
    },
    mask: [],
  },
  'Support--offline': {
    route: '/help',
    setup: async (page) => {
      await mockPublicChrome(page);
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
      });
    },
    mask: [],
  },
  // ---------------------------------------------------------------------------
  // GROUP H — THE DRAWN SIGNED-IN BOARDS
  // ---------------------------------------------------------------------------
  // CLAIMANT (/account). The account surface keeps its section in the URL
  // (`?section=` — CustomerDashboard#readAccountSectionFromLocation), so the five
  // drawn sections are reached by route, not by a click. The session, the claims
  // and the notifications come from the fixtures above; the frames differ because
  // the claim really is in a different state, which is what the designer drew.
  'Claimant--overview': {
    route: '/account',
    setup: async (page) => {
      await mockClaimantSession(page, [
        claimRow(1, 'pending_payment', { financial_state: 'unpaid' }),
      ]);
    },
    mask: [],
  },
  'Claimant--claims': {
    route: '/account?section=claims',
    setup: async (page) => {
      await mockClaimantSession(page, [claimRow(1, 'pending_payment', { financial_state: 'unpaid' })]);
    },
    mask: [],
  },
  'Claimant--claims-paying': {
    route: '/account?section=claims',
    setup: async (page) => {
      // The claim the drawing shows awaiting payment: unpaid, no escrow yet.
      await mockClaimantSession(page, [
        claimRow(1, 'pending_payment', { financial_state: 'unpaid' }),
      ]);
    },
    mask: [],
  },
  'Claimant--claims-paid-code': {
    route: '/account?section=claims',
    setup: async (page) => {
      // Paid, held in escrow, agent confirmed — the state in which the handover
      // code is issued.
      await mockClaimantSession(page, [claimRow(1, 'escrow_held')]);
    },
    mask: [],
  },
  'Claimant--lost': {
    route: '/account?section=lost',
    setup: async (page) => {
      await mockClaimantSession(page);
    },
    mask: [],
  },
  'Claimant--profile': {
    route: '/account?section=security',
    setup: async (page) => {
      await mockClaimantSession(page);
    },
    mask: [],
  },

  // AGENT (/agent_portal). The drawn board splits the hub into five frames, but the
  // live hub is ONE page: queue, drop-offs, handovers, earnings and payout settings
  // are stacked sections of the same screen, with no tabs and no URL of their own.
  // Comparing a full-page capture against one frame would report the height of the
  // other four frames as a defect, and cropping the capture between frames would be
  // a harness judgement about where a frame ends. The hub is measured as the single
  // surface it is by scripts/audit-responsive.mjs; these five are listed with that
  // reason rather than given a number nobody could act on.
  'Agent--queue': agentFrameReason('queue, drop-off code, Review/Reject'),
  'Agent--handovers': agentFrameReason('holding items awaiting a handover'),
  'Agent--handovers-verified': agentFrameReason('holding items whose handover is confirmed'),
  'Agent--earnings': agentFrameReason('earnings (completed and pending settlement)'),
  'Agent--payout': agentFrameReason('payout settings'),

  // GROUP F — AgentStates. The drawn board is four screens of the portal; the live
  // page has one of them (see artifacts/audit/AgentStates.md).
  //
  // `vetting` IS reachable: a pending applicant's queue read fails with
  // `AGENT_PENDING_APPROVAL` and AgentView renders the queue-failure card with the
  // heading "Application pending approval" (AgentView.tsx:1216-1247) — the same
  // card the drawing's timeline would restyle. `payout change pending` is reachable
  // too, but only as the `pending_request` block of the ACTIVE hub's payout card.
  // `rejected` has NO live state at all: no agent DTO carries a rejection reason, a
  // reviewer, a decision time or a re-application path.
  'AgentStates--vetting': agentStateReason(
    'reachable live, but only as one card inside the hub page: the applicant\'s queue read fails with AGENT_PENDING_APPROVAL and AgentView renders the queue-failure card, so a full-page capture cannot be compared with the drawn timeline page until that card is restyled to it',
    { queueFailure: { code: 'AGENT_PENDING_APPROVAL', message: 'Your application is still being reviewed. We will email you when a decision is made.' } },
  ),
  'AgentStates--rejected': agentStateReason(
    'no live state exists: no agent endpoint or DTO carries a rejection reason, a reviewer name, a decision timestamp or a list of things to fix, and there is no re-application path — building the screen would invent all four',
  ),
  'AgentStates--payout-pending': agentStateReason(
    'reachable live, but only as the pending_request block of the active hub\'s payout settings card, so a full-page capture cannot be compared with the drawn standalone page until the card is restyled to it',
    {
      payoutSettings: {
        ...AGENT_PAYOUT_SETTINGS,
        pending_request: {
          id: 'PDC-9',
          agent_id: 'AGENT-1',
          status: 'pending_admin_approval',
          masked_proposed_destination: '0712 ••• 662',
          proposed_payout_method: 'Personal M-Pesa',
          destination_format_eligible: true,
          phone_verification: 'verified',
          phone_verified_at: '2026-12-06T09:20:00.000Z',
          attestation: 'attested',
          attested_at: '2026-12-06T10:00:00.000Z',
          attestation_method: 'phone_call',
          admin_approval: 'not_requested',
          admin_approved_at: null,
          admin_rejected_at: null,
          rejection_reason: null,
          created_at: '2026-12-06T09:20:00.000Z',
          expires_at: '2026-12-20T09:20:00.000Z',
          activated_at: null,
          can_activate: false,
          activation_blockers: [],
        },
      },
    },
  ),
  'AgentStates--policies': agentStateReason(
    'the drawn screen is a standalone policies page; live, the same links are a nav inside the active hub ("Agent policies and support", AgentView.tsx:1387-1399), so a full-page capture cannot be compared with it',
  ),

  // ADMIN (/console). The drawn default state IS the Overview section, and the
  // paused-publishing frame is that same console with social publishing paused.
  'Admin--default': consoleSection('stats'),
  'Admin--publishing-paused': {
    route: '/console',
    setup: async (page) => { await mockAdminConsole(page, { socialPublishingPaused: true }); },
    after: async (page) => { await openAdminSection(page, 'social'); },
    mask: [],
  },

  // THE REST OF THE CONSOLE BOARDS — reachable sections in adminOpsStates(), and
  // the boards with no live counterpart yet in adminPublishingStates() /
  // socialPostsStates(), each carrying its own reason.
  ...adminOpsStates(),
  ...adminPublishingStates(),
  ...socialPostsStates(),

  // GROUP J — private tracking states are reachable without an account.
  'FinderExtra--track-start': finderTrackingState('Report received', 1),
  'FinderExtra--track-dropped': finderTrackingState('Item dropped off', 3),
  'FinderExtra--track-done': finderTrackingState('Item collected', 4),
  'FinderExtra--track-revoked': finderTrackingState('Report received', 1, true),
  'FinderExtra--track-unavailable': {
    route: `/found/track#${FINDER_PARITY_TOKEN}`,
    setup: async (page) => {
      await page.route('**/api/finder/tracking', (route) => route.fulfill({
        status: 404,
        json: { error: 'Tracking link unavailable' },
      }));
    },
    mask: [],
  },

  // The camera is a modal inside the real /found report wizard, not a separate
  // page. These fixtures exercise browser permission/device branches and capture
  // using synthetic MediaStreams; no report submission is made by the harness.
  'FinderExtra--cam-permission': {
    route: '/found',
    setup: async (page) => { await finderCameraSetup(page, 'permission-pending'); },
    after: async (page) => {
      await openFinderCamera(page);
      await page.getByText('Preparing the camera…').waitFor();
    },
    mask: [],
  },
  'FinderExtra--cam-viewfinder': {
    route: '/found',
    setup: async (page) => { await finderCameraSetup(page, 'viewfinder'); },
    after: async (page) => {
      await openFinderCamera(page);
      await page.getByRole('button', { name: 'Capture' }).waitFor();
    },
    mask: [],
  },
  'FinderExtra--cam-captured': {
    route: '/found',
    setup: async (page) => { await finderCameraSetup(page, 'captured'); },
    after: async (page) => {
      await openFinderCamera(page);
      await page.getByRole('button', { name: 'Capture' }).waitFor();
      await page.getByRole('button', { name: 'Capture' }).click();
      await page.getByText('Photo captured').waitFor();
    },
    mask: [],
  },
  'FinderExtra--cam-blocked': {
    route: '/found',
    setup: async (page) => { await finderCameraSetup(page, 'permission-denied'); },
    after: async (page) => {
      await openFinderCamera(page);
      await page.getByText(/Camera access was blocked/).waitFor();
    },
    mask: [],
  },
  'FinderExtra--cam-uploading': {
    route: '/found',
    skip: 'The live camera hands one in-memory JPEG to FinderView; image analysis and the single report POST belong to the five-stage form, not a camera upload screen. The artboard uploading state cannot be reached as a standalone live camera state without inventing a second upload path.',
    mask: [],
  },

  // Emails are server-rendered output, not a browser page. Keep every artboard
  // state explicitly accounted for while service-level output tests cover them.
  'Emails--signin': emailsNotMapped(),
  'Emails--activate': emailsNotMapped(),
  'Emails--match': emailsNotMapped(),
  'Emails--claimcode': emailsNotMapped(),
  'Emails--pickup': emailsNotMapped(),
  'Emails--paid': emailsNotMapped(),
  'Emails--handed': emailsNotMapped(),
  'Emails--finder': emailsNotMapped(),
  'Emails--agentpay': emailsNotMapped(),
  'Emails--phone': emailsNotMapped(),
  'Emails--email': emailsNotMapped(),
  'Emails--delete': emailsNotMapped(),
  'Emails--admin': emailsNotMapped(),
  'Emails--og-item': emailsNotMapped(),
  'Emails--og-document': emailsNotMapped(),
  'Emails--og-default': emailsNotMapped(),

  // DARK MODE (/). The drawn pair is the home page under the app's own dark and
  // light themes; the only content the harness stands in for is the same sample
  // cards Main--default already uses. The one mask is Main--default's: the picture
  // area of the placeholder-art cards.
  'DarkMode--dark': {
    route: '/',
    setup: async (page) => { await mockAppearance(page, 'dark'); },
    mask: ['.icard .media.ph'],
  },
  'DarkMode--light': {
    route: '/',
    setup: async (page) => { await mockAppearance(page, 'light'); },
    mask: ['.icard .media.ph'],
  },
};

