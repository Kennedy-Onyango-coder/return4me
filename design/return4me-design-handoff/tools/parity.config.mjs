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
  'Browse--default': { route: '/lost', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'Browse--documents-chip': { route: '/lost', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'Browse--no-results-report-lost': { route: '/lost', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'ItemDetail--ordinary': { route: '/item/R4M-717HER', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'ItemDetail--ordinary-claiming': { route: '/item/R4M-717HER', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'ItemDetail--sensitive': { route: '/item/R4M-717HER', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
  'ItemDetail--sensitive-claiming': { route: '/item/R4M-717HER', /* setup: async (page) => {}, after: async (page) => {}, mask: [] */ },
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
