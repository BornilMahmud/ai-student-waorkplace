import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useRole } from '../App';
import TraceTable from '../components/TraceTable';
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
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold text-black">Not Found</h1>
        <Link
          to="/requests"
          className="inline-block border border-neutral-900 bg-white px-4 py-2 text-sm text-black hover:bg-neutral-100"
        >
          Back
        </Link>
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
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-300 pb-4">
        <h1 className="text-2xl font-semibold text-black">{request.id}</h1>
        <Link
          to="/requests"
          className="border border-neutral-900 bg-white px-4 py-2 text-sm text-black hover:bg-neutral-100"
        >
          Back
        </Link>
      </div>

      <section className="overflow-x-auto border border-neutral-300 bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <tbody>
            <tr className="border-b border-neutral-200">
              <th className="w-40 border-r border-neutral-200 bg-neutral-100 px-3 py-2 text-xs uppercase text-neutral-700">
                Title
              </th>
              <td className="px-3 py-2 font-medium text-black">{request.title}</td>
            </tr>
            <tr className="border-b border-neutral-200">
              <th className="border-r border-neutral-200 bg-neutral-100 px-3 py-2 text-xs uppercase text-neutral-700">
                Status
              </th>
              <td className="px-3 py-2 text-black">{request.status}</td>
            </tr>
            <tr className="border-b border-neutral-200">
              <th className="border-r border-neutral-200 bg-neutral-100 px-3 py-2 text-xs uppercase text-neutral-700">
                Program
              </th>
              <td className="px-3 py-2 text-black">{programName}</td>
            </tr>
            <tr className="border-b border-neutral-200">
              <th className="border-r border-neutral-200 bg-neutral-100 px-3 py-2 text-xs uppercase text-neutral-700">
                Priority
              </th>
              <td className="px-3 py-2 text-black">{request.priority}</td>
            </tr>
            <tr className="border-b border-neutral-200">
              <th className="border-r border-neutral-200 bg-neutral-100 px-3 py-2 text-xs uppercase text-neutral-700">
                Skills
              </th>
              <td className="px-3 py-2 text-black">{skillNames.join(', ') || 'None'}</td>
            </tr>
            <tr>
              <th className="border-r border-neutral-200 bg-neutral-100 px-3 py-2 text-xs uppercase text-neutral-700">
                Description
              </th>
              <td className="px-3 py-2 text-black">{request.description}</td>
            </tr>
          </tbody>
        </table>
      </section>

      {error && (
        <div className="border border-black bg-neutral-100 px-3 py-2 text-sm text-black">
          {error}
        </div>
      )}

      {role === 'User' && (
        <section className="flex flex-wrap gap-3 border border-neutral-300 bg-neutral-100 p-4">
          {(request.status === 'Draft' || request.status === 'AI Suggested') && (
            <button
              type="button"
              disabled={loadingAi}
              onClick={() => void handleRunAi()}
              className={`px-4 py-2 text-sm ${
                request.status === 'Draft'
                  ? 'border border-black bg-black text-white hover:bg-neutral-800'
                  : 'border border-neutral-900 bg-white text-black hover:bg-neutral-200'
              }`}
            >
              {loadingAi ? 'Running...' : 'Ask AI'}
            </button>
          )}
          {request.status === 'AI Suggested' && (
            <button
              type="button"
              onClick={handleConfirm}
              className="border border-black bg-black px-4 py-2 text-sm text-white hover:bg-neutral-800"
            >
              Confirm Request
            </button>
          )}
          {request.status !== 'Draft' && request.status !== 'AI Suggested' && (
            <span className="text-sm text-neutral-700">No actions available.</span>
          )}
        </section>
      )}

      {role === 'Provider' && (
        <section className="space-y-3 border border-neutral-300 bg-neutral-100 p-4">
          {request.status === 'User Confirmed' ? (
            <>
              <label className="flex flex-col gap-1 text-xs font-medium uppercase text-neutral-700">
                Note
                <textarea
                  rows={2}
                  value={providerNote}
                  onChange={(e) => setProviderNote(e.target.value)}
                  className="border border-neutral-400 bg-white px-3 py-2 text-sm font-normal normal-case text-black"
                />
              </label>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => handleProvider('Provider Accepted')}
                  className="border border-black bg-black px-4 py-2 text-sm text-white hover:bg-neutral-800"
                >
                  Accept
                </button>
                <button
                  type="button"
                  onClick={() => handleProvider('Provider Rejected')}
                  className="border border-neutral-900 bg-white px-4 py-2 text-sm text-black hover:bg-neutral-200"
                >
                  Reject
                </button>
              </div>
            </>
          ) : (
            <span className="text-sm text-neutral-700">No actions available.</span>
          )}
        </section>
      )}

      {role === 'Admin' && (
        <section className="space-y-4 border border-neutral-300 bg-neutral-100 p-4">
          {request.status === 'Provider Accepted' && (
            <div>
              <button
                type="button"
                onClick={handleComplete}
                className="border border-black bg-black px-4 py-2 text-sm text-white hover:bg-neutral-800"
              >
                Mark Completed
              </button>
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="flex flex-col gap-1 text-xs font-medium uppercase text-neutral-700">
              Status
              <select
                value={overrideStatus}
                onChange={(e) => setOverrideStatus(e.target.value as RequestStatus)}
                className="border border-neutral-400 bg-white px-3 py-2 text-sm font-normal normal-case text-black"
              >
                {ALL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium uppercase text-neutral-700 sm:col-span-2">
              Reason
              <input
                type="text"
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                className="border border-neutral-400 bg-white px-3 py-2 text-sm font-normal normal-case text-black"
              />
            </label>
          </div>
          <div>
            <button
              type="button"
              onClick={handleOverride}
              className="border border-neutral-900 bg-white px-4 py-2 text-sm text-black hover:bg-neutral-200"
            >
              Override Status
            </button>
          </div>
        </section>
      )}

      {request.aiSuggestion && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase text-neutral-700">AI Suggestion</h2>
            <span className="border border-neutral-900 bg-neutral-100 px-2 py-0.5 text-xs text-black">
              {request.aiSuggestion.mode}
            </span>
          </div>
          <div className="space-y-3 border border-neutral-300 bg-white p-4">
            <p className="text-sm text-black">{request.aiSuggestion.summary}</p>
            <ul className="list-disc pl-5 text-sm text-neutral-900 space-y-1">
              {request.aiSuggestion.recommendedChanges.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
          <TraceTable trace={request.aiSuggestion.trace} />
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase text-neutral-700">Timeline</h2>
        <div className="overflow-x-auto border border-neutral-300 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-neutral-300 bg-neutral-100 text-xs uppercase text-neutral-700">
              <tr>
                <th className="border-r border-neutral-200 px-3 py-2">Timestamp</th>
                <th className="border-r border-neutral-200 px-3 py-2">Actor</th>
                <th className="border-r border-neutral-200 px-3 py-2">Role</th>
                <th className="border-r border-neutral-200 px-3 py-2">Status</th>
                <th className="px-3 py-2">Note</th>
              </tr>
            </thead>
            <tbody>
              {request.timeline.map((ev) => (
                <tr key={ev.id} className="border-t border-neutral-200">
                  <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-neutral-700 whitespace-nowrap">
                    {ev.timestamp.replace('T', ' ').slice(0, 19)}
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2 text-black whitespace-nowrap">
                    {ev.actor}
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2 text-xs text-neutral-700 whitespace-nowrap">
                    {ev.role}
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2 text-xs text-black whitespace-nowrap">
                    {ev.status}
                  </td>
                  <td className="px-3 py-2 text-neutral-900">{ev.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
