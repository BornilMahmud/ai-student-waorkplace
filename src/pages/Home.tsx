import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  getAuditLog,
  getOutcomes,
  getPrograms,
  getRequests,
  getSkills,
} from '../data/repo';

const QUICK_LINKS = [
  { to: '/programs', label: 'Programs' },
  { to: '/skills', label: 'Skills' },
  { to: '/requests', label: 'Requests' },
  { to: '/planner', label: 'Planner' },
  { to: '/assistant', label: 'Assistant' },
  { to: '/insights', label: 'Insights' },
  { to: '/outcomes', label: 'Outcomes' },
  { to: '/admin', label: 'Admin' },
  { to: '/audit', label: 'Audit' },
  { to: '/features', label: 'Features' },
  { to: '/status', label: 'Status' },
];

export default function Home() {
  const [, setTick] = useState(0);

  useEffect(() => {
    const refresh = () => setTick((t) => t + 1);
    window.addEventListener('zlt-data-change', refresh);
    window.addEventListener('zlt-role-change', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('zlt-data-change', refresh);
      window.removeEventListener('zlt-role-change', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const programs = getPrograms();
  const skills = getSkills();
  const requests = getRequests();
  const outcomes = getOutcomes();
  const auditLog = getAuditLog();

  const placedCount = outcomes.filter((o) => o.status === 'Placed').length;
  const openGapsCount = skills.filter((s) => s.gap > 0).length;

  const topGaps = [...skills]
    .sort((a, b) => b.priorityScore - a.priorityScore)
    .slice(0, 6);

  const recentAudit = auditLog.slice(0, 8);

  const summary = [
    { label: 'Programs', value: programs.length },
    { label: 'Skills', value: skills.length },
    { label: 'Requests', value: requests.length },
    { label: 'Placed Outcomes', value: placedCount },
    { label: 'Open Gaps', value: openGapsCount },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-black">Alignment Overview</h1>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {summary.map((item) => (
          <div
            key={item.label}
            className="border border-neutral-300 bg-white p-4"
          >
            <div className="text-xs text-neutral-500">{item.label}</div>
            <div className="mt-1 text-2xl font-semibold text-black">
              {item.value}
            </div>
          </div>
        ))}
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-black">Top Skill Gaps</h2>
          <Link
            to="/skills"
            className="border border-neutral-300 bg-white px-2 py-1 text-xs text-neutral-700 hover:border-black hover:text-black"
          >
            View
          </Link>
        </div>
        <div className="overflow-x-auto border border-neutral-300">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-neutral-300 bg-neutral-100 text-xs text-neutral-700">
              <tr>
                <th className="px-3 py-2 font-medium">Skill</th>
                <th className="px-3 py-2 font-medium">Category</th>
                <th className="px-3 py-2 text-right font-medium">Demand</th>
                <th className="px-3 py-2 text-right font-medium">Coverage</th>
                <th className="px-3 py-2 text-right font-medium">Gap</th>
                <th className="px-3 py-2 text-right font-medium">YoY Growth</th>
                <th className="px-3 py-2 text-right font-medium">Priority Score</th>
              </tr>
            </thead>
            <tbody>
              {topGaps.map((skill) => (
                <tr key={skill.id} className="border-b border-neutral-200 last:border-b-0">
                  <td className="px-3 py-2 text-neutral-900">{skill.name}</td>
                  <td className="px-3 py-2 text-neutral-700">{skill.category}</td>
                  <td className="px-3 py-2 text-right text-neutral-900">{skill.demand}</td>
                  <td className="px-3 py-2 text-right text-neutral-900">{skill.coverage}</td>
                  <td className="px-3 py-2 text-right font-medium text-black">{skill.gap}</td>
                  <td className="px-3 py-2 text-right text-neutral-700">{skill.yoyGrowth}%</td>
                  <td className="px-3 py-2 text-right font-semibold text-black">
                    {skill.priorityScore}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-black">Recent Audit Log</h2>
          <Link
            to="/audit"
            className="border border-neutral-300 bg-white px-2 py-1 text-xs text-neutral-700 hover:border-black hover:text-black"
          >
            View
          </Link>
        </div>
        <div className="overflow-x-auto border border-neutral-300">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-neutral-300 bg-neutral-100 text-xs text-neutral-700">
              <tr>
                <th className="px-3 py-2 font-medium">Timestamp</th>
                <th className="px-3 py-2 font-medium">Actor</th>
                <th className="px-3 py-2 font-medium">Role</th>
                <th className="px-3 py-2 font-medium">Action</th>
                <th className="px-3 py-2 font-medium">Entity</th>
                <th className="px-3 py-2 font-medium">Summary</th>
              </tr>
            </thead>
            <tbody>
              {recentAudit.map((entry) => (
                <tr key={entry.id} className="border-b border-neutral-200 last:border-b-0">
                  <td className="whitespace-nowrap px-3 py-2 text-xs text-neutral-500">
                    {new Date(entry.timestamp).toLocaleString()}
                  </td>
                  <td className="px-3 py-2 text-neutral-900">{entry.actor}</td>
                  <td className="px-3 py-2 text-neutral-700">{entry.role}</td>
                  <td className="px-3 py-2 text-neutral-900">{entry.action}</td>
                  <td className="px-3 py-2 text-neutral-700">
                    {entry.entityType} ({entry.entityId})
                  </td>
                  <td className="px-3 py-2 text-neutral-700">{entry.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-black">Routes</h2>
        <div className="flex flex-wrap gap-2">
          {QUICK_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="border border-neutral-300 bg-white px-3 py-1.5 text-sm text-neutral-900 hover:border-black hover:bg-neutral-100"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
