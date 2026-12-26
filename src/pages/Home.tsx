import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getPrograms, getRequests, getSkills } from '../data/repo';
import type { AlignmentRequest, RequestStatus } from '../types';

const STATUS_ORDER: RequestStatus[] = [
  'Draft',
  'AI Suggested',
  'User Confirmed',
  'Provider Accepted',
  'Provider Rejected',
  'Completed',
];

export default function Home() {
  const programs = useMemo(() => getPrograms(), []);
  const skills = useMemo(() => getSkills(), []);
  const [requests, setRequests] = useState<AlignmentRequest[]>(() => getRequests());

  useEffect(() => {
    const sync = () => setRequests(getRequests());
    window.addEventListener('zlt-data-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('zlt-data-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const topGaps = useMemo(
    () => [...skills].sort((a, b) => b.priorityScore - a.priorityScore).slice(0, 5),
    [skills]
  );

  const statusCounts = useMemo(
    () =>
      STATUS_ORDER.map((status) => ({
        status,
        count: requests.filter((r) => r.status === status).length,
      })),
    [requests]
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-300 pb-4">
        <h1 className="text-2xl font-semibold text-black">Dashboard</h1>
        <Link
          to="/requests"
          className="border border-black bg-black px-4 py-2 text-sm text-white hover:bg-neutral-800"
        >
          New Request
        </Link>
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="border border-neutral-300 bg-white p-5">
          <div className="text-xs uppercase text-neutral-600">Programs</div>
          <div className="mt-2 text-3xl font-semibold text-black">{programs.length}</div>
        </div>
        <div className="border border-neutral-300 bg-white p-5">
          <div className="text-xs uppercase text-neutral-600">Skills</div>
          <div className="mt-2 text-3xl font-semibold text-black">{skills.length}</div>
        </div>
        <div className="border border-neutral-300 bg-white p-5">
          <div className="text-xs uppercase text-neutral-600">Requests</div>
          <div className="mt-2 text-3xl font-semibold text-black">{requests.length}</div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase text-neutral-700">Top 5 Skill Gaps</h2>
        <div className="overflow-x-auto border border-neutral-300 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-neutral-300 bg-neutral-100 text-xs uppercase text-neutral-700">
              <tr>
                <th className="border-r border-neutral-200 px-3 py-2">Skill</th>
                <th className="border-r border-neutral-200 px-3 py-2">Demand</th>
                <th className="border-r border-neutral-200 px-3 py-2">Coverage</th>
                <th className="border-r border-neutral-200 px-3 py-2">Gap</th>
                <th className="px-3 py-2">Priority</th>
              </tr>
            </thead>
            <tbody>
              {topGaps.map((s) => (
                <tr key={s.id} className="border-t border-neutral-200">
                  <td className="border-r border-neutral-200 px-3 py-2 font-medium text-black">
                    {s.name}
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-black">
                    {s.demand}
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-black">
                    {s.coverage}
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-black">
                    {s.gap}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs text-black">{s.priorityScore}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase text-neutral-700">Request Counts</h2>
        <div className="overflow-x-auto border border-neutral-300 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-neutral-300 bg-neutral-100 text-xs uppercase text-neutral-700">
              <tr>
                <th className="border-r border-neutral-200 px-3 py-2">Status</th>
                <th className="px-3 py-2">Count</th>
              </tr>
            </thead>
            <tbody>
              {statusCounts.map((row) => (
                <tr key={row.status} className="border-t border-neutral-200">
                  <td className="border-r border-neutral-200 px-3 py-2 text-black">
                    {row.status}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs text-black">{row.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
