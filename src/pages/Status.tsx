import { useCallback, useEffect, useState } from 'react';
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
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-300 pb-4">
        <h1 className="text-2xl font-semibold text-black">Status</h1>
        <button
          type="button"
          disabled={loading}
          onClick={() => void checkHealth()}
          className="border border-black bg-black px-4 py-2 text-sm text-white hover:bg-neutral-800 disabled:bg-neutral-400"
        >
          {loading ? 'Checking...' : 'Refresh'}
        </button>
      </div>

      {error && (
        <div className="border border-black bg-neutral-100 px-3 py-2 text-sm text-black">
          {error}
        </div>
      )}

      <section className="overflow-x-auto border border-neutral-300 bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-neutral-300 bg-neutral-100 text-xs uppercase text-neutral-700">
            <tr>
              <th className="border-r border-neutral-200 px-3 py-2">Check</th>
              <th className="px-3 py-2">Value</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-neutral-200">
              <td className="border-r border-neutral-200 px-3 py-2 text-black">Health</td>
              <td className="px-3 py-2 font-mono text-xs text-black">
                {httpCode !== null ? `HTTP ${httpCode}${health?.ok ? ' OK' : ''}` : '—'}
              </td>
            </tr>
            <tr className="border-t border-neutral-200">
              <td className="border-r border-neutral-200 px-3 py-2 text-black">AI Mode</td>
              <td className="px-3 py-2 font-mono text-xs text-black">
                {health ? (health.aiMode === 'live' ? 'live' : 'Offline estimate') : '—'}
              </td>
            </tr>
            <tr className="border-t border-neutral-200">
              <td className="border-r border-neutral-200 px-3 py-2 text-black">Model</td>
              <td className="px-3 py-2 font-mono text-xs text-black">{health?.model ?? '—'}</td>
            </tr>
            <tr className="border-t border-neutral-200">
              <td className="border-r border-neutral-200 px-3 py-2 text-black">localStorage Keys</td>
              <td className="px-3 py-2 font-mono text-xs text-black">{stats.keys}</td>
            </tr>
            <tr className="border-t border-neutral-200">
              <td className="border-r border-neutral-200 px-3 py-2 text-black">localStorage Bytes</td>
              <td className="px-3 py-2 font-mono text-xs text-black">{stats.approxBytes}</td>
            </tr>
            <tr className="border-t border-neutral-200">
              <td className="border-r border-neutral-200 px-3 py-2 text-black">Requests</td>
              <td className="px-3 py-2 font-mono text-xs text-black">{stats.requestCount}</td>
            </tr>
            <tr className="border-t border-neutral-200">
              <td className="border-r border-neutral-200 px-3 py-2 text-black">Audit Entries</td>
              <td className="px-3 py-2 font-mono text-xs text-black">{stats.auditCount}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>
  );
}
