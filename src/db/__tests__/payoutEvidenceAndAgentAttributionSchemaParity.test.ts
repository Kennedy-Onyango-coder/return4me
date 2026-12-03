import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const root = path.resolve(__dirname, '../../..');
const schema = fs.readFileSync(path.join(root, 'src/db/schema.ts'), 'utf8');
const runtime = fs.readFileSync(path.join(root, 'src/db/index.ts'), 'utf8');
const bootstrap = fs.readFileSync(path.join(root, 'sql/schema.sql'), 'utf8');
const database = fs.readFileSync(path.join(root, 'src/db/database.ts'), 'utf8');

describe('payout evidence and immutable Agent attribution schema parity', () => {
  it('declares both evidence columns in Drizzle, bootstrap SQL and incremental runtime DDL', () => {
    for (const column of ['provider_reference', 'provider_file_id', 'agent_recipient_id']) {
      expect(schema).toContain(`${column}: `);
      expect(runtime).toContain(`ADD COLUMN IF NOT EXISTS ${column}`);
      expect(bootstrap).toContain(`${column} `);
    }
  });

  it('adds the agent recipient column only after the agents table exists', () => {
    const agentTable = runtime.indexOf('CREATE TABLE IF NOT EXISTS agents');
    const attributionColumn = runtime.indexOf('ADD COLUMN IF NOT EXISTS agent_recipient_id');
    expect(agentTable).toBeGreaterThanOrEqual(0);
    expect(attributionColumn).toBeGreaterThan(agentTable);
  });

  it('captures the assigned Agent when the agent payout ledger leg is booked', () => {
    const booking = database.slice(
      database.indexOf('public async enterPendingSettlement('),
      database.indexOf('public async approveSettlement(', database.indexOf('public async enterPendingSettlement(')),
    );
    expect(booking).toContain('type: "agent_payout"');
    expect(booking).toContain('agent_recipient_id: agent.id');
  });

  it('does not use the current item assignment as the Agent earnings attribution', () => {
    const earnings = database.slice(
      database.indexOf('public async getAgentEarnings('),
      database.indexOf('public async getAgentEarnings(', database.indexOf('public async getAgentEarnings(') + 20),
    );
    expect(earnings).toContain('row.agent_recipient_id');
    expect(earnings).toContain('getItemAssignmentHistory(itemId)');
    expect(earnings).not.toContain('i.assigned_agent_id === agentId');
  });
});
