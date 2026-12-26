import { useMemo } from 'react';
import SectionTabs from '../components/SectionTabs';
import { getOutcomes } from '../data/repo';

const ADMIN_TABS = [
  { label: 'Overrides', to: '/admin' },
  { label: 'Outcomes', to: '/outcomes' },
  { label: 'Audit', to: '/audit' },
];

export default function Outcomes() {
  const outcomes = useMemo(() => getOutcomes(), []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-black">Outcomes</h1>

      <SectionTabs tabs={ADMIN_TABS} />

      <div className="overflow-x-auto border border-neutral-300 bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-neutral-300 bg-neutral-100 text-xs uppercase text-neutral-700">
            <tr>
              <th className="border-r border-neutral-200 px-3 py-2">Cohort</th>
              <th className="border-r border-neutral-200 px-3 py-2">Program</th>
              <th className="border-r border-neutral-200 px-3 py-2">Placement</th>
              <th className="border-r border-neutral-200 px-3 py-2">Employer</th>
              <th className="border-r border-neutral-200 px-3 py-2">Role</th>
              <th className="border-r border-neutral-200 px-3 py-2">Months to Hire</th>
              <th className="px-3 py-2">Skill Match %</th>
            </tr>
          </thead>
          <tbody>
            {outcomes.map((o) => (
              <tr key={o.id} className="border-t border-neutral-200">
                <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-neutral-700 whitespace-nowrap">
                  {o.cohort}
                </td>
                <td className="border-r border-neutral-200 px-3 py-2 text-black whitespace-nowrap">
                  {o.programName}
                </td>
                <td className="border-r border-neutral-200 px-3 py-2 text-xs text-black whitespace-nowrap">
                  {o.status}
                </td>
                <td className="border-r border-neutral-200 px-3 py-2 text-black whitespace-nowrap">
                  {o.employer}
                </td>
                <td className="border-r border-neutral-200 px-3 py-2 text-neutral-900 whitespace-nowrap">
                  {o.role}
                </td>
                <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-black">
                  {o.monthsToHire !== null ? o.monthsToHire : '—'}
                </td>
                <td className="px-3 py-2 font-mono text-xs text-black">{o.skillMatchPct}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
