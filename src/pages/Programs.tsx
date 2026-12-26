import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import SectionTabs from '../components/SectionTabs';
import { getPrograms, getSkills } from '../data/repo';
import { PageHeader, TableTd, TableTh, TableWrapper } from '../components/ui';

const SKILLS_TABS = [
  { label: 'Skills', to: '/skills' },
  { label: 'Programs', to: '/programs' },
];

export default function Programs() {
  const programs = useMemo(() => getPrograms(), []);
  const skills = useMemo(() => getSkills(), []);

  const skillName = (id: string) => skills.find((s) => s.id === id)?.name ?? id;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Programs"
        action={
          <Link
            to="/programs/compare"
            className="ios-press inline-flex min-h-[44px] items-center justify-center rounded-[14px] bg-surface-container px-4 py-2 text-[14px] leading-5 font-medium text-on-surface transition-colors hover:bg-surface-high"
          >
            Compare programs
          </Link>
        }
      />

      <SectionTabs tabs={SKILLS_TABS} />

      <TableWrapper>
        <thead>
          <tr>
            <TableTh>Code</TableTh>
            <TableTh>Program</TableTh>
            <TableTh>Department</TableTh>
            <TableTh align="right">Credits</TableTh>
            <TableTh align="right">Enrolled</TableTh>
            <TableTh align="right">Placement %</TableTh>
            <TableTh>Skills</TableTh>
            <TableTh align="right">Action</TableTh>
          </tr>
        </thead>
        <tbody>
          {programs.map((p, idx) => (
            <tr
              key={p.id}
              className={`${idx % 2 === 1 ? 'bg-surface/40' : ''} transition-colors hover:bg-surface-container`}
            >
              <TableTd mono nowrap>
                {p.code}
              </TableTd>
              <TableTd nowrap>
                <Link
                  to={`/programs/${p.id}`}
                  className="font-medium text-primary underline-offset-2 hover:underline"
                >
                  {p.name}
                </Link>
              </TableTd>
              <TableTd nowrap>{p.department}</TableTd>
              <TableTd align="right" mono>
                {p.credits}
              </TableTd>
              <TableTd align="right" mono>
                {p.enrolled}
              </TableTd>
              <TableTd align="right" mono>
                {p.avgPlacementRate}%
              </TableTd>
              <TableTd>{p.coveredSkillIds.map(skillName).join(', ')}</TableTd>
              <TableTd align="right" nowrap>
                <Link
                  to={`/programs/${p.id}`}
                  className="ios-press inline-flex min-h-[44px] items-center justify-center rounded-[14px] bg-surface-container px-4 text-[13px] font-medium text-on-surface transition-colors hover:bg-surface-high"
                >
                  View
                </Link>
              </TableTd>
            </tr>
          ))}
        </tbody>
      </TableWrapper>
    </div>
  );
}
