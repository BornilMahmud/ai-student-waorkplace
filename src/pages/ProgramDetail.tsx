import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getOutcomes, getPrograms, getRequests, getSkills } from '../data/repo';
import type { AlignmentRequest, GraduateOutcome } from '../types';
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

export default function ProgramDetail() {
  const { id } = useParams<{ id: string }>();
  const programs = useMemo(() => getPrograms(), []);
  const skills = useMemo(() => getSkills(), []);

  const [requests, setRequests] = useState<AlignmentRequest[]>(() => getRequests());
  const [outcomes, setOutcomes] = useState<GraduateOutcome[]>(() => getOutcomes());

  useEffect(() => {
    const sync = () => {
      setRequests(getRequests());
      setOutcomes(getOutcomes());
    };
    window.addEventListener('zlt-data-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('zlt-data-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const program = programs.find((p) => p.id === id);

  if (!program) {
    return (
      <div className="space-y-5">
        <Breadcrumb items={[{ label: 'Programs', to: '/programs' }, { label: 'Not found' }]} />
        <PageHeader title="Program not found" />
        <EmptyState message="Program not found." />
      </div>
    );
  }

  const coveredSet = new Set(program.coveredSkillIds);
  const coveredSkills = skills.filter((s) => coveredSet.has(s.id));
  const missingSkills = skills
    .filter((s) => !coveredSet.has(s.id))
    .sort((a, b) => b.priorityScore - a.priorityScore);
  const relatedRequests = requests.filter((r) => r.programId === program.id);
  const programOutcomes = outcomes.filter((o) => o.programId === program.id);

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[{ label: 'Programs', to: '/programs' }, { label: program.code }]}
      />

      <PageHeader
        title={program.name}
        badge={<StatusBadge>{program.code}</StatusBadge>}
        action={
          <Link
            to="/programs/compare"
            className="ios-press inline-flex min-h-[44px] items-center justify-center rounded-[14px] bg-surface-container px-4 py-2 text-[14px] leading-5 font-medium text-on-surface hover:bg-surface-high"
          >
            Compare programs
          </Link>
        }
      />

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatBox label="Credits" value={program.credits} accent="slate" />
        <StatBox label="Enrolled" value={program.enrolled} accent="blue" />
        <StatBox label="Placement rate" value={`${program.avgPlacementRate}%`} accent="emerald" />
        <StatBox label="Skills covered" value={`${coveredSkills.length}/${skills.length}`} accent="slate" />
      </section>

      <section className="space-y-3">
        <h2 className="text-[18px] leading-6 font-semibold text-on-surface">Summary</h2>
        <TableWrapper>
          <tbody>
            <tr className="transition-colors hover:bg-surface-container">
              <TableTh>Code</TableTh>
              <TableTd mono>{program.code}</TableTd>
            </tr>
            <tr className="bg-surface/40 transition-colors hover:bg-surface-container">
              <TableTh>Department</TableTh>
              <TableTd>{program.department}</TableTd>
            </tr>
            <tr className="transition-colors hover:bg-surface-container">
              <TableTh>Credits</TableTh>
              <TableTd mono>{program.credits}</TableTd>
            </tr>
            <tr className="bg-surface/40 transition-colors hover:bg-surface-container">
              <TableTh>Enrolled</TableTh>
              <TableTd mono>{program.enrolled}</TableTd>
            </tr>
            <tr className="transition-colors hover:bg-surface-container">
              <TableTh>Placement rate</TableTh>
              <TableTd mono>{program.avgPlacementRate}%</TableTd>
            </tr>
          </tbody>
        </TableWrapper>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="space-y-3">
          <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
            Skills covered ({coveredSkills.length})
          </h2>
          {coveredSkills.length === 0 ? (
            <EmptyState message="No skills covered." />
          ) : (
            <TableWrapper>
              <thead>
                <tr>
                  <TableTh>Skill</TableTh>
                  <TableTh align="right">Coverage</TableTh>
                  <TableTh align="right">Gap</TableTh>
                  <TableTh>Level</TableTh>
                </tr>
              </thead>
              <tbody>
                {coveredSkills.map((s, idx) => (
                  <tr
                    key={s.id}
                    className={`${idx % 2 === 1 ? 'bg-surface/40 ' : ''}transition-colors hover:bg-surface-container`}
                  >
                    <TableTd nowrap>
                      <Link
                        to={`/skills/${s.id}`}
                        className="font-medium text-primary underline-offset-2 hover:underline"
                      >
                        {s.name}
                      </Link>
                    </TableTd>
                    <TableTd align="right" mono>
                      {s.coverage}
                    </TableTd>
                    <TableTd align="right" mono>
                      {s.gap}
                    </TableTd>
                    <TableTd nowrap>
                      <GapBadge gap={s.gap} />
                    </TableTd>
                  </tr>
                ))}
              </tbody>
            </TableWrapper>
          )}
        </section>

        <section className="space-y-3">
          <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
            Missing skills ({missingSkills.length})
          </h2>
          {missingSkills.length === 0 ? (
            <EmptyState message="All skills covered." />
          ) : (
            <TableWrapper>
              <thead>
                <tr>
                  <TableTh>Skill</TableTh>
                  <TableTh align="right">Gap</TableTh>
                  <TableTh>Level</TableTh>
                  <TableTh align="right">Action</TableTh>
                </tr>
              </thead>
              <tbody>
                {missingSkills.map((s, idx) => (
                  <tr
                    key={s.id}
                    className={`${idx % 2 === 1 ? 'bg-surface/40 ' : ''}transition-colors hover:bg-surface-container`}
                  >
                    <TableTd nowrap>
                      <Link
                        to={`/skills/${s.id}`}
                        className="font-medium text-primary underline-offset-2 hover:underline"
                      >
                        {s.name}
                      </Link>
                    </TableTd>
                    <TableTd align="right" mono>
                      {s.gap}
                    </TableTd>
                    <TableTd nowrap>
                      <GapBadge gap={s.gap} />
                    </TableTd>
                    <TableTd align="right" nowrap>
                      <Link
                        to={`/requests?skill=${encodeURIComponent(s.id)}`}
                        className="ios-press inline-flex min-h-[44px] items-center justify-center rounded-[14px] bg-surface-container px-4 text-[13px] font-medium text-primary hover:bg-surface-high"
                      >
                        Create request
                      </Link>
                    </TableTd>
                  </tr>
                ))}
              </tbody>
            </TableWrapper>
          )}
        </section>
      </div>

      <section className="space-y-3">
        <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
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
                <TableTh>Priority</TableTh>
                <TableTh>Status</TableTh>
                <TableTh>Due</TableTh>
                <TableTh align="right">Action</TableTh>
              </tr>
            </thead>
            <tbody>
              {relatedRequests.map((r, idx) => (
                <tr
                  key={r.id}
                  className={`${idx % 2 === 1 ? 'bg-surface/40 ' : ''}transition-colors hover:bg-surface-container`}
                >
                  <TableTd mono nowrap>
                    {r.id}
                  </TableTd>
                  <TableTd>{r.title}</TableTd>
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
                      className="ios-press inline-flex min-h-[44px] items-center justify-center rounded-[14px] bg-surface-container px-4 text-[13px] font-medium text-on-surface hover:bg-surface-high"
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

      <section className="space-y-3">
        <h2 className="text-[18px] leading-6 font-semibold text-on-surface">
          Graduate outcomes ({programOutcomes.length})
        </h2>
        {programOutcomes.length === 0 ? (
          <EmptyState message="No graduate outcomes recorded." />
        ) : (
          <TableWrapper>
            <thead>
              <tr>
                <TableTh>Cohort</TableTh>
                <TableTh>Employer</TableTh>
                <TableTh>Role</TableTh>
                <TableTh>Status</TableTh>
                <TableTh align="right">Months to hire</TableTh>
                <TableTh align="right">Skill match %</TableTh>
              </tr>
            </thead>
            <tbody>
              {programOutcomes.map((o, idx) => (
                <tr
                  key={o.id}
                  className={`${idx % 2 === 1 ? 'bg-surface/40 ' : ''}transition-colors hover:bg-surface-container`}
                >
                  <TableTd mono nowrap>
                    {o.cohort}
                  </TableTd>
                  <TableTd>{o.employer}</TableTd>
                  <TableTd>{o.role}</TableTd>
                  <TableTd nowrap>
                    <StatusBadge>{o.status}</StatusBadge>
                  </TableTd>
                  <TableTd align="right" mono>
                    {o.monthsToHire ?? '-'}
                  </TableTd>
                  <TableTd align="right" mono>
                    {o.skillMatchPct}%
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
