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
  TableTd,
  TableTh,
  TableWrapper,
} from '../components/ui';
import {
  addRequestComment,
  adminCompleteRequest,
  adminOverrideStatus,
  attachAiSuggestion,
  confirmRequest,
  getPrograms,
  getRequestById,
  getSkills,
  providerDecision,
  updateAiSuggestion,
} from '../data/repo';
import type { AlignmentRequest, RequestStatus, SuggestResponse } from '../types';

const ALL_STATUSES: RequestStatus[] = [
  'Draft',
  'AI Suggested',
  'User Confirmed',
  'Provider Accepted',
  'Provider Rejected',
  'Completed',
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
  'w-full rounded-[4px] border border-slate-200 bg-white px-3 py-1.5 text-[13px] leading-5 text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800';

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
      <div className="space-y-4">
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

  return (
    <div className="space-y-5">
      <Breadcrumb
        items={[{ label: 'Requests', to: '/requests' }, { label: request.id }]}
      />

      <PageHeader
        title={request.id}
        badge={<StatusBadge>{request.status}</StatusBadge>}
        action={
          <Link
            to="/requests"
            className="inline-flex items-center justify-center rounded-[4px] border border-slate-200 bg-white px-3.5 py-1.5 text-[13px] leading-5 font-medium text-slate-900 hover:border-slate-300 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
          >
            Back
          </Link>
        }
      />

      <div
        aria-label="Request progress"
        className="flex flex-wrap items-center gap-2 rounded-[4px] border border-slate-200 bg-white p-3"
      >
        {steps.map((step, idx) => {
          const isCurrent = idx === currentIndex;
          const isDone = currentIndex > idx;
          const isRejectedCurrent = isRejected && isCurrent;
          const boxClass = isRejectedCurrent
            ? 'border-red-700 bg-red-700 text-white'
            : isCurrent
              ? 'border-blue-800 bg-blue-800 text-white'
              : isDone
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-slate-50 text-slate-500';
          return (
            <div key={step.status} className="flex min-w-[92px] flex-1 items-center gap-2">
              <div
                className={`w-full rounded-[4px] border px-2.5 py-1 text-center text-xs font-medium whitespace-nowrap ${boxClass}`}
              >
                {step.label}
              </div>
              {idx < steps.length - 1 ? (
                <div
                  aria-hidden="true"
                  className={`hidden h-0.5 w-3 shrink-0 sm:block ${
                    isDone ? 'bg-emerald-600' : 'bg-slate-200'
                  }`}
                />
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <section className="space-y-2">
            <h2 className="text-[15px] leading-6 font-semibold text-slate-900">Details</h2>
            <TableWrapper>
              <tbody>
                <tr className="hover:bg-slate-50">
                  <TableTh>Title</TableTh>
                  <TableTd>{request.title}</TableTd>
                </tr>
                <tr className="hover:bg-slate-50">
                  <TableTh>Status</TableTh>
                  <TableTd>
                    <StatusBadge>{request.status}</StatusBadge>
                  </TableTd>
                </tr>
                <tr className="hover:bg-slate-50">
                  <TableTh>Program</TableTh>
                  <TableTd>
                    <Link
                      to={`/programs/${request.programId}`}
                      className="text-blue-900 underline-offset-2 hover:underline"
                    >
                      {programName}
                    </Link>
                  </TableTd>
                </tr>
                <tr className="hover:bg-slate-50">
                  <TableTh>Priority</TableTh>
                  <TableTd>{request.priority}</TableTd>
                </tr>
                <tr className="hover:bg-slate-50">
                  <TableTh>Due date</TableTh>
                  <TableTd mono>{request.dueDate ?? '-'}</TableTd>
                </tr>
                <tr className="hover:bg-slate-50">
                  <TableTh>Skills</TableTh>
                  <TableTd>
                    {skillLinks.length === 0 ? (
                      'None'
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {skillLinks.map((s) => (
                          <Link
                            key={s.id}
                            to={`/skills/${s.id}`}
                            className="rounded-[4px] border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-blue-900 hover:border-blue-300"
                          >
                            {s.name}
                          </Link>
                        ))}
                      </div>
                    )}
                  </TableTd>
                </tr>
                <tr className="hover:bg-slate-50">
                  <TableTh>Description</TableTh>
                  <TableTd>{request.description}</TableTd>
                </tr>
              </tbody>
            </TableWrapper>
          </section>

          {request.aiSuggestion ? (
            <section className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[15px] leading-6 font-semibold text-slate-900">
                  AI suggestion
                </h2>
                <div className="flex items-center gap-2">
                  <StatusBadge>{request.aiSuggestion.mode}</StatusBadge>
                  {canEditSuggestion && !editingSuggestion ? (
                    <Button variant="secondary" onClick={startEditSuggestion}>
                      Edit
                    </Button>
                  ) : null}
                </div>
              </div>

              {editingSuggestion ? (
                <div className="space-y-3 rounded-[4px] border border-slate-200 bg-white p-4">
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
                  <div className="flex flex-wrap gap-2">
                    <Button variant="primary" onClick={saveEditSuggestion}>
                      Save changes
                    </Button>
                    <Button variant="secondary" onClick={() => setEditingSuggestion(false)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 rounded-[4px] border border-slate-200 bg-white p-4">
                  <p className="text-[13px] leading-5 text-slate-900">
                    {request.aiSuggestion.summary}
                  </p>
                  <ul className="list-disc space-y-1 pl-5 text-[13px] leading-5 text-slate-700">
                    {request.aiSuggestion.recommendedChanges.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              <TraceTable trace={request.aiSuggestion.trace} />
            </section>
          ) : (
            <section className="space-y-2">
              <h2 className="text-[15px] leading-6 font-semibold text-slate-900">
                AI suggestion
              </h2>
              <EmptyState message="No AI suggestion yet." />
            </section>
          )}

          <section className="space-y-3">
            <h2 className="text-[15px] leading-6 font-semibold text-slate-900">
              Comments ({comments.length})
            </h2>

            {comments.length === 0 ? (
              <EmptyState message="No comments yet." />
            ) : (
              <div className="divide-y divide-slate-200 rounded-[4px] border border-slate-200 bg-white">
                {comments.map((c) => (
                  <div key={c.id} className="space-y-1 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-slate-900">
                        {c.author} ({c.role})
                      </span>
                      <span className="font-mono text-slate-500">
                        {c.timestamp.replace('T', ' ').slice(0, 19)}
                      </span>
                    </div>
                    <p className="text-[13px] leading-5 text-slate-700">{c.text}</p>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={handleAddComment}
              className="space-y-2 rounded-[4px] border border-slate-200 bg-white p-3"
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

        <div className="space-y-5 lg:col-span-5">
          <section className="space-y-3 rounded-[4px] border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[15px] leading-6 font-semibold text-slate-900">
                Actions
              </h2>
              <StatusBadge>{role}</StatusBadge>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-[4px] border border-red-200 bg-red-50 px-3 py-2 text-[13px] leading-5 text-red-800"
              >
                {error}
              </div>
            )}

            {role === 'User' && (
              <div className="flex flex-wrap gap-2">
                {(request.status === 'Draft' || request.status === 'AI Suggested') && (
                  <Button
                    variant={request.status === 'Draft' ? 'primary' : 'secondary'}
                    disabled={loadingAi}
                    onClick={() => void handleRunAi()}
                  >
                    {loadingAi ? 'Running...' : 'Ask AI'}
                  </Button>
                )}
                {request.status === 'AI Suggested' && (
                  <Button variant="primary" onClick={handleConfirm}>
                    Confirm Request
                  </Button>
                )}
                {request.status !== 'Draft' && request.status !== 'AI Suggested' && (
                  <p className="text-[13px] leading-5 text-slate-600">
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
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="primary"
                        onClick={() => handleProvider('Provider Accepted')}
                      >
                        Accept
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => handleProvider('Provider Rejected')}
                      >
                        Reject
                      </Button>
                    </div>
                  </>
                ) : (
                  <p className="text-[13px] leading-5 text-slate-600">
                    No actions available.
                  </p>
                )}
              </div>
            )}

            {role === 'Admin' && (
              <div className="space-y-3">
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
                  <div className="flex flex-wrap items-center gap-2 rounded-[4px] border border-slate-200 bg-slate-50 p-2.5">
                    <span className="text-xs font-medium text-slate-700">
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
          </section>

          <section className="space-y-2">
            <h2 className="text-[15px] leading-6 font-semibold text-slate-900">Timeline</h2>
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
                {request.timeline.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50">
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
