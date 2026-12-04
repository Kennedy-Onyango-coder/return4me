import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '../..');
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

describe('approved Agent self-service document completion', () => {
  const routes = read('src/routes/agentOps.ts');
  const database = read('src/db/database.ts');
  const projection = read('src/services/agentQueueProjection.ts');
  const dto = read('src/types/agent.ts');
  const hub = read('src/components/agent/AgentHub.tsx');
  const view = read('src/components/AgentView.tsx');

  it('rejects new registrations without either required photograph before uploads or account creation', () => {
    const server = read('src/server.ts');
    const registrationStart = server.indexOf("app.post('/api/auth/verify-otp'");
    const shopGuard = server.indexOf('A business or shop-front photograph is required.', registrationStart);
    const idGuard = server.indexOf('A clear national ID document photograph is required.', registrationStart);
    const firstUpload = server.indexOf("uploadBase64Image(shopPhotoBase64, 'agent-shops')", registrationStart);
    const accountWrite = server.indexOf('db.createAgent({', registrationStart);
    expect(shopGuard).toBeGreaterThan(registrationStart);
    expect(idGuard).toBeGreaterThan(shopGuard);
    expect(server).toContain('decodedAgentImageBytes(shopPhotoBase64) > 5 * 1024 * 1024');
    expect(firstUpload).toBeGreaterThan(idGuard);
    expect(accountWrite).toBeGreaterThan(firstUpload);
  });

  it('requires a live authenticated Agent and derives the target only from the verified identity', () => {
    const start = routes.indexOf("app.post('/api/agents/documents'");
    const end = routes.indexOf('// 8. AGENT HUB QUEUES', start);
    const route = routes.slice(start, end);
    expect(start).toBeGreaterThan(-1);
    expect(route).toContain('authenticateJWT, requireActiveAgent');
    expect(route).toContain('req.user!.agentId!');
    expect(route).toContain('req.activeAgent!');
    expect(route).not.toMatch(/req\.body\??\.agentId|req\.params\??\.agentId/);
  });

  it('accepts only valid displayable image signatures and enforces the 5MB decoded limit', () => {
    const start = routes.indexOf("app.post('/api/agents/documents'");
    const end = routes.indexOf('// 8. AGENT HUB QUEUES', start);
    const route = routes.slice(start, end);
    expect(route).toContain('isBrowserDisplayableImageSignature');
    expect(route).toContain('decodedImageBytes');
    expect(route).toContain('5 * 1024 * 1024');
  });

  it('fills only empty document slots and writes the audit record in the same transaction', () => {
    const start = database.indexOf('public async updateAgentDocuments(');
    const end = database.indexOf('// STAGE 3B-6B', start);
    const writer = database.slice(start, end);
    expect(start).toBeGreaterThan(-1);
    expect(writer).toContain('drizzleDb.transaction');
    expect(writer).toContain('isNull(agentsTable.shop_photo_url)');
    expect(writer).toContain('isNull(agentsTable.id_document_photo_url)');
    expect(writer).toContain("eq(agentsTable.status, 'active')");
    expect(writer).toContain('logAuditInTx');
    expect(writer).not.toContain('.set({ status:');
    expect(writer).not.toContain(".set({ status: 'active'");
  });

  it('returns presence flags without returning a private ID-document key or URL', () => {
    expect(dto).toContain('has_shop_photo: boolean');
    expect(dto).toContain('has_id_document: boolean');
    expect(projection).toContain('has_shop_photo: Boolean(agent.shop_photo_url)');
    expect(projection).toContain('has_id_document: Boolean(agent.id_document_photo_url)');
    expect(projection).not.toContain('id_document_photo_url:');
  });

  it('lets an already-approved Agent upload only the missing evidence from the Hub', () => {
    expect(hub).toContain('Complete your verification documents');
    expect(hub).toContain('props.agentProfile.has_id_document');
    expect(hub).toContain('props.agentProfile.has_shop_photo');
    expect(view).toContain("agentApi.uploadDocuments(token");
    expect(hub).toContain('Your existing Agent approval remains active.');
    expect(routes).toContain('Your existing Agent approval remains unchanged.');
    expect(view).toContain('setDocumentPresenceOverride(result.documents)');
    expect(view).toContain('setShopPhotoFile(null)');
    const adminViews = read('src/services/adminSafeViews.ts');
    const adminUi = read('src/components/AdminView.tsx');
    expect(adminViews).toContain('has_shop_photo: Boolean(agent.shop_photo_url)');
    expect(adminViews).toContain('has_id_document: Boolean(agent.id_document_photo_url)');
    expect(adminUi).toContain('Business-front photograph missing');
    expect(adminUi).toContain('National ID photograph missing');
  });
});
