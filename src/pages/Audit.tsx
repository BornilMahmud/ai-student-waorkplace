import { useEffect, useState } from 'react';
import SectionTabs from '../components/SectionTabs';
import { getAuditLog } from '../data/repo';
import type { AuditEntry } from '../types';

const ADMIN_TABS = [
  { label: 'Overrides', to: '/admin' },
  { label: 'Outcomes', to: '/outcomes' },
  { label: 'Audit', to: '/audit' },
];

export default function Audit() {
  const [entries, setEntries] = useState<AuditEntry[]>(() => getAuditLog());

  useEffect(() => {
    const sync = () => setEntries(getAuditLog());
    window.addEventListener('zlt-role-change', sync);
    window.addEventListener('zlt-data-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('zlt-role-change', sync);
      window.removeEventListener('zlt-data-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-black">Audit</h1>

      <SectionTabs tabs={ADMIN_TABS} />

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
            {entries.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-neutral-600">
                  No entries.
                </td>
              </tr>
            ) : (
              entries.map((e) => (
                <tr key={e.id} className="border-t border-neutral-200">
                  <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-neutral-700 whitespace-nowrap">
                    {e.timestamp.replace('T', ' ').slice(0, 19)}
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2 text-black whitespace-nowrap">
                    {e.actor}
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2 text-xs text-neutral-700 whitespace-nowrap">
                    {e.role}
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-black whitespace-nowrap">
                    {e.action}
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2 text-xs text-neutral-700 whitespace-nowrap">
                    {e.entityType}
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-black whitespace-nowrap">
                    {e.entityId}
                  </td>
                  <td className="px-3 py-2 text-neutral-900">{e.summary}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
