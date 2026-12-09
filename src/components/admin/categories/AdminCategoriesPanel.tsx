// STEP 14 (GROUP H - item 13, Categories & Fees) - THE DRAWN BOARD.
//
// THE DRAWING, ON THE SAME TWO READS
//   reference/jsx/AdminOps--categories-fees.tsx is a KPI strip, a filter card, ONE
//   data-table card with its footer strip, and a 300px panel beside it. The live
//   console was a page: a proposals card, a nine-column table whose every row carried
//   Edit / Deactivate / Delete, and a full-width editor form.
//
// THE TWO READS IT DRIVES (both already existed; neither is new)
//   GET /api/admin/categories                     -> the taxonomy + item counts
//   GET /api/admin/category-proposals?status=all  -> Finder/Agent suggestions
//   The mutations stay where they were, in `AdminView`: POST / PUT
//   /api/admin/categories, PUT /api/admin/categories/:id/active, DELETE
//   /api/admin/categories/:id and POST /api/admin/category-proposals/:id/decision.
//   This panel issues NONE of them - every action is a callback it is handed.
//
// WHAT THIS PANEL OWNS
//   The card's local filters (search, chips, sort, paging), the tri-valued row
//   selection, and the words that keep the two apart: the chips narrow the rows this
//   read returned, `Refresh` asks the server again. It never invents a total and never
//   prints a zero for a figure the payload did not carry.
//
// DELIBERATE DEVIATIONS FROM THE DRAWING (also in docs/drawing-corrections.md)
//   * `Export CSV` -> `Clear filters`. There is no export endpoint, and a CSV of the
//     category list is unaudited egress of the platform's pricing configuration.
//   * the drawn `Period` select -> a `Sort` select. `categories` has no timestamp
//     column at all, so a period window would silently select everything.
//   * `DEFAULT CUSTOMER FEE` tile -> `MOST COMMON CUSTOMER FEE`, counted from the
//     rows in hand: no category is the default - a new item is priced by its category.
//   * the proposals card is not reproduced. The drawing's own fourth row IS a
//     proposal, so proposals are rows of this table and their review actions live in
//     the panel, where the drawing puts a row's actions.
import React, { useMemo, useState } from 'react';
import { Package, RefreshCw } from 'lucide-react';
import AdminKpiStrip from '../shared/AdminKpiStrip';
import Banner from '../../ui/Banner';
import Button from '../../ui/Button';
import EmptyState from '../../ui/EmptyState';
import Input from '../../ui/Input';
import Select from '../../ui/Select';
import Skeleton from '../../ui/Skeleton';
import { ICON_SIZE } from '../../ui/iconSize';
import AdminCategoryTable from './AdminCategoryTable';
import AdminCategoryDetail from './AdminCategoryDetail';
import {
  CATEGORY_CHIPS,
  CATEGORY_DEFAULT_PAGE_SIZE,
  CATEGORY_FILTER_SCOPE_NOTE,
  CATEGORY_PAGE_SIZE_OPTIONS,
  CATEGORY_SORTS,
  categoryBoardRows,
  categoryHasActiveFilters,
  categoryRowKey,
  categoryRowWindowText,
  categoryTiles,
  filterCategoryRows,
  paginateCategoryRows,
  selectCategoryRow,
  sortCategoryRows,
  type AdminCategoryRow,
  type CategoryChipKey,
  type CategoryProposalRow,
  type CategorySortKey,
} from './categoriesBoard';

export const ADMIN_CATEGORIES_PANEL_ID = 'admin-categories-panel';

const SEARCH_ID = 'admin-categories-search';
const CHIP_GROUP_LABEL = 'Quick filters';
const SORT_SELECT_ID = 'admin-categories-sort';
const PAGE_SIZE_SELECT_ID = 'admin-categories-page-size';

export interface AdminCategoriesPanelProps {
  /** `GET /api/admin/categories`, exactly as the server returned it. */
  categories: readonly AdminCategoryRow[];
  /** `GET /api/admin/category-proposals?status=all`. */
  proposals: readonly CategoryProposalRow[];
  /** True while the taxonomy read is in flight. */
  loading: boolean;
  /** True while the proposals read is in flight. */
  proposalsLoading?: boolean;
  /**
   * True when the LAST taxonomy read failed. An empty board must never be shown as
   * "the taxonomy is empty" when the read simply did not answer.
   */
  readFailed?: boolean;
  /** True while a category or proposal write is in flight. */
  saving?: boolean;
  /** The per-proposal review notes the console already holds. */
  proposalNotes?: Record<string, string>;
  onProposalNoteChange?: (proposalId: string, value: string) => void;
  onProposalDecision?: (proposal: CategoryProposalRow, decision: 'approved' | 'rejected') => void;
  onProposalCreateCategory?: (proposal: CategoryProposalRow) => void;
  /** Opens the existing priced-category editor in create mode. */
  onAdd: () => void;
  onEdit: (category: AdminCategoryRow) => void;
  onToggleActive: (category: AdminCategoryRow) => void;
  onDelete: (category: AdminCategoryRow) => void;
  /** Re-reads both endpoints. The ONLY control that asks the server again. */
  onRefresh: () => void;
}

export default function AdminCategoriesPanel({
  categories,
  proposals,
  loading,
  proposalsLoading = false,
  readFailed = false,
  saving = false,
  proposalNotes = {},
  onProposalNoteChange,
  onProposalDecision,
  onProposalCreateCategory,
  onAdd,
  onEdit,
  onToggleActive,
  onDelete,
  onRefresh,
}: AdminCategoriesPanelProps) {
  const [search, setSearch] = useState('');
  const [chip, setChip] = useState<CategoryChipKey>('all');
  const [sort, setSort] = useState<CategorySortKey>('canonical');
  const [pageSize, setPageSize] = useState<number>(CATEGORY_DEFAULT_PAGE_SIZE);
  const [page, setPage] = useState(1);
  // Tri-valued: undefined = nobody chose (first row open), null = closed, id = that row.
  const [chosenRowId, setChosenRowId] = useState<string | null | undefined>(undefined);

  const filters = useMemo(() => ({ search, chip }), [search, chip]);
  const allRows = useMemo(() => categoryBoardRows(categories, proposals), [categories, proposals]);
  const visibleRows = useMemo(() => filterCategoryRows(allRows, filters), [allRows, filters]);
  const orderedRows = useMemo(() => sortCategoryRows(visibleRows, sort), [visibleRows, sort]);
  const pageData = useMemo(
    () => paginateCategoryRows(orderedRows, page, pageSize),
    [orderedRows, page, pageSize],
  );
  const selection = selectCategoryRow(pageData.rows, chosenRowId);
  const tiles = useMemo(() => categoryTiles(categories, proposals), [categories, proposals]);

  const anyFilterActive = categoryHasActiveFilters(filters, sort);
  const hasLoadedRows = allRows.length > 0;
  const hasVisibleRows = pageData.total > 0;
  const nothingReadYet = loading && !hasLoadedRows;

  const changeSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const changeChip = (next: CategoryChipKey) => {
    setChip(next);
    setPage(1);
  };

  const changeSort = (next: CategorySortKey) => {
    setSort(next);
    setPage(1);
  };

  const clearFilters = () => {
    setSearch('');
    setChip('all');
    setSort('canonical');
    setPage(1);
  };

  return (
    <section
      id={ADMIN_CATEGORIES_PANEL_ID}
      aria-label={'Categories and fees'}
      className="space-y-4 min-w-0"
    >
      {/* THE DRAWN KPI STRIP. Every tile counts the rows this read returned and says
          so; the fourth reports the most common locked fee because no category is
          the platform default. */}
      <AdminKpiStrip label={'Category figures for this read'} items={tiles} />

      {/* Live-only status band: one audible line that states what was read, so a
          refresh announces itself instead of silently repainting four tiles. */}
      <div className="r4m-admin-workspace-context" role="status" aria-live="polite">
        <span><strong>{categories.length}</strong> categories in this read</span>
        <span>{proposals.length} proposal(s)</span>
        <span>{orderedRows.length} shown by this card&apos;s filters</span>
        <span>
          {proposalsLoading
            ? 'Reading category proposals…'
            : loading
              ? 'Reading the category list…'
              : readFailed
                ? 'The last read failed; the rows below are the last successful one.'
                : 'Both reads answered.'}
        </span>
      </div>

      {/* THE DRAWN FILTER CARD. `Export CSV` is absent because no export endpoint
          exists; its slot carries `Clear filters`. `Add category` is live-only: the
          drawing paints a static board, and the console still has to be able to
          create one. `Refresh` re-reads BOTH endpoints. */}
      <div className="r4m-admin-filter-bar">
        <Input
          label={'Search categories'}
          id={SEARCH_ID}
          type="text"
          value={search}
          onChange={(event) => changeSearch(event.target.value)}
          placeholder={'Search name, ID or a proposal...'}
        />

        <div className="r4m-admin-chip-row" role="group" aria-label={CHIP_GROUP_LABEL}>
          {CATEGORY_CHIPS.map((option) => (
            <button
              key={option.key}
              type="button"
              className="r4m-admin-chip"
              aria-pressed={chip === option.key}
              onClick={() => changeChip(option.key)}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Select
            id={SORT_SELECT_ID}
            label={'Order'}
            hint={'Orders the rows this read returned; it narrows nothing.'}
            value={sort}
            onChange={(event) => changeSort(event.target.value as CategorySortKey)}
          >
            {CATEGORY_SORTS.map((option) => (
              <option key={option.key} value={option.key}>{option.label}</option>
            ))}
          </Select>

          <Select
            id={PAGE_SIZE_SELECT_ID}
            label={'Rows per page'}
            hint={'This pages the rows this read returned, not the database.'}
            value={String(pageSize)}
            onChange={(event) => {
              setPageSize(Number(event.target.value));
              setPage(1);
            }}
          >
            {CATEGORY_PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={String(size)}>{`${size} rows`}</option>
            ))}
          </Select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={clearFilters}
            disabled={!anyFilterActive}
          >
            {'Clear filters'}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={onRefresh}
            loading={loading || proposalsLoading}
            loadingLabel={'Reading the category list'}
          >
            {!(loading || proposalsLoading) && <RefreshCw size={ICON_SIZE.metadata} aria-hidden="true" />}
            {'Refresh'}
          </Button>
          <Button variant="primary" size="sm" onClick={onAdd} disabled={saving}>
            {'Add category'}
          </Button>
          <p className="text-caption text-[var(--appearance-text-muted)]">
            {CATEGORY_FILTER_SCOPE_NOTE}
          </p>
        </div>
      </div>

      {/* A failed read is not an empty taxonomy. When rows are still in hand the board
          marks them stale; when there are none, the failure is stated INSTEAD of the
          empty state, because "no categories" is a fact only a successful read can
          state. */}
      {readFailed && hasLoadedRows ? (
        <Banner kind="warning">
          {'The last category read failed. The rows below are from the last successful read and may be out of date.'}
        </Banner>
      ) : null}

      {nothingReadYet ? (
        <div className="space-y-3" aria-busy="true">
          <span className="sr-only">{'Loading the category list…'}</span>
          <Skeleton shape="card" className="w-full" />
          <Skeleton shape="card" className="w-full" />
        </div>
      ) : !hasVisibleRows ? (
        readFailed && !hasLoadedRows ? (
          <Banner kind="error">
            {'The category list could not be read. Nothing on this board says the taxonomy is empty - it says the read did not answer.'}
          </Banner>
        ) : (
          <EmptyState
            icon={Package}
            title={
              hasLoadedRows
                ? 'No categories match your filters'
                : 'No categories on the server.'
            }
            description={
              hasLoadedRows
                ? 'The read returned rows, but this card\u2019s search and chips hide all of them. Clear a filter to widen the list.'
                : 'The taxonomy read returned no category and no proposal. Add one, or refresh once the server has one.'
            }
          />
        )
      ) : (
        <div className="r4m-admin-case-board">
          <AdminCategoryTable
            rows={pageData.rows}
            regionLabel={'Category pricing table in this read'}
            selectedId={selection.id}
            onSelect={(row) => setChosenRowId(categoryRowKey(row))}
            emptyMessage={'No loaded categories on this page.'}
            footer={
              <div className="flex w-full flex-wrap items-center justify-between gap-2">
                <span>{categoryRowWindowText(pageData)}</span>
                <span className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pageData.page <= 1 || loading}
                    aria-label={'Show the previous page of categories'}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                  >
                    {'Previous'}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pageData.page >= pageData.pageCount || loading}
                    aria-label={'Show the next page of categories'}
                    onClick={() => setPage((current) => Math.min(pageData.pageCount, current + 1))}
                  >
                    {'Next'}
                  </Button>
                </span>
              </div>
            }
          />
          {/* The panel beside the table. Every action it renders is a callback into
              the console's EXISTING handlers - nothing is written from here. */}
          <AdminCategoryDetail
            row={selection.row}
            categories={categories}
            saving={saving}
            proposalNote={
              selection.row?.kind === 'proposal'
                ? proposalNotes[selection.row.proposal.id] ?? ''
                : ''
            }
            onProposalNoteChange={(value) => {
              if (selection.row?.kind === 'proposal') {
                onProposalNoteChange?.(selection.row.proposal.id, value);
              }
            }}
            onProposalDecision={onProposalDecision}
            onProposalCreateCategory={onProposalCreateCategory}
            onClose={() => setChosenRowId(null)}
            onEdit={onEdit}
            onToggleActive={onToggleActive}
            onDelete={onDelete}
          />
        </div>
      )}
    </section>
  );
}



