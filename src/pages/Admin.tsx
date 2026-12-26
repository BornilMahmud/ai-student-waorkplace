import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  adminOverrideStatus,
  exportAllData,
  getPrograms,
  getRequests,
  getRole,
  logAudit,
  resetSeedData,
} from '../data/repo';
import type { AlignmentRequest, RequestStatus, Role } from '../types';

const ALL_STATUSES: RequestStatus[] = [
  'Draft',
  'AI Suggested',
  'User Confirmed',
  'Provider Accepted',
  'Provider Rejected',
  'Completed',
];

export default function Admin() {
  const [role, setRoleState] = useState<Role>(() => getRole());
  const [requests, setRequests] = useState<AlignmentRequest[]>(() => getRequests());
  const [programs] = useState(() => getPrograms());
  const [selectedStatuses, setSelectedStatuses] = useState<Record<string, RequestStatus>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string>('');
  const [error, setError] = useState<string>('');

  const refreshData = () => {
    setRoleState(getRole());
    setRequests(getRequests());
  };

  useEffect(() => {
    const sync = () => refreshData();
    window.addEventListener('storage', sync);
    window.addEventListener('zlt-role-change', sync);
    window.addEventListener('zlt-data-change', sync);
    window.addEventListener('focus', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('zlt-role-change', sync);
      window.removeEventListener('zlt-data-change', sync);
      window.removeEventListener('focus', sync);
    };
  }, []);

  const isAdmin = role === 'Admin';
  const programName = (programId: string) =>
    programs.find((p) => p.id === programId)?.code ?? programId;

  const handleOverride = (req: AlignmentRequest) => {
    setMessage('');
    setError('');
    if (!isAdmin) {
      setError('Admin role required to override request status.');
      return;
    }
    const nextStatus = selectedStatuses[req.id] ?? req.status;
    const note = (notes[req.id] ?? '').trim() || `Admin override to ${nextStatus}`;
    try {
      adminOverrideStatus(req.id, nextStatus, note);
      setNotes((prev) => ({ ...prev, [req.id]: '' }));
      setRequests(getRequests());
      setMessage(`Overrode ${req.id} to "${nextStatus}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Override failed.');
    }
  };

  const handleExport = () => {
    setMessage('');
    setError('');
    try {
      const json = exportAllData();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `workforce-alignment-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      logAudit({
        actor: role,
        role,
        action: 'EXPORT_JSON',
        entityType: 'System',
        entityId: 'LOCAL_STORAGE',
        summary: 'Exported workspace data snapshot to JSON.',
      });
      setMessage('Exported JSON snapshot.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  const handleReset = () => {
    setMessage('');
    setError('');
    if (!isAdmin) {
      setError('Admin role required to reset seed data.');
      return;
    }
    try {
      resetSeedData();
      window.dispatchEvent(new CustomEvent('zlt-role-change', { detail: getRole() }));
      refreshData();
      setSelectedStatuses({});
      setNotes({});
      setMessage('Seed data reset to initial state.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reset failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-300 pb-3">
        <h1 className="text-xl font-semibold text-black">Admin Controls</h1>
        <span className="border border-neutral-400 bg-neutral-100 px-2 py-1 text-xs text-black">
          Active Role: {role}
        </span>
      </div>

      {!isAdmin && (
        <div className="border border-neutral-900 bg-neutral-100 px-3 py-2 text-sm text-black">
          Notice: Current role is <strong>{role}</strong>. Switch to <strong>Admin</strong> in the header to enable status overrides and seed reset.
        </div>
      )}

      {message && (
        <div className="border border-neutral-900 bg-white px-3 py-2 text-sm text-black">
          {message}
        </div>
      )}

      {error && (
        <div className="border border-black bg-neutral-100 px-3 py-2 text-sm text-black">
          Error: {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 border border-neutral-300 bg-neutral-100 p-3">
        <button
          type="button"
          onClick={handleExport}
          className="border border-neutral-900 bg-white px-3 py-1.5 text-sm text-black hover:bg-neutral-200"
        >
          [Export JSON]
        </button>
        <button
          type="button"
          onClick={handleReset}
          disabled={!isAdmin}
          className="border border-neutral-900 bg-black px-3 py-1.5 text-sm text-white hover:bg-neutral-800 disabled:border-neutral-300 disabled:bg-neutral-200 disabled:text-neutral-500"
        >
          [Reset Seed Data]
        </button>
      </div>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold uppercase text-neutral-700">
          Request Status Overrides ({requests.length})
        </h2>
        <div className="overflow-x-auto border border-neutral-300 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-neutral-300 bg-neutral-100 text-xs uppercase text-neutral-700">
              <tr>
                <th className="border-r border-neutral-200 px-3 py-2">ID</th>
                <th className="border-r border-neutral-200 px-3 py-2">Title</th>
                <th className="border-r border-neutral-200 px-3 py-2">Program</th>
                <th className="border-r border-neutral-200 px-3 py-2">Current</th>
                <th className="border-r border-neutral-200 px-3 py-2">Next Status</th>
                <th className="border-r border-neutral-200 px-3 py-2">Override Note</th>
                <th className="px-3 py-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((req) => (
                <tr key={req.id} className="border-t border-neutral-200">
                  <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-neutral-700">
                    <Link to={`/requests/${req.id}`} className="underline hover:text-black">
                      {req.id}
                    </Link>
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2 text-black">
                    {req.title}
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-neutral-700">
                    {programName(req.programId)}
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2">
                    <span className="border border-neutral-400 bg-neutral-100 px-2 py-0.5 text-xs text-black">
                      {req.status}
                    </span>
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2">
                    <select
                      aria-label={`Next status for ${req.id}`}
                      value={selectedStatuses[req.id] ?? req.status}
                      disabled={!isAdmin}
                      onChange={(e) =>
                        setSelectedStatuses((prev) => ({
                          ...prev,
                          [req.id]: e.target.value as RequestStatus,
                        }))
                      }
                      className="border border-neutral-400 bg-white px-2 py-1 text-xs text-black disabled:bg-neutral-100 disabled:text-neutral-500"
                    >
                      {ALL_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2">
                    <input
                      type="text"
                      placeholder="Override reason"
                      disabled={!isAdmin}
                      value={notes[req.id] ?? ''}
                      onChange={(e) =>
                        setNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                      }
                      className="w-full min-w-[140px] border border-neutral-400 bg-white px-2 py-1 text-xs text-black disabled:bg-neutral-100 disabled:text-neutral-500"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      disabled={!isAdmin}
                      onClick={() => handleOverride(req)}
                      className="border border-neutral-900 bg-white px-2 py-1 text-xs text-black hover:bg-neutral-200 disabled:border-neutral-300 disabled:text-neutral-500"
                    >
                      [Override]
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
