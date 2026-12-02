import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const source = fs.readFileSync(path.join(root, 'src/components/AdminView.tsx'), 'utf8');
const start = source.indexOf('{/* Expanded Details Body */}');
const end = source.indexOf('{/* Custom Confirmation Modal */}', start);
const expandedAgentCard = start >= 0 && end > start ? source.slice(start, end) : '';

describe('Admin Agent Directory expanded-card responsive layout', () => {
  it('keeps the expanded surface and its three-column layout shrinkable on phones', () => {
    expect(expandedAgentCard).not.toBe('');
    expect(expandedAgentCard).toContain('min-w-0 max-w-full');
    expect(expandedAgentCard).toContain('grid min-w-0 grid-cols-1 gap-6 md:grid-cols-3');
    expect(expandedAgentCard).toContain('p-4 sm:p-5');
  });

  it('allows long contact and location values to wrap instead of widening the card', () => {
    expect(expandedAgentCard).toContain('className="break-all"><b>Contact Phone:</b>');
    expect(expandedAgentCard).toContain('className="break-all"><b>Contact Email:</b>');
    expect(expandedAgentCard).toContain('className="break-words"><b>Full Address:</b>');
    expect(expandedAgentCard).toContain('min-w-0 space-y-2 break-words');
  });

  it('constrains location controls and map links to the available card width', () => {
    expect(expandedAgentCard).toContain('max-w-full border border-[var(--appearance-border)] rounded-lg');
    expect(expandedAgentCard).toContain('max-w-full break-words text-[var(--appearance-primary)]');
  });

  it('preserves the existing interactive and operational controls', () => {
    expect(expandedAgentCard).toContain('handleSetAgentLocation(agent.id)');
    expect(expandedAgentCard).toContain('handleCorrectAgentGeography(agent.id)');
    expect(expandedAgentCard).toContain('strandedData.stranded');
    expect(expandedAgentCard).toContain('Save Service Geography');
  });

  it('does not introduce horizontal scrolling inside the card to conceal overflow', () => {
    expect(expandedAgentCard).not.toContain('overflow-x-auto');
    expect(expandedAgentCard).not.toContain('overflow-x-scroll');
  });
});


describe('Admin Agent verification-document request lifecycle', () => {
  const start = source.indexOf('// Abort any in-flight document fetch');
  const end = source.indexOf('// Approve Agent', start);
  const cleanupEffect = start >= 0 && end > start ? source.slice(start, end) : '';

  it('aborts and invalidates the on-demand document request on row change, collapse and unmount', () => {
    expect(cleanupEffect).toContain('useEffect(() => {');
    expect(cleanupEffect).toContain('return () => {');
    expect(cleanupEffect).toContain('agentDocsAbortRef.current?.abort();');
    expect(cleanupEffect).toContain('agentDocsAbortRef.current = null;');
    expect(cleanupEffect).toContain('agentDocsSeqRef.current++;');
    expect(cleanupEffect).toContain('}, [expandedAgentId]);');
    expect(cleanupEffect).not.toContain('if (expandedAgentId) return;');
  });
});
