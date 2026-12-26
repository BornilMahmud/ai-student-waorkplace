import { useMemo } from 'react';
import {
  Button,
  GapBadge,
  PageHeader,
  StatBox,
  StatusBadge,
  TableTd,
  TableTh,
  TableWrapper,
} from '../components/ui';
import { getOutcomes, getPrograms, getRequests, getSkills } from '../data/repo';

export default function Report() {
  const programs = useMemo(() => getPrograms(), []);
  const skills = useMemo(() => getSkills(), []);
  const requests = useMemo(() => getRequests(), []);
  const outcomes = useMemo(() => getOutcomes(), []);

  const placedCount = outcomes.filter((o) => o.status === 'Placed').length;
  const placementRate = outcomes.length > 0 ? Math.round((placedCount / outcomes.length) * 100) : 0;
  const avgCoverage =
    skills.length > 0
      ? Math.round(skills.reduce((sum, s) => sum + s.coverage, 0) / skills.length)
      : 0;
  const topSkills = [...skills]
    .filter((s) => !s.archived)
    .sort((a, b) => b.priorityScore - a.priorityScore)
    .slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <PageHeader
          title="Workforce Report"
          action={
            <Button variant="primary" onClick={() => window.print()}>
              Print / Save PDF
            </Button>
          }
        />
      </div>

      <div className="hidden print:block space-y-1 pb-4">
        <h1 className="text-[24px] font-bold text-black">Workforce Alignment Report</h1>
        <p className="text-[12px] text-neutral-600">
          Generated {new Date().toISOString().slice(0, 10)} · Demo data
        </p>
      </div>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatBox label="Programs" value={programs.filter((p) => !p.archived).length} accent="blue" />
        <StatBox label="Avg coverage" value={`${avgCoverage}%`} accent="slate" />
        <StatBox label="Requests" value={requests.length} accent="amber" />
        <StatBox label="Placement rate" value={`${placementRate}%`} accent="emerald" />
      </section>

      <section className="space-y-3">
        <h2 className="text-[18px] font-semibold text-on-surface">Top Skill Gaps</h2>
        <TableWrapper>
          <thead>
            <tr>
              <TableTh>Skill</TableTh>
              <TableTh>Level</TableTh>
              <TableTh align="right">Demand</TableTh>
              <TableTh align="right">Coverage</TableTh>
              <TableTh align="right">Gap</TableTh>
              <TableTh align="right">Priority</TableTh>
            </tr>
          </thead>
          <tbody>
            {topSkills.map((s) => (
              <tr key={s.id}>
                <TableTd>{s.name}</TableTd>
                <TableTd nowrap><GapBadge gap={s.gap} /></TableTd>
                <TableTd align="right" mono>{s.demand}</TableTd>
                <TableTd align="right" mono>{s.coverage}</TableTd>
                <TableTd align="right" mono>{s.gap}</TableTd>
                <TableTd align="right" mono>{s.priorityScore}</TableTd>
              </tr>
            ))}
          </tbody>
        </TableWrapper>
      </section>

      <section className="space-y-3">
        <h2 className="text-[18px] font-semibold text-on-surface">Programs Summary</h2>
        <TableWrapper>
          <thead>
            <tr>
              <TableTh>Code</TableTh>
              <TableTh>Program</TableTh>
              <TableTh align="right">Enrolled</TableTh>
              <TableTh align="right">Placement %</TableTh>
            </tr>
          </thead>
          <tbody>
            {programs.filter((p) => !p.archived).map((p) => (
              <tr key={p.id}>
                <TableTd mono nowrap>{p.code}</TableTd>
                <TableTd>{p.name}</TableTd>
                <TableTd align="right" mono>{p.enrolled}</TableTd>
                <TableTd align="right" mono>{p.avgPlacementRate}%</TableTd>
              </tr>
            ))}
          </tbody>
        </TableWrapper>
      </section>

      <section className="space-y-3">
        <h2 className="text-[18px] font-semibold text-on-surface">Alignment Requests</h2>
        <TableWrapper>
          <thead>
            <tr>
              <TableTh>ID</TableTh>
              <TableTh>Title</TableTh>
              <TableTh>Status</TableTh>
              <TableTh>Due</TableTh>
            </tr>
          </thead>
          <tbody>
            {requests.map((r) => (
              <tr key={r.id}>
                <TableTd mono nowrap>{r.id}</TableTd>
                <TableTd>{r.title}</TableTd>
                <TableTd nowrap><StatusBadge>{r.status}</StatusBadge></TableTd>
                <TableTd mono nowrap>{r.dueDate ?? '-'}</TableTd>
              </tr>
            ))}
          </tbody>
        </TableWrapper>
      </section>
    </div>
  );
}
