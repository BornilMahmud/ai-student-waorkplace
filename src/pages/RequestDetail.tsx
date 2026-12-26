import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useRole } from '../App';
import TraceTable from '../components/TraceTable';
import { useToast } from '../components/Toast';
import {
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
  adminCompleteRequest,
  adminOverrideStatus,
  attachAiSuggestion,
  confirmRequest,
  getPrograms,
  getRequestById,
  getSkills,
  providerDecision,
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
  'w-full rounded-[6px] border border-slate-200 bg-white px-3 py-2 text-[14px] leading-5 text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600';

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

  useEffect(() => {
    const sync = () => {
      setRequest(id ? getRequestById(id) : undefined);
    };
    sync();
    setError('');
    window.addEventListener('zlt-data-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('zlt-data-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, [id]);

  if (!request) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Not Found"
          action={
            <Link
              to="/requests"
              className="inline-flex items-center justify-center rounded-[6px] border border-slate-200 bg-white px-4 py-2 text-[14px] leading-5 font-medium text-slate-900 hover:border-slate-300 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              Back
            </Link>
          }
        />
        <EmptyState message="Request not found." />
      </div>
    );
  }

  const programName = programs.find((p) => p.id === request.programId)?.name ?? request.programId;
  const skillNames = request.skillIds.map(
    (sid) => skills.find((s) => s.id === sid)?.name ?? sid
  );

  const isRejected = request.status === 'Provider Rejected';
  const steps = isRejected ? REJECTED_STEPS : HAPPY_STEPS;
  const currentIndex = steps.findIndex((s) => s.status === request.status);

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
          skills: skillNames,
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
      showToast(`AI suggestion attached (${data.mode}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setLoadingAi(false);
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
      setRequest(updated);
      showToast(`Status overridden to ${overrideStatus}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Override failed.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={request.id}
        badge={<StatusBadge>{request.status}</StatusBadge>}
        action={
          <Link
            to="/requests"
            className="inline-flex items-center justify-center rounded-[6px] border border-slate-200 bg-white px-4 py-2 text-[14px] leading-5 font-medium text-slate-900 hover:border-slate-300 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            Back
          </Link>
        }
      />

      <div
        aria-label="Request progress"
        className="flex flex-wrap items-center gap-2 rounded-[6px] border border-slate-200 bg-white p-4 shadow-sm"
      >
        {steps.map((step, idx) => {
          const isCurrent = idx === currentIndex;
          const isDone = currentIndex > idx;
          const isRejectedCurrent = isRejected && isCurrent;
          const boxClass = isRejectedCurrent
            ? 'border-red-600 bg-red-600 text-white'
            : isCurrent
              ? 'border-indigo-600 bg-indigo-600 text-white'
              : isDone
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-slate-50 text-slate-500';
          return (
            <div key={step.status} className="flex flex-1 min-w-[96px] items-center gap-2">
              <div
                className={`w-full rounded-[4px] border px-3 py-1.5 text-center text-xs font-medium whitespace-nowrap ${boxClass}`}
              >
                {step.label}
              </div>
              {idx < steps.length - 1 ? (
                <div
                  aria-hidden="true"
                  className={`hidden h-0.5 w-4 shrink-0 sm:block ${
                    isDone ? 'bg-emerald-500' : 'bg-slate-200'
                  }`}
                />
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <section className="space-y-4">
            <h2 className="text-[16px] leading-6 font-semibold text-slate-900">Details</h2>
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
                  <TableTd>{programName}</TableTd>
                </tr>
                <tr className="hover:bg-slate-50">
                  <TableTh>Priority</TableTh>
                  <TableTd>{request.priority}</TableTd>
                </tr>
                <tr className="hover:bg-slate-50">
                  <TableTh>Skills</TableTh>
                  <TableTd>{skillNames.join(', ') || 'None'}</TableTd>
                </tr>
                <tr className="hover:bg-slate-50">
                  <TableTh>Description</TableTh>
                  <TableTd>{request.description}</TableTd>
                </tr>
              </tbody>
            </TableWrapper>
          </section>

          {request.aiSuggestion ? (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[16px] leading-6 font-semibold text-slate-900">
                  AI Suggestion
                </h2>
                <StatusBadge>{request.aiSuggestion.mode}</StatusBadge>
              </div>
              <div className="space-y-4 rounded-[6px] border border-slate-200 bg-white p-6 shadow-sm">
                <p className="text-[14px] leading-5 text-slate-900">
                  {request.aiSuggestion.summary}
                </p>
                <ul className="list-disc space-y-1 pl-5 text-[14px] leading-5 text-slate-700">
                  {request.aiSuggestion.recommendedChanges.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
              <TraceTable trace={request.aiSuggestion.trace} />
            </section>
          ) : (
            <section className="space-y-4">
              <h2 className="text-[16px] leading-6 font-semibold text-slate-900">
                AI Suggestion
              </h2>
              <EmptyState message="No AI suggestion yet." />
            </section>
          )}
        </div>

        <div className="space-y-6 lg:col-span-5">
          <section className="space-y-4 rounded-[6px] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[16px] leading-6 font-semibold text-slate-900">
                Actions
              </h2>
              <StatusBadge>{role}</StatusBadge>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-[6px] border border-red-200 bg-red-50 px-3 py-2 text-[14px] leading-5 text-red-700"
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
                  <p className="text-[14px] leading-5 text-slate-600">
                    No actions available.
                  </p>
                )}
              </div>
            )}

            {role === 'Provider' && (
              <div className="space-y-4">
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
                  <p className="text-[14px] leading-5 text-slate-600">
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
                    onChange={(e) => setOverrideStatus(e.target.value as RequestStatus)}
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
                <div>
                  <Button
                    variant={request.status === 'Provider Accepted' ? 'secondary' : 'primary'}
                    onClick={handleOverride}
                  >
                    Override Status
                  </Button>
                </div>
              </div>
            )}
          </section>

          <section className="space-y-4">
            <h2 className="text-[16px] leading-6 font-semibold text-slate-900">Timeline</h2>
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
