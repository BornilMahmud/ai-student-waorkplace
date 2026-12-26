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
    <div className="space-y-6">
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
          className="rounded-[6px] border border-black bg-neutral-50 px-4 py-3 text-[14px] leading-5 text-black"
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
          <tr className="hover:bg-neutral-50">
            <TableTd>Health</TableTd>
            <TableTd align="right" mono nowrap>
              {httpCode !== null ? `HTTP ${httpCode}${health?.ok ? ' OK' : ''}` : '—'}
            </TableTd>
          </tr>
          <tr className="hover:bg-neutral-50">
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
          <tr className="hover:bg-neutral-50">
            <TableTd>Model</TableTd>
            <TableTd align="right" mono nowrap>
              {health?.model ?? '—'}
            </TableTd>
          </tr>
          <tr className="hover:bg-neutral-50">
            <TableTd>localStorage Keys</TableTd>
            <TableTd align="right" mono nowrap>
              {stats.keys}
            </TableTd>
          </tr>
          <tr className="hover:bg-neutral-50">
            <TableTd>localStorage Bytes</TableTd>
            <TableTd align="right" mono nowrap>
              {stats.approxBytes}
            </TableTd>
          </tr>
          <tr className="hover:bg-neutral-50">
            <TableTd>Requests</TableTd>
            <TableTd align="right" mono nowrap>
              {stats.requestCount}
            </TableTd>
          </tr>
          <tr className="hover:bg-neutral-50">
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
