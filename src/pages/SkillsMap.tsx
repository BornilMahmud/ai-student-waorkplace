import { useMemo, useState } from 'react';
import { getSkills } from '../data/repo';

type SortKey = 'priorityScore' | 'gap' | 'demand' | 'coverage' | 'yoyGrowth';

function calcPriority(demand: number, coverage: number, yoyGrowth: number, employerCount: number): number {
  return Math.round(((demand - coverage) * yoyGrowth * employerCount) / 100);
}

export default function SkillsMap() {
  const skills = useMemo(() => getSkills(), []);
  const categories = useMemo(
    () => Array.from(new Set(skills.map((s) => s.category))).sort(),
    [skills]
  );

  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<SortKey>('priorityScore');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const [whatIf, setWhatIf] = useState<Record<string, number>>({});

  const hasWhatIf = Object.keys(whatIf).length > 0;

  const rows = useMemo(() => {
    const mapped = skills.map((skill) => {
      const effectiveCoverage =
        whatIf[skill.id] !== undefined ? whatIf[skill.id] : skill.coverage;
      const projectedGap = skill.demand - effectiveCoverage;
      const projectedPriority = calcPriority(
        skill.demand,
        effectiveCoverage,
        skill.yoyGrowth,
        skill.employerCount
      );
      return {
        ...skill,
        effectiveCoverage,
        projectedGap,
        projectedPriority,
        gapDelta: projectedGap - skill.gap,
        priorityDelta: projectedPriority - skill.priorityScore,
      };
    });

    const filtered =
      categoryFilter === 'All'
        ? mapped
        : mapped.filter((s) => s.category === categoryFilter);

    return filtered.sort((a, b) => {
      const getVal = (row: typeof a) => {
        if (sortBy === 'priorityScore') return row.projectedPriority;
        if (sortBy === 'gap') return row.projectedGap;
        if (sortBy === 'coverage') return row.effectiveCoverage;
        return row[sortBy];
      };
      const diff = getVal(a) - getVal(b);
      return sortDir === 'desc' ? -diff : diff;
    });
  }, [skills, categoryFilter, sortBy, sortDir, whatIf]);

  const updateWhatIf = (skillId: string, baseCoverage: number, raw: number) => {
    const clamped = Math.max(0, Math.min(100, Number.isNaN(raw) ? baseCoverage : raw));
    setWhatIf((prev) => {
      const next = { ...prev };
      if (clamped === baseCoverage) {
        delete next[skillId];
      } else {
        next[skillId] = clamped;
      }
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-black">Skills Matrix</h1>
        <div className="border border-neutral-300 bg-neutral-100 px-3 py-1.5 text-xs text-neutral-900">
          Priority Score = (Demand - Coverage) * YoY Growth * Employers / 100
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 border border-neutral-300 bg-white p-3 text-sm">
        <div className="flex items-center gap-2">
          <label htmlFor="category-filter" className="text-neutral-700">
            Category:
          </label>
          <select
            id="category-filter"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="border border-neutral-300 bg-white px-2 py-1 text-sm text-black"
          >
            <option value="All">All</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="sort-by" className="text-neutral-700">
            Sort By:
          </label>
          <select
            id="sort-by"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="border border-neutral-300 bg-white px-2 py-1 text-sm text-black"
          >
            <option value="priorityScore">Priority Score</option>
            <option value="gap">Gap Score</option>
            <option value="demand">Demand</option>
            <option value="coverage">Coverage</option>
            <option value="yoyGrowth">YoY Growth</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
          className="border border-neutral-300 bg-white px-2.5 py-1 text-xs text-neutral-900 hover:border-black"
        >
          {sortDir === 'desc' ? 'Order: Desc' : 'Order: Asc'}
        </button>

        {hasWhatIf && (
          <button
            type="button"
            onClick={() => setWhatIf({})}
            className="border border-black bg-white px-2.5 py-1 text-xs text-black hover:bg-neutral-100"
          >
            [Reset What-If]
          </button>
        )}
      </div>

      <div className="overflow-x-auto border border-neutral-300">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-neutral-300 bg-neutral-100 text-xs text-neutral-700">
            <tr>
              <th className="px-3 py-2 font-medium">Skill</th>
              <th className="px-3 py-2 font-medium">Category</th>
              <th className="px-3 py-2 text-right font-medium">Demand</th>
              <th className="px-3 py-2 text-right font-medium">Coverage</th>
              <th className="px-3 py-2 font-medium">What-If Coverage</th>
              <th className="px-3 py-2 text-right font-medium">Projected Gap</th>
              <th className="px-3 py-2 text-right font-medium">YoY Growth</th>
              <th className="px-3 py-2 text-right font-medium">Employers</th>
              <th className="px-3 py-2 text-right font-medium">Priority Score</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-neutral-200 last:border-b-0">
                <td className="px-3 py-2 font-medium text-neutral-900">{row.name}</td>
                <td className="px-3 py-2 text-neutral-700">{row.category}</td>
                <td className="px-3 py-2 text-right text-neutral-900">{row.demand}</td>
                <td className="px-3 py-2 text-right text-neutral-700">{row.coverage}</td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={row.effectiveCoverage}
                      aria-label={`What-if coverage for ${row.name}`}
                      onChange={(e) =>
                        updateWhatIf(row.id, row.coverage, Number(e.target.value))
                      }
                      className="w-24 accent-black"
                    />
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={row.effectiveCoverage}
                      aria-label={`What-if coverage numeric input for ${row.name}`}
                      onChange={(e) =>
                        updateWhatIf(row.id, row.coverage, Number(e.target.value))
                      }
                      className="w-14 border border-neutral-300 bg-white px-1.5 py-0.5 text-right text-xs text-black"
                    />
                  </div>
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right text-neutral-900">
                  <span className="font-medium text-black">{row.projectedGap}</span>
                  {row.gapDelta !== 0 && (
                    <span className="ml-1 text-xs text-neutral-500">
                      ({row.gapDelta > 0 ? `+${row.gapDelta}` : row.gapDelta})
                    </span>
                  )}
                </td>
                <td className="px-3 py-2 text-right text-neutral-700">{row.yoyGrowth}%</td>
                <td className="px-3 py-2 text-right text-neutral-700">{row.employerCount}</td>
                <td className="whitespace-nowrap px-3 py-2 text-right text-black">
                  <span className="font-semibold">{row.projectedPriority}</span>
                  {row.priorityDelta !== 0 && (
                    <span className="ml-1 text-xs text-neutral-500">
                      ({row.priorityDelta > 0 ? `+${row.priorityDelta}` : row.priorityDelta})
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
