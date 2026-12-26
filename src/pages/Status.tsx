import { useCallback, useEffect, useState } from 'react';
import {
  Button,
  PageHeader,
  StatusBadge,
  TableTd,
  TableTh,
  TableWrapper,
} from '../components/ui';
import { getStorageStats } from '../data/repo';
import type { HealthResponse } from '../types';

export default function Status() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [httpCode, setHttpCode] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [stats, setStats] = useState(() => getStorageStats());

  const checkHealth = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/health');
      setHttpCode(response.status);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        throw new Error('Invalid JSON response.');
      }
      const data = (await response.json()) as HealthResponse;
      setHealth(data);
    } catch (err) {
      setHealth(null);
      setError(err instanceof Error ? err.message : 'Health check failed.');
    } finally {
      setStats(getStorageStats());
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkHealth();
  }, [checkHealth]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Status"
        action={
          <Button variant="primary" disabled={loading} onClick={() => void checkHealth()}>
            {loading ? 'Checking...' : 'Refresh'}
          </Button>
        }
      />

      {error && (
        <div
          role="alert"
          className="rounded-[14px] bg-danger-container px-4 py-3 text-[13px] font-medium leading-5 text-on-danger-container"
        >
          {error}
        </div>
      )}

      <TableWrapper>
        <thead>
          <tr>
            <TableTh>Check</TableTh>
            <TableTh align="right">Value</TableTh>
          </tr>
        </thead>
        <tbody>
          <tr className="transition-colors hover:bg-surface-container">
            <TableTd>Health</TableTd>
            <TableTd align="right" mono nowrap>
              {httpCode !== null ? `HTTP ${httpCode}${health?.ok ? ' OK' : ''}` : '—'}
            </TableTd>
          </tr>
          <tr className="bg-surface/40 transition-colors hover:bg-surface-container">
            <TableTd>AI Mode</TableTd>
            <TableTd align="right" nowrap>
              {health ? (
                <StatusBadge>
                  {health.aiMode === 'live' ? 'live' : 'Offline estimate'}
                </StatusBadge>
              ) : (
                '—'
              )}
            </TableTd>
          </tr>
          <tr className="transition-colors hover:bg-surface-container">
            <TableTd>Model</TableTd>
            <TableTd align="right" mono nowrap>
              {health?.model ?? '—'}
            </TableTd>
          </tr>
          {health?.models && health.models.length > 0 ? (
            <tr className="bg-surface/40 transition-colors hover:bg-surface-container">
              <TableTd>Model rotation</TableTd>
              <TableTd align="right" mono>
                {health.models.join(', ')}
              </TableTd>
            </tr>
          ) : null}
          <tr className="bg-surface/40 transition-colors hover:bg-surface-container">
            <TableTd>localStorage Keys</TableTd>
            <TableTd align="right" mono nowrap>
              {stats.keys}
            </TableTd>
          </tr>
          <tr className="transition-colors hover:bg-surface-container">
            <TableTd>localStorage Bytes</TableTd>
            <TableTd align="right" mono nowrap>
              {stats.approxBytes}
            </TableTd>
          </tr>
          <tr className="bg-surface/40 transition-colors hover:bg-surface-container">
            <TableTd>Requests</TableTd>
            <TableTd align="right" mono nowrap>
              {stats.requestCount}
            </TableTd>
          </tr>
          <tr className="transition-colors hover:bg-surface-container">
            <TableTd>Audit Entries</TableTd>
            <TableTd align="right" mono nowrap>
              {stats.auditCount}
            </TableTd>
          </tr>
        </tbody>
      </TableWrapper>
    </div>
  );
}
