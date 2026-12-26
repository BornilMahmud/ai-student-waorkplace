import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { AlignmentRequest, RequestStatus, SuggestResponse } from '../types';
import {
  adminOverrideStatus,
  attachAiSuggestion,
  confirmRequest,
  getPrograms,
  getRequestById,
  getSkills,
  providerDecision,
} from '../data/repo';
import { useRole } from '../App';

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
  const programById = useMemo(
    () => new Map(programs.map((p) => [p.id, p])),
    [programs]
  );
  const skillById = useMemo(
    () => new Map(skills.map((s) => [s.id, s.name])),
    [skills]
  );

  const [request, setRequest] = useState<AlignmentRequest | undefined>(() =>
    id ? getRequestById(id) : undefined
  );
  const [aiLoading, setAiLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const [confirmNote, setConfirmNote] = useState('');
  const [providerNote, setProviderNote] = useState('');
  const [overrideStatus, setOverrideStatus] = useState<RequestStatus>(
    request?.status ?? 'Draft'
  );
  const [overrideNote, setOverrideNote] = useState('');

  useEffect(() => {
    const sync = () => {
      const latest = id ? getRequestById(id) : undefined;
      setRequest(latest);
      if (latest) {
        setOverrideStatus(latest.status);
      }
    };
    sync();
    window.addEventListener('zlt-data-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('zlt-data-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, [id]);

  if (!id || !request) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold text-black">Request Detail</h1>
        <div className="border border-neutral-300 bg-neutral-100 p-4 text-sm text-neutral-900">
          Request not found.
        </div>
        <Link
          to="/requests"
          className="inline-block border border-neutral-300 bg-white px-3 py-1.5 text-sm text-black hover:border-black"
        >
          Back to Requests
        </Link>
      </div>
    );
  }

  const program = programById.get(request.programId);
  const linkedSkillNames = request.skillIds.map((sid) => skillById.get(sid) ?? sid);

  const refresh = (updated: AlignmentRequest) => {
    setRequest(updated);
    setOverrideStatus(updated.status);
  };

  const handleRunAi = async () => {
    setAiLoading(true);
    setActionError(null);
    setActionMessage(null);
    try {
      const response = await fetch('/api/ai/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId: request.id,
          title: request.title,
          programName: program?.name ?? request.programId,
          skills: linkedSkillNames,
          description: request.description,
          priority: request.priority,
        }),
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = (await response.json()) as Partial<SuggestResponse>;
      if (
        typeof data.summary !== 'string' ||
        !Array.isArray(data.recommendedChanges) ||
        !Array.isArray(data.targetSkills) ||
        !Array.isArray(data.trace) ||
        (data.mode !== 'live' && data.mode !== 'Offline estimate')
      ) {
        throw new Error('Invalid AI suggestion response schema.');
      }
      const updated = attachAiSuggestion(request.id, {
        summary: data.summary,
        recommendedChanges: data.recommendedChanges,
        targetSkills: data.targetSkills,
        mode: data.mode,
        trace: data.trace,
        generatedAt:
          typeof data.generatedAt === 'string' && data.generatedAt
            ? data.generatedAt
            : new Date().toISOString(),
      });
      refresh(updated);
      setActionMessage(`AI suggestion attached (${data.mode}). Status set to AI Suggested.`);
    } catch (err) {
      setActionError(
        err instanceof Error ? `AI suggestion failed: ${err.message}` : 'AI suggestion failed.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleUserConfirm = () => {
    setActionError(null);
    setActionMessage(null);
    try {
      const updated = confirmRequest(request.id, confirmNote.trim() || undefined);
      refresh(updated);
      setConfirmNote('');
      setActionMessage('Request confirmed by User.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to confirm request.');
    }
  };

  const handleProviderDecision = (decision: 'Provider Accepted' | 'Provider Rejected') => {
    setActionError(null);
    setActionMessage(null);
    if (!providerNote.trim()) {
      setActionError('Provider note is required before Accept or Reject.');
      return;
    }
    try {
      const updated = providerDecision(request.id, decision, providerNote.trim());
      refresh(updated);
      setProviderNote('');
      setActionMessage(`Provider recorded: ${decision}.`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to record decision.');
    }
  };

  const handleAdminOverride = () => {
    setActionError(null);
    setActionMessage(null);
    try {
      const updated = adminOverrideStatus(request.id, overrideStatus, overrideNote.trim());
      refresh(updated);
      setOverrideNote('');
      setActionMessage(`Status overridden to ${overrideStatus}.`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to override status.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold text-black">Request Detail</h1>
        <Link
          to="/requests"
          className="border border-neutral-300 bg-white px-3 py-1 text-xs text-black hover:border-black"
        >
          Back to Requests
        </Link>
      </div>

      <section className="border border-neutral-300 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="text-xs text-neutral-500">ID</div>
            <div className="font-medium text-black">{request.id}</div>
          </div>
          <div>
            <div className="text-xs text-neutral-500">Status</div>
            <div className="mt-0.5">
              <span className="border border-black bg-neutral-100 px-2 py-0.5 text-xs font-medium text-black">
                {request.status}
              </span>
            </div>
          </div>
          <div>
            <div className="text-xs text-neutral-500">Priority</div>
            <div className="font-medium text-black">{request.priority}</div>
          </div>
          <div>
            <div className="text-xs text-neutral-500">Program</div>
            <div className="text-neutral-900">
              {program ? `${program.code} - ${program.name}` : request.programId}
            </div>
          </div>
          <div>
            <div className="text-xs text-neutral-500">Created By</div>
            <div className="text-neutral-900">{request.createdBy}</div>
          </div>
          <div>
            <div className="text-xs text-neutral-500">Created At</div>
            <div className="text-neutral-700">
              {new Date(request.createdAt).toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-neutral-500">Updated At</div>
            <div className="text-neutral-700">
              {new Date(request.updatedAt).toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-neutral-500">Linked Skills</div>
            <div className="mt-0.5 flex flex-wrap gap-1">
              {linkedSkillNames.length === 0 ? (
                <span className="text-xs text-neutral-500">None</span>
              ) : (
                linkedSkillNames.map((name) => (
                  <span
                    key={name}
                    className="border border-neutral-300 bg-neutral-100 px-1.5 py-0.5 text-xs text-neutral-900"
                  >
                    {name}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="mt-4 border-t border-neutral-200 pt-3">
          <div className="text-xs text-neutral-500">Title</div>
          <div className="font-medium text-black">{request.title}</div>
          <div className="mt-2 text-xs text-neutral-500">Description</div>
          <div className="text-sm text-neutral-900">{request.description}</div>
          {request.providerNote && (
            <div className="mt-2">
              <div className="text-xs text-neutral-500">Provider Note</div>
              <div className="text-sm text-neutral-900">{request.providerNote}</div>
            </div>
          )}
        </div>
      </section>

      <section className="space-y-3 border border-neutral-300 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-black">AI Suggestion</h2>
          <button
            type="button"
            disabled={aiLoading}
            onClick={handleRunAi}
            className="border border-black bg-black px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-700 disabled:bg-neutral-500"
          >
            {aiLoading ? 'Running...' : '[Run AI Suggestion]'}
          </button>
        </div>

        {request.aiSuggestion ? (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="border border-black bg-neutral-100 px-2 py-0.5 text-xs font-medium text-black">
                {request.aiSuggestion.mode}
              </span>
              <span className="text-xs text-neutral-500">
                {new Date(request.aiSuggestion.generatedAt).toLocaleString()}
              </span>
            </div>

            <div>
              <div className="text-xs font-medium text-neutral-500">Summary</div>
              <p className="mt-1 text-neutral-900">{request.aiSuggestion.summary}</p>
            </div>

            <div>
              <div className="text-xs font-medium text-neutral-500">
                Recommended Changes
              </div>
              <ul className="mt-1 list-inside list-disc space-y-1 text-neutral-900">
                {request.aiSuggestion.recommendedChanges.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div>
              <div className="text-xs font-medium text-neutral-500">Target Skills</div>
              <div className="mt-1 flex flex-wrap gap-1">
                {request.aiSuggestion.targetSkills.map((skill) => (
                  <span
                    key={skill}
                    className="border border-neutral-300 bg-neutral-100 px-1.5 py-0.5 text-xs text-neutral-900"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-xs font-medium text-neutral-500">Execution Trace</div>
              <div className="overflow-x-auto border border-neutral-300">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="border-b border-neutral-300 bg-neutral-100 text-neutral-700">
                    <tr>
                      <th className="px-3 py-1.5 font-medium">Step</th>
                      <th className="px-3 py-1.5 font-medium">Detail</th>
                      <th className="px-3 py-1.5 text-right font-medium">Duration (ms)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {request.aiSuggestion.trace.map((t, idx) => (
                      <tr key={idx} className="border-b border-neutral-200 last:border-b-0">
                        <td className="whitespace-nowrap px-3 py-1.5 font-medium text-black">
                          {t.step}
                        </td>
                        <td className="px-3 py-1.5 text-neutral-700">{t.detail}</td>
                        <td className="whitespace-nowrap px-3 py-1.5 text-right text-neutral-900">
                          {t.durationMs}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-xs text-neutral-500">Pending AI suggestion.</div>
        )}
      </section>

      <section className="space-y-3 border border-neutral-300 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-black">Workflow Actions</h2>
          <span className="border border-neutral-300 bg-neutral-100 px-2 py-0.5 text-xs text-black">
            Role: {role}
          </span>
        </div>

        {actionError && (
          <div className="border border-black bg-neutral-100 px-3 py-2 text-xs text-black">
            {actionError}
          </div>
        )}

        {actionMessage && (
          <div className="border border-neutral-300 bg-neutral-100 px-3 py-2 text-xs text-black">
            {actionMessage}
          </div>
        )}

        {role === 'User' && request.status === 'AI Suggested' && (
          <div className="space-y-2">
            <label htmlFor="confirm-note" className="block text-xs text-neutral-700">
              Confirmation Note (optional)
            </label>
            <textarea
              id="confirm-note"
              rows={2}
              value={confirmNote}
              onChange={(e) => setConfirmNote(e.target.value)}
              className="w-full border border-neutral-300 bg-white px-3 py-1.5 text-sm text-black"
            />
            <button
              type="button"
              onClick={handleUserConfirm}
              className="border border-black bg-black px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-700"
            >
              [Confirm Request]
            </button>
          </div>
        )}

        {role === 'User' && request.status !== 'AI Suggested' && (
          <div className="text-xs text-neutral-500">
            User can confirm when status is AI Suggested.
          </div>
        )}

        {role === 'Provider' && request.status === 'User Confirmed' && (
          <div className="space-y-2">
            <label htmlFor="provider-note" className="block text-xs text-neutral-700">
              Decision Note (required)
            </label>
            <textarea
              id="provider-note"
              rows={3}
              value={providerNote}
              onChange={(e) => setProviderNote(e.target.value)}
              className="w-full border border-neutral-300 bg-white px-3 py-1.5 text-sm text-black"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleProviderDecision('Provider Accepted')}
                className="border border-black bg-black px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-700"
              >
                [Accept]
              </button>
              <button
                type="button"
                onClick={() => handleProviderDecision('Provider Rejected')}
                className="border border-black bg-white px-3 py-1.5 text-xs font-medium text-black hover:bg-neutral-100"
              >
                [Reject]
              </button>
            </div>
          </div>
        )}

        {role === 'Provider' && request.status !== 'User Confirmed' && (
          <div className="text-xs text-neutral-500">
            Provider can accept or reject when status is User Confirmed.
          </div>
        )}

        {role === 'Admin' && (
          <div className="space-y-2">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="override-status" className="mb-1 block text-xs text-neutral-700">
                  Target Status
                </label>
                <select
                  id="override-status"
                  value={overrideStatus}
                  onChange={(e) => setOverrideStatus(e.target.value as RequestStatus)}
                  className="w-full border border-neutral-300 bg-white px-2 py-1.5 text-sm text-black"
                >
                  {ALL_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="override-note" className="mb-1 block text-xs text-neutral-700">
                  Override Note (optional)
                </label>
                <input
                  id="override-note"
                  type="text"
                  value={overrideNote}
                  onChange={(e) => setOverrideNote(e.target.value)}
                  className="w-full border border-neutral-300 bg-white px-3 py-1.5 text-sm text-black"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={handleAdminOverride}
              className="border border-black bg-black px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-700"
            >
              [Override Status]
            </button>
          </div>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-black">Status Timeline</h2>
        <div className="overflow-x-auto border border-neutral-300">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-neutral-300 bg-neutral-100 text-xs text-neutral-700">
              <tr>
                <th className="px-3 py-2 font-medium">Timestamp</th>
                <th className="px-3 py-2 font-medium">Actor</th>
                <th className="px-3 py-2 font-medium">Role</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">Note</th>
              </tr>
            </thead>
            <tbody>
              {request.timeline.map((event) => (
                <tr key={event.id} className="border-b border-neutral-200 last:border-b-0">
                  <td className="whitespace-nowrap px-3 py-2 text-xs text-neutral-500">
                    {new Date(event.timestamp).toLocaleString()}
                  </td>
                  <td className="px-3 py-2 text-neutral-900">{event.actor}</td>
                  <td className="px-3 py-2 text-neutral-700">{event.role}</td>
                  <td className="whitespace-nowrap px-3 py-2">
                    <span className="border border-neutral-300 bg-neutral-100 px-1.5 py-0.5 text-xs text-black">
                      {event.status}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-neutral-700">{event.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
