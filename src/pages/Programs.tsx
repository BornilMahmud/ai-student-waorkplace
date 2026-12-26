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
    <div className="space-y-4">
      <PageHeader
        title="Programs"
        action={
          <Link
            to="/programs/compare"
            className="inline-flex items-center justify-center rounded-[4px] border border-slate-200 bg-white px-3.5 py-1.5 text-[13px] leading-5 font-medium text-slate-900 hover:border-slate-300 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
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
          {programs.map((p) => (
            <tr key={p.id} className="hover:bg-slate-50">
              <TableTd mono nowrap>
                {p.code}
              </TableTd>
              <TableTd nowrap>
                <Link
                  to={`/programs/${p.id}`}
                  className="font-medium text-blue-900 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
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
                  className="inline-flex items-center justify-center rounded-[4px] border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-900 hover:border-slate-300 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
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
