import { useEffect, useMemo, useState } from 'react';
import { getAuditLog } from '../data/repo';
import type { AuditEntry, Role } from '../types';

const ROLE_OPTIONS: Array<'All' | Role> = ['All', 'User', 'Provider', 'Admin'];
const ENTITY_OPTIONS: Array<'All' | AuditEntry['entityType']> = [
  'All',
  'Request',
  'Role',
  'System',
  'AI',
];

function formatTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toISOString().replace('T', ' ').slice(0, 19) + 'Z';
}

export default function Audit() {
  const [entries, setEntries] = useState<AuditEntry[]>(() => getAuditLog());
  const [roleFilter, setRoleFilter] = useState<'All' | Role>('All');
  const [entityFilter, setEntityFilter] = useState<'All' | AuditEntry['entityType']>('All');

  useEffect(() => {
    const refresh = () => setEntries(getAuditLog());
    window.addEventListener('storage', refresh);
    window.addEventListener('zlt-role-change', refresh);
    window.addEventListener('zlt-data-change', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('zlt-role-change', refresh);
      window.removeEventListener('zlt-data-change', refresh);
    };
  }, []);

  const filtered = useMemo(() => {
    return entries.filter((entry) => {
      if (roleFilter !== 'All' && entry.role !== roleFilter) return false;
      if (entityFilter !== 'All' && entry.entityType !== entityFilter) return false;
      return true;
    });
  }, [entries, roleFilter, entityFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-300 pb-3">
        <h1 className="text-xl font-semibold text-black">Audit Log</h1>
        <div className="flex items-center gap-2">
          <span className="border border-neutral-300 bg-neutral-100 px-2 py-1 text-xs text-neutral-700">
            Entries: {filtered.length} / {entries.length}
          </span>
          <button
            type="button"
            onClick={() => setEntries(getAuditLog())}
            className="border border-neutral-900 bg-white px-2.5 py-1 text-xs text-black hover:bg-neutral-200"
          >
            [Refresh]
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-4 border border-neutral-300 bg-neutral-100 p-3">
        <label className="flex flex-col gap-1 text-xs text-neutral-700">
          Role
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'All' | Role)}
            className="border border-neutral-400 bg-white px-2 py-1.5 text-sm text-black"
          >
            {ROLE_OPTIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs text-neutral-700">
          Entity Type
          <select
            value={entityFilter}
            onChange={(e) =>
              setEntityFilter(e.target.value as 'All' | AuditEntry['entityType'])
            }
            className="border border-neutral-400 bg-white px-2 py-1.5 text-sm text-black"
          >
            {ENTITY_OPTIONS.map((et) => (
              <option key={et} value={et}>
                {et}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={() => {
            setRoleFilter('All');
            setEntityFilter('All');
          }}
          className="border border-neutral-900 bg-white px-3 py-1.5 text-xs text-black hover:bg-neutral-200"
        >
          [Clear Filters]
        </button>
      </div>

      <div className="overflow-x-auto border border-neutral-300 bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-neutral-300 bg-neutral-100 text-xs uppercase text-neutral-700">
            <tr>
              <th className="border-r border-neutral-200 px-3 py-2">Timestamp</th>
              <th className="border-r border-neutral-200 px-3 py-2">Actor</th>
              <th className="border-r border-neutral-200 px-3 py-2">Role</th>
              <th className="border-r border-neutral-200 px-3 py-2">Action</th>
              <th className="border-r border-neutral-200 px-3 py-2">Entity</th>
              <th className="border-r border-neutral-200 px-3 py-2">ID</th>
              <th className="px-3 py-2">Summary</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-neutral-500">
                  No audit entries match current filters.
                </td>
              </tr>
            ) : (
              filtered.map((entry) => (
                <tr key={entry.id} className="border-t border-neutral-200">
                  <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-neutral-700 whitespace-nowrap">
                    {formatTimestamp(entry.timestamp)}
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2 text-neutral-900">
                    {entry.actor}
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2">
                    <span className="border border-neutral-400 bg-neutral-100 px-2 py-0.5 text-xs text-black">
                      {entry.role}
                    </span>
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-black">
                    {entry.action}
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2 text-neutral-700">
                    {entry.entityType}
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-neutral-700">
                    {entry.entityId}
                  </td>
                  <td className="px-3 py-2 text-neutral-900">{entry.summary}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
