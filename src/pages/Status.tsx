import { useCallback, useEffect, useState } from 'react';
import { getStorageStats } from '../data/repo';
import type { HealthResponse } from '../types';

export default function Status() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [httpStatus, setHttpStatus] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [storageStats, setStorageStats] = useState(() => getStorageStats());

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    setError('');
    setStorageStats(getStorageStats());
    try {
      const response = await fetch('/api/health');
      setHttpStatus(response.status);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        throw new Error('Invalid JSON response from server.');
      }
      let data: HealthResponse;
      try {
        data = (await response.json()) as HealthResponse;
      } catch {
        throw new Error('Invalid JSON response from server.');
      }
      setHealth(data);
    } catch (err) {
      setHealth(null);
      setError(err instanceof Error ? err.message : 'Health check failed.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchStatus();
  }, [fetchStatus]);

  const aiModeLabel =
    health?.aiMode === 'live' ? 'live' : health ? 'Offline estimate' : 'Unknown';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-300 pb-3">
        <h1 className="text-xl font-semibold text-black">System Status</h1>
        <button
          type="button"
          onClick={() => void fetchStatus()}
          disabled={loading}
          className="border border-neutral-900 bg-white px-3 py-1.5 text-sm text-black hover:bg-neutral-200 disabled:text-neutral-500"
        >
          {loading ? '[Checking...]' : '[Refresh]'}
        </button>
      </div>

      {error && (
        <div className="border border-black bg-neutral-100 px-3 py-2 text-sm text-black">
          Error: {error}
        </div>
      )}

      <section className="space-y-2">
        <h2 className="text-sm font-semibold uppercase text-neutral-700">
          API & AI Runtime
        </h2>
        <div className="overflow-x-auto border border-neutral-300 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-neutral-300 bg-neutral-100 text-xs uppercase text-neutral-700">
              <tr>
                <th className="border-r border-neutral-200 px-3 py-2">Field</th>
                <th className="px-3 py-2">Value</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-neutral-200">
                <td className="border-r border-neutral-200 px-3 py-2 font-medium text-neutral-700">
                  Server Status
                </td>
                <td className="px-3 py-2 font-mono text-xs text-black">
                  {httpStatus !== null
                    ? `HTTP ${httpStatus} / ${health?.ok ? 'OK' : 'ERROR'}`
                    : '—'}
                </td>
              </tr>
              <tr className="border-t border-neutral-200">
                <td className="border-r border-neutral-200 px-3 py-2 font-medium text-neutral-700">
                  AI Mode
                </td>
                <td className="px-3 py-2">
                  <span className="border border-neutral-400 bg-neutral-100 px-2 py-0.5 text-xs text-black">
                    {aiModeLabel}
                  </span>
                </td>
              </tr>
              <tr className="border-t border-neutral-200">
                <td className="border-r border-neutral-200 px-3 py-2 font-medium text-neutral-700">
                  Model
                </td>
                <td className="px-3 py-2 font-mono text-xs text-black">
                  {health?.model ?? '—'}
                </td>
              </tr>
              <tr className="border-t border-neutral-200">
                <td className="border-r border-neutral-200 px-3 py-2 font-medium text-neutral-700">
                  Server Timestamp
                </td>
                <td className="px-3 py-2 font-mono text-xs text-black">
                  {health?.timestamp ?? '—'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold uppercase text-neutral-700">
          localStorage Statistics
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="border border-neutral-300 bg-white p-3">
            <div className="text-xs uppercase text-neutral-500">Keys</div>
            <div className="mt-1 text-2xl font-semibold text-black">{storageStats.keys}</div>
          </div>
          <div className="border border-neutral-300 bg-white p-3">
            <div className="text-xs uppercase text-neutral-500">Approx Bytes</div>
            <div className="mt-1 text-2xl font-semibold text-black">
              {storageStats.approxBytes}
            </div>
          </div>
          <div className="border border-neutral-300 bg-white p-3">
            <div className="text-xs uppercase text-neutral-500">Requests</div>
            <div className="mt-1 text-2xl font-semibold text-black">
              {storageStats.requestCount}
            </div>
          </div>
          <div className="border border-neutral-300 bg-white p-3">
            <div className="text-xs uppercase text-neutral-500">Audit Entries</div>
            <div className="mt-1 text-2xl font-semibold text-black">
              {storageStats.auditCount}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
