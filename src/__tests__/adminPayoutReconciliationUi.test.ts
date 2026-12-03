import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

// =============================================================================
// BATCH 2 — ADMIN UNRESOLVED-PAYOUTS UI BOUNDARY
// =============================================================================
// Static, file-text audit — the established pattern for frontend behaviour in
// this repository (no jsdom / React Testing Library exists here; see
// adminLostReportsUi.test.ts and claimsAdminUiBoundary.test.ts).
//
// The two things that matter most about this surface:
//
//   1. IT IS READ-ONLY. A payout whose provider outcome is unresolved may
//      already have moved money, so the console must have no way to resend,
//      refund or "mark paid" — the only correct action is a manual provider
//      check, which happens outside this platform.
//   2. IT IS DISCLOSED, NOT ALWAYS-ON. The overview already states the COUNT.
//      The rows behind it are read only when an operator asks to see them, so
//      an ordinary visit to this tab still costs exactly what it always did.
//
// (What the rows actually RENDER — masking, "missing is never zero", the
// fail-closed outcome labels — is pinned cell by cell in
// src/components/admin/payouts/__tests__/payoutReconciliationRendering.test.ts.)

const ROOT = path.resolve(__dirname, '../..');
const SRC = (p: string) => fs.readFileSync(path.resolve(ROOT, p), 'utf8');

const ADMIN_VIEW = 'src/components/AdminView.tsx';
const PANEL = 'src/components/admin/payouts/PayoutReconciliationPanel.tsx';
const TABLE = 'src/components/admin/payouts/PayoutReconciliationTable.tsx';
const CLIENT = 'src/services/adminPayoutReconciliationApi.ts';
// STAGE 4B — the Overview's "Unresolved Payouts" figure now renders inside the
// Overview's contained attention zone (Z1) instead of AdminView.tsx. The figure's
// own control therefore lives in that file, while AdminView still routes the
// zone's section request onto the tab state; the locality invariant below is
// asserted in the file that renders the figure, and the routing half in AdminView.
const OVERVIEW_ATTENTION = 'src/components/admin/dashboard/OverviewAttentionZone.tsx';

const adminView = SRC(ADMIN_VIEW);
const attentionZone = SRC(OVERVIEW_ATTENTION);
const panel = SRC(PANEL);
const table = SRC(TABLE);
const client = SRC(CLIENT);

function stripComments(s: string): string {
  return s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
}

/** De-comment AND de-string, so a token in prose or a fixture cannot mask code. */
function codeOnly(file: string): string {
  let s = stripComments(SRC(file));
  s = s.replace(/`(?:[^`\\]|\\.|\$\{[^}]*\})*`/g, '""');
  s = s.replace(/(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g, '""');
  return s;
}

describe('Batch 2 admin unresolved-payouts UI: the rows behind the figure are disclosed', () => {
  it('AdminView mounts the panel behind its own disclosure, not a new tab', () => {
    expect(adminView).toContain(
      "import PayoutReconciliationPanel, { PAYOUT_RECONCILIATION_PANEL_ID } from './admin/payouts/PayoutReconciliationPanel'",
    );
    expect(adminView).toContain('const [payoutReconciliationOpen, setPayoutReconciliationOpen] = useState(false);');
    expect(adminView).toContain('aria-expanded={payoutReconciliationOpen}');
    expect(adminView).toContain('aria-controls={PAYOUT_RECONCILIATION_PANEL_ID}');
    expect(adminView).toContain('onClick={() => setPayoutReconciliationOpen((open) => !open)}');
    // A real expanded/collapsed label, so the state is stated and not implied.
    expect(adminView).toContain("'View unresolved payout rows'");
    expect(adminView).toContain("'Hide unresolved payout rows'");
    // No second navigation surface: the disclosure adds no tab key.
    expect(adminView).not.toContain('payout_reconciliation');
  });

  it('the figure leads to the section that holds the rows, and the rows live there with their disclosure', () => {
    // PROGRAMME 1 changed WHERE the disclosure sits; it did not make the figure a
    // dead end. The unresolved-payout rows were promoted — with this disclosure
    // and this one panel — into the section the sidebar names "Payout Integrity",
    // so the guarantee is asserted in the two halves it now consists of:
    //
    //   1. the FIGURE still carries the LOCALITY bound: the control it renders
    //      must be within 2,000 characters (~1% of the file) of the label, so a
    //      figure moved to another card, another tab or another component still
    //      breaks this. STAGE 4B moved the figure into the Overview's attention
    //      zone, so the bound is asserted there — against the destination that
    //      file actually names — and AdminView is asserted to route that request
    //      onto the payouts tab, so the figure is still not a dead end;
    //   2. the DISCLOSURE, its `aria-expanded` state, the section id it points at
    //      and the single panel mount must all sit inside that section's slice.
    expect(attentionZone).toMatch(
      /label=\{'Unresolved Payouts'\}[\s\S]{0,2000}onOpenSection\('payouts'\)/,
    );
    expect(adminView).toContain('<OverviewAttentionZone');
    expect(adminView).toMatch(/onOpenSection=\{setActiveTab\}/);

    const sectionAt = adminView.indexOf("{activeTab === 'payouts' && (");
    const sectionEnd = adminView.indexOf("{activeTab === 'audit' && (", sectionAt);
    expect(sectionAt, 'the Payout Integrity section must exist').toBeGreaterThan(-1);
    expect(sectionEnd, 'the Audit Log section must follow it').toBeGreaterThan(sectionAt);
    const section = adminView.slice(sectionAt, sectionEnd);

    expect(section).toMatch(
      /aria-expanded=\{payoutReconciliationOpen\}[\s\S]{0,2000}aria-controls=\{PAYOUT_RECONCILIATION_PANEL_ID\}/,
    );
    expect(section).toMatch(
      /\{payoutReconciliationOpen && \(\s*<PayoutReconciliationPanel token=\{token\} \/>/,
    );
  });

  it('the flag is CLOSED by default and the panel is mounted ONLY while disclosed', () => {
    // Default false: the panel is the only reader of the endpoint, so a
    // collapsed disclosure must cost nothing at all.
    expect(adminView).toMatch(
      /const \[payoutReconciliationOpen, setPayoutReconciliationOpen\] = useState\(false\)/,
    );
    expect(adminView).toMatch(
      /\{payoutReconciliationOpen && \(\s*<PayoutReconciliationPanel token=\{token\} \/>/,
    );
    // Exactly one render site: nothing else can mount it unconditionally.
    expect(adminView.match(/<PayoutReconciliationPanel/g)?.length).toBe(1);
  });

  it('the panel carries the section id its disclosure points at', () => {
    expect(panel).toContain("export const PAYOUT_RECONCILIATION_PANEL_ID = 'payout-reconciliation-panel'");
    expect(panel).toContain('id={PAYOUT_RECONCILIATION_PANEL_ID}');
  });
});

describe('Batch 2 admin unresolved-payouts UI: only controlled verification is permitted', () => {
  it('the client exposes one list GET and one exceptional-verification POST only', () => {
    const raw = stripComments(SRC(CLIENT));
    expect(raw).toContain("method: 'GET'");
    expect(raw).toContain("method: 'POST'");
    expect(raw).not.toContain("method: 'PUT'");
    expect(raw).not.toContain("method: 'PATCH'");
    expect(raw).not.toContain("method: 'DELETE'");
    expect(raw.split('fetch(').length - 1).toBe(2);
    expect(raw).toContain('/manual-verify');
  });

  it('the panel reads the list and delegates the separate verification attestation', () => {
    const code = codeOnly(PANEL);
    expect(code.split('fetchUnresolvedPayouts(').length - 1).toBe(1);
    expect(code.split('submitManualPayoutVerification(').length - 1).toBe(1);
    expect(code).not.toContain('fetch(');
    expect(panel).toContain("loadingLabel={'Reading unresolved payouts'}");
    expect(panel).toContain('const refresh = useCallback(() => setReloadToken((n) => n + 1), []);');
  });

  it('the table delegates its sole action through the manual-verification callback', () => {
    const code = codeOnly(TABLE);
    expect(code).toContain('onManualVerify(row)');
    expect(code).toContain('onClick={() => onManualVerify(row)}');
    expect(code).not.toContain('fetch(');
    expect(code).not.toContain('axios.');
    expect(code).not.toContain('method:');
    expect(code).not.toContain('dangerouslySetInnerHTML');
  });

  it('names no payout execution, retry, refund or release operation', () => {
    for (const file of [PANEL, TABLE, CLIENT]) {
      const code = codeOnly(file);
      for (const verb of [
        'retryPayout',
        'resubmitPayout',
        'refundPayout',
        'markPayoutPaid',
        'sendPayout',
        'executeClaimSettlement',
      ]) {
        expect(code, file + ' must not name ' + verb).not.toContain(verb);
      }
    }
  });

  it('imports nothing from the database, the routes or the matching engine', () => {
    for (const file of [PANEL, TABLE, CLIENT]) {
      const sources = SRC(file).split(/\r?\n/).flatMap((line) => {
        const match = line.match(/from\s+['"]([^'"]+)['"]/);
        return match ? [match[1]] : [];
      });
      const bad = sources.filter((source) =>
        source.includes('db/') || source.includes('routes/') ||
        source.includes('server') || source.includes('Matching') ||
        source.includes('adminSafeViews')
      );
      expect(bad, file + ' must not import ' + bad.join(', ')).toEqual([]);
    }
  });

  it('never logs or injects markup', () => {
    for (const file of [PANEL, TABLE, CLIENT]) {
      const code = codeOnly(file);
      expect(code, file + ' must not log').not.toContain('console.log');
      expect(code, file + ' must not inject html').not.toContain('dangerouslySetInnerHTML');
    }
  });
});

describe('Batch 2 admin unresolved-payouts UI: missing is never zero', () => {
  it('renders the server-masked recipient only, never the raw payload field', () => {
    expect(client).toContain('recipientMasked: maskRecipientForDisplay(item.recipient)');
    expect(table).toContain('row.recipientMasked ?? NOT_RECORDED_TEXT');
    // The ONLY recipient expression is the masked one, so no future edit can
    // print the API's `recipient` value straight onto the screen.
    expect(codeOnly(TABLE)).not.toMatch(/row\.recipient(?!Masked)/);
  });

  it('states "not recorded" rather than blank or 0 for an absent value', () => {
    expect(table).toContain("export const NOT_RECORDED_TEXT = 'Not recorded'");
    expect(table).toContain('row.amountLabel');
    expect(table).toContain('!row.amountReported');
    expect(table).toContain('Age unknown');
    // The table writes out each field; it never spreads a row and never dumps JSON.
    expect(table).not.toMatch(/\{\.\.\.row\}/);
    expect(table).not.toContain('JSON.stringify');
  });

  it('shows the empty state ONLY after a successful read that returned no rows', () => {
    // loading -> skeleton; rows -> the table; error with no rows -> NOTHING.
    expect(panel).toMatch(/loading && !hasRows \? \(/);
    expect(panel).toMatch(/\) : hasRows \? \(/);
    expect(panel).toMatch(/\) : error \? null : \(/);
    expect(panel).toContain("title={'No unresolved payouts'}");
  });

  it('a failed refresh keeps the last good rows and says they may be stale', () => {
    expect(panel).toContain("<Banner kind={hasRows ? 'warning' : 'error'}>");
    expect(panel).toContain('may be out of date');
    // A deliberately cancelled read is silent: it is not a failure.
    expect(panel).toMatch(/err\.isAbort\) return;/);
  });

  it('bounds its requests: no polling, abort on unmount, newest read wins', () => {
    expect(panel).toContain('AbortController');
    expect(panel).toMatch(/return \(\) => controller\.abort\(\)/);
    expect(panel).toMatch(/requestId !== requestIdRef\.current/);
    expect(panel).not.toContain('setInterval');
    expect(panel).not.toContain('setTimeout');
  });
});
