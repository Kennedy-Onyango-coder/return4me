import React, { useCallback, useEffect, useState } from 'react';

type PublicationPreview = {
  platform: string;
  publication_type: string;
  status: string;
  text: string;
  sensitive: boolean;
  image_mode: 'sensitive_blurred_preview' | 'sensitive_placeholder' | 'verified_item_photo' | 'none';
  image_url?: string | null;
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
      const response = await fetch('/api/admin/social-publications?limit=50', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || 'Could not load social publication records.');
      setRows(Array.isArray(data?.publications) ? data.publications : []);
    } catch (cause: any) {
      setError(cause?.message || 'Could not load social publication records.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { void load(); }, [load]);

  const loadPreview = async (row: Publication) => {
    if (previewId === row.id && preview) {
      setPreviewId(null);
      setPreview(null);
      return;
    }
    setPreviewId(row.id);
    setPreview(null);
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
          ...(action === 'approve' ? { preview_hash: preview?.preview_hash } : {}),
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
                          <button type="button" onClick={() => void reviewApproval(row, 'approve')} disabled={actingOn !== null || loading || previewId !== row.id || !preview} className="min-h-11 rounded-lg bg-[var(--appearance-accent)] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">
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
                      ) : livePost ? (
                        <div className="flex flex-wrap gap-2">
                          {row.platform !== 'twitter' ? (
                            <button type="button" onClick={() => { setEditingId(row.id); setEditDraft(row.preview_text || ''); setError(''); }} disabled={actingOn !== null || loading || !row.preview_text} className="min-h-11 rounded-lg border border-[var(--appearance-border)] px-3 py-2 text-xs font-semibold text-[var(--appearance-text-primary)] disabled:opacity-50">Edit post</button>
                          ) : <span className="max-w-48 text-xs text-[var(--appearance-text-muted)]">X does not support in-place edits.</span>}
                          <button type="button" onClick={() => void takeDown(row)} disabled={actingOn !== null || loading} className="min-h-11 rounded-lg border border-[var(--appearance-danger)] px-3 py-2 text-xs font-semibold text-[var(--appearance-danger)] disabled:opacity-50">Take down</button>
                        </div>
                      ) : <span className="text-xs text-[var(--appearance-text-muted)]">No action</span>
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
                              {preview.image_mode === 'sensitive_blurred_preview' && preview.image_url ? (
                                <div className="mb-3 flex flex-col items-center gap-2 rounded-lg border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-3">
                                  <img src={preview.image_url} alt="Low-resolution blurred sensitive-item preview; original image remains private" draggable={false} className="pointer-events-none h-28 w-28 select-none rounded-md object-cover" />
                                  <p className="text-xs text-[var(--appearance-text-muted)]">Blurred public preview only. The original document image is never attached or exposed.</p>
                                </div>
                              ) : preview.image_mode === 'sensitive_placeholder' ? (
                                <div className="mb-3 flex min-h-24 items-center justify-center rounded-lg border border-[var(--appearance-border)] bg-white px-4 py-3">
                                  <img src="/assets/logo_wordmark_white_bg.jpg" alt="Return4me privacy-safe document placeholder" className="max-h-20 max-w-full object-contain" />
                                </div>
                              ) : preview.image_mode === 'verified_item_photo' && preview.image_url ? (
                                <div className="mb-3 flex flex-col items-center gap-2 rounded-lg border border-[var(--appearance-border)] bg-[var(--appearance-surface)] p-3">
                                  <img src={preview.image_url} alt="Approved non-sensitive found-item photograph" draggable={false} className="pointer-events-none max-h-48 max-w-full select-none rounded-md object-contain" />
                                  <p className="text-xs text-[var(--appearance-text-muted)]">Clear item photograph will accompany the public notice.</p>
                                </div>
                              ) : null}
                              {preview.template_data && (
                                <div className="mb-4 overflow-hidden rounded-xl border border-[var(--appearance-border)] bg-[#F5F4EF] text-[#183B29]">
                                  <div className="bg-[#054F31] p-4 text-white">
                                    <div className="mb-3 flex items-center justify-between gap-3">
                                      <span className="rounded bg-white px-3 py-1 text-sm font-extrabold tracking-tight text-[#054F31]">return4me</span>
                                      <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#DCE9E0]">{preview.template_data.sensitivity === 'sensitive_document' ? 'Sensitive document' : preview.template_data.sensitivity === 'sensitive_item' ? 'Protected item' : preview.template_data.status === 'LOST' ? 'Lost property' : 'Found property'}</span>
                                    </div>
                                    <h3 className="text-xl font-extrabold leading-tight">{preview.template_data.title}</h3>
                                    <p className="mt-1 text-xs text-[#DCE9E0]">A coordinated way to reconnect lost and found property.</p>
                                  </div>
                                  <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-[0.95fr_1.05fr]">
                                    <div className="space-y-2">
                                      {preview.image_url ? (
                                        <img src={preview.image_url} alt={preview.template_data.sensitivity === 'ordinary_item' ? 'Clear item photograph' : 'Blurred protected item photograph'} draggable={false} className="pointer-events-none aspect-[4/3] w-full select-none rounded-lg border border-[#DDE3DC] bg-[#E8EBE5] object-cover" />
                                      ) : (
                                        <div className="flex aspect-[4/3] w-full items-center justify-center rounded-lg border border-[#DDE3DC] bg-[#E8EBE5] text-sm font-semibold text-[#53665A]">Protected item preview</div>
                                      )}
                                      <p className="text-[11px] leading-relaxed text-[#53665A]">{preview.template_data.sensitivity === 'sensitive_document' ? 'Identity details are masked. The original document image is not publicly accessible.' : preview.template_data.sensitivity === 'sensitive_item' ? 'Some identifying details and the original photograph are protected to prevent fraudulent claims.' : (preview.template_data.description || 'Approved item photograph for community recognition.')}</p>
                                    </div>
                                    <div className="space-y-2 rounded-lg bg-white p-3">
                                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#53665A]">{preview.template_data.category}</p>
                                      {preview.template_data.itemName && <h4 className="text-base font-bold text-[#183B29]">{preview.template_data.itemName}</h4>}
                                      {preview.template_data.maskedName && <p className="text-xs"><span className="font-semibold text-[#53665A]">NAME</span> {preview.template_data.maskedName}</p>}
                                      {preview.template_data.maskedNumber && <p className="text-xs"><span className="font-semibold text-[#53665A]">ID / SERIAL</span> {preview.template_data.maskedNumber}</p>}
                                      <div className="border-t border-[#E5E8E3] pt-2 text-xs">
                                        <p><span className="font-semibold text-[#53665A]">{preview.template_data.status === 'LOST' ? 'DATE REPORTED' : 'DATE FOUND'}</span> {preview.template_data.foundDate || 'Not recorded'}</p>
                                        <p className="mt-1"><span className="font-semibold text-[#53665A]">{preview.template_data.status === 'LOST' ? 'LAST SEEN' : 'WHERE FOUND'}</span> {preview.template_data.location}</p>
                                        <p className="mt-1"><span className="font-semibold text-[#53665A]">TIME REPORTED</span> {preview.template_data.timeReported ? `${preview.template_data.timeReported} EAT` : 'Not recorded'}</p>
                                        {preview.template_data.heldByAgent && <p className="mt-1"><span className="font-semibold text-[#53665A]">HELD BY</span> {preview.template_data.heldByAgent}</p>}
                                        <p className="mt-1"><span className="font-semibold text-[#53665A]">REFERENCE</span> {preview.template_data.referenceId}</p>
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex flex-wrap items-center justify-between gap-2 bg-[#054F31] px-4 py-3 text-white">
                                    <span className="text-xs font-bold uppercase tracking-wide">Check details securely</span>
                                    <span className="text-xs text-[#DCE9E0]">return4me.co.ke</span>
                                  </div>
                                </div>
                              )}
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
      <p className="text-xs text-[var(--appearance-text-muted)]">
        Approval is required separately for each platform. Unknown outcomes are never retried automatically. Reconcile the provider account before requesting a retry.
      </p>
    </section>
  );
}
