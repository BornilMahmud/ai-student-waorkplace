import { useMemo, useState } from 'react';
import SectionTabs from '../components/SectionTabs';
import { getSkills } from '../data/repo';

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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-black">Skills</h1>
        <button
          type="button"
          onClick={resetSim}
          className="border border-neutral-900 bg-white px-4 py-2 text-sm text-black hover:bg-neutral-100"
        >
          Reset Sliders
        </button>
      </div>

      <SectionTabs tabs={SKILLS_TABS} />

      <div className="overflow-x-auto border border-neutral-300 bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-neutral-300 bg-neutral-100 text-xs uppercase text-neutral-700">
            <tr>
              <th className="border-r border-neutral-200 px-3 py-2">
                <button type="button" onClick={() => toggleSort('name')} className="uppercase">
                  Skill{sortMark('name')}
                </button>
              </th>
              <th className="border-r border-neutral-200 px-3 py-2">
                <button type="button" onClick={() => toggleSort('demand')} className="uppercase">
                  Demand{sortMark('demand')}
                </button>
              </th>
              <th className="border-r border-neutral-200 px-3 py-2">
                <button type="button" onClick={() => toggleSort('coverage')} className="uppercase">
                  Coverage{sortMark('coverage')}
                </button>
              </th>
              <th className="border-r border-neutral-200 px-3 py-2">What-If</th>
              <th className="border-r border-neutral-200 px-3 py-2">
                <button type="button" onClick={() => toggleSort('gap')} className="uppercase">
                  Gap{sortMark('gap')}
                </button>
              </th>
              <th className="border-r border-neutral-200 px-3 py-2">Reduction</th>
              <th className="border-r border-neutral-200 px-3 py-2">
                <button type="button" onClick={() => toggleSort('yoyGrowth')} className="uppercase">
                  YoY %{sortMark('yoyGrowth')}
                </button>
              </th>
              <th className="border-r border-neutral-200 px-3 py-2">
                <button type="button" onClick={() => toggleSort('employerCount')} className="uppercase">
                  Employers{sortMark('employerCount')}
                </button>
              </th>
              <th className="px-3 py-2">
                <button type="button" onClick={() => toggleSort('priorityScore')} className="uppercase">
                  Priority{sortMark('priorityScore')}
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-neutral-200">
                <td className="border-r border-neutral-200 px-3 py-2 font-medium text-black whitespace-nowrap">
                  {r.name}
                </td>
                <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-black">
                  {r.demand}
                </td>
                <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-black">
                  {r.projectedCoverage}
                </td>
                <td className="border-r border-neutral-200 px-3 py-2 whitespace-nowrap">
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
                    className="w-24 align-middle accent-black"
                  />
                </td>
                <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-black">
                  {r.projectedGap}
                </td>
                <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-neutral-700">
                  {r.gapReduction > 0 ? `-${r.gapReduction}` : r.gapReduction < 0 ? `+${Math.abs(r.gapReduction)}` : '0'}
                </td>
                <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-black">
                  {r.yoyGrowth}%
                </td>
                <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-black">
                  {r.employerCount}
                </td>
                <td className="px-3 py-2 font-mono text-xs text-black">{r.projectedPriority}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
