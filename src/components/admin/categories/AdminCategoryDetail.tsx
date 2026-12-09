// STEP 14 (GROUP H - item 13, Categories & Fees) - THE DRAWN RECORD PANEL.
//
// The drawing's `<aside>` (reference/jsx/AdminOps--categories-fees.tsx) carries the
// selected row: its id (`CAT-01`), its name as the title, a state pill, TWELVE field
// pairs (Name / ID / Sensitive / Customer fee / Items / Active / Base fee /
// Complexity fee / Processing allowance / Recovery fee ceiling / Reference
// replacement value / Document-number clue style), a neutral note ("Cannot delete:
// 212 items are categorised under it."), a `HISTORY` block and three actions
// (`Edit pricing`, `Deactivate`, `Delete`). The live console had no panel at all:
// every one of those actions lived inside the nine-column table's last cell.
//
// WHAT IS THE DRAWING'S, AND WHAT THE LIVE CONSOLE ADDS
//   Drawn: the id, the title, the state pill, the twelve field pairs, the note and
//   the three actions.
//   Live-only, kept because dropping it would hide a fact the old row showed:
//     * the `Customized` and `Elevated review` flags, which the old table painted as
//       badges next to the name;
//     * the payout split. The old table had a Finder/Agent/Platform column each;
//       they are printed here as ONE line the fee engine derives, so the operator can
//       still see where a fee goes without spending three drawn columns on it;
//     * the refusal. A canonical category can never be deleted (the server answers
//       409) and a category holding items cannot be deleted (the server's reference
//       guard), so those rows get the sentence instead of a red control that cannot
//       work.
//
// AND THE PROPOSALS
//   The drawing's fourth row IS a proposal ("Stationery (proposal)", pill
//   `Pending proposal`), so a proposal opens in this same panel - where the drawn
//   board puts a row's actions. The review note the old card required to reject, and
//   the approval flow that opens the priced-category form, are preserved here rather
//   than in a second card above the table that listed the same rows twice.
//
// WHAT THIS COMPONENT CANNOT DO
//   It holds no state, issues no request and reaches no endpoint. Every action is a
//   callback the caller supplies; the panel only decides what to SAY about the row.
import React from 'react';
import { X } from 'lucide-react';
import Badge, { type BadgeVariant } from '../../ui/Badge';
import Banner from '../../ui/Banner';
import Button from '../../ui/Button';
import { ICON_SIZE } from '../../ui/iconSize';
import {
  CATEGORY_EMPTY_VALUE,
  categoryAmount,
  categoryCanonicalNote,
  categoryClueStyleLabel,
  categoryDeleteBlockedNote,
  categoryFeeText,
  categoryLockedPricing,
  categoryProposalInTaxonomy,
  categoryProposalSourceLabel,
  categoryProposalSubmittedAt,
  categoryRowName,
  categoryRowStateLabel,
  categoryRowStateTone,
  categorySensitiveLabel,
  formatKes,
  type AdminCategoryRow,
  type CategoryBoardRow,
  type CategoryProposalRow,
  type CategoryStateTone,
} from './categoriesBoard';

/** Shared by the row button (`aria-controls`) and this panel's `id`. */
export const ADMIN_CATEGORY_DETAIL_ID = 'admin-category-detail';

const TONE_TO_VARIANT: Record<CategoryStateTone, BadgeVariant> = {
  active: 'success',
  inactive: 'neutral',
  proposal: 'pending',
};

export interface AdminCategoryDetailProps {
  /** The selected row, or null when nothing is open (the drawn dashed panel). */
  row: CategoryBoardRow | null;
  /** The categories in this read, for the approved-proposal check. */
  categories: readonly AdminCategoryRow[];
  /** True while a category or proposal write is in flight. */
  saving?: boolean;
  /** The review note typed for the open proposal ('' for a category row). */
  proposalNote?: string;
  onProposalNoteChange?: (value: string) => void;
  onProposalDecision?: (proposal: CategoryProposalRow, decision: 'approved' | 'rejected') => void;
  onProposalCreateCategory?: (proposal: CategoryProposalRow) => void;
  /** Dismisses the panel. A panel that cannot be shut is a trap. */
  onClose: () => void;
  /** Opens the existing priced-category editor for this row. */
  onEdit: (category: AdminCategoryRow) => void;
  /** Asks the caller to run its guarded activate/deactivate. */
  onToggleActive: (category: AdminCategoryRow) => void;
  /** Asks the caller to open its delete confirmation. */
  onDelete: (category: AdminCategoryRow) => void;
}

export default function AdminCategoryDetail(props: AdminCategoryDetailProps) {
  const { row, onClose } = props;

  if (row === null) {
    return (
      <section
        id={ADMIN_CATEGORY_DETAIL_ID}
        className="r4m-admin-case-aside r4m-admin-case-aside--empty"
        aria-label={'Category detail panel'}
      >
        <p className="text-caption text-[var(--appearance-text-muted)]">
          {'Select a category or a pending proposal to read its pricing record. Opening a row reads the record already on this page - it issues no request and changes nothing.'}
        </p>
      </section>
    );
  }

  if (row.kind === 'proposal') {
    return (
      <ProposalPanel
        proposal={row.proposal}
        suggestionCount={row.suggestionCount}
        categories={props.categories}
        saving={props.saving === true}
        note={props.proposalNote ?? ''}
        onNoteChange={props.onProposalNoteChange}
        onDecision={props.onProposalDecision}
        onCreateCategory={props.onProposalCreateCategory}
        onClose={onClose}
      />
    );
  }

  return (
    <CategoryPanel
      category={row.category}
      saving={props.saving === true}
      onClose={onClose}
      onEdit={props.onEdit}
      onToggleActive={props.onToggleActive}
      onDelete={props.onDelete}
    />
  );
}

const PANEL_TITLE_ID = 'r4m-admin-category-title';

const FLAG_LABELS: Record<string, string> = { true: 'Yes', false: 'No' };

function flagLabel(value: boolean | null | undefined): string {
  if (value === true) return FLAG_LABELS.true;
  if (value === false) return FLAG_LABELS.false;
  return 'Not recorded';
}

function CategoryPanel({
  category,
  saving,
  onClose,
  onEdit,
  onToggleActive,
  onDelete,
}: {
  category: AdminCategoryRow;
  saving: boolean;
  onClose: () => void;
  onEdit: (category: AdminCategoryRow) => void;
  onToggleActive: (category: AdminCategoryRow) => void;
  onDelete: (category: AdminCategoryRow) => void;
}) {
  const priced = categoryLockedPricing(category);
  const deleteNote = categoryDeleteBlockedNote(category);
  const canonicalNote = categoryCanonicalNote(category);
  const ceiling = categoryAmount(category.ceiling_percent);
  const reference = categoryAmount(category.replacement_value_reference);
  const isActive = category.is_active !== false;
  const itemCount = Number(category.item_count);
  const canDelete = category.is_canonical !== true;

  return (
    <section
      id={ADMIN_CATEGORY_DETAIL_ID}
      className="r4m-admin-case-aside"
      aria-labelledby={PANEL_TITLE_ID}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-caption text-[var(--appearance-text-muted)] break-all">
            {category.id}
          </p>
          <h3
            id={PANEL_TITLE_ID}
            className="mt-0.5 text-heading font-extrabold text-[var(--appearance-text-primary)] break-words"
          >
            {categoryRowName({ kind: 'category', key: `category:${category.id}`, category })}
          </h3>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <Badge
            variant={TONE_TO_VARIANT[categoryRowStateTone({ kind: 'category', key: '', category })]}
            style={{ whiteSpace: 'normal' }}
          >
            {categoryRowStateLabel({ kind: 'category', key: '', category })}
          </Badge>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label={'Close the category detail panel'}
            className="px-2"
          >
            <X size={ICON_SIZE.ui} aria-hidden={true} />
          </Button>
        </div>
      </div>

      {/* The drawing's twelve field pairs, in its order. Missing values print the
          console's words, never a blank line. */}
      <dl className="r4m-admin-case-detail">
        <dt>{'Name'}</dt>
        <dd>{category.name_en || 'Name not recorded'}</dd>

        <dt>{'ID'}</dt>
        <dd className="font-mono break-all">{category.id}</dd>

        <dt>{'Sensitive'}</dt>
        <dd>{categorySensitiveLabel(category.is_sensitive_document)}</dd>

        <dt>{'Customer fee'}</dt>
        <dd className="tabular-nums">{categoryFeeText(category)}</dd>

        <dt>{'Items'}</dt>
        <dd className="tabular-nums">{Number.isFinite(itemCount) ? String(itemCount) : CATEGORY_EMPTY_VALUE}</dd>

        <dt>{'Active'}</dt>
        <dd>{isActive ? 'Active' : 'Inactive'}</dd>

        <dt>{'Base fee'}</dt>
        <dd className="tabular-nums">{formatKes(categoryAmount(category.base_fee))}</dd>

        <dt>{'Complexity fee'}</dt>
        <dd className="tabular-nums">{formatKes(categoryAmount(category.complexity_fee))}</dd>

        <dt>{'Processing allowance'}</dt>
        <dd className="tabular-nums">{formatKes(categoryAmount(category.delay_fee))}</dd>

        <dt>{'Recovery fee ceiling'}</dt>
        <dd className="tabular-nums">{ceiling === null ? CATEGORY_EMPTY_VALUE : `${ceiling}%`}</dd>

        <dt>{'Reference replacement value'}</dt>
        <dd className="tabular-nums">{formatKes(reference)}</dd>

        <dt>{'Document-number clue style'}</dt>
        <dd>{categoryClueStyleLabel(category.public_clue_style)}</dd>
      </dl>

      {deleteNote ? (
        <p className="rounded-xl border border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)] px-3 py-2 text-caption text-[var(--appearance-text-secondary)]">
          {deleteNote}
        </p>
      ) : null}

      {canonicalNote ? (
        <p className="text-caption text-[var(--appearance-text-muted)]">{canonicalNote}</p>
      ) : null}

      {/* The drawing's HISTORY block has no endpoint behind it, so this is what the
          row actually carries: how it is priced, where the money goes, and the two
          flags the old table painted as badges. */}
      <div className="space-y-2 border-t border-[var(--appearance-border)] pt-3">
        <p className="text-caption font-extrabold uppercase tracking-widest text-[var(--appearance-text-muted)]">
          {'Record'}
        </p>
        <dl className="r4m-admin-case-detail">
          <dt>{'Pricing model'}</dt>
          <dd>{category.is_admin_modified === true ? 'Flat admin override' : 'Recovery Fee Engine'}</dd>

          <dt>{'Payout split'}</dt>
          <dd className="tabular-nums">
            {priced === null
              ? CATEGORY_EMPTY_VALUE
              : `Finder ${formatKes(priced.finderShare)} \u00b7 Agent ${formatKes(priced.agentShare)} \u00b7 Platform ${formatKes(priced.platformShare)}`}
          </dd>

          <dt>{'Customised'}</dt>
          <dd>{flagLabel(category.is_admin_modified)}</dd>

          <dt>{'Elevated review'}</dt>
          <dd>{flagLabel(category.elevated_review)}</dd>
        </dl>
        <p className="text-caption text-[var(--appearance-text-muted)]">
          {'No history endpoint exists, so this is what the row carries. The split is the fee engine\u2019s, not an editable setting.'}
        </p>
      </div>

      {/* The drawn actions. Delete is the server's action, not a client preference:
          a canonical category can never be deleted, and a category an item or a lost
          report still references cannot be either. Both refusals are stated above,
          and the control is absent or disabled rather than failing on press. */}
      <div className="flex flex-wrap gap-2 border-t border-[var(--appearance-border)] pt-3">
        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={saving}
          onClick={() => onEdit(category)}
        >
          {'Edit pricing'}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={saving}
          onClick={() => onToggleActive(category)}
        >
          {isActive ? 'Deactivate' : 'Reactivate'}
        </Button>
        {canDelete ? (
          <Button
            type="button"
            variant="danger"
            size="sm"
            disabled={saving || (Number.isFinite(itemCount) && itemCount > 0)}
            title={
              Number.isFinite(itemCount) && itemCount > 0
                ? `Cannot delete category because ${itemCount} item(s) are currently categorized under it.`
                : 'Delete Category'
            }
            onClick={() => onDelete(category)}
          >
            {'Delete'}
          </Button>
        ) : null}
      </div>
    </section>
  );
}

/**
 * A Finder/Agent suggestion, in the same panel.
 *
 * The drawn board's fourth row is one of these, so it opens here. Everything the
 * old `Finder and Agent category proposals` card did is preserved: who suggested it,
 * when, what they wrote, the review note the server requires to reject, approval that
 * opens the priced-category form, and the check that stops an approved proposal being
 * turned into a second category with the same name.
 */
function ProposalPanel({
  proposal,
  suggestionCount,
  categories,
  saving,
  note,
  onNoteChange,
  onDecision,
  onCreateCategory,
  onClose,
}: {
  proposal: CategoryProposalRow;
  suggestionCount: number;
  categories: readonly AdminCategoryRow[];
  saving: boolean;
  note: string;
  onNoteChange?: (value: string) => void;
  onDecision?: (proposal: CategoryProposalRow, decision: 'approved' | 'rejected') => void;
  onCreateCategory?: (proposal: CategoryProposalRow) => void;
  onClose: () => void;
}) {
  const titleId = 'r4m-admin-category-proposal-title';
  const noteId = 'r4m-admin-category-proposal-note';
  const pending = String(proposal.status ?? 'pending') === 'pending';
  const inTaxonomy = categoryProposalInTaxonomy(proposal, categories);
  const proposedName = proposal.proposed_name || 'Name not recorded';

  return (
    <section
      id={ADMIN_CATEGORY_DETAIL_ID}
      className="r4m-admin-case-aside"
      aria-labelledby={titleId}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-caption text-[var(--appearance-text-muted)] break-all">
            {proposal.id}
          </p>
          <h3
            id={titleId}
            className="mt-0.5 text-heading font-extrabold text-[var(--appearance-text-primary)] break-words"
          >
            {proposedName}
          </h3>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <Badge variant={pending ? 'pending' : 'success'} style={{ whiteSpace: 'normal' }}>
            {pending ? 'Pending proposal' : 'Approved proposal'}
          </Badge>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label={'Close the category proposal panel'}
            className="px-2"
          >
            <X size={ICON_SIZE.ui} aria-hidden={true} />
          </Button>
        </div>
      </div>

      <dl className="r4m-admin-case-detail">
        <dt>{'Name'}</dt>
        <dd>{proposedName}</dd>

        <dt>{'Status'}</dt>
        <dd>{pending ? 'Pending proposal' : 'Approved proposal'}</dd>

        <dt>{'Submitted by'}</dt>
        <dd>{categoryProposalSourceLabel(proposal)}</dd>

        <dt>{'Submitted at'}</dt>
        <dd className="tabular-nums">{categoryProposalSubmittedAt(proposal)}</dd>

        <dt>{'Suggested times'}</dt>
        <dd className="tabular-nums">{String(suggestionCount)}</dd>

        <dt>{'Related report'}</dt>
        <dd className="font-mono break-all">{proposal.source_item_id || CATEGORY_EMPTY_VALUE}</dd>
      </dl>

      {proposal.description ? (
        <p className="text-caption text-[var(--appearance-text-secondary)]">{proposal.description}</p>
      ) : null}

      <p className="text-caption text-[var(--appearance-text-muted)]">
        {'A proposed category is not in the live taxonomy and prices nothing. It holds no items and no fee of its own: the Items and Customer fee cells stay empty until an administrator approves it and sets a price.'}
      </p>

      {pending ? (
        <div className="space-y-2">
          <label
            htmlFor={noteId}
            className="block text-caption font-semibold text-[var(--appearance-text-muted)]"
          >
            {'Review note (required for rejection)'}
          </label>
          <textarea
            id={noteId}
            value={note}
            onChange={(event) => onNoteChange?.(event.target.value.slice(0, 500))}
            rows={2}
            maxLength={500}
            className="w-full rounded-xl border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-3 text-body"
            placeholder={'Optional approval note or required rejection reason'}
          />
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2 border-t border-[var(--appearance-border)] pt-3">
        {pending ? (
          <>
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={saving}
              onClick={() => onDecision?.(proposal, 'approved')}
            >
              {'Approve and set pricing'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={saving}
              onClick={() => onDecision?.(proposal, 'rejected')}
            >
              {'Reject proposal'}
            </Button>
          </>
        ) : inTaxonomy ? (
          <p className="text-caption text-[var(--appearance-text-muted)]">
            {'This category is already in the live taxonomy.'}
          </p>
        ) : (
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={saving}
            onClick={() => onCreateCategory?.(proposal)}
          >
            {'Create category and set pricing'}
          </Button>
        )}
      </div>
    </section>
  );
}



