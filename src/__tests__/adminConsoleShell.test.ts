import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { ADMIN_SECTION_IDS } from '../components/admin/shell/adminNavRegistry';

// =============================================================================
// PHASE 9 — ADMIN CONSOLE SHELL (Requests 05, §10, §11)
// =============================================================================
// Source-level tripwires for the console redesign. The console is the most
// security-sensitive screen in the product, so these assertions cover BOTH the
// new presentation (sidebar, active state, "signed in as") and the parts that
// must not have changed (the authentication gate, the section set, the absence
// of fabricated administrator data).

const repoRoot = path.resolve(import.meta.dirname, '..', '..');
const read = (rel: string) => fs.readFileSync(path.resolve(repoRoot, rel), 'utf8');
const adminView = read('src/components/AdminView.tsx');
const indexCss = read('src/index.css');

/**
 * The sections the console really has, each backed by existing endpoints.
 *
 * PHASE 11A appended 'lost_reports': the admin lost-report list, backed by
 * GET /api/admin/lost-reports (routes/adminLostReports.ts). It is a real
 * section with a real endpoint, which is exactly what this list is for — it
 * exists to stop a section being added for a feature the backend does not have.
 *
 * PROGRAMME 1 appended 'payouts' and 'audit', on the same terms: 'payouts'
 * (Payout Integrity) reads the launch-policy verdict per hub from the dashboard
 * payload plus GET /api/admin/payout-reconciliation for the unresolved rows, and
 * 'audit' (Audit Log) reads GET /api/admin/audit-logs. Both endpoints exist and
 * both surfaces are read-only, so neither is an invented section.
 *
 * STAGE 3B-6B appended 'stranded_items': the READ-ONLY queue of items still
 * assigned to a hub the platform will not hand work to, backed by
 * GET /api/admin/stranded-items; its one action reuses the pre-existing audited
 * POST /api/admin/items/:id/unassign, so no endpoint was invented for it either.
 *
 * STAGE 3C appended 'notifications' — the section N9 registered and wrote a panel
 * for, which this console had never mounted. Its read is GET
 * /api/admin/notifications and its only write is the pre-existing single-row
 * POST /api/admin/notifications/:id/retry, both behind authenticateJWT +
 * requireCurrentAdminSession. No endpoint was invented to make it fit here.
 */
const REAL_SECTIONS = [
  'stats', 'agents', 'found_items', 'disputes', 'claims', 'ledger', 'review', 'categories', 'strikes',
  'lost_reports',
  'payouts', 'webhook_deliveries',
  'stranded_items',
  'notifications',
  'social',
  'security', 'audit',
] as const;

describe('admin sidebar (Request 05 / §11)', () => {
  it('renders the sections as a navigation landmark, not a bare div', () => {
    expect(adminView).toContain('r4m-admin-nav');
    expect(adminView).toContain('aria-label="Admin sections"');
  });

  it('exposes exactly the sections that already exist — no invented section', () => {
    expect([...ADMIN_SECTION_IDS].sort()).toEqual([...REAL_SECTIONS].sort());
    expect(adminView).toContain('ADMIN_NAV_GROUPS.map((group)');
    // ...and each one still renders a panel.
    for (const section of REAL_SECTIONS) {
      expect(adminView, `no panel for ${section}`).toContain(`activeTab === '${section}' &&`);
    }
  });

  it('marks the active section for assistive tech AND for the style layer', () => {
    // Never colour alone: the active section carries aria-current="page", which
    // the sidebar stylesheet turns into an accent bar plus a tint.
    expect(adminView).toContain('const active = activeTab === item.id;');
    expect(adminView).toContain("aria-current={active ? 'page' : undefined}");
    expect(indexCss).toContain('.r4m-admin-nav > button[aria-current=');
  });

  it('is a persistent desktop sidebar and a scrollable strip on small screens', () => {
    expect(indexCss).toMatch(/@media \(min-width: 1024px\) \{[\s\S]{0,400}\.r4m-admin-nav \{/);
    expect(indexCss).toMatch(/\.r4m-admin-nav \{[\s\S]{0,400}flex-direction: column;/);
    expect(indexCss).toMatch(/\.r4m-admin-nav \{[\s\S]{0,400}position: sticky;/);
    // The pre-existing horizontal behaviour stays the default (mobile) case.
    // UX-15B swapped the raw stone-200 border for the appearance border token;
    // the layout contract this pins (flex strip, bottom border, horizontal
    // overflow, hidden scrollbar) is unchanged.
    expect(adminView).toMatch(/className="r4m-admin-nav flex border-b border-\[var\(--appearance-border\)\] overflow-x-auto scrollbar-none"/);
    // The layout wrapper is what puts the nav beside the content on desktop.
    expect(adminView).toContain('lg:grid lg:grid-cols-[236px_minmax(0,1fr)] lg:gap-8 lg:items-start');
  });
});

describe('the console still states who is signed in, truthfully (§10)', () => {
  it('shows the session identifier, falling back to the generic word only', () => {
    expect(adminView).toContain('readAdminSessionIdentity');
    expect(adminView).toContain('adminIdentityLabel');
    expect(adminView).toContain('{adminLabel}');
    // No fabricated identity fields anywhere in the console header.
    for (const invented of ['last login', 'lastLogin', 'adminAvatar', 'admin.email', 'profilePhoto']) {
      expect(adminView, `fabricated identity field: ${invented}`).not.toContain(invented);
    }
  });

  it('never renders the access token', () => {
    expect(adminView).not.toMatch(/>\s*\{token\}\s*</);
    expect(adminView).not.toMatch(/\{adminToken\}/);
    // The token is only ever used as an Authorization header.
    expect(adminView).toMatch(/Authorization: `Bearer \$\{token\}`/);
  });

  it('offers an explicit sign-out that clears the session', () => {
    expect(adminView).toContain('onClick={() => setToken(null)}');
  });

  it('keeps the authentication gate exactly where it was', () => {
    // The redesign must not have moved the console behind anything weaker: the
    // passcode gate still renders whenever there is no token.
    expect(adminView).toContain('{!token && (');
    expect(adminView).toContain('Admin Authentication');
    expect(adminView).toContain('pendingTwoFactorToken');
  });

  it('uses the official Return4me wordmark as the signed-out login brand', () => {
    const loginBranch = adminView.slice(
      adminView.indexOf('{!token && ('),
      adminView.indexOf('{token && dashboardLoading'),
    );

    expect(loginBranch).toContain('src="/assets/logo_wordmark_transparent.png"');
    expect(loginBranch).toContain('alt="Return4me"');
    expect(loginBranch).toMatch(/className="[^"]*w-auto[^"]*object-contain/);
    // The generic shield is still used functionally elsewhere in the console,
    // but it must not remain the primary mark on the signed-out login screen.
    expect(loginBranch).not.toContain('<ShieldCheck');
    // Branding must not displace the real heading or weaken the 2FA branch.
    expect(loginBranch).toContain('<h1');
    expect(loginBranch).toContain('Admin Authentication');
    expect(loginBranch).toContain('pendingTwoFactorToken');
  });

  it('keeps the emergency-pause controls visible on every section', () => {
    // The safety controls deliberately live outside the section panels, so they
    // travelled with the layout change rather than ending up inside one tab.
    const pauseHandler = adminView.indexOf('handleTogglePause');
    const gridStart = adminView.indexOf('lg:grid lg:grid-cols-[236px_minmax(0,1fr)]');
    expect(pauseHandler).toBeGreaterThan(-1);
    expect(gridStart, 'sidebar shell not found').toBeGreaterThan(-1);
    // The pause controls are rendered ABOVE the sidebar shell, i.e. still global.
    expect(pauseHandler).toBeLessThan(gridStart);
    expect(adminView).toContain('socialPublishingPaused');
  });
});
