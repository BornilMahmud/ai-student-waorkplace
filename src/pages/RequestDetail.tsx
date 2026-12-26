import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useRole } from '../App';
import TraceTable from '../components/TraceTable';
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

const INPUT_CLASS =
  'w-full rounded-[6px] border border-neutral-300 bg-white px-3 py-2 text-[14px] leading-5 text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black';

export default function RequestDetail() {
  const { id } = useParams<{ id: string }>();
  const { role } = useRole();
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
              className="inline-flex items-center justify-center rounded-[6px] border border-neutral-300 bg-white px-4 py-2 text-[14px] leading-5 font-medium text-black hover:border-neutral-400 hover:bg-neutral-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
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
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Decision failed.');
    }
  };

  const handleComplete = () => {
    setError('');
    try {
      setRequest(adminCompleteRequest(request.id));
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
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Override failed.');
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title={request.id}
        badge={<StatusBadge>{request.status}</StatusBadge>}
        action={
          <Link
            to="/requests"
            className="inline-flex items-center justify-center rounded-[6px] border border-neutral-300 bg-white px-4 py-2 text-[14px] leading-5 font-medium text-black hover:border-neutral-400 hover:bg-neutral-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            Back
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <section className="space-y-4">
            <h2 className="text-[16px] leading-6 font-semibold text-black">Details</h2>
            <TableWrapper>
              <tbody>
                <tr className="hover:bg-neutral-50">
                  <TableTh>Title</TableTh>
                  <TableTd>{request.title}</TableTd>
                </tr>
                <tr className="hover:bg-neutral-50">
                  <TableTh>Status</TableTh>
                  <TableTd>
                    <StatusBadge>{request.status}</StatusBadge>
                  </TableTd>
                </tr>
                <tr className="hover:bg-neutral-50">
                  <TableTh>Program</TableTh>
                  <TableTd>{programName}</TableTd>
                </tr>
                <tr className="hover:bg-neutral-50">
                  <TableTh>Priority</TableTh>
                  <TableTd>{request.priority}</TableTd>
                </tr>
                <tr className="hover:bg-neutral-50">
                  <TableTh>Skills</TableTh>
                  <TableTd>{skillNames.join(', ') || 'None'}</TableTd>
                </tr>
                <tr className="hover:bg-neutral-50">
                  <TableTh>Description</TableTh>
                  <TableTd>{request.description}</TableTd>
                </tr>
              </tbody>
            </TableWrapper>
          </section>

          {request.aiSuggestion ? (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[16px] leading-6 font-semibold text-black">
                  AI Suggestion
                </h2>
                <StatusBadge>{request.aiSuggestion.mode}</StatusBadge>
              </div>
              <div className="space-y-4 rounded-[6px] border border-neutral-300 bg-white p-6">
                <p className="text-[14px] leading-5 text-black">
                  {request.aiSuggestion.summary}
                </p>
                <ul className="list-disc space-y-1 pl-5 text-[14px] leading-5 text-neutral-900">
                  {request.aiSuggestion.recommendedChanges.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
              <TraceTable trace={request.aiSuggestion.trace} />
            </section>
          ) : (
            <section className="space-y-4">
              <h2 className="text-[16px] leading-6 font-semibold text-black">
                AI Suggestion
              </h2>
              <EmptyState message="No AI suggestion yet." />
            </section>
          )}
        </div>

        <div className="space-y-6 lg:col-span-5">
          <section className="space-y-4 rounded-[6px] border border-neutral-300 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[16px] leading-6 font-semibold text-black">Actions</h2>
              <StatusBadge>{role}</StatusBadge>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-[6px] border border-black bg-neutral-50 px-3 py-2 text-[14px] leading-5 text-black"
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
                  <p className="text-[14px] leading-5 text-neutral-700">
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
                  <p className="text-[14px] leading-5 text-neutral-700">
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
            <h2 className="text-[16px] leading-6 font-semibold text-black">Timeline</h2>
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
                  <tr key={ev.id} className="hover:bg-neutral-50">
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
