import { useEffect, useState } from 'react';
import SectionTabs from '../components/SectionTabs';
import { useToast } from '../components/Toast';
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
  restoreBackupJson,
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
  'min-h-[44px] rounded-[14px] bg-surface-container px-4 py-2 text-[14px] leading-5 text-on-surface placeholder:text-on-surface-variant focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-45';

export default function Admin() {
  const { showToast } = useToast();
  const [role, setRole] = useState<Role>(() => getRole());
  const [requests, setRequests] = useState<AlignmentRequest[]>(() => getRequests());
  const [targetStatus, setTargetStatus] = useState<Record<string, RequestStatus>>({});
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [confirmOverrideId, setConfirmOverrideId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);
  const [restoreText, setRestoreText] = useState<string>('');
  const [restoreError, setRestoreError] = useState<string>('');
  const [confirmRestore, setConfirmRestore] = useState<boolean>(false);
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

  const requestOverride = (req: AlignmentRequest) => {
    setError('');
    setMessage('');
    const reason = (reasons[req.id] ?? '').trim();
    if (!reason) {
      setError(`Reason is required to override ${req.id}.`);
      return;
    }
    setConfirmOverrideId(req.id);
  };

  const executeOverride = (req: AlignmentRequest) => {
    setError('');
    setMessage('');
    const nextStatus = targetStatus[req.id] ?? req.status;
    const reason = reasons[req.id] ?? '';
    try {
      adminOverrideStatus(req.id, nextStatus, reason);
      setReasons((prev) => ({ ...prev, [req.id]: '' }));
      setConfirmOverrideId(null);
      const msg = `${req.id} updated to ${nextStatus}.`;
      setMessage(msg);
      showToast(msg);
      sync();
    } catch (err) {
      setConfirmOverrideId(null);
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
    showToast('JSON exported.');
  };

  const executeReset = () => {
    setError('');
    resetSeedData();
    window.dispatchEvent(new Event('zlt-role-change'));
    setTargetStatus({});
    setReasons({});
    setConfirmOverrideId(null);
    setConfirmReset(false);
    setMessage('Demo data reset.');
    showToast('Demo data reset.');
    sync();
  };

  const handleRestoreFile = async (file: File | undefined) => {
    if (!file) return;
    setRestoreError('');
    try {
      const text = await file.text();
      setRestoreText(text);
    } catch {
      setRestoreError('Could not read file.');
    }
  };

  const validateRestore = () => {
    setRestoreError('');
    try {
      const parsed = JSON.parse(restoreText) as Record<string, unknown>;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Root must be a JSON object.');
      }
      if (!Array.isArray(parsed.requests)) {
        throw new Error('Missing valid "requests" array.');
      }
      setConfirmRestore(true);
    } catch (err) {
      setConfirmRestore(false);
      setRestoreError(err instanceof Error ? err.message : 'Invalid JSON backup.');
    }
  };

  const executeRestore = () => {
    setRestoreError('');
    try {
      const summary = restoreBackupJson(restoreText);
      setRestoreText('');
      setConfirmRestore(false);
      const msg = `Backup restored (${summary.requests} requests, ${summary.outcomes} outcomes).`;
      setMessage(msg);
      showToast(msg);
      sync();
    } catch (err) {
      setConfirmRestore(false);
      setRestoreError(err instanceof Error ? err.message : 'Restore failed.');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Overrides"
        action={
          <>
            <Button variant="secondary" onClick={handleExport}>
              Export JSON
            </Button>
            {confirmReset ? (
              <div className="flex items-center gap-2">
                <Button variant="primary" disabled={!isAdmin} onClick={executeReset}>
                  Confirm
                </Button>
                <Button variant="secondary" onClick={() => setConfirmReset(false)}>
                  Cancel
                </Button>
              </div>
            ) : (
              <Button
                variant="primary"
                disabled={!isAdmin}
                onClick={() => setConfirmReset(true)}
              >
                Reset Demo Data
              </Button>
            )}
          </>
        }
      />

      <SectionTabs tabs={ADMIN_TABS} />

      {!isAdmin && (
        <div
          role="status"
          className="rounded-[14px] bg-warn-container px-4 py-3 text-[14px] leading-5 font-medium text-on-warn-container"
        >
          Admin role required.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-[14px] bg-danger-container px-4 py-3 text-[14px] leading-5 font-medium text-on-danger-container"
        >
          {error}
        </div>
      )}

      {message && (
        <div
          role="status"
          className="rounded-[14px] bg-success-container px-4 py-3 text-[14px] leading-5 font-medium text-on-success-container"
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
          {requests.map((req, idx) => {
            const isConfirming = confirmOverrideId === req.id;
            return (
              <tr
                key={req.id}
                className={`transition-colors hover:bg-surface-container ${
                  idx % 2 === 1 ? 'bg-surface/40' : ''
                }`}
              >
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
                    disabled={!isAdmin || isConfirming}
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
                    disabled={!isAdmin || isConfirming}
                    value={reasons[req.id] ?? ''}
                    onChange={(e) =>
                      setReasons((prev) => ({ ...prev, [req.id]: e.target.value }))
                    }
                    className={`${COMPACT_CONTROL_CLASS} w-44`}
                  />
                </TableTd>
                <TableTd nowrap>
                  {isConfirming ? (
                    <div className="flex items-center gap-2">
                      <Button variant="primary" onClick={() => executeOverride(req)}>
                        Confirm
                      </Button>
                      <Button variant="secondary" onClick={() => setConfirmOverrideId(null)}>
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="secondary"
                      disabled={!isAdmin}
                      onClick={() => requestOverride(req)}
                    >
                      Override
                    </Button>
                  )}
                </TableTd>
              </tr>
            );
          })}
        </tbody>
      </TableWrapper>

      {isAdmin && (
        <section className="space-y-3 rounded-[20px] bg-surface-low p-5">
          <h2 className="text-[18px] font-semibold text-on-surface">Restore JSON backup</h2>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="file"
              accept=".json,application/json"
              aria-label="Upload JSON backup"
              onChange={(e) => void handleRestoreFile(e.target.files?.[0])}
              className="text-[13px] text-on-surface-variant"
            />
          </div>
          <textarea
            rows={4}
            placeholder='Paste exported JSON backup (must contain "requests" array)...'
            value={restoreText}
            onChange={(e) => {
              setRestoreText(e.target.value);
              setConfirmRestore(false);
              setRestoreError('');
            }}
            className="w-full rounded-[14px] bg-surface-container px-4 py-2.5 font-mono text-[12px] text-on-surface"
          />
          {restoreError ? (
            <div role="alert" className="rounded-[14px] bg-danger-container px-4 py-2.5 text-[13px] font-medium text-on-danger-container">
              {restoreError}
            </div>
          ) : null}
          {confirmRestore ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[13px] font-medium text-on-surface">
                Replace current data with this backup?
              </span>
              <Button variant="primary" onClick={executeRestore}>
                Confirm restore
              </Button>
              <Button variant="secondary" onClick={() => setConfirmRestore(false)}>
                Cancel
              </Button>
            </div>
          ) : (
            <Button
              variant="secondary"
              disabled={!restoreText.trim()}
              onClick={validateRestore}
            >
              Validate & restore
            </Button>
          )}
        </section>
      )}
    </div>
  );
}
