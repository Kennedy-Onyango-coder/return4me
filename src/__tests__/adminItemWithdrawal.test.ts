import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';

const root = path.resolve(__dirname, '../..');
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

describe('Admin item removal is a retained, audited withdrawal — not hard deletion', () => {
  const database = read('src/db/database.ts');
  const server = read('src/server.ts');
  const lostRoutes = read('src/routes/adminLostReports.ts');

  it('withdraws found listings with a transaction, actor, reason and audit record', () => {
    const start = database.indexOf('public async adminWithdrawFoundItem(');
    const end = database.indexOf('public async getItems()', start);
    const method = database.slice(start, end);
    expect(start).toBeGreaterThanOrEqual(0);
    expect(method).toContain('drizzleDb.transaction');
    expect(method).toContain('withdrawn_at: new Date()');
    expect(method).toContain('withdrawn_by: adminUser');
    expect(method).toContain('withdrawal_reason: reason.trim()');
    expect(method).toContain('logAuditInTx');
    expect(method).toContain('has_claim_history');
    expect(method).toContain('has_unresolved_dispute');
    expect(method).not.toContain('.delete(');
  });

  it('refuses claim, dispute, claimed, legal-hold and suspected-stolen cases', () => {
    const start = database.indexOf('public async adminWithdrawFoundItem(');
    const end = database.indexOf('public async getItems()', start);
    const method = database.slice(start, end);
    expect(method).toContain("['claimed', 'suspected_stolen', 'legal_hold']");
    expect(method).toContain('linkedClaims.length > 0');
    expect(method).toContain('!dispute.resolved_at');
  });

  it('hides withdrawn found items from public status listings and claim creation', () => {
    expect(database).toContain('isNull(itemsTable.withdrawn_at)');
    expect(server).toContain("if (item.withdrawn_at) return { allowed: false, reason: 'no_longer_available' };");
  });

  it('guards the found-item withdrawal route with a current Admin session and explicit role', () => {
    const start = server.indexOf("app.post('/api/admin/items/:id/withdraw'");
    const end = server.indexOf("app.post('/api/admin/items/:id/unassign'", start);
    const route = server.slice(start, end);
    expect(start).toBeGreaterThanOrEqual(0);
    expect(route).toContain('authenticateJWT, requireCurrentAdminSession');
    expect(route).toContain("req.user?.role !== 'admin'");
    expect(route).toContain('db.adminWithdrawFoundItem');
    expect(route).toContain('validateAdminAssignmentReason');
  });

  it('withdraws only active lost reports and preserves the report row', () => {
    const start = database.indexOf('public async adminWithdrawLostReport(');
    const end = database.indexOf('\n  /**\n   * PHASE 11A', start);
    const method = database.slice(start, end);
    expect(method).toContain("report.status !== 'active'");
    expect(method).toContain("status: 'cancelled'");
    expect(method).toContain('withdrawn_at: new Date()');
    expect(method).toContain('withdrawn_by: adminUser');
    expect(method).toContain('withdrawal_reason: reason.trim()');
    expect(method).toContain('logAuditInTx');
    expect(method).not.toContain('.delete(');
    const routeStart = lostRoutes.indexOf("app.post('/api/admin/lost-reports/:id/withdraw'");
    expect(routeStart).toBeGreaterThanOrEqual(0);
    const route = lostRoutes.slice(routeStart);
    expect(route).toContain('authenticateJWT, requireCurrentAdminSession');
    expect(route).toContain("req.user?.role !== 'admin'");
    expect(route).toContain('db.adminWithdrawLostReport');
    expect(route).toContain('validateAdminAssignmentReason');
  });

  it('allows only narrow, reasoned corrections to active Lost Reports', () => {
    const start = database.indexOf('public async adminEditLostReport(');
    const end = database.indexOf('\n  /**\n   * PHASE 11A', start);
    const method = database.slice(start, end);
    expect(method).toContain("report.status !== 'active' || report.withdrawn_at");
    expect(method).toContain('logAuditInTx');
    expect(method).toContain('ADMIN_EDIT_LOST_REPORT');
    expect(method).not.toContain('document_number_hash');
    expect(method).not.toContain('customer_id');
    const routeStart = lostRoutes.indexOf("app.patch('/api/admin/lost-reports/:id/edit'");
    expect(routeStart).toBeGreaterThanOrEqual(0);
    const route = lostRoutes.slice(routeStart);
    expect(route).toContain('authenticateJWT, requireCurrentAdminSession');
    expect(route).toContain("req.user?.role !== 'admin'");
    expect(route).toContain("new Set(['item_name', 'location_area', 'location_landmark', 'reason'])");
  });

  it('exposes Found Item editing beyond only the flagged-for-review state', () => {
    const adminView = read('src/components/AdminView.tsx');
    expect(adminView).toContain("item.flaggedForReview ? 'Fix Details / Reassign Hub' : 'Edit Details'");
    expect(adminView).toContain("setActiveTab('review')");
  });

  it('adds reversible archive/restore with strict custody, claim and dispute protections', () => {
    expect(database).toContain('public async adminArchiveFoundItem(');
    expect(database).toContain('public async adminRestoreFoundItem(');
    expect(database).toContain("if (item.assigned_agent_id || !['awaiting_dropoff', 'rejected'].includes(String(item.status)))");
    expect(database).toContain('has_claim_history');
    expect(database).toContain('has_dispute_history');
    expect(database).toContain('has_custody_history');
    expect(database).toContain('archived_at: new Date()');
    expect(database).toContain('ADMIN_ARCHIVE_FOUND_ITEM');
    expect(database).toContain('ADMIN_RESTORE_FOUND_ITEM');
    expect(database).not.toContain('DELETE FROM items');
    const adminView = read('src/components/AdminView.tsx');
    expect(adminView).toContain('item-archive-filter');
    expect(adminView).toContain('Archive from active workspace');
    expect(adminView).toContain('found-item-restore:');
  });

  it('keeps Admin withdrawal/archive metadata through the database parser and safe DTO', () => {
    expect(database).toContain('withdrawn_at: row.withdrawn_at ? new Date(row.withdrawn_at).toISOString() : null');
    expect(database).toContain('archived_at: row.archived_at ? new Date(row.archived_at).toISOString() : null');
    expect(read('src/services/adminSafeViews.ts')).toContain('archived_at: item.archived_at ?? null');
    expect(read('src/services/adminSafeViews.ts')).toContain('withdrawn_at: item.withdrawn_at ?? null');
  });

  it('archives only eligible Found Items and never deletes records or linked history', () => {
    const start = database.indexOf('public async adminArchiveFoundItem(');
    const end = database.indexOf('public async adminRestoreFoundItem(', start);
    const method = database.slice(start, end);
    expect(start).toBeGreaterThan(-1);
    expect(method).toContain("item.assigned_agent_id");
    expect(method).toContain('claimsTable');
    expect(method).toContain('disputesTable');
    expect(method).toContain('getItemAssignmentHistory(id)');
    expect(method).toContain('ADMIN_ARCHIVE_FOUND_ITEM');
    expect(method).not.toContain('.delete(');
    const routeStart = server.indexOf("app.post('/api/admin/items/:id/archive'");
    expect(routeStart).toBeGreaterThan(-1);
    expect(server.slice(routeStart, routeStart + 1500)).toContain('db.adminArchiveFoundItem');
    expect(server).toContain("app.post('/api/admin/items/:id/restore'");
  });

  it('archives only classified unmatched Lost Reports and preserves owner access', () => {
    const start = database.indexOf('public async adminArchiveLostReport(');
    const end = database.indexOf('public async adminRestoreLostReport(', start);
    const method = database.slice(start, end);
    expect(method).toContain("report.status !== 'active' || report.withdrawn_at");
    expect(method).toContain('ADMIN_ARCHIVE_LOST_REPORT');
    expect(method).not.toContain('.delete(');
    expect(lostRoutes).toContain("app.post('/api/admin/lost-reports/:id/archive'");
    expect(lostRoutes).toContain('isLostReportClassified(report)');
    expect(lostRoutes).toContain('selectLostReportCandidates(report, claimableItems)');
    expect(lostRoutes).toContain("app.post('/api/admin/lost-reports/:id/restore'");
    const customerRoutes = read('src/routes/lostReports.ts');
    expect(customerRoutes).toContain('REPORT_ARCHIVED_NOTICE');
  });

  it('prevents new publication and retry for withdrawn found items', () => {
    const social = read('src/services/social.ts');
    expect(social).toContain('if (item.withdrawn_at)');
    expect(social).toContain('The item listing was withdrawn by an administrator');
  });
});
