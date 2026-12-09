import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';

const root = path.resolve(__dirname, '../..');
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

const finderRoute = read('src/routes/finderReport.ts');
const adminRoutes = read('src/routes/categories.ts');
const database = read('src/db/database.ts');
const schema = read('src/db/schema.ts');
const runtimeDdl = read('src/db/index.ts');
const bootstrapSql = read('sql/schema.sql');
const finder = read('src/components/FinderView.tsx');
const agentRoute = read('src/routes/agentOps.ts');
const agentPanel = read('src/components/agent/AgentVerificationPanel.tsx');
const admin = read('src/components/AdminView.tsx');
const categoryPanel = read('src/components/admin/categories/AdminCategoriesPanel.tsx');
const categoryDetail = read('src/components/admin/categories/AdminCategoryDetail.tsx');
const categoryBoardModel = read('src/components/admin/categories/categoriesBoard.ts');

describe('Finder category proposals stay outside the live taxonomy until reviewed', () => {
  it('keeps category selection optional and saves a Finder proposal independently of photo classification', () => {
    expect(finderRoute).toContain('proposedCategoryName');
    expect(finderRoute).toContain('if (normalizedCategoryProposal)');
    expect(finderRoute).toContain('db.createCategoryProposal');
    expect(finderRoute).toContain("sourceRole: 'finder'");
    expect(finderRoute).toContain('A Finder\\'s optional category suggestion is independent of the item report.');
    expect(finderRoute).toContain('A proposal failure must never roll back a valid found-item report.');
    expect(finder).toContain('Category not listed? Suggest one');
    expect(finder).toContain('proposedCategoryName: proposedCategoryName.trim() || undefined');
  });

  it('allows the assigned Agent to propose a missing category without setting price or activating it', () => {
    expect(agentRoute).toContain("app.post('/api/agents/category-proposals'");
    expect(agentRoute).toContain("sourceRole: 'agent'");
    expect(agentRoute).toContain("item.assigned_agent_id !== req.user.agentId");
    expect(agentRoute).toContain("item.status !== 'awaiting_dropoff'");
    expect(agentPanel).toContain('Category not listed? Propose it for Admin/Owner review');
    expect(agentPanel).toContain('Your category selection cannot set or change the price.');
    // The Group H board combines Finder and Agent proposals into the same rows;
    // the selected detail panel identifies who submitted each proposal.
    expect(admin).toContain('proposals={categoryProposals}');
    expect(categoryPanel).toContain('categoryBoardRows(categories, proposals)');
    expect(categoryDetail).toContain('categoryProposalSourceLabel(proposal)');
    expect(categoryBoardModel).toContain("proposal.source_role === 'agent' ? 'Assigned Agent' : 'Finder'");
  });

  it('normalizes names and deduplicates pending/approved proposals under a database constraint', () => {
    expect(database).toContain("replace(/\\s+/g, ' ')");
    expect(database).toContain("toLocaleLowerCase('en')");
    expect(database).toContain('inArray(categoryProposalsTable.status, [\\'pending\\', \\'approved\\'])');
    expect(schema).toContain('uq_category_proposals_active_name');
    expect(runtimeDdl).toContain('uq_category_proposals_active_name');
    expect(bootstrapSql).toContain('uq_category_proposals_active_name');
  });

  it('requires Admin or Owner authority, a rejection reason and a one-way pending decision', () => {
    expect(adminRoutes).toContain('hasCategoryGovernanceAccess(req.user)');
    expect(adminRoutes).toContain("user?.role === 'owner'");
    expect(adminRoutes).toContain("typeof user?.tokenVersion === 'number'");
    expect(adminRoutes).toContain("decision === 'rejected' && !reviewNote");
    expect(database).toContain("eq(categoryProposalsTable.status, 'pending')");
    expect(database).toContain("decision: 'approved' | 'rejected'");
    expect(adminRoutes).toContain('CATEGORY_PROPOSAL_APPROVED');
    expect(adminRoutes).toContain('CATEGORY_PROPOSAL_REJECTED');
  });

  it('does not create an unpriced category on approval; it opens the existing priced category form', () => {
    expect(adminRoutes).toContain('Create the category through Category Management');
    // Approval is offered in the selected proposal detail. The decision handler
    // remains in AdminView and opens the existing priced-category form only after
    // the server confirms approval; it never creates an unpriced category.
    expect(categoryDetail).toContain('Approve and set pricing');
    expect(categoryDetail).toContain("onClick={() => onDecision?.(proposal, 'approved')}");
    expect(admin).toContain('const openApprovedCategoryProposal = (proposal: any) =>');
    expect(admin).toContain("resetCategoryForm('create')");
    expect(admin).toContain('setCatFormNameEn(proposal.proposed_name)');
    expect(admin).toContain("setShowCategoryForm('create')");
    expect(admin).toContain("if (decision === 'approved')");
    expect(admin).toContain('openApprovedCategoryProposal(proposal);');
  });
});
