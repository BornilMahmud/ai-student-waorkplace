import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import SectionTabs from '../components/SectionTabs';
import { useToast } from '../components/Toast';
import { getSkills } from '../data/repo';
import { downloadCsv } from '../utils/csv';
import {
  Button,
  EmptyState,
  GapBadge,
  PageHeader,
  TableTd,
  TableTh,
  TableWrapper,
  getGapLevel,
  type GapLevel,
} from '../components/ui';

type SortKey =
  | 'name'
  | 'demand'
  | 'coverage'
  | 'gap'
  | 'yoyGrowth'
  | 'employerCount'
  | 'priorityScore';

const SKILLS_TABS = [
  { label: 'Skills', to: '/skills' },
  { label: 'Programs', to: '/programs' },
];

const GAP_FILTERS: Array<'All' | GapLevel> = ['All', 'High', 'Medium', 'Low'];

const CONTROL_CLASS =
  'rounded-[4px] border border-slate-200 bg-white px-3 py-1.5 text-[13px] leading-5 text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800';

export default function SkillsMap() {
  const skills = useMemo(() => getSkills(), []);
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const initialGap = searchParams.get('gap');
  const validGap: 'All' | GapLevel =
    initialGap === 'High' || initialGap === 'Medium' || initialGap === 'Low'
      ? initialGap
      : 'All';

  const [query, setQuery] = useState<string>(() => searchParams.get('q') ?? '');
  const [gapFilter, setGapFilter] = useState<'All' | GapLevel>(validGap);
  const [sortKey, setSortKey] = useState<SortKey>('priorityScore');
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [simCoverage, setSimCoverage] = useState<Record<string, number>>({});

  const updateQuery = (next: string) => {
    setQuery(next);
    const params = new URLSearchParams(searchParams);
    if (next.trim()) params.set('q', next);
    else params.delete('q');
    setSearchParams(params, { replace: true });
  };

  const updateGapFilter = (next: 'All' | GapLevel) => {
    setGapFilter(next);
    const params = new URLSearchParams(searchParams);
    if (next === 'All') params.delete('gap');
    else params.set('gap', next);
    setSearchParams(params, { replace: true });
  };

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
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
        gapLevel: getGapLevel(projectedGap),
      };
    });

    const filtered = computed.filter((row) => {
      if (q && !row.name.toLowerCase().includes(q) && !row.category.toLowerCase().includes(q)) {
        return false;
      }
      if (gapFilter !== 'All' && row.gapLevel !== gapFilter) return false;
      return true;
    });

    return filtered.sort((a, b) => {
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
  }, [skills, simCoverage, sortKey, sortAsc, query, gapFilter]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(key === 'name');
    }
  };

  const resetSim = () => {
    setSimCoverage({});
    showToast('Sliders reset.');
  };

  const handleExportCsv = () => {
    downloadCsv(
      'skills-matrix.csv',
      ['Skill', 'Category', 'Demand', 'Coverage', 'Gap', 'Gap Level', 'YoY %', 'Employers', 'Priority'],
      rows.map((r) => [
        r.name,
        r.category,
        r.demand,
        r.projectedCoverage,
        r.projectedGap,
        r.gapLevel,
        r.yoyGrowth,
        r.employerCount,
        r.projectedPriority,
      ])
    );
    showToast('Exported skills-matrix.csv');
  };

  const sortMark = (key: SortKey) => (sortKey === key ? (sortAsc ? ' ↑' : ' ↓') : '');

  const sortBtnClass =
    'uppercase tracking-wide focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 hover:text-slate-900';

  return (
    <div className="space-y-4">
      <PageHeader
        title="Skills"
        action={
          <>
            <Button variant="secondary" onClick={handleExportCsv}>
              Export CSV
            </Button>
            <Button variant="secondary" onClick={resetSim}>
              Reset Sliders
            </Button>
          </>
        }
      />

      <SectionTabs tabs={SKILLS_TABS} />

      <div className="flex flex-wrap items-center gap-3 rounded-[4px] border border-slate-200 bg-white p-3">
        <input
          type="search"
          aria-label="Search skills"
          placeholder="Search skills"
          value={query}
          onChange={(e) => updateQuery(e.target.value)}
          className={`${CONTROL_CLASS} min-w-[200px] flex-1`}
        />
        <div className="flex items-center gap-2">
          <label htmlFor="gap-filter" className="text-[13px] leading-5 font-medium text-slate-700">
            Gap
          </label>
          <select
            id="gap-filter"
            value={gapFilter}
            onChange={(e) => updateGapFilter(e.target.value as 'All' | GapLevel)}
            className={CONTROL_CLASS}
          >
            {GAP_FILTERS.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState message="No matching skills." />
      ) : (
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
              <TableTh>Level</TableTh>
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
              <TableTh align="right">Action</TableTh>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <TableTd nowrap>
                  <Link
                    to={`/skills/${r.id}`}
                    className="font-medium text-blue-900 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
                  >
                    {r.name}
                  </Link>
                </TableTd>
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
                    className="w-24 align-middle accent-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
                  />
                </TableTd>
                <TableTd align="right" mono>
                  {r.projectedGap}
                </TableTd>
                <TableTd nowrap>
                  <GapBadge gap={r.projectedGap} />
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
                <TableTd align="right" nowrap>
                  <Link
                    to={`/requests?skill=${encodeURIComponent(r.id)}`}
                    className="inline-flex items-center justify-center rounded-[4px] border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-900 hover:border-blue-300 hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
                  >
                    Create request
                  </Link>
                </TableTd>
              </tr>
            ))}
          </tbody>
        </TableWrapper>
      )}
    </div>
  );
}
