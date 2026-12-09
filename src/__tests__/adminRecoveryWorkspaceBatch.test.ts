import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..','..');
const read=(file:string)=>fs.readFileSync(path.join(root,file),'utf8');
const admin=read('src/components/AdminView.tsx'),nav=read('src/components/admin/shell/adminNavRegistry.ts');
const lost=read('src/components/admin/lostReports/LostReportsAdministration.tsx');
const stranded=read('src/components/admin/stranded/StrandedItemsQueueSection.tsx');
const notifications=read('src/components/admin/notifications/NotificationOutboxPanel.tsx');
const css=read('src/index.css'),database=read('src/db/database.ts');
describe('Admin Recovery Operations workspace batch',()=>{
 it('presents the full Agent Hub directory and working status quick-filters',()=>{
  expect(nav).toContain("label: 'Agent Hub'");expect(admin).toContain('Agent directory quick filters');
  expect(admin).toContain('Show the full directory');expect(admin).toContain("setAgentStatusFilter('all')");
  expect(admin).toContain('filterAdminAgents(dashboardData.agents');expect(admin).toContain('agentDocsLoading');expect(admin).toContain('agentDocsError');
 });
 it('removes withdrawn and archived items from the default active workspace view',()=>{
  expect(admin).toContain("useState<'active' | 'archived' | 'withdrawn' | 'all'>('active')");
  expect(admin).toContain("itemArchiveFilter === 'withdrawn' ? Boolean(item.withdrawn_at) && !item.archived_at : !item.archived_at && !item.withdrawn_at");
  expect(admin).toContain('Withdrawn listings');expect(admin).toContain('Archive from active workspace');expect(admin).toContain('Withdraw public listing');
 });
 it('keeps archive and restore reversible and non-destructive',()=>{
  expect(admin).toContain('found-item-archive:');expect(admin).toContain('found-item-restore:');
  expect(database).toContain('public async adminArchiveFoundItem(');expect(database).toContain('public async adminRestoreFoundItem(');
  expect(database).not.toContain('DELETE FROM items');
 });
 it('keeps Manual Review focused on active records and surfaces real queue counts',()=>{
  expect(admin).toContain('Manual review queue summary');expect(admin).toContain('item.flaggedForReview && !item.archived_at && !item.withdrawn_at');
  expect(admin).toContain('grid grid-cols-1 gap-3');
 });
 it('keeps Lost Reports paginated and explains page-local context',()=>{
  expect(lost).toContain('current server page');expect(lost).toContain('pagination.hasMore');
  expect(lost).toContain('ADMIN_LOST_REPORTS_PAGE_SIZE');expect(lost).toContain('onArchive={handleArchive}');expect(lost).toContain('onRestore={handleRestore}');
 });
 it('keeps Stranded Items server-classified and audited',()=>{
  expect(stranded).toContain('fetchStrandedItemsQueue');expect(stranded).toContain('releaseStrandedItem');
  expect(stranded).toContain('validateAdminAssignmentReason');expect(stranded).toContain('releasable');
  expect(stranded).toContain('r4m-admin-recovery-workspace--stranded');
 });
 it('keeps Notification Outbox retry bounded to one message and scopes summaries to the current window',()=>{
  expect(notifications).toContain('retryAdminNotification(token, row.id)');
  // STEP 13 (Group H item 12): the board's status band says "in this read" because
  // the drawn board replaced the old four-span summary strip. The CLAIM is the same
  // one this assertion has always made - the figures describe the window that was
  // read, never the whole outbox.
  expect(notifications).toContain('failure record(s) in this read');
  expect(notifications).toContain('.retryable');expect(notifications).toContain('NOT replayed');
 });
 it('applies the shared responsive workspace visual language',()=>{
  expect(css).toContain('.r4m-admin-workspace-metrics');expect(css).toContain('.r4m-admin-workspace-metric[aria-pressed="true"]');
  expect(css).toContain('.r4m-admin-found-item-card');expect(css).toContain('@media(max-width:520px)');
 });
});
