import { useEffect, useState } from 'react';
import SectionTabs from '../components/SectionTabs';
import {
  Button,
  PageHeader,
  StatusBadge,
  TableTd,
  TableTh,
  TableWrapper,
} from '../components/ui';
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

const COMPACT_CONTROL_CLASS =
  'rounded-[6px] border border-neutral-300 bg-white px-2.5 py-1.5 text-[14px] leading-5 text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:cursor-not-allowed disabled:bg-neutral-50 disabled:text-neutral-500';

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
      <PageHeader
        title="Overrides"
        action={
          <>
            <Button variant="secondary" onClick={handleExport}>
              Export JSON
            </Button>
            <Button variant="primary" disabled={!isAdmin} onClick={handleReset}>
              Reset Demo Data
            </Button>
          </>
        }
      />

      <SectionTabs tabs={ADMIN_TABS} />

      {!isAdmin && (
        <div
          role="status"
          className="rounded-[6px] border border-neutral-300 bg-neutral-50 px-4 py-3 text-[14px] leading-5 text-black"
        >
          Admin role required.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-[6px] border border-black bg-neutral-50 px-4 py-3 text-[14px] leading-5 text-black"
        >
          {error}
        </div>
      )}

      {message && (
        <div
          role="status"
          className="rounded-[6px] border border-neutral-400 bg-white px-4 py-3 text-[14px] leading-5 text-black"
        >
          {message}
        </div>
      )}

      <TableWrapper>
        <thead>
          <tr>
            <TableTh>ID</TableTh>
            <TableTh>Title</TableTh>
            <TableTh>Current</TableTh>
            <TableTh>Next Status</TableTh>
            <TableTh>Reason</TableTh>
            <TableTh>Action</TableTh>
          </tr>
        </thead>
        <tbody>
          {requests.map((req) => (
            <tr key={req.id} className="hover:bg-neutral-50">
              <TableTd mono nowrap>
                {req.id}
              </TableTd>
              <TableTd>{req.title}</TableTd>
              <TableTd nowrap>
                <StatusBadge>{req.status}</StatusBadge>
              </TableTd>
              <TableTd nowrap>
                <select
                  aria-label={`Next status for ${req.id}`}
                  disabled={!isAdmin}
                  value={targetStatus[req.id] ?? req.status}
                  onChange={(e) =>
                    setTargetStatus((prev) => ({
                      ...prev,
                      [req.id]: e.target.value as RequestStatus,
                    }))
                  }
                  className={COMPACT_CONTROL_CLASS}
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </TableTd>
              <TableTd nowrap>
                <input
                  type="text"
                  aria-label={`Reason for ${req.id}`}
                  disabled={!isAdmin}
                  value={reasons[req.id] ?? ''}
                  onChange={(e) =>
                    setReasons((prev) => ({ ...prev, [req.id]: e.target.value }))
                  }
                  className={`${COMPACT_CONTROL_CLASS} w-40`}
                />
              </TableTd>
              <TableTd nowrap>
                <Button
                  variant="secondary"
                  disabled={!isAdmin}
                  onClick={() => handleOverride(req)}
                  className="px-3 py-1.5 text-xs"
                >
                  Override
                </Button>
              </TableTd>
            </tr>
          ))}
        </tbody>
      </TableWrapper>
    </div>
  );
}
