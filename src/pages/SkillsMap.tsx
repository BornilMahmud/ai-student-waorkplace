import { useMemo, useState } from 'react';
import SectionTabs from '../components/SectionTabs';
import { getSkills } from '../data/repo';
import {
  Button,
  PageHeader,
  TableTd,
  TableTh,
  TableWrapper,
} from '../components/ui';

type SortKey = 'name' | 'demand' | 'coverage' | 'gap' | 'yoyGrowth' | 'employerCount' | 'priorityScore';

const SKILLS_TABS = [
  { label: 'Skills', to: '/skills' },
  { label: 'Programs', to: '/programs' },
];

export default function SkillsMap() {
  const skills = useMemo(() => getSkills(), []);
  const [sortKey, setSortKey] = useState<SortKey>('priorityScore');
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [simCoverage, setSimCoverage] = useState<Record<string, number>>({});

  const rows = useMemo(() => {
    const computed = skills.map((s) => {
      const projectedCoverage = simCoverage[s.id] ?? s.coverage;
      const projectedGap = Math.max(0, s.demand - projectedCoverage);
      const projectedPriority = Math.round(
        (projectedGap * s.yoyGrowth * s.employerCount) / 100
      );
      const gapReduction = s.gap - projectedGap;
      return {
        ...s,
        projectedCoverage,
        projectedGap,
        projectedPriority,
        gapReduction,
      };
    });

    return computed.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'name') {
        cmp = a.name.localeCompare(b.name);
      } else if (sortKey === 'gap') {
        cmp = a.projectedGap - b.projectedGap;
      } else if (sortKey === 'priorityScore') {
        cmp = a.projectedPriority - b.projectedPriority;
      } else if (sortKey === 'coverage') {
        cmp = a.projectedCoverage - b.projectedCoverage;
      } else {
        cmp = a[sortKey] - b[sortKey];
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [skills, simCoverage, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(key === 'name');
    }
  };

  const resetSim = () => setSimCoverage({});

  const sortMark = (key: SortKey) => (sortKey === key ? (sortAsc ? ' ↑' : ' ↓') : '');

  const sortBtnClass =
    'uppercase tracking-wide focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black hover:text-black';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Skills"
        action={
          <Button variant="secondary" onClick={resetSim}>
            Reset Sliders
          </Button>
        }
      />

      <SectionTabs tabs={SKILLS_TABS} />

      <TableWrapper>
        <thead>
          <tr>
            <TableTh>
              <button type="button" onClick={() => toggleSort('name')} className={sortBtnClass}>
                Skill{sortMark('name')}
              </button>
            </TableTh>
            <TableTh align="right">
              <button type="button" onClick={() => toggleSort('demand')} className={sortBtnClass}>
                Demand{sortMark('demand')}
              </button>
            </TableTh>
            <TableTh align="right">
              <button type="button" onClick={() => toggleSort('coverage')} className={sortBtnClass}>
                Coverage{sortMark('coverage')}
              </button>
            </TableTh>
            <TableTh>What-If</TableTh>
            <TableTh align="right">
              <button type="button" onClick={() => toggleSort('gap')} className={sortBtnClass}>
                Gap{sortMark('gap')}
              </button>
            </TableTh>
            <TableTh align="right">Reduction</TableTh>
            <TableTh align="right">
              <button type="button" onClick={() => toggleSort('yoyGrowth')} className={sortBtnClass}>
                YoY %{sortMark('yoyGrowth')}
              </button>
            </TableTh>
            <TableTh align="right">
              <button
                type="button"
                onClick={() => toggleSort('employerCount')}
                className={sortBtnClass}
              >
                Employers{sortMark('employerCount')}
              </button>
            </TableTh>
            <TableTh align="right">
              <button
                type="button"
                onClick={() => toggleSort('priorityScore')}
                className={sortBtnClass}
              >
                Priority{sortMark('priorityScore')}
              </button>
            </TableTh>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="hover:bg-neutral-50">
              <TableTd nowrap>{r.name}</TableTd>
              <TableTd align="right" mono>
                {r.demand}
              </TableTd>
              <TableTd align="right" mono>
                {r.projectedCoverage}
              </TableTd>
              <TableTd nowrap>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={r.projectedCoverage}
                  aria-label={`${r.name} coverage`}
                  onChange={(e) =>
                    setSimCoverage((prev) => ({
                      ...prev,
                      [r.id]: Number(e.target.value),
                    }))
                  }
                  className="w-24 align-middle accent-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                />
              </TableTd>
              <TableTd align="right" mono>
                {r.projectedGap}
              </TableTd>
              <TableTd align="right" mono>
                {r.gapReduction > 0
                  ? `-${r.gapReduction}`
                  : r.gapReduction < 0
                    ? `+${Math.abs(r.gapReduction)}`
                    : '0'}
              </TableTd>
              <TableTd align="right" mono>
                {r.yoyGrowth}%
              </TableTd>
              <TableTd align="right" mono>
                {r.employerCount}
              </TableTd>
              <TableTd align="right" mono>
                {r.projectedPriority}
              </TableTd>
            </tr>
          ))}
        </tbody>
      </TableWrapper>
    </div>
  );
}
