import { useEffect, useState } from 'react';
import SectionTabs from '../components/SectionTabs';
import {
  adminOverrideStatus,
  exportAllData,
  getRequests,
  getRole,
  resetSeedData,
} from '../data/repo';
import type { AlignmentRequest, RequestStatus, Role } from '../types';

const ADMIN_TABS = [
  { label: 'Overrides', to: '/admin' },
  { label: 'Outcomes', to: '/outcomes' },
  { label: 'Audit', to: '/audit' },
];

const STATUS_OPTIONS: RequestStatus[] = [
  'Draft',
  'AI Suggested',
  'User Confirmed',
  'Provider Accepted',
  'Provider Rejected',
  'Completed',
];

export default function Admin() {
  const [role, setRole] = useState<Role>(() => getRole());
  const [requests, setRequests] = useState<AlignmentRequest[]>(() => getRequests());
  const [targetStatus, setTargetStatus] = useState<Record<string, RequestStatus>>({});
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>('');
  const [message, setMessage] = useState<string>('');

  const sync = () => {
    setRole(getRole());
    setRequests(getRequests());
  };

  useEffect(() => {
    window.addEventListener('zlt-role-change', sync);
    window.addEventListener('zlt-data-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('zlt-role-change', sync);
      window.removeEventListener('zlt-data-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const isAdmin = role === 'Admin';

  const handleOverride = (req: AlignmentRequest) => {
    setError('');
    setMessage('');
    const nextStatus = targetStatus[req.id] ?? req.status;
    const reason = reasons[req.id] ?? '';
    try {
      adminOverrideStatus(req.id, nextStatus, reason);
      setReasons((prev) => ({ ...prev, [req.id]: '' }));
      setMessage(`${req.id} updated to ${nextStatus}.`);
      sync();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Override failed.');
    }
  };

  const handleExport = () => {
    const json = exportAllData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `workforce-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    setError('');
    resetSeedData();
    window.dispatchEvent(new Event('zlt-role-change'));
    setTargetStatus({});
    setReasons({});
    setMessage('Demo data reset.');
    sync();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-black">Overrides</h1>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="border border-neutral-900 bg-white px-4 py-2 text-sm text-black hover:bg-neutral-100"
          >
            Export JSON
          </button>
          <button
            type="button"
            disabled={!isAdmin}
            onClick={handleReset}
            className="border border-black bg-black px-4 py-2 text-sm text-white hover:bg-neutral-800 disabled:border-neutral-400 disabled:bg-neutral-300 disabled:text-neutral-700"
          >
            Reset Demo Data
          </button>
        </div>
      </div>

      <SectionTabs tabs={ADMIN_TABS} />

      {!isAdmin && (
        <div className="border border-neutral-400 bg-neutral-100 px-3 py-2 text-sm text-black">
          Admin role required.
        </div>
      )}

      {error && (
        <div className="border border-black bg-neutral-100 px-3 py-2 text-sm text-black">
          {error}
        </div>
      )}

      {message && (
        <div className="border border-neutral-900 bg-white px-3 py-2 text-sm text-black">
          {message}
        </div>
      )}

      <div className="overflow-x-auto border border-neutral-300 bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-neutral-300 bg-neutral-100 text-xs uppercase text-neutral-700">
            <tr>
              <th className="border-r border-neutral-200 px-3 py-2">ID</th>
              <th className="border-r border-neutral-200 px-3 py-2">Title</th>
              <th className="border-r border-neutral-200 px-3 py-2">Current</th>
              <th className="border-r border-neutral-200 px-3 py-2">Next Status</th>
              <th className="border-r border-neutral-200 px-3 py-2">Reason</th>
              <th className="px-3 py-2">Action</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((req) => (
              <tr key={req.id} className="border-t border-neutral-200">
                <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-neutral-700 whitespace-nowrap">
                  {req.id}
                </td>
                <td className="border-r border-neutral-200 px-3 py-2 text-black">{req.title}</td>
                <td className="border-r border-neutral-200 px-3 py-2 text-xs text-black whitespace-nowrap">
                  {req.status}
                </td>
                <td className="border-r border-neutral-200 px-3 py-2">
                  <select
                    disabled={!isAdmin}
                    value={targetStatus[req.id] ?? req.status}
                    onChange={(e) =>
                      setTargetStatus((prev) => ({
                        ...prev,
                        [req.id]: e.target.value as RequestStatus,
                      }))
                    }
                    className="border border-neutral-400 bg-white px-2 py-1 text-xs text-black disabled:bg-neutral-100"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="border-r border-neutral-200 px-3 py-2">
                  <input
                    type="text"
                    disabled={!isAdmin}
                    value={reasons[req.id] ?? ''}
                    onChange={(e) =>
                      setReasons((prev) => ({ ...prev, [req.id]: e.target.value }))
                    }
                    className="w-40 border border-neutral-400 bg-white px-2 py-1 text-xs text-black disabled:bg-neutral-100"
                  />
                </td>
                <td className="px-3 py-2 whitespace-nowrap">
                  <button
                    type="button"
                    disabled={!isAdmin}
                    onClick={() => handleOverride(req)}
                    className="border border-neutral-900 bg-white px-2.5 py-1 text-xs text-black hover:bg-neutral-100 disabled:border-neutral-300 disabled:text-neutral-500"
                  >
                    Override
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
