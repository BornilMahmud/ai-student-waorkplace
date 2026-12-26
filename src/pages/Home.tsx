import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getPrograms, getRequests, getSkills } from '../data/repo';
import type { AlignmentRequest, RequestStatus } from '../types';
import {
  GapBadge,
  PageHeader,
  StatBox,
  StatusBadge,
  getGapLevel,
} from '../components/ui';

const STATUS_ORDER: RequestStatus[] = [
  'Draft',
  'AI Suggested',
  'User Confirmed',
  'Provider Accepted',
  'Provider Rejected',
  'Completed',
];

const STATUS_BAR_COLOR: Record<RequestStatus, string> = {
  Draft: 'bg-slate-400',
  'AI Suggested': 'bg-violet-500',
  'User Confirmed': 'bg-blue-500',
  'Provider Accepted': 'bg-teal-500',
  'Provider Rejected': 'bg-red-500',
  Completed: 'bg-emerald-500',
};

const GAP_BAR_COLOR = {
  High: 'bg-red-500',
  Medium: 'bg-amber-500',
  Low: 'bg-emerald-500',
} as const;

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

  const maxPriority = useMemo(
    () => Math.max(1, ...topGaps.map((s) => s.priorityScore)),
    [topGaps]
  );

  const statusCounts = useMemo(
    () =>
      STATUS_ORDER.map((status) => ({
        status,
        count: requests.filter((r) => r.status === status).length,
      })),
    [requests]
  );

  const maxCount = useMemo(
    () => Math.max(1, ...statusCounts.map((row) => row.count)),
    [statusCounts]
  );

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        action={
          <Link
            to="/requests"
            className="inline-flex items-center justify-center whitespace-nowrap rounded-[6px] border border-indigo-600 bg-indigo-600 px-4 py-2 text-[14px] leading-5 font-medium text-white transition-colors hover:border-indigo-700 hover:bg-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            New Request
          </Link>
        }
      />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatBox label="Programs" value={programs.length} accent="indigo" />
        <StatBox label="Skills" value={skills.length} accent="violet" />
        <StatBox label="Requests" value={requests.length} accent="teal" />
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-[6px] border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-[16px] leading-6 font-semibold text-slate-900">
            Top 5 Skill Gaps
          </h2>
          <div className="space-y-3">
            {topGaps.map((s) => {
              const level = getGapLevel(s.gap);
              const pct = Math.max(6, Math.round((s.priorityScore / maxPriority) * 100));
              return (
                <Link
                  key={s.id}
                  to={`/skills?q=${encodeURIComponent(s.name)}`}
                  className="block rounded-[6px] p-2 transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-[14px] leading-5">
                    <span className="truncate font-medium text-slate-900">{s.name}</span>
                    <div className="flex shrink-0 items-center gap-2">
                      <GapBadge gap={s.gap} />
                      <span className="font-mono text-xs tabular-nums text-slate-700">
                        {s.priorityScore}
                      </span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-[4px] bg-slate-100">
                    <div
                      className={`h-full rounded-[4px] ${GAP_BAR_COLOR[level]}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="rounded-[6px] border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-[16px] leading-6 font-semibold text-slate-900">
            Request Status Counts
          </h2>
          <div className="space-y-3">
            {statusCounts.map((row) => {
              const pct =
                row.count === 0 ? 0 : Math.max(6, Math.round((row.count / maxCount) * 100));
              return (
                <Link
                  key={row.status}
                  to={`/requests?status=${encodeURIComponent(row.status)}`}
                  className="block rounded-[6px] p-2 transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-[14px] leading-5">
                    <StatusBadge>{row.status}</StatusBadge>
                    <span className="font-mono text-xs tabular-nums text-slate-700">
                      {row.count}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-[4px] bg-slate-100">
                    {pct > 0 ? (
                      <div
                        className={`h-full rounded-[4px] ${STATUS_BAR_COLOR[row.status]}`}
                        style={{ width: `${pct}%` }}
                      />
                    ) : null}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
