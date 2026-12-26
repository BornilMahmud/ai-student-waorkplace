import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useRole } from '../App';
import {
  getAuditLog,
  getOutcomes,
  getPrograms,
  getRequests,
  getSkills,
} from '../data/repo';
import type { AlignmentRequest, AuditEntry, GraduateOutcome } from '../types';
import {
  EmptyState,
  GapBadge,
  PageHeader,
  StatBox,
  StatusBadge,
  SurfaceCard,
  TableTd,
  TableTh,
  TableWrapper,
  getGapLevel,
} from '../components/ui';

const GAP_BAR_COLOR = {
  High: 'bg-danger',
  Medium: 'bg-warn',
  Low: 'bg-success',
} as const;

export default function Home() {
  const { role } = useRole();
  const programs = useMemo(() => getPrograms(), []);
  const skills = useMemo(() => getSkills(), []);

  const [requests, setRequests] = useState<AlignmentRequest[]>(() => getRequests());
  const [outcomes, setOutcomes] = useState<GraduateOutcome[]>(() => getOutcomes());
  const [auditLog, setAuditLog] = useState<AuditEntry[]>(() => getAuditLog());

  useEffect(() => {
    const sync = () => {
      setRequests(getRequests());
      setOutcomes(getOutcomes());
      setAuditLog(getAuditLog());
    };
    window.addEventListener('zlt-data-change', sync);
    window.addEventListener('zlt-role-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('zlt-data-change', sync);
      window.removeEventListener('zlt-role-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const avgCoverage = useMemo(() => {
    if (skills.length === 0) return 0;
    const sum = skills.reduce((acc, s) => acc + s.coverage, 0);
    return Math.round(sum / skills.length);
  }, [skills]);

  const openRequestsCount = useMemo(
    () =>
      requests.filter(
        (r) => r.status !== 'Completed' && r.status !== 'Provider Rejected'
      ).length,
    [requests]
  );

  const placementRate = useMemo(() => {
    if (outcomes.length === 0) return 0;
    const placed = outcomes.filter((o) => o.status === 'Placed').length;
    return Math.round((placed / outcomes.length) * 100);
  }, [outcomes]);

  const avgMonthsToHire = useMemo(() => {
    const hired = outcomes.filter((o) => o.monthsToHire !== null);
    if (hired.length === 0) return 0;
    const sum = hired.reduce((acc, o) => acc + (o.monthsToHire ?? 0), 0);
    return (sum / hired.length).toFixed(1);
  }, [outcomes]);

  const needsAction = useMemo(() => {
    return requests.filter((r) => {
      if (role === 'User') return r.status === 'Draft' || r.status === 'AI Suggested';
      if (role === 'Provider') return r.status === 'User Confirmed';
      return r.status === 'Provider Accepted';
    });
  }, [requests, role]);

  const programById = useMemo(
    () => new Map(programs.map((p) => [p.id, p.name])),
    [programs]
  );

  const topGaps = useMemo(
    () => [...skills].sort((a, b) => b.priorityScore - a.priorityScore).slice(0, 5),
    [skills]
  );

  const maxPriority = useMemo(
    () => Math.max(1, ...topGaps.map((s) => s.priorityScore)),
    [topGaps]
  );

  const recentAudit = useMemo(() => auditLog.slice(0, 5), [auditLog]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        action={
          <Link
            to="/requests"
            className="ios-press inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-[14px] bg-primary px-4 py-2 text-[14px] leading-5 font-medium text-on-primary transition-opacity hover:opacity-90"
          >
            New request
          </Link>
        }
      />

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatBox label="Average coverage" value={`${avgCoverage}%`} accent="blue" />
        <StatBox label="Open requests" value={openRequestsCount} accent="amber" />
        <StatBox label="Placement rate" value={`${placementRate}%`} accent="emerald" />
        <StatBox label="Avg months to hire" value={avgMonthsToHire} accent="slate" />
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
            Needs your action
          </h2>
          <StatusBadge>{role}</StatusBadge>
        </div>
        {needsAction.length === 0 ? (
          <EmptyState message="No requests waiting for this role." />
        ) : (
          <TableWrapper>
            <thead>
              <tr>
                <TableTh>ID</TableTh>
                <TableTh>Title</TableTh>
                <TableTh>Program</TableTh>
                <TableTh>Priority</TableTh>
                <TableTh>Status</TableTh>
                <TableTh>Due</TableTh>
                <TableTh align="right">Action</TableTh>
              </tr>
            </thead>
            <tbody>
              {needsAction.map((r, idx) => (
                <tr
                  key={r.id}
                  className={`${idx % 2 === 1 ? 'bg-surface/40' : ''} transition-colors hover:bg-surface-container`}
                >
                  <TableTd mono nowrap>
                    {r.id}
                  </TableTd>
                  <TableTd>{r.title}</TableTd>
                  <TableTd nowrap>{programById.get(r.programId) ?? r.programId}</TableTd>
                  <TableTd nowrap>{r.priority}</TableTd>
                  <TableTd nowrap>
                    <StatusBadge>{r.status}</StatusBadge>
                  </TableTd>
                  <TableTd mono nowrap>
                    {r.dueDate ?? '-'}
                  </TableTd>
                  <TableTd align="right" nowrap>
                    <Link
                      to={`/requests/${r.id}`}
                      className="ios-press inline-flex min-h-[44px] items-center justify-center rounded-[14px] bg-surface-container px-4 text-[13px] font-medium text-primary transition-colors hover:bg-surface-high"
                    >
                      Open
                    </Link>
                  </TableTd>
                </tr>
              ))}
            </tbody>
          </TableWrapper>
        )}
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <SurfaceCard className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
              Top 5 skill gaps
            </h2>
            <Link
              to="/skills"
              className="ios-press inline-flex min-h-[44px] items-center rounded-[14px] px-3 text-[13px] font-medium text-primary transition-colors hover:bg-surface-container"
            >
              View all
            </Link>
          </div>
          <div className="space-y-2">
            {topGaps.map((s) => {
              const level = getGapLevel(s.gap);
              const pct = Math.max(6, Math.round((s.priorityScore / maxPriority) * 100));
              return (
                <Link
                  key={s.id}
                  to={`/skills?q=${encodeURIComponent(s.name)}`}
                  className="ios-press block rounded-[14px] p-2.5 transition-colors hover:bg-surface-container"
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-[14px] leading-5">
                    <span className="truncate font-medium text-on-surface">{s.name}</span>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <GapBadge gap={s.gap} />
                      <span className="font-mono text-[13px] tabular-nums text-on-surface-variant">
                        {s.priorityScore}
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-[6px] bg-surface-container">
                    <div
                      className={`h-full rounded-[6px] ${GAP_BAR_COLOR[level]}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </SurfaceCard>

        <SurfaceCard className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
              Recent activity
            </h2>
            <Link
              to="/audit"
              className="ios-press inline-flex min-h-[44px] items-center rounded-[14px] px-3 text-[13px] font-medium text-primary transition-colors hover:bg-surface-container"
            >
              Audit log
            </Link>
          </div>
          <div className="overflow-x-auto rounded-[16px] bg-surface">
            <table className="w-full border-collapse text-left text-[14px] leading-5">
              <thead>
                <tr>
                  <TableTh>Actor</TableTh>
                  <TableTh>Action</TableTh>
                  <TableTh>Entity</TableTh>
                </tr>
              </thead>
              <tbody>
                {recentAudit.map((entry, idx) => (
                  <tr
                    key={entry.id}
                    className={`${idx % 2 === 1 ? 'bg-surface-low/60' : ''} transition-colors hover:bg-surface-container`}
                  >
                    <TableTd nowrap>{entry.actor}</TableTd>
                    <TableTd mono nowrap>
                      {entry.action}
                    </TableTd>
                    <TableTd>{entry.summary}</TableTd>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SurfaceCard>
      </section>
    </div>
  );
}
