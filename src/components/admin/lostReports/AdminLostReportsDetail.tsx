// STEP 11 (GROUP H - item 10, Lost Reports) - THE DRAWN LOST-REPORT PANEL.
//
// The drawing's `<aside className="slide">` (reference/jsx/AdminOps--lost-reports.tsx)
// carries the selected report: its reference and item name, a verdict pill, eight
// field pairs (Lost report / Item name / Category / County / Sub-county / Lost
// date/time / Possible matches / Identifier recorded / Created), one sentence
// under them, a `HISTORY` block and two actions - `Archive record` and `Withdraw
// report`. The live console had no panel: every row carried a classification
// select and up to three action buttons in its last two cells.
//
// WHAT IS THE DRAWING'S, AND WHAT IT CANNOT HAVE
//   Drawn: the reference line, the headline, the pill, the field pairs, the
//   sentence, the block at the bottom and the action row.
//   Added because the drawn fields would otherwise be lost with the old columns:
//   the `Area and landmark` pair (the old `Exact place` column) and `Created`.
//   Not reproducible: the `HISTORY` timeline (no endpoint returns a lost report's
//   history), so the block prints the facts the row DOES carry under `RECORD`.
//
// NO SECOND DECISION PATH
//   The classification block and the action row are SLOTS. The section passes its
//   own, already-tested controls in (`ClassifyControl`, `EditLostReportControl`,
//   `WithdrawLostReportControl`, `ArchiveLostReportControl`,
//   `RestoreLostReportControl`), so this file adds no request, no state and no
//   second copy of the reason-required confirmation. Opening a report issues
//   nothing: it reads a row that is already on the page.
import React from 'react';
import { X } from 'lucide-react';
import Badge from '../../ui/Badge';
import { ICON_SIZE } from '../../ui/iconSize';
import type { AdminLostReportListView } from '../../../services/adminLostReportsApi';
import {
  lostReportCategory,
  lostReportCounty,
  lostReportCreatedText,
  lostReportExactPlace,
  lostReportIdentifierText,
  lostReportItemName,
  lostReportLostAtText,
  lostReportMatchText,
  lostReportMatchVariant,
  lostReportPanelNote,
  lostReportRecordLines,
  lostReportReference,
  lostReportStatus,
  lostReportSubCounty,
} from './lostReportsBoard';

/** Shared by every row button (`aria-controls`) and this panel's `id`. */
export const ADMIN_LOST_REPORT_DETAIL_ID = 'admin-lost-report-detail';

/** The note's id, so an action can point at the reason it is not offered. */
const NOTE_ID = 'admin-lost-report-note';

export default function AdminLostReportsDetail({
  row,
  categoryName,
  onClose,
  classification,
  actions,
}: {
  /** The selected row, or null when nothing is open (the drawn dashed panel). */
  row: AdminLostReportListView | null;
  /** Resolves a category id to its live name. */
  categoryName: (categoryId: string) => string;
  /** Dismisses the panel. A panel that cannot be shut is a trap. */
  onClose: () => void;
  /** The section's own classification control for this row. */
  classification?: React.ReactNode;
  /** The section's own action controls for this row. */
  actions?: React.ReactNode;
}) {
  if (row === null) {
    return (
      <section
        id={ADMIN_LOST_REPORT_DETAIL_ID}
        className="r4m-admin-case-aside r4m-admin-case-aside--empty"
        aria-label={'Lost report panel'}
      >
        <p className="text-caption text-[var(--appearance-text-muted)]">
          {'Select a report to read what the customer lost, where and when, what the platform recorded about possible matches, and to classify or act on it. Opening a report reads the row already on this page \u2014 it issues no request and changes nothing.'}
        </p>
      </section>
    );
  }

  const titleId = 'r4m-admin-lost-report-title';
  const status = lostReportStatus(row);
  const category = lostReportCategory(row, categoryName);

  return (
    <section
      id={ADMIN_LOST_REPORT_DETAIL_ID}
      className="r4m-admin-case-aside"
      aria-labelledby={titleId}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-caption text-[var(--appearance-text-muted)] break-all">
            {lostReportReference(row)}
          </p>
          <h3
            id={titleId}
            className="mt-0.5 text-heading font-extrabold text-[var(--appearance-text-primary)] break-words"
          >
            {lostReportItemName(row).text}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={'Close the lost report panel'}
          className="p-1.5 -m-1.5 shrink-0 cursor-pointer rounded-small text-[var(--appearance-text-muted)] transition-colors hover:text-[var(--appearance-text-primary)]"
        >
          <X size={ICON_SIZE.emphasis} aria-hidden={true} />
        </button>
      </div>

      {/* The drawn verdict pills - the match state and the report's own status. */}
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={lostReportMatchVariant(row)} style={{ whiteSpace: 'normal' }}>
          {lostReportMatchText(row)}
        </Badge>
        <Badge variant={status.variant} style={{ whiteSpace: 'normal' }}>
          {status.label}
        </Badge>
      </div>

      <dl className="r4m-admin-case-detail">
        <dt>{'Lost report'}</dt>
        <dd className="font-mono break-all">{lostReportReference(row)}</dd>
        <dt>{'Item name'}</dt>
        <dd>{lostReportItemName(row).text}</dd>
        <dt>{'Category'}</dt>
        <dd>{category.classified ? category.text : 'Unclassified'}</dd>
        <dt>{'County / Sub-county'}</dt>
        <dd>{`${lostReportCounty(row)} / ${lostReportSubCounty(row)}`}</dd>
        <dt>{'Area and landmark'}</dt>
        <dd>{lostReportExactPlace(row)}</dd>
        <dt>{'Lost date/time'}</dt>
        <dd>{lostReportLostAtText(row)}</dd>
        <dt>{'Possible matches'}</dt>
        <dd>{lostReportMatchText(row)}</dd>
        <dt>{'Identifier recorded'}</dt>
        <dd>{lostReportIdentifierText(row)}</dd>
        <dt>{'Created'}</dt>
        <dd>{lostReportCreatedText(row)}</dd>
      </dl>

      {/* The drawn `div.bn` sentence, in the only words true of this row. */}
      <p
        id={NOTE_ID}
        className="rounded-xl border border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)] px-3 py-2 text-caption font-bold text-[var(--appearance-text-primary)]"
      >
        {lostReportPanelNote(row)}
      </p>

      {/* The drawing's HISTORY block cannot be reproduced (see the header note):
          these are the facts the row the server returned actually carries. */}
      <div className="border-t border-[var(--appearance-border)] pt-2 space-y-1">
        <span className="text-caption font-extrabold uppercase tracking-widest text-[var(--appearance-text-muted)]">
          {'Record'}
        </span>
        {lostReportRecordLines(row).map((line) => (
          <p key={line} className="text-caption text-[var(--appearance-text-muted)]">
            {line}
          </p>
        ))}
      </div>

      {classification ? (
        <div className="border-t border-[var(--appearance-border)] pt-2 space-y-1">
          <span className="text-caption font-extrabold uppercase tracking-widest text-[var(--appearance-text-muted)]">
            {'Classification'}
          </span>
          {classification}
        </div>
      ) : null}

      {actions ? (
        <div
          className="flex flex-wrap gap-2 border-t border-[var(--appearance-border)] pt-3"
          aria-describedby={NOTE_ID}
        >
          {actions}
        </div>
      ) : null}
    </section>
  );
}

