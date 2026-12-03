import React, { useCallback, useEffect, useState } from 'react';
import SocialPostGraphicPreview from './SocialPostGraphicPreview';

type PublicationPreview = {
  platform: string;
  publication_type: string;
  status: string;
  text: string;
  sensitive: boolean;
  image_mode: 'sensitive_blurred_preview' | 'sensitive_placeholder' | 'verified_item_photo' | 'none';
  image_proxy_url?: string | null;
  template_data?: {
    status: 'FOUND' | 'LOST';
    sensitivity: 'sensitive_document' | 'sensitive_item' | 'ordinary_item';
    title: string;
    category: string;
    itemName: string | null;
    description: string | null;
    maskedName: string | null;
    maskedNumber: string | null;
    location: string;
    foundDate: string | null;
    timeReported: string | null;
    heldByAgent: string | null;
    referenceId: string;
    claimUrl: string | null;
  } | null;
  preview_hash: string;
};

type Publication = {
  id: string;
  item_id: string;
  platform: string;
  publication_type: string;
  status: string;
  attempt_count: number;
  next_attempt_at: string | null;
  created_at: string | null;
  completed_at: string | null;
  has_error: boolean;
  approved: boolean;
  preview_text: string | null;
};

function dateLabel(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString('en-KE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Nairobi' });
}

function statusLabel(value: string): string {
  return value.replace(/_/g, ' ');
}

/**
 * Bounded Admin social-publication operations view. Each platform has its own
 * approval decision; previews are persisted as immutable review snapshots.
 * The view intentionally exposes neither raw provider errors nor provider IDs.
 * Every send/retry is gated by an Admin-authorized server transition.
 */
export default function SocialPublicationMonitor({ token }: { token: string | null }): React.JSX.Element {
  const [rows, setRows] = useState<Publication[]>([]);
  const [offset, setOffset] = useState(0);
  const [pagination, setPagination] = useState({ limit: 50, offset: 0, hasMore: false });
  const [search, setSearch] = useState('');
  const [platform, setPlatform] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [retrying, setRetrying] = useState<string | null>(null);
  const [actingOn, setActingOn] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [preview, setPreview] = useState<PublicationPreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [graphicBase64, setGraphicBase64] = useState<string | null>(null);
  const [graphicError, setGraphicError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    if (!token) {
      setRows([]);
      setError('An active Admin session is required to view publication activity.');
      setLoading(false);
      return;
    }
    try {
      const params = new URLSearchParams({ limit: '50', offset: String(offset) });
      if (search.trim()) params.set('search', search.trim());
      if (platform) params.set('platform', platform);
      if (status) params.set('status', status);
      const response = await fetch(`/api/admin/social-publications?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || 'Could not load social publication records.');
      setRows(Array.isArray(data?.publications) ? data.publications : []);
      setPagination(data?.pagination && typeof data.pagination.hasMore === 'boolean'
        ? data.pagination
        : { limit: 50, offset, hasMore: false });
    } catch (cause: any) {
      setError(cause?.message || 'Could not load social publication records.');
    } finally {
      setLoading(false);
    }
  }, [token, offset, search, platform, status]);

  useEffect(() => { void load(); }, [load]);

  const loadPreview = async (row: Publication) => {
    if (previewId === row.id && preview) {
      setPreviewId(null);
      setPreview(null);
      setGraphicBase64(null);
      setGraphicError('');
      return;
    }
    setPreviewId(row.id);
    setPreview(null);
    setGraphicBase64(null);
    setGraphicError('');
    setPreviewLoading(row.id);
    setError('');
    try {
      const response = await fetch(`/api/admin/social/${encodeURIComponent(row.id)}/preview`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const data = await response.json();
      if (!response.ok || !data?.preview) throw new Error(data?.error || 'Could not load the privacy-safe post preview.');
      setPreview(data.preview as PublicationPreview);
    } catch (cause: any) {
      setError(cause?.message || 'Could not load the post preview.');
      setPreviewId(null);
    } finally {
      setPreviewLoading(null);
    }
  };

  const reviewApproval = async (row: Publication, action: 'approve' | 'reject') => {
    if (action === 'approve' && !graphicBase64) {
      setError(graphicError || 'Wait for the branded social graphic to finish rendering before approval.');
      return;
    }
    const reason = window.prompt(
      action === 'approve'
        ? 'Record why this exact platform post is approved (5–500 characters):'
        : 'Record why this platform post is rejected (5–500 characters):',
    );
    if (reason === null) return;
    if (reason.trim().length < 5 || reason.trim().length > 500) {
      setError(action === 'approve'
        ? 'Approval reason must be between 5 and 500 characters.'
        : 'Rejection reason must be between 5 and 500 characters.');
      return;
    }
    const verb = action === 'approve' ? 'send this post to the platform' : 'reject this post';
    if (!window.confirm(`Confirm: ${verb}? This decision will be recorded in the Admin audit log.`)) return;

    setActingOn(row.id);
    setError('');
    setNotice('');
    try {
      const response = await fetch(`/api/admin/social/${encodeURIComponent(row.id)}/${action}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          reason: reason.trim(),
          ...(action === 'approve' ? { preview_hash: preview?.preview_hash, graphic_base64: graphicBase64 } : {}),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || `The post could not be ${action === 'approve' ? 'approved' : 'rejected'}.`);
      setNotice(action === 'approve'
        ? `Admin approval recorded. Provider outcome: ${statusLabel(String(data?.outcome || 'unknown'))}.`
        : 'Post rejected. It will not be sent to this platform.');
      await load();
    } catch (cause: any) {
      setError(cause?.message || 'The approval action could not be completed.');
    } finally {
      setActingOn(null);
    }
  };

  const saveEdit = async (row: Publication) => {
    const text = editDraft.trim();
    if (!text) { setError('Post text cannot be empty.'); return; }
    const maxLength = row.platform === 'telegram' ? 1024 : 6000;
    if (text.length > maxLength) { setError(`This platform allows up to ${maxLength.toLocaleString()} characters.`); return; }
    const reason = window.prompt('Record why this live social post is being edited (5–500 characters):');
    if (reason === null) return;
    if (reason.trim().length < 5 || reason.trim().length > 500) { setError('Edit reason must be between 5 and 500 characters.'); return; }
    if (!window.confirm('Save this edit to the existing live post? The action will be recorded in the Admin audit log.')) return;
    setActingOn(row.id); setError(''); setNotice('');
    try {
      const response = await fetch(`/api/admin/social/${encodeURIComponent(row.id)}/edit`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, reason: reason.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || 'The live post could not be edited.');
      setNotice(data?.status === 'edit_unknown'
        ? 'The provider response is uncertain. Check the live post before making another change.'
        : 'The live post was edited successfully.');
      setEditingId(null); setEditDraft('');
      await load();
    } catch (cause: any) {
      setError(cause?.message || 'The live post could not be edited.');
    } finally { setActingOn(null); }
  };

  const takeDown = async (row: Publication) => {
    const reason = window.prompt('Record why this live social post is being taken down (5–500 characters):');
    if (reason === null) return;
    if (reason.trim().length < 5 || reason.trim().length > 500) { setError('Takedown reason must be between 5 and 500 characters.'); return; }
    if (!window.confirm('Remove this post from the external social platform? This cannot be undone from Return4me.')) return;
    setActingOn(row.id); setError(''); setNotice('');
    try {
      const response = await fetch(`/api/admin/social/${encodeURIComponent(row.id)}/takedown`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: reason.trim(), confirm: true }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || 'The social post could not be taken down.');
      setNotice(data?.status === 'takedown_unknown'
        ? 'The provider response is uncertain. Check the platform before another action.'
        : 'The external post was taken down successfully.');
      setEditingId(null);
      await load();
    } catch (cause: any) {
      setError(cause?.message || 'The social post could not be taken down.');
    } finally { setActingOn(null); }
  };

  const reconcile = async (
    row: Publication,
    outcome: 'edit_applied' | 'edit_not_applied' | 'takedown_removed' | 'takedown_still_live',
  ) => {
    const verificationBasis = window.prompt(
      'Describe how you independently verified the external post (account/page, post reference and when checked; 5–500 characters):',
    );
    if (verificationBasis === null) return;
    if (verificationBasis.trim().length < 5 || verificationBasis.trim().length > 500) {
      setError('External verification basis must be between 5 and 500 characters.');
      return;
    }
    let liveText: string | null = null;
    if (outcome === 'edit_applied' || outcome === 'edit_not_applied') {
      const verifiedText = window.prompt('Paste the exact post text currently visible on the external platform:');
      if (verifiedText === null) return;
      if (!verifiedText.trim() || verifiedText.trim().length > 6000) {
        setError('Verified live post text must contain 1–6,000 characters.');
        return;
      }
      liveText = verifiedText.trim();
    }
    const confirmation = outcome === 'takedown_removed'
      ? 'Record that you confirmed this post is no longer visible externally?'
      : outcome === 'takedown_still_live'
        ? 'Record that you confirmed this post is still live externally?'
        : outcome === 'edit_applied'
          ? 'Record that the edited text is now live externally?'
          : 'Record that the edit was not applied and the supplied text is what remains live?';
    if (!window.confirm(confirmation + ' This records your verification only; it will not contact the provider.')) return;

    setActingOn(row.id); setError(''); setNotice('');
    try {
      const response = await fetch(`/api/admin/social/${encodeURIComponent(row.id)}/reconcile`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          outcome,
          verification_basis: verificationBasis.trim(),
          ...(liveText !== null ? { live_text: liveText } : {}),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || 'The social publication outcome could not be reconciled.');
      setNotice('External outcome recorded in the Admin audit log. No provider action was sent.');
      await load();
    } catch (cause: any) {
      setError(cause?.message || 'The social publication outcome could not be reconciled.');
    } finally {
      setActingOn(null);
    }
  };

  const retry = async (row: Publication) => {
    if (previewId !== row.id || !preview) {
      setError('Load and review the current platform preview before retrying.');
      return;
    }
    const uncertain = row.status === 'unknown';
    const message = uncertain
      ? 'The provider outcome is unknown. The original post may already exist, so retrying can create a duplicate. Have you reconciled the provider account and confirmed a retry is appropriate?'
      : 'Retry this previously approved social publication now?';
    if (!window.confirm(message)) return;
    const reason = window.prompt('Record why this previously approved post is being retried (5–500 characters):');
    if (reason === null) return;
    if (reason.trim().length < 5 || reason.trim().length > 500) {
      setError('Retry reason must be between 5 and 500 characters.');
      return;
    }

    setRetrying(row.id);
    setError('');
    setNotice('');
    try {
      const response = await fetch(`/api/admin/social/${encodeURIComponent(row.id)}/retry`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reason: reason.trim(), preview_hash: preview.preview_hash }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || 'The social publication could not be retried.');
      setNotice(`Retry completed with outcome: ${statusLabel(String(data?.outcome || 'unknown'))}.`);
      await load();
    } catch (cause: any) {
      setError(cause?.message || 'The social publication could not be retried.');
    } finally {
      setRetrying(null);
    }
  };

  return (
    <section
      aria-labelledby="social-publication-monitor-title"
      className="rounded-2xl border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-4 shadow-sm space-y-3"
      data-testid="social-publication-monitor"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 id="social-publication-monitor-title" className="text-body font-bold text-[var(--appearance-text-primary)]">
            Publication activity
          </h3>
          <p className="text-caption text-[var(--appearance-text-muted)]">
            New posts remain unsent until an Admin approves each platform. Provider error details are hidden.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="min-h-11 rounded-xl border border-[var(--appearance-border)] px-4 py-2 text-sm font-semibold text-[var(--appearance-text-primary)] disabled:opacity-60"
        >
          {loading ? 'Refreshing…' : 'Refresh activity'}
        </button>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-[220px] flex-1 text-xs font-semibold text-[var(--appearance-text-muted)]" htmlFor="social-publication-search">
          Search item reference
          <input
            id="social-publication-search"
            type="search"
            value={search}
            maxLength={80}
            onChange={(event) => { setSearch(event.target.value); setOffset(0); }}
            placeholder="Enter item reference"
            className="mt-1 h-11 w-full rounded-lg border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 text-sm text-[var(--appearance-text-primary)]"
          />
        </label>
        <label className="text-xs font-semibold text-[var(--appearance-text-muted)]" htmlFor="social-publication-platform">
          Platform
          <select id="social-publication-platform" value={platform} onChange={(event) => { setPlatform(event.target.value); setOffset(0); }} className="mt-1 h-11 min-w-36 rounded-lg border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 text-sm text-[var(--appearance-text-primary)]">
            <option value="">All platforms</option>
            <option value="facebook">Facebook</option>
            <option value="telegram">Telegram</option>
            <option value="twitter">X</option>
          </select>
        </label>
        <label className="text-xs font-semibold text-[var(--appearance-text-muted)]" htmlFor="social-publication-status">
          Status
          <select id="social-publication-status" value={status} onChange={(event) => { setStatus(event.target.value); setOffset(0); }} className="mt-1 h-11 min-w-44 rounded-lg border border-[var(--appearance-border)] bg-[var(--appearance-surface)] px-3 text-sm text-[var(--appearance-text-primary)]">
            <option value="">All statuses</option>
            {['awaiting_admin_approval', 'published', 'edited', 'taken_down', 'edit_unknown', 'takedown_unknown', 'retryable_failure', 'permanent_failure', 'unknown', 'rejected_by_admin'].map((value) => (
              <option key={value} value={value}>{statusLabel(value)}</option>
            ))}
          </select>
        </label>
      </div>

      {error && <p role="alert" className="rounded-lg bg-[var(--appearance-danger-soft)] px-3 py-2 text-sm text-[var(--appearance-danger)]">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-[var(--appearance-success-soft)] px-3 py-2 text-sm text-[var(--appearance-text-primary)]">{notice}</p>}

      {loading && rows.length === 0 ? (
        <p className="py-4 text-sm text-[var(--appearance-text-muted)]" role="status">Loading publication activity…</p>
      ) : rows.length === 0 ? (
        <p className="py-4 text-sm text-[var(--appearance-text-muted)]">No social publication or approval records have been recorded.</p>
      ) : (
        <div className="r4m-scroll-x rounded-xl border border-[var(--appearance-border)]" tabIndex={0} role="region" aria-label="Social publication activity table">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-[var(--appearance-surface-muted)] text-xs uppercase tracking-wide text-[var(--appearance-text-muted)]">
              <tr>
                <th scope="col" className="px-3 py-3">Platform / notice</th>
                <th scope="col" className="px-3 py-3">Item</th>
                <th scope="col" className="px-3 py-3">Status</th>
                <th scope="col" className="px-3 py-3">Attempts</th>
                <th scope="col" className="px-3 py-3">Recorded</th>
                <th scope="col" className="px-3 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const canRetry = row.approved && ['retryable_failure', 'unknown', 'permanent_failure'].includes(row.status);
                const awaitingApproval = row.status === 'awaiting_admin_approval';
                const livePost = ['published', 'edited'].includes(row.status);
                const editUnknown = row.status === 'edit_unknown';
                const takedownUnknown = row.status === 'takedown_unknown';
                return (
                  <tr key={row.id} className="border-t border-[var(--appearance-border)] align-middle">
                    <td className="px-3 py-3">
                      <div className="font-semibold capitalize text-[var(--appearance-text-primary)]">{row.platform}</div>
                      <div className="text-xs text-[var(--appearance-text-muted)]">{statusLabel(row.publication_type)}</div>
                    </td>
                    <td className="px-3 py-3 font-mono text-xs text-[var(--appearance-text-secondary)]">{row.item_id}</td>
                    <td className="px-3 py-3">
                      <span className="inline-flex rounded-full border border-[var(--appearance-border)] px-2.5 py-1 text-xs font-semibold capitalize">
                        {statusLabel(row.status)}
                      </span>
                      {row.has_error && <div className="mt-1 text-xs text-[var(--appearance-text-muted)]">Provider error recorded</div>}
                    </td>
                    <td className="px-3 py-3 tabular-nums">{row.attempt_count}</td>
                    <td className="px-3 py-3 text-xs text-[var(--appearance-text-muted)]">{dateLabel(row.created_at)}</td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => void loadPreview(row)} disabled={previewLoading !== null || loading} className="min-h-11 rounded-lg border border-[var(--appearance-border)] px-3 py-2 text-xs font-semibold text-[var(--appearance-text-primary)] disabled:opacity-50">
                          {previewLoading === row.id ? 'Loading…' : previewId === row.id ? 'Hide preview' : 'Preview post'}
                        </button>
                        {awaitingApproval ? (
                        <div className="flex flex-wrap gap-2">
                          <button type="button" onClick={() => void reviewApproval(row, 'approve')} disabled={actingOn !== null || loading || previewId !== row.id || !preview || !graphicBase64 || !!graphicError} className="min-h-11 rounded-lg bg-[var(--appearance-accent)] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">
                            {actingOn === row.id ? 'Saving…' : 'Approve & send'}
                          </button>
                          <button type="button" onClick={() => void reviewApproval(row, 'reject')} disabled={actingOn !== null || loading || previewId !== row.id || !preview} className="min-h-11 rounded-lg border border-[var(--appearance-border)] px-3 py-2 text-xs font-semibold text-[var(--appearance-text-primary)] disabled:opacity-50">
                            Reject
                          </button>
                        </div>
                      ) : canRetry ? (
                        <button
                          type="button"
                          onClick={() => void retry(row)}
                          disabled={retrying !== null || loading || previewId !== row.id || !preview}
                          className="min-h-11 rounded-lg border border-[var(--appearance-border)] px-3 py-2 text-xs font-semibold text-[var(--appearance-text-primary)] disabled:opacity-50"
                        >
                          {retrying === row.id ? 'Retrying…' : 'Review / retry'}
                        </button>
                      ) : editUnknown ? (
                        <div className="flex flex-wrap gap-2">
                          <button type="button" onClick={() => void reconcile(row, 'edit_applied')} disabled={actingOn !== null || loading} className="min-h-11 rounded-lg border border-[var(--appearance-border)] px-3 py-2 text-xs font-semibold text-[var(--appearance-text-primary)] disabled:opacity-50">Confirm edit applied</button>
                          <button type="button" onClick={() => void reconcile(row, 'edit_not_applied')} disabled={actingOn !== null || loading} className="min-h-11 rounded-lg border border-[var(--appearance-border)] px-3 py-2 text-xs font-semibold text-[var(--appearance-text-primary)] disabled:opacity-50">Confirm edit not applied</button>
                        </div>
                      ) : takedownUnknown ? (
                        <div className="flex flex-wrap gap-2">
                          <button type="button" onClick={() => void reconcile(row, 'takedown_removed')} disabled={actingOn !== null || loading} className="min-h-11 rounded-lg border border-[var(--appearance-border)] px-3 py-2 text-xs font-semibold text-[var(--appearance-text-primary)] disabled:opacity-50">Confirm removed</button>
                          <button type="button" onClick={() => void reconcile(row, 'takedown_still_live')} disabled={actingOn !== null || loading} className="min-h-11 rounded-lg border border-[var(--appearance-border)] px-3 py-2 text-xs font-semibold text-[var(--appearance-text-primary)] disabled:opacity-50">Confirm still live</button>
                        </div>
                      ) : livePost ? (
                        <div className="flex flex-wrap gap-2">
                          {row.platform !== 'twitter' ? (
                            <button type="button" onClick={() => { setEditingId(row.id); setEditDraft(row.preview_text || ''); setError(''); }} disabled={actingOn !== null || loading || !row.preview_text} className="min-h-11 rounded-lg border border-[var(--appearance-border)] px-3 py-2 text-xs font-semibold text-[var(--appearance-text-primary)] disabled:opacity-50">Edit post</button>
                          ) : <span className="max-w-48 text-xs text-[var(--appearance-text-muted)]">X does not support in-place edits.</span>}
                          <button type="button" onClick={() => void takeDown(row)} disabled={actingOn !== null || loading} className="min-h-11 rounded-lg border border-[var(--appearance-danger)] px-3 py-2 text-xs font-semibold text-[var(--appearance-danger)] disabled:opacity-50">Take down</button>
                        </div>
                      ) : <span className="text-xs text-[var(--appearance-text-muted)]">No action</span>}
                      </div>
                      {editingId === row.id && (
                        <div className="mt-3 min-w-[260px] max-w-xl rounded-xl border border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)] p-3 space-y-2">
                          <label htmlFor={`social-edit-${row.id}`} className="block text-xs font-semibold text-[var(--appearance-text-primary)]">Edit live post text</label>
                          <textarea id={`social-edit-${row.id}`} value={editDraft} onChange={(event) => setEditDraft(event.target.value)} maxLength={row.platform === 'telegram' ? 1024 : 6000} rows={8} className="w-full rounded-lg border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-3 text-xs text-[var(--appearance-text-primary)]" />
                          <div className="flex flex-wrap gap-2">
                            <button type="button" onClick={() => void saveEdit(row)} disabled={actingOn !== null || !editDraft.trim()} className="min-h-10 rounded-lg bg-[var(--appearance-accent)] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{actingOn === row.id ? 'Saving…' : 'Save edit'}</button>
                            <button type="button" onClick={() => { setEditingId(null); setEditDraft(''); }} disabled={actingOn !== null} className="min-h-10 rounded-lg border border-[var(--appearance-border)] px-3 py-2 text-xs font-semibold text-[var(--appearance-text-primary)]">Cancel</button>
                          </div>
                        </div>
                      )}
                      {previewId === row.id && (
                        <div className="mt-3 min-w-[260px] max-w-xl rounded-xl border border-[var(--appearance-border)] bg-[var(--appearance-surface-muted)] p-3">
                          {previewLoading === row.id ? (
                            <p role="status" className="text-xs text-[var(--appearance-text-muted)]">Loading exact platform copy…</p>
                          ) : preview ? (
                            <>
                              <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--appearance-text-muted)]">
                                <span className="capitalize">{preview.platform}</span>
                                <span>·</span>
                                <span>{statusLabel(preview.publication_type)}</span>
                                {preview.sensitive && <span className="rounded border border-[var(--appearance-border)] px-2 py-1">Sensitive document — image protected</span>}
                              </div>
                              {preview.template_data && (
                                <SocialPostGraphicPreview
                                  token={token || ''}
                                  imageProxyUrl={preview.image_proxy_url}
                                  template={preview.template_data}
                                  onReady={setGraphicBase64}
                                  onError={setGraphicError}
                                />
                              )}
                              {graphicError && <p role="alert" className="mt-2 text-xs text-[var(--appearance-danger)]">{graphicError}</p>}
                              {!preview.template_data && <p className="text-xs text-[var(--appearance-danger)]">A safe branded graphic template is not available for this publication; approval is blocked.</p>}
                              <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words text-xs leading-relaxed text-[var(--appearance-text-primary)]">{preview.text}</pre>
                            </>
                          ) : <p className="text-xs text-[var(--appearance-text-muted)]">Preview unavailable.</p>}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--appearance-border)] pt-3">
        <p className="text-xs text-[var(--appearance-text-muted)]">Showing ${rows.length} records · Page ${Math.floor(offset / 50) + 1}</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => setOffset((value) => Math.max(0, value - 50))} disabled={loading || offset === 0} className="min-h-10 rounded-lg border border-[var(--appearance-border)] px-3 py-2 text-xs font-semibold text-[var(--appearance-text-primary)] disabled:opacity-50">Previous</button>
          <button type="button" onClick={() => setOffset((value) => value + 50)} disabled={loading || !pagination.hasMore} className="min-h-10 rounded-lg border border-[var(--appearance-border)] px-3 py-2 text-xs font-semibold text-[var(--appearance-text-primary)] disabled:opacity-50">Next</button>
        </div>
      </div>
      <p className="text-xs text-[var(--appearance-text-muted)]">
        Approval is required separately for each platform. Unknown outcomes are never retried automatically. Reconcile the provider account before requesting a retry.
      </p>
    </section>
  );
}
