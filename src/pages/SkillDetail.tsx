import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getPrograms, getRequests, getSkills } from '../data/repo';
import type { AlignmentRequest } from '../types';
import {
  Breadcrumb,
  EmptyState,
  GapBadge,
  PageHeader,
  StatBox,
  StatusBadge,
  TableTd,
  TableTh,
  TableWrapper,
} from '../components/ui';

export default function SkillDetail() {
  const { id } = useParams<{ id: string }>();
  const skills = useMemo(() => getSkills(), []);
  const programs = useMemo(() => getPrograms(), []);
  const [requests, setRequests] = useState<AlignmentRequest[]>(() => getRequests());

  const skill = skills.find((s) => s.id === id);
  const [simCoverage, setSimCoverage] = useState<number>(skill?.coverage ?? 0);

  useEffect(() => {
    setSimCoverage(skill?.coverage ?? 0);
  }, [skill?.id, skill?.coverage]);

  useEffect(() => {
    const sync = () => setRequests(getRequests());
    window.addEventListener('zlt-data-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('zlt-data-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  if (!skill) {
    return (
      <div className="space-y-4">
        <Breadcrumb items={[{ label: 'Skills', to: '/skills' }, { label: 'Not found' }]} />
        <PageHeader title="Skill not found" />
        <EmptyState message="Skill not found." />
      </div>
    );
  }

  const projectedGap = Math.max(0, skill.demand - simCoverage);
  const projectedPriority = Math.round(
    (projectedGap * skill.yoyGrowth * skill.employerCount) / 100
  );
  const gapDelta = skill.gap - projectedGap;

  const programRows = programs.map((p) => ({
    ...p,
    covered: p.coveredSkillIds.includes(skill.id),
  }));
  const relatedRequests = requests.filter((r) => r.skillIds.includes(skill.id));
  const programById = new Map(programs.map((p) => [p.id, p.name]));

  return (
    <div className="space-y-5">
      <Breadcrumb
        items={[{ label: 'Skills', to: '/skills' }, { label: skill.name }]}
      />

      <PageHeader
        title={skill.name}
        badge={<GapBadge gap={projectedGap} />}
        action={
          <Link
            to={`/requests?skill=${encodeURIComponent(skill.id)}`}
            className="inline-flex items-center justify-center rounded-[4px] border border-blue-800 bg-blue-800 px-3.5 py-1.5 text-[13px] leading-5 font-medium text-white hover:border-blue-900 hover:bg-blue-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
          >
            Create request
          </Link>
        }
      />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatBox label="Demand" value={skill.demand} accent="slate" />
        <StatBox label="Coverage" value={simCoverage} accent="blue" />
        <StatBox label="Projected gap" value={projectedGap} accent={projectedGap >= 30 ? 'red' : projectedGap >= 15 ? 'amber' : 'emerald'} />
        <StatBox label="YoY growth" value={`${skill.yoyGrowth}%`} accent="slate" />
        <StatBox label="Priority score" value={projectedPriority} accent="blue" />
      </section>

      <section className="flex flex-wrap items-center gap-4 rounded-[4px] border border-slate-200 bg-white p-4">
        <label
          htmlFor="skill-whatif"
          className="text-[13px] leading-5 font-medium text-slate-900"
        >
          What-if coverage
        </label>
        <input
          id="skill-whatif"
          type="range"
          min={0}
          max={100}
          value={simCoverage}
          onChange={(e) => setSimCoverage(Number(e.target.value))}
          className="w-56 accent-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
        />
        <span className="font-mono text-xs tabular-nums text-slate-900">
          {simCoverage}% (base {skill.coverage}%)
        </span>
        <span className="font-mono text-xs tabular-nums text-slate-600">
          Gap change: {gapDelta > 0 ? `-${gapDelta}` : gapDelta < 0 ? `+${Math.abs(gapDelta)}` : '0'}
        </span>
        <span className="font-mono text-xs tabular-nums text-slate-600">
          Employers: {skill.employerCount}
        </span>
      </section>

      <section className="space-y-2">
        <h2 className="text-[15px] leading-6 font-semibold text-slate-900">
          Programs covering / missing
        </h2>
        <TableWrapper>
          <thead>
            <tr>
              <TableTh>Code</TableTh>
              <TableTh>Program</TableTh>
              <TableTh>Department</TableTh>
              <TableTh>Status</TableTh>
              <TableTh align="right">Placement %</TableTh>
            </tr>
          </thead>
          <tbody>
            {programRows.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50">
                <TableTd mono nowrap>
                  {p.code}
                </TableTd>
                <TableTd nowrap>
                  <Link
                    to={`/programs/${p.id}`}
                    className="font-medium text-blue-900 underline-offset-2 hover:underline"
                  >
                    {p.name}
                  </Link>
                </TableTd>
                <TableTd nowrap>{p.department}</TableTd>
                <TableTd nowrap>
                  <span
                    className={`inline-flex items-center rounded-[4px] border px-2 py-0.5 text-xs font-medium ${
                      p.covered
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-red-200 bg-red-50 text-red-800'
                    }`}
                  >
                    {p.covered ? 'Covered' : 'Missing'}
                  </span>
                </TableTd>
                <TableTd align="right" mono>
                  {p.avgPlacementRate}%
                </TableTd>
              </tr>
            ))}
          </tbody>
        </TableWrapper>
      </section>

      <section className="space-y-2">
        <h2 className="text-[15px] leading-6 font-semibold text-slate-900">
          Related requests ({relatedRequests.length})
        </h2>
        {relatedRequests.length === 0 ? (
          <EmptyState message="No related requests." />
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
              {relatedRequests.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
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
                      className="inline-flex items-center justify-center rounded-[4px] border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-900 hover:border-slate-300 hover:bg-slate-50"
                    >
                      View
                    </Link>
                  </TableTd>
                </tr>
              ))}
            </tbody>
          </TableWrapper>
        )}
      </section>
    </div>
  );
}
