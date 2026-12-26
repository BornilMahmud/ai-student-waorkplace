import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useRole } from '../App';
import TraceTable from '../components/TraceTable';
import { useToast } from '../components/Toast';
import {
  Breadcrumb,
  Button,
  EmptyState,
  Field,
  PageHeader,
  StatusBadge,
  SurfaceCard,
  TableTd,
  TableTh,
  TableWrapper,
} from '../components/ui';
import {
  addRequestComment,
  adminCompleteRequest,
  adminOverrideStatus,
  attachAiSuggestion,
  cancelDraftRequest,
  confirmRequest,
  getPrograms,
  getRequestById,
  getSkills,
  providerDecision,
  reviseRejectedRequest,
  updateAiSuggestion,
  updateDraftRequest,
} from '../data/repo';
import { useUnsavedWarning } from '../hooks/useUnsavedWarning';
import type { AlignmentRequest, RequestStatus, SuggestResponse } from '../types';

const ALL_STATUSES: RequestStatus[] = [
  'Draft',
  'AI Suggested',
  'User Confirmed',
  'Provider Accepted',
  'Provider Rejected',
  'Completed',
  'Cancelled',
];

const HAPPY_STEPS: Array<{ label: string; status: RequestStatus }> = [
  { label: 'Draft', status: 'Draft' },
  { label: 'Suggested', status: 'AI Suggested' },
  { label: 'Confirmed', status: 'User Confirmed' },
  { label: 'Accepted', status: 'Provider Accepted' },
  { label: 'Completed', status: 'Completed' },
];

const REJECTED_STEPS: Array<{ label: string; status: RequestStatus }> = [
  { label: 'Draft', status: 'Draft' },
  { label: 'Suggested', status: 'AI Suggested' },
  { label: 'Confirmed', status: 'User Confirmed' },
  { label: 'Rejected', status: 'Provider Rejected' },
];

const INPUT_CLASS =
  'w-full min-h-[44px] rounded-[14px] bg-surface-container px-4 py-2.5 text-[14px] leading-5 text-on-surface placeholder:text-on-surface-variant focus:outline-none focus-visible:bg-surface-high';

export default function RequestDetail() {
  const { id } = useParams<{ id: string }>();
  const { role } = useRole();
  const { showToast } = useToast();
  const programs = useMemo(() => getPrograms(), []);
  const skills = useMemo(() => getSkills(), []);

  const [request, setRequest] = useState<AlignmentRequest | undefined>(() =>
    id ? getRequestById(id) : undefined
  );
  const [loadingAi, setLoadingAi] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [providerNote, setProviderNote] = useState<string>('');
  const [overrideStatus, setOverrideStatus] = useState<RequestStatus>('Completed');
  const [overrideReason, setOverrideReason] = useState<string>('');
  const [confirmingOverride, setConfirmingOverride] = useState<boolean>(false);

  // Inline AI suggestion editing (User only)
  const [editingSuggestion, setEditingSuggestion] = useState<boolean>(false);
  const [draftSummary, setDraftSummary] = useState<string>('');
  const [draftChanges, setDraftChanges] = useState<string>('');

  // Comments
  const [commentText, setCommentText] = useState<string>('');

  // Draft edit / cancel & rejected revise
  const [editingDraft, setEditingDraft] = useState<boolean>(false);
  const [draftTitle, setDraftTitle] = useState<string>('');
  const [draftDesc, setDraftDesc] = useState<string>('');
  const [draftPriority, setDraftPriority] = useState<'High' | 'Medium' | 'Low'>('Medium');
  const [draftDueDate, setDraftDueDate] = useState<string>('');
  const [confirmCancel, setConfirmCancel] = useState<boolean>(false);

  const [revisingRejected, setRevisingRejected] = useState<boolean>(false);
  const [reviseNote, setReviseNote] = useState<string>('');

  useUnsavedWarning(
    editingSuggestion || editingDraft || revisingRejected || commentText.trim().length > 0
  );

  useEffect(() => {
    const sync = () => {
      setRequest(id ? getRequestById(id) : undefined);
    };
    sync();
    setError('');
    setEditingSuggestion(false);
    setConfirmingOverride(false);
    window.addEventListener('zlt-data-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('zlt-data-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, [id]);

  if (!request) {
    return (
      <div className="space-y-5">
        <Breadcrumb items={[{ label: 'Requests', to: '/requests' }, { label: 'Not found' }]} />
        <PageHeader title="Not found" />
        <EmptyState message="Request not found." />
      </div>
    );
  }

  const programName = programs.find((p) => p.id === request.programId)?.name ?? request.programId;
  const skillLinks = request.skillIds.map((sid) => ({
    id: sid,
    name: skills.find((s) => s.id === sid)?.name ?? sid,
  }));

  const isRejected = request.status === 'Provider Rejected';
  const steps = isRejected ? REJECTED_STEPS : HAPPY_STEPS;
  const currentIndex = steps.findIndex((s) => s.status === request.status);
  const comments = request.comments ?? [];
  const canEditSuggestion =
    role === 'User' &&
    Boolean(request.aiSuggestion) &&
    (request.status === 'Draft' || request.status === 'AI Suggested');

  const handleRunAi = async () => {
    setLoadingAi(true);
    setError('');
    try {
      const response = await fetch('/api/ai/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: request.title,
          description: request.description,
          programName,
          skills: skillLinks.map((s) => s.name),
          priority: request.priority,
        }),
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        throw new Error('Invalid JSON response.');
      }
      const data = (await response.json()) as Partial<SuggestResponse>;
      if (
        typeof data.summary !== 'string' ||
        !Array.isArray(data.recommendedChanges) ||
        !Array.isArray(data.targetSkills) ||
        !Array.isArray(data.trace) ||
        (data.mode !== 'live' && data.mode !== 'Offline estimate')
      ) {
        throw new Error('Invalid response format.');
      }
      const updated = attachAiSuggestion(request.id, {
        summary: data.summary,
        recommendedChanges: data.recommendedChanges,
        targetSkills: data.targetSkills,
        mode: data.mode,
        trace: data.trace,
        generatedAt:
          typeof data.generatedAt === 'string' ? data.generatedAt : new Date().toISOString(),
      });
      setRequest(updated);
      setEditingSuggestion(false);
      showToast(`AI suggestion attached (${data.mode}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setLoadingAi(false);
    }
  };

  const startEditSuggestion = () => {
    if (!request.aiSuggestion) return;
    setDraftSummary(request.aiSuggestion.summary);
    setDraftChanges(request.aiSuggestion.recommendedChanges.join('\n'));
    setEditingSuggestion(true);
  };

  const saveEditSuggestion = () => {
    setError('');
    try {
      const updated = updateAiSuggestion(
        request.id,
        draftSummary,
        draftChanges.split('\n')
      );
      setRequest(updated);
      setEditingSuggestion(false);
      showToast('AI suggestion updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleConfirm = () => {
    setError('');
    try {
      setRequest(confirmRequest(request.id));
      showToast('Request confirmed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Confirm failed.');
    }
  };

  const handleProvider = (decision: 'Provider Accepted' | 'Provider Rejected') => {
    setError('');
    try {
      const updated = providerDecision(request.id, decision, providerNote);
      setProviderNote('');
      setRequest(updated);
      showToast(decision === 'Provider Accepted' ? 'Request accepted.' : 'Request rejected.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Decision failed.');
    }
  };

  const handleComplete = () => {
    setError('');
    try {
      setRequest(adminCompleteRequest(request.id));
      showToast('Request marked completed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Complete failed.');
    }
  };

  const handleOverride = () => {
    setError('');
    try {
      const updated = adminOverrideStatus(request.id, overrideStatus, overrideReason);
      setOverrideReason('');
      setConfirmingOverride(false);
      setRequest(updated);
      showToast(`Status overridden to ${overrideStatus}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Override failed.');
    }
  };

  const handleAddComment = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const updated = addRequestComment(request.id, commentText);
      setCommentText('');
      setRequest(updated);
      showToast('Comment posted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Comment failed.');
    }
  };

  const startEditDraft = () => {
    setDraftTitle(request.title);
    setDraftDesc(request.description);
    setDraftPriority(request.priority);
    setDraftDueDate(request.dueDate ?? '');
    setEditingDraft(true);
  };

  const saveEditDraft = () => {
    setError('');
    try {
      const updated = updateDraftRequest(request.id, {
        title: draftTitle,
        programId: request.programId,
        skillIds: request.skillIds,
        priority: draftPriority,
        description: draftDesc,
        dueDate: draftDueDate || undefined,
      });
      setRequest(updated);
      setEditingDraft(false);
      showToast('Draft updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleCancelDraft = () => {
    setError('');
    try {
      const updated = cancelDraftRequest(request.id);
      setConfirmCancel(false);
      setEditingDraft(false);
      setRequest(updated);
      showToast('Draft cancelled.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cancel failed.');
    }
  };

  const startReviseRejected = () => {
    setDraftTitle(request.title);
    setDraftDesc(request.description);
    setDraftPriority(request.priority);
    setDraftDueDate(request.dueDate ?? '');
    setReviseNote('');
    setRevisingRejected(true);
  };

  const saveReviseRejected = () => {
    setError('');
    try {
      const updated = reviseRejectedRequest(request.id, {
        title: draftTitle,
        description: draftDesc,
        priority: draftPriority,
        dueDate: draftDueDate || undefined,
        note: reviseNote || undefined,
      });
      setRequest(updated);
      setRevisingRejected(false);
      showToast('Request revised and returned to Draft.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Revise failed.');
    }
  };

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[{ label: 'Requests', to: '/requests' }, { label: request.id }]}
      />

      <PageHeader
        title={request.id}
        badge={<StatusBadge>{request.status}</StatusBadge>}
        action={
          <Link
            to="/requests"
            className="ios-press inline-flex min-h-[44px] items-center justify-center rounded-[14px] bg-surface-container px-4 py-2 text-[14px] leading-5 font-medium text-on-surface hover:bg-surface-high"
          >
            Back
          </Link>
        }
      />

      <div
        aria-label="Request progress"
        className="flex flex-wrap items-center gap-2 rounded-[20px] bg-surface-low p-3"
      >
        {steps.map((step, idx) => {
          const isCurrent = idx === currentIndex;
          const isDone = currentIndex > idx;
          const isRejectedCurrent = isRejected && isCurrent;
          const boxClass = isRejectedCurrent
            ? 'bg-danger-container text-on-danger-container font-semibold'
            : isCurrent
              ? 'bg-primary text-on-primary font-semibold'
              : isDone
                ? 'bg-success-container text-on-success-container'
                : 'bg-surface-container text-on-surface-variant';
          return (
            <div key={step.status} className="flex min-w-[96px] flex-1 items-center gap-2">
              <div
                className={`flex min-h-[40px] w-full items-center justify-center rounded-[14px] px-3 py-2 text-center text-[13px] font-medium whitespace-nowrap ${boxClass}`}
              >
                {step.label}
              </div>
              {idx < steps.length - 1 ? (
                <div
                  aria-hidden="true"
                  className={`hidden h-0.5 w-3 shrink-0 rounded-[1px] sm:block ${
                    isDone ? 'bg-success' : 'bg-surface-high'
                  }`}
                />
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <section className="space-y-3">
            <h2 className="text-[18px] leading-6 font-semibold text-on-surface">Details</h2>
            <TableWrapper>
              <tbody>
                <tr className="transition-colors hover:bg-surface-container">
                  <TableTh>Title</TableTh>
                  <TableTd>{request.title}</TableTd>
                </tr>
                <tr className="bg-surface/40 transition-colors hover:bg-surface-container">
                  <TableTh>Status</TableTh>
                  <TableTd>
                    <StatusBadge>{request.status}</StatusBadge>
                  </TableTd>
                </tr>
                <tr className="transition-colors hover:bg-surface-container">
                  <TableTh>Program</TableTh>
                  <TableTd>
                    <Link
                      to={`/programs/${request.programId}`}
                      className="font-medium text-primary underline-offset-2 hover:underline"
                    >
                      {programName}
                    </Link>
                  </TableTd>
                </tr>
                <tr className="bg-surface/40 transition-colors hover:bg-surface-container">
                  <TableTh>Priority</TableTh>
                  <TableTd>{request.priority}</TableTd>
                </tr>
                <tr className="transition-colors hover:bg-surface-container">
                  <TableTh>Due date</TableTh>
                  <TableTd mono>{request.dueDate ?? '-'}</TableTd>
                </tr>
                <tr className="bg-surface/40 transition-colors hover:bg-surface-container">
                  <TableTh>Skills</TableTh>
                  <TableTd>
                    {skillLinks.length === 0 ? (
                      'None'
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {skillLinks.map((s) => (
                          <Link
                            key={s.id}
                            to={`/skills/${s.id}`}
                            className="ios-press inline-flex min-h-[36px] items-center rounded-[12px] bg-surface-container px-3 py-1 text-[13px] font-medium text-primary hover:bg-surface-high"
                          >
                            {s.name}
                          </Link>
                        ))}
                      </div>
                    )}
                  </TableTd>
                </tr>
                <tr className="transition-colors hover:bg-surface-container">
                  <TableTh>Description</TableTh>
                  <TableTd>{request.description}</TableTd>
                </tr>
              </tbody>
            </TableWrapper>
          </section>

          {request.aiSuggestion ? (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                  AI suggestion
                </h2>
                <div className="flex items-center gap-3">
                  <StatusBadge>{request.aiSuggestion.mode}</StatusBadge>
                  {canEditSuggestion && !editingSuggestion ? (
                    <Button variant="secondary" onClick={startEditSuggestion}>
                      Edit
                    </Button>
                  ) : null}
                </div>
              </div>

              {editingSuggestion ? (
                <SurfaceCard className="space-y-4">
                  <Field label="Summary" htmlFor="edit-ai-summary">
                    <textarea
                      id="edit-ai-summary"
                      rows={3}
                      value={draftSummary}
                      onChange={(e) => setDraftSummary(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </Field>
                  <Field label="Recommended changes (one per line)" htmlFor="edit-ai-changes">
                    <textarea
                      id="edit-ai-changes"
                      rows={4}
                      value={draftChanges}
                      onChange={(e) => setDraftChanges(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </Field>
                  <div className="flex flex-wrap gap-2.5">
                    <Button variant="primary" onClick={saveEditSuggestion}>
                      Save changes
                    </Button>
                    <Button variant="secondary" onClick={() => setEditingSuggestion(false)}>
                      Cancel
                    </Button>
                  </div>
                </SurfaceCard>
              ) : (
                <SurfaceCard className="space-y-3">
                  <p className="text-[14px] leading-6 text-on-surface">
                    {request.aiSuggestion.summary}
                  </p>
                  <ul className="list-disc space-y-1.5 pl-5 text-[14px] leading-6 text-on-surface-variant">
                    {request.aiSuggestion.recommendedChanges.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </SurfaceCard>
              )}

              <TraceTable trace={request.aiSuggestion.trace} />
            </section>
          ) : (
            <section className="space-y-3">
              <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                AI suggestion
              </h2>
              <EmptyState message="No AI suggestion yet." />
            </section>
          )}

          <section className="space-y-3">
            <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
              Comments ({comments.length})
            </h2>

            {comments.length === 0 ? (
              <EmptyState message="No comments yet." />
            ) : (
              <div className="space-y-2 rounded-[20px] bg-surface-low p-3">
                {comments.map((c, idx) => (
                  <div
                    key={c.id}
                    className={`space-y-1.5 rounded-[14px] p-4 ${
                      idx % 2 === 0 ? 'bg-surface-container/60' : 'bg-surface/40'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                      <span className="font-semibold text-on-surface">
                        {c.author} ({c.role})
                      </span>
                      <span className="font-mono text-on-surface-variant">
                        {c.timestamp.replace('T', ' ').slice(0, 19)}
                      </span>
                    </div>
                    <p className="text-[14px] leading-5 text-on-surface-variant">{c.text}</p>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={handleAddComment}
              className="space-y-3 rounded-[20px] bg-surface-low p-5"
            >
              <Field label="Add comment" htmlFor="comment-text">
                <textarea
                  id="comment-text"
                  rows={2}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  className={INPUT_CLASS}
                />
              </Field>
              <Button type="submit" variant="secondary">
                Post comment
              </Button>
            </form>
          </section>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <SurfaceCard className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
                Actions
              </h2>
              <StatusBadge>{role}</StatusBadge>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-[14px] bg-danger-container px-4 py-3 text-[13px] leading-5 font-medium text-on-danger-container"
              >
                {error}
              </div>
            )}

            {role === 'User' && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2.5">
                  {(request.status === 'Draft' || request.status === 'AI Suggested') && (
                    <Button
                      variant={request.status === 'Draft' ? 'primary' : 'secondary'}
                      disabled={loadingAi}
                      onClick={() => void handleRunAi()}
                    >
                      {loadingAi ? 'Running...' : 'Ask AI'}
                    </Button>
                  )}
                  {request.status === 'Draft' && !editingDraft && (
                    <Button variant="secondary" onClick={startEditDraft}>
                      Edit draft
                    </Button>
                  )}
                  {request.status === 'Draft' && !confirmCancel && (
                    <Button variant="danger" onClick={() => setConfirmCancel(true)}>
                      Cancel draft
                    </Button>
                  )}
                  {request.status === 'AI Suggested' && (
                    <Button variant="primary" onClick={handleConfirm}>
                      Confirm Request
                    </Button>
                  )}
                  {request.status === 'Provider Rejected' && !revisingRejected && (
                    <Button variant="primary" onClick={startReviseRejected}>
                      Revise & resubmit
                    </Button>
                  )}
                </div>

                {confirmCancel && request.status === 'Draft' && (
                  <div className="flex flex-wrap items-center gap-2 rounded-[14px] bg-surface-container p-3">
                    <span className="text-[13px] font-medium text-on-surface">
                      Cancel this draft?
                    </span>
                    <Button variant="danger" onClick={handleCancelDraft}>
                      Confirm cancel
                    </Button>
                    <Button variant="secondary" onClick={() => setConfirmCancel(false)}>
                      Keep draft
                    </Button>
                  </div>
                )}

                {editingDraft && request.status === 'Draft' && (
                  <div className="space-y-3 rounded-[16px] bg-surface-container/60 p-4">
                    <Field label="Title" htmlFor="draft-title">
                      <input
                        id="draft-title"
                        type="text"
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </Field>
                    <Field label="Priority" htmlFor="draft-priority">
                      <select
                        id="draft-priority"
                        value={draftPriority}
                        onChange={(e) => setDraftPriority(e.target.value as 'High' | 'Medium' | 'Low')}
                        className={INPUT_CLASS}
                      >
                        <option value="High">High</option>
                        <option value="Medium">Medium</option>
                        <option value="Low">Low</option>
                      </select>
                    </Field>
                    <Field label="Due date" htmlFor="draft-due">
                      <input
                        id="draft-due"
                        type="date"
                        value={draftDueDate}
                        onChange={(e) => setDraftDueDate(e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </Field>
                    <Field label="Description" htmlFor="draft-desc">
                      <textarea
                        id="draft-desc"
                        rows={3}
                        value={draftDesc}
                        onChange={(e) => setDraftDesc(e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </Field>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="primary" onClick={saveEditDraft}>
                        Save draft
                      </Button>
                      <Button variant="secondary" onClick={() => setEditingDraft(false)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}

                {revisingRejected && request.status === 'Provider Rejected' && (
                  <div className="space-y-3 rounded-[16px] bg-surface-container/60 p-4">
                    <Field label="Updated title" htmlFor="revise-title">
                      <input
                        id="revise-title"
                        type="text"
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </Field>
                    <Field label="Updated description" htmlFor="revise-desc">
                      <textarea
                        id="revise-desc"
                        rows={3}
                        value={draftDesc}
                        onChange={(e) => setDraftDesc(e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </Field>
                    <Field label="Revision note" htmlFor="revise-note">
                      <input
                        id="revise-note"
                        type="text"
                        placeholder="What changed since rejection?"
                        value={reviseNote}
                        onChange={(e) => setReviseNote(e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </Field>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="primary" onClick={saveReviseRejected}>
                        Return to Draft
                      </Button>
                      <Button variant="secondary" onClick={() => setRevisingRejected(false)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}

                {request.status !== 'Draft' &&
                  request.status !== 'AI Suggested' &&
                  request.status !== 'Provider Rejected' && (
                    <p className="text-[14px] leading-5 text-on-surface-variant">
                      No actions available.
                    </p>
                  )}
              </div>
            )}

            {role === 'Provider' && (
              <div className="space-y-3">
                {request.status === 'User Confirmed' ? (
                  <>
                    <Field label="Note" htmlFor="provider-note">
                      <textarea
                        id="provider-note"
                        rows={3}
                        value={providerNote}
                        onChange={(e) => setProviderNote(e.target.value)}
                        className={INPUT_CLASS}
                      />
                    </Field>
                    <div className="flex flex-wrap gap-2.5">
                      <Button
                        variant="primary"
                        onClick={() => handleProvider('Provider Accepted')}
                      >
                        Accept
                      </Button>
                      <Button
                        variant="danger"
                        onClick={() => handleProvider('Provider Rejected')}
                      >
                        Reject
                      </Button>
                    </div>
                  </>
                ) : (
                  <p className="text-[14px] leading-5 text-on-surface-variant">
                    No actions available.
                  </p>
                )}
              </div>
            )}

            {role === 'Admin' && (
              <div className="space-y-4">
                {request.status === 'Provider Accepted' && (
                  <div>
                    <Button variant="primary" onClick={handleComplete}>
                      Mark Completed
                    </Button>
                  </div>
                )}
                <Field label="Status" htmlFor="override-status">
                  <select
                    id="override-status"
                    value={overrideStatus}
                    onChange={(e) => {
                      setOverrideStatus(e.target.value as RequestStatus);
                      setConfirmingOverride(false);
                    }}
                    className={INPUT_CLASS}
                  >
                    {ALL_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Reason" htmlFor="override-reason">
                  <input
                    id="override-reason"
                    type="text"
                    value={overrideReason}
                    onChange={(e) => setOverrideReason(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </Field>
                {confirmingOverride ? (
                  <div className="flex flex-wrap items-center gap-2.5 rounded-[14px] bg-surface-container p-3.5">
                    <span className="text-[13px] font-medium text-on-surface">
                      Set to {overrideStatus}?
                    </span>
                    <Button variant="primary" onClick={handleOverride}>
                      Confirm
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => setConfirmingOverride(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <div>
                    <Button
                      variant={request.status === 'Provider Accepted' ? 'secondary' : 'primary'}
                      onClick={() => setConfirmingOverride(true)}
                    >
                      Override Status
                    </Button>
                  </div>
                )}
              </div>
            )}
          </SurfaceCard>

          <section className="space-y-3">
            <h2 className="text-[18px] leading-6 font-semibold text-on-surface">Timeline</h2>
            <TableWrapper>
              <thead>
                <tr>
                  <TableTh>Timestamp</TableTh>
                  <TableTh>Actor</TableTh>
                  <TableTh>Status</TableTh>
                  <TableTh>Note</TableTh>
                </tr>
              </thead>
              <tbody>
                {request.timeline.map((ev, idx) => (
                  <tr
                    key={ev.id}
                    className={`${idx % 2 === 1 ? 'bg-surface/40 ' : ''}transition-colors hover:bg-surface-container`}
                  >
                    <TableTd mono nowrap>
                      {ev.timestamp.replace('T', ' ').slice(0, 19)}
                    </TableTd>
                    <TableTd nowrap>
                      {ev.actor} ({ev.role})
                    </TableTd>
                    <TableTd nowrap>
                      <StatusBadge>{ev.status}</StatusBadge>
                    </TableTd>
                    <TableTd>{ev.note}</TableTd>
                  </tr>
                ))}
              </tbody>
            </TableWrapper>
          </section>
        </div>
      </div>
    </div>
  );
}
