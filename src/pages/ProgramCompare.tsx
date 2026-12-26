import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getOutcomes, getPrograms, getSkills } from '../data/repo';
import {
  Breadcrumb,
  PageHeader,
  TableTd,
  TableTh,
  TableWrapper,
} from '../components/ui';

const SELECT_CLASS =
  'w-full rounded-[4px] border border-slate-200 bg-white px-3 py-1.5 text-[13px] leading-5 text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800';

export default function ProgramCompare() {
  const programs = useMemo(() => getPrograms(), []);
  const skills = useMemo(() => getSkills(), []);
  const outcomes = useMemo(() => getOutcomes(), []);

  const [leftId, setLeftId] = useState<string>(programs[0]?.id ?? '');
  const [rightId, setRightId] = useState<string>(programs[1]?.id ?? programs[0]?.id ?? '');

  const left = programs.find((p) => p.id === leftId);
  const right = programs.find((p) => p.id === rightId);

  const skillName = (id: string) => skills.find((s) => s.id === id)?.name ?? id;

  const missingNames = (coveredIds: string[]) => {
    const set = new Set(coveredIds);
    return skills
      .filter((s) => !set.has(s.id))
      .map((s) => s.name)
      .join(', ');
  };

  const outcomesCount = (programId: string) =>
    outcomes.filter((o) => o.programId === programId).length;

  return (
    <div className="space-y-5">
      <Breadcrumb
        items={[{ label: 'Programs', to: '/programs' }, { label: 'Compare' }]}
      />

      <PageHeader title="Compare programs" />

      <div className="grid grid-cols-1 gap-4 rounded-[4px] border border-slate-200 bg-white p-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label htmlFor="compare-left" className="text-xs font-medium uppercase text-slate-600">
            Program A
          </label>
          <select
            id="compare-left"
            value={leftId}
            onChange={(e) => setLeftId(e.target.value)}
            className={SELECT_CLASS}
          >
            {programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} - {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="compare-right" className="text-xs font-medium uppercase text-slate-600">
            Program B
          </label>
          <select
            id="compare-right"
            value={rightId}
            onChange={(e) => setRightId(e.target.value)}
            className={SELECT_CLASS}
          >
            {programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} - {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {left && right ? (
        <TableWrapper>
          <thead>
            <tr>
              <TableTh>Metric</TableTh>
              <TableTh>
                <Link to={`/programs/${left.id}`} className="text-blue-900 hover:underline">
                  {left.code} - {left.name}
                </Link>
              </TableTh>
              <TableTh>
                <Link to={`/programs/${right.id}`} className="text-blue-900 hover:underline">
                  {right.code} - {right.name}
                </Link>
              </TableTh>
            </tr>
          </thead>
          <tbody>
            <tr className="hover:bg-slate-50">
              <TableTd nowrap>Department</TableTd>
              <TableTd>{left.department}</TableTd>
              <TableTd>{right.department}</TableTd>
            </tr>
            <tr className="hover:bg-slate-50">
              <TableTd nowrap>Credits</TableTd>
              <TableTd mono>{left.credits}</TableTd>
              <TableTd mono>{right.credits}</TableTd>
            </tr>
            <tr className="hover:bg-slate-50">
              <TableTd nowrap>Enrolled</TableTd>
              <TableTd mono>{left.enrolled}</TableTd>
              <TableTd mono>{right.enrolled}</TableTd>
            </tr>
            <tr className="hover:bg-slate-50">
              <TableTd nowrap>Placement %</TableTd>
              <TableTd mono>{left.avgPlacementRate}%</TableTd>
              <TableTd mono>{right.avgPlacementRate}%</TableTd>
            </tr>
            <tr className="hover:bg-slate-50">
              <TableTd nowrap>Outcomes count</TableTd>
              <TableTd mono>{outcomesCount(left.id)}</TableTd>
              <TableTd mono>{outcomesCount(right.id)}</TableTd>
            </tr>
            <tr className="hover:bg-slate-50">
              <TableTd nowrap>Covered skills ({left.coveredSkillIds.length} / {right.coveredSkillIds.length})</TableTd>
              <TableTd>{left.coveredSkillIds.map(skillName).join(', ') || 'None'}</TableTd>
              <TableTd>{right.coveredSkillIds.map(skillName).join(', ') || 'None'}</TableTd>
            </tr>
            <tr className="hover:bg-slate-50">
              <TableTd nowrap>Missing skills</TableTd>
              <TableTd>{missingNames(left.coveredSkillIds) || 'None'}</TableTd>
              <TableTd>{missingNames(right.coveredSkillIds) || 'None'}</TableTd>
            </tr>
          </tbody>
        </TableWrapper>
      ) : null}
    </div>
  );
}
