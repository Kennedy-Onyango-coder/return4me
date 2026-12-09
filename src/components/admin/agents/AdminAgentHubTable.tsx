// STEP 8 (GROUP H - item 7, Agent Hub) - THE DRAWN HUB TABLE.
//
// The drawing (reference/jsx/AdminOps--agent-hub.tsx) paints ONE card holding a
// six-column table - Business / Phone / Rating / Total earned / Flags / Status -
// whose footer strip states the row window and carries Previous / Next. The
// live console rendered a stack of expandable cards instead: no Rating column,
// no Flags column, no row selection, and a pager that did not exist.
//
// WHAT THIS FILE IS
//   Presentation only, and deliberately ANONYMOUS about behaviour: it holds no
//   state, no effects and no request, and the only control it can render is the
//   caller's row button (`onSelect`) plus the caller's footer strip. Both are
//   omitted by default, so `<AgentHubTable rows />` renders a read-only table.
//
// THE SIX COLUMNS ARE THE DRAWING'S, NOT A WISH LIST
//   Every cell prints a field the dashboard row already carries, through
//   `agentHubBoard.ts` - which is where "missing is not zero" and "no review is
//   not five stars" are decided, once, for the table AND the panel beside it.
//
//   The live card used to print the payout verdict chip (`Verdict not readable
//   by this console - treat as not payable`) on every row. The drawing has six
//   columns and none of them is a verdict, so that chip moved to the panel and
//   the hub's own details surface rather than becoming a seventh column that
//   would have cost the drawn geometry - it is not dropped, and the panel reads
//   the same `readPayoutIntegrityHubRow` mapper the Payout Integrity board uses.
//
// WHY `table-fixed` + `<colgroup>` + a floor
//   The drawn console's own sheet paints every admin cell `white-space:nowrap`
//   (src/styles/r4m-ui/pages/admin.css:34) under a selector that out-specifies
//   utility classes, so an auto-layout table sizes each column by its longest
//   unbreakable content and grows past the card it sits in - the failure that
//   cost the webhook board a clipped column and the payout board a scrollbar on
//   a desktop. Fixed layout with the drawn proportions keeps all six columns
//   inside the 736px card; `min-w-[44rem]` keeps a phone scrolling (the tested
//   `AdminTableFrame` contract) instead of crushing a cell to one character.
import React from 'react';
import Badge from '../../ui/Badge';
import AdminDataTable from '../shared/AdminDataTable';
import AdminTableFrame from '../shared/AdminTableFrame';
import {
  AGENT_HUB_EMPTY_CELL_TEXT,
  agentHubBusinessName,
  agentHubFlags,
  agentHubOpenLabel,
  agentHubPhone,
  agentHubRatingOf,
  agentHubRowKey,
  agentHubStatusLabel,
  agentHubStatusVariant,
  agentHubTotalEarned,
} from './agentHubBoard';
import { ADMIN_AGENT_HUB_DETAIL_ID } from './AdminAgentHubDetail';

const TH_CLASS =
  'px-2.5 py-2.5 text-left text-caption font-extrabold uppercase tracking-wider text-[var(--appearance-text-muted)]';
const TD_CLASS =
  'px-2.5 py-3 align-middle text-caption text-[var(--appearance-text-secondary)] break-words';
const MUTED_CLASS = 'text-[var(--appearance-text-muted)]';

export default function AgentHubTable({
  rows,
  regionLabel = 'Agent hubs',
  footer,
  selectedId = null,
  onSelect,
  emptyMessage = '',
}: {
  /** The hubs to render, in the order the caller decided to show them. */
  rows: readonly unknown[];
  /** Accessible name for the keyboard-reachable scrolling region. */
  regionLabel?: string;
  /** The drawn footer strip (row window + pager). Omitted means no strip. */
  footer?: React.ReactNode;
  /** The hub whose panel is open, compared by id. */
  selectedId?: string | null;
  /** Opens the hub panel. Omitted means the name is plain text, no button. */
  onSelect?: (row: unknown) => void;
  /** What to say when the caller has no rows to show. */
  emptyMessage?: string;
}) {
  return (
    <AdminDataTable footer={footer}>
      <AdminTableFrame label={regionLabel}>
        {/* `r4m-admin-agent-hubs` is the hook for the one scoped rule in
            admin-sections.css that lets THESE cells wrap - see that file's
            STEP 8 block before changing it. */}
        <table className="r4m-admin-agent-hubs w-full min-w-[44rem] table-fixed text-left border-collapse">
          <caption className="sr-only">
            {'Every agent hub in the dashboard snapshot, with the rating, earnings and flags recorded for it'}
          </caption>
          {/* The drawn proportions, measured off the artboard's 736px card:
              Business 202, Phone 99, Rating 79, Total earned 102, Flags 121,
              Status 133. Percentages (not pixels) so the same proportions hold
              at 768 and - with the 44rem floor - on a phone. */}
          <colgroup>
            <col style={{ width: '27%' }} />
            <col style={{ width: '14%' }} />
            <col style={{ width: '11%' }} />
            <col style={{ width: '14%' }} />
            <col style={{ width: '16%' }} />
            <col style={{ width: '18%' }} />
          </colgroup>
          <thead className="bg-[var(--appearance-surface-muted)]">
            <tr>
              <th scope="col" className={TH_CLASS}>{'Business'}</th>
              <th scope="col" className={TH_CLASS}>{'Phone'}</th>
              <th scope="col" className={TH_CLASS}>{'Rating'}</th>
              <th scope="col" className={TH_CLASS}>{'Total earned'}</th>
              <th scope="col" className={TH_CLASS}>{'Flags'}</th>
              <th scope="col" className={TH_CLASS}>{'Status'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--appearance-border)]">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-2.5 py-6 text-center text-caption text-[var(--appearance-text-muted)]">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row, index) => (
                <HubRow
                  key={agentHubRowKey(row, index)}
                  row={row}
                  selected={selectedId !== null && selectedId === agentHubRowKey(row, index)}
                  onSelect={onSelect}
                />
              ))
            )}
          </tbody>
        </table>
      </AdminTableFrame>
    </AdminDataTable>
  );
}

/** One row. The fields it renders are read per cell - never a spread of the DTO. */
function HubRow({
  row,
  selected,
  onSelect,
}: {
  row: unknown;
  selected: boolean;
  onSelect?: (row: unknown) => void;
}) {
  const name = agentHubBusinessName(row);
  const rating = agentHubRatingOf(row);
  const earned = agentHubTotalEarned(row);
  const flags = agentHubFlags(row);
  const record = (row && typeof row === 'object' ? row : {}) as Record<string, unknown>;
  const status = record.status;

  return (
    <tr
      className={`transition-colors ${
        selected
          ? 'bg-[var(--appearance-surface-muted)]'
          : 'hover:bg-[var(--appearance-surface-muted)]/50'
      }`}
    >
      {/* The drawn row is selected by clicking it; a real <button> in the row
          header is what a keyboard can actually reach and announce. */}
      <th scope="row" className="px-2.5 py-3 text-left align-middle font-normal">
        {onSelect ? (
          <button
            type="button"
            onClick={() => onSelect(row)}
            aria-label={agentHubOpenLabel(row)}
            aria-current={selected ? 'true' : undefined}
            aria-controls={ADMIN_AGENT_HUB_DETAIL_ID}
            aria-expanded={selected}
            className="text-left text-caption font-bold text-[var(--appearance-text-primary)] break-words rounded-md"
          >
            {name}
          </button>
        ) : (
          <span className="text-caption font-bold text-[var(--appearance-text-primary)] break-words">
            {name}
          </span>
        )}
      </th>

      <td className={`${TD_CLASS} font-mono break-all`}>{agentHubPhone(row)}</td>

      <td className={TD_CLASS}>
        <span className={rating.reported ? 'font-bold tabular-nums' : MUTED_CLASS}>
          {rating.text}
        </span>
      </td>

      <td className={TD_CLASS}>
        <span
          className={
            earned.reported
              ? 'font-bold tabular-nums text-[var(--appearance-text-primary)]'
              : MUTED_CLASS
          }
        >
          {earned.text}
        </span>
      </td>

      <td className={TD_CLASS}>
        {flags.length === 0 ? (
          <span className={MUTED_CLASS}>{AGENT_HUB_EMPTY_CELL_TEXT}</span>
        ) : (
          <span className="flex flex-wrap items-center gap-1">
            {flags.map((flag) => (
              <Badge key={flag.key} variant={flag.tone} style={{ whiteSpace: 'normal' }}>
                {flag.text}
              </Badge>
            ))}
          </span>
        )}
      </td>

      <td className={TD_CLASS}>
        <Badge variant={agentHubStatusVariant(status)} style={{ whiteSpace: 'normal' }}>
          {agentHubStatusLabel(status)}
        </Badge>
      </td>
    </tr>
  );
}


