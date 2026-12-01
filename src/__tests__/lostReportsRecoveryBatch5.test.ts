import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';

const root = path.resolve(__dirname, '../..');
const read = (relative: string) => fs.readFileSync(path.resolve(root, relative), 'utf8');
const stripComments = (source: string) =>
  source.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1');

const section = stripComments(read('src/components/customer/LostReportsSection.tsx'));
const matches = stripComments(read('src/components/customer/PossibleMatches.tsx'));

describe('Claimant lost-report list recovery', () => {
  it('does not turn a failed initial report read into a genuine empty-account state', () => {
    expect(section).toContain('setReportsError(');
    expect(section).toContain('setReportsLoading(false);');
    expect(section).not.toContain('setReports([]);');
    expect(section).toContain(') : reports === null ? null : reports.length === 0 ? (');
  });

  it('provides an explicit retry for the existing report-list read', () => {
    expect(section).toContain('<Banner kind="error" className="flex-1">{reportsError}</Banner>');
    expect(section).toContain("onClick={() => void loadReports({ isRefresh: true })}");
    expect(section).toContain("{'Try again'}");
    expect(section).toContain('listMyLostReports()');
  });

  it('preserves previously loaded reports when a refresh fails', () => {
    const failureStart = section.indexOf('if (!result.ok || !result.data)');
    const failureEnd = section.indexOf('return;', failureStart);
    expect(failureStart).toBeGreaterThanOrEqual(0);
    expect(failureEnd).toBeGreaterThan(failureStart);
    const failure = section.slice(failureStart, failureEnd);
    expect(failure).not.toContain('setReports(');
    expect(failure).toContain('setReportsError(');
    expect(failure).toContain('setRefreshing(false);');
  });

  it('keeps possible-match retry policy scoped to safe, retryable errors', () => {
    expect(matches).toContain("case 'auth':");
    expect(matches).toContain("case 'forbidden':");
    expect(matches).toContain("case 'not_found':");
    expect(matches).toContain("case 'rate_limited':");
    expect(matches).toContain('{copy.retry && (');
    expect(matches).toContain("onClick={onReload}");
    expect(matches).toContain("{state.errorKind === 'auth' && (");
  });

  it('preserves the existing owner-scoped matching and claim-navigation boundaries', () => {
    expect(section).toContain('fetchLostReportMatches(reference)');
    expect(section).toContain('onOpenItem={onOpenItem}');
    expect(matches).toContain("onClick={() => onOpenItem(candidate.id)}");
    expect(matches).toContain("'This does not confirm ownership.");
  });
});
