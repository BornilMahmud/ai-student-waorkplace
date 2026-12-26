import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getPrograms, getRequests, getSkills } from '../data/repo';
import type { AlignmentRequest, RequestStatus } from '../types';
import {
  PageHeader,
  StatBox,
  TableTd,
  TableTh,
  TableWrapper,
} from '../components/ui';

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
      <PageHeader
        title="Dashboard"
        action={
          <Link
            to="/requests"
            className="inline-flex items-center justify-center whitespace-nowrap rounded-[6px] border border-black bg-black px-4 py-2 text-[14px] leading-5 font-medium text-white transition-colors hover:bg-neutral-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            New Request
          </Link>
        }
      />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatBox label="Programs" value={programs.length} />
        <StatBox label="Skills" value={skills.length} />
        <StatBox label="Requests" value={requests.length} />
      </section>

      <section className="space-y-4">
        <h2 className="text-[16px] leading-6 font-semibold text-black">
          Top 5 Skill Gaps
        </h2>
        <TableWrapper>
          <thead>
            <tr>
              <TableTh>Skill</TableTh>
              <TableTh align="right">Demand</TableTh>
              <TableTh align="right">Coverage</TableTh>
              <TableTh align="right">Gap</TableTh>
              <TableTh align="right">Priority</TableTh>
            </tr>
          </thead>
          <tbody>
            {topGaps.map((s) => (
              <tr key={s.id} className="hover:bg-neutral-50">
                <TableTd nowrap>{s.name}</TableTd>
                <TableTd align="right" mono>
                  {s.demand}
                </TableTd>
                <TableTd align="right" mono>
                  {s.coverage}
                </TableTd>
                <TableTd align="right" mono>
                  {s.gap}
                </TableTd>
                <TableTd align="right" mono>
                  {s.priorityScore}
                </TableTd>
              </tr>
            ))}
          </tbody>
        </TableWrapper>
      </section>

      <section className="space-y-4">
        <h2 className="text-[16px] leading-6 font-semibold text-black">
          Request Counts
        </h2>
        <TableWrapper>
          <thead>
            <tr>
              <TableTh>Status</TableTh>
              <TableTh align="right">Count</TableTh>
            </tr>
          </thead>
          <tbody>
            {statusCounts.map((row) => (
              <tr key={row.status} className="hover:bg-neutral-50">
                <TableTd>{row.status}</TableTd>
                <TableTd align="right" mono>
                  {row.count}
                </TableTd>
              </tr>
            ))}
          </tbody>
        </TableWrapper>
      </section>
    </div>
  );
}
