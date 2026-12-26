import { useMemo } from 'react';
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
    <div className="space-y-6">
      <PageHeader title="Programs" />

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
          </tr>
        </thead>
        <tbody>
          {programs.map((p) => (
            <tr key={p.id} className="hover:bg-neutral-50">
              <TableTd mono nowrap>
                {p.code}
              </TableTd>
              <TableTd nowrap>{p.name}</TableTd>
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
            </tr>
          ))}
        </tbody>
      </TableWrapper>
    </div>
  );
}
