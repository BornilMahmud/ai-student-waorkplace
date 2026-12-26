import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useRole } from '../App';
import SectionTabs from '../components/SectionTabs';
import Pagination, { paginate } from '../components/Pagination';
import { useToast } from '../components/Toast';
import { usePersistedState } from '../hooks/usePersistedState';
import { addSkill, getSkills, setSkillArchived } from '../data/repo';
import { downloadCsv } from '../utils/csv';
import {
  Button,
  EmptyState,
  Field,
  GapBadge,
  PageHeader,
  SurfaceCard,
  TableTd,
  TableTh,
  TableWrapper,
  getGapLevel,
  type GapLevel,
} from '../components/ui';
import type { Skill } from '../types';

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
  'min-h-[44px] rounded-[14px] bg-surface-container px-4 py-2 text-[14px] leading-5 text-on-surface placeholder:text-on-surface-variant focus:outline-none focus-visible:bg-surface-high';

export default function SkillsMap() {
  const { role } = useRole();
  const [skills, setSkills] = useState<Skill[]>(() => getSkills());
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const [query, setQuery] = usePersistedState<string>('zlt_filter_skills_q', searchParams.get('q') ?? '');
  const [gapFilter, setGapFilter] = usePersistedState<'All' | GapLevel>(
    'zlt_filter_skills_gap',
    searchParams.get('gap') === 'High' || searchParams.get('gap') === 'Medium' || searchParams.get('gap') === 'Low'
      ? (searchParams.get('gap') as GapLevel)
      : 'All'
  );
  const [showArchived, setShowArchived] = useState<boolean>(false);
  const [showAdd, setShowAdd] = useState<boolean>(false);
  const [newName, setNewName] = useState<string>('');
  const [newCategory, setNewCategory] = useState<string>('AI Systems');
  const [newDemand, setNewDemand] = useState<string>('80');
  const [newCoverage, setNewCoverage] = useState<string>('40');
  const [newGrowth, setNewGrowth] = useState<string>('30');
  const [newEmployers, setNewEmployers] = useState<string>('25');
  const [formError, setFormError] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [sortKey, setSortKey] = useState<SortKey>('priorityScore');
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [simCoverage, setSimCoverage] = useState<Record<string, number>>({});

  useEffect(() => {
    const sync = () => setSkills(getSkills());
    window.addEventListener('zlt-data-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('zlt-data-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const isAdmin = role === 'Admin';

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
      if (!showArchived && row.archived) return false;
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
  }, [skills, simCoverage, sortKey, sortAsc, query, gapFilter, showArchived]);

  const paged = useMemo(() => paginate(rows, page), [rows, page]);

  const handleAddSkill = (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    try {
      const created = addSkill({
        name: newName,
        category: newCategory,
        demand: Number(newDemand) || 0,
        coverage: Number(newCoverage) || 0,
        yoyGrowth: Number(newGrowth) || 0,
        employerCount: Number(newEmployers) || 0,
      });
      setNewName('');
      setShowAdd(false);
      setSkills(getSkills());
      showToast(`Added skill ${created.name}.`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to add skill.');
    }
  };

  const handleArchiveSkill = (id: string, name: string, archived: boolean) => {
    try {
      setSkillArchived(id, archived);
      setSkills(getSkills());
      showToast(archived ? `Archived ${name}.` : `Restored ${name}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.');
    }
  };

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
    'ios-press uppercase tracking-wide transition-colors hover:text-on-surface';

  return (
    <div className="space-y-5">
      <PageHeader
        title="Skills"
        action={
          <>
            <Button variant="secondary" onClick={() => setShowArchived((v) => !v)}>
              {showArchived ? 'Hide archived' : 'Show archived'}
            </Button>
            <Button variant="secondary" onClick={handleExportCsv}>
              Export CSV
            </Button>
            <Button variant="secondary" onClick={resetSim}>
              Reset Sliders
            </Button>
            {isAdmin && !showAdd ? (
              <Button variant="primary" onClick={() => setShowAdd(true)}>
                Add skill
              </Button>
            ) : null}
          </>
        }
      />

      <SectionTabs tabs={SKILLS_TABS} />

      {isAdmin && showAdd ? (
        <form onSubmit={handleAddSkill}>
          <SurfaceCard className="space-y-4">
            <h2 className="text-[18px] font-semibold text-on-surface">Add skill</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Name" htmlFor="sk-name">
                <input id="sk-name" required value={newName} onChange={(e) => setNewName(e.target.value)} className={`w-full ${CONTROL_CLASS}`} />
              </Field>
              <Field label="Category" htmlFor="sk-cat">
                <input id="sk-cat" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className={`w-full ${CONTROL_CLASS}`} />
              </Field>
              <Field label="Demand (0-100)" htmlFor="sk-dem">
                <input id="sk-dem" type="number" min={0} max={100} value={newDemand} onChange={(e) => setNewDemand(e.target.value)} className={`w-full ${CONTROL_CLASS}`} />
              </Field>
              <Field label="Coverage (0-100)" htmlFor="sk-cov">
                <input id="sk-cov" type="number" min={0} max={100} value={newCoverage} onChange={(e) => setNewCoverage(e.target.value)} className={`w-full ${CONTROL_CLASS}`} />
              </Field>
              <Field label="YoY Growth %" htmlFor="sk-yoy">
                <input id="sk-yoy" type="number" value={newGrowth} onChange={(e) => setNewGrowth(e.target.value)} className={`w-full ${CONTROL_CLASS}`} />
              </Field>
              <Field label="Employers" htmlFor="sk-emp">
                <input id="sk-emp" type="number" value={newEmployers} onChange={(e) => setNewEmployers(e.target.value)} className={`w-full ${CONTROL_CLASS}`} />
              </Field>
            </div>
            {formError ? (
              <div role="alert" className="rounded-[14px] bg-danger-container px-4 py-2 text-[13px] text-on-danger-container">
                {formError}
              </div>
            ) : null}
            <div className="flex gap-2">
              <Button type="submit" variant="primary">Save skill</Button>
              <Button variant="secondary" onClick={() => setShowAdd(false)}>Cancel</Button>
            </div>
          </SurfaceCard>
        </form>
      ) : null}

      <SurfaceCard className="flex flex-wrap items-center gap-3 p-4">
        <input
          type="search"
          aria-label="Search skills"
          placeholder="Search skills"
          value={query}
          onChange={(e) => updateQuery(e.target.value)}
          className={`${CONTROL_CLASS} min-w-[200px] flex-1`}
        />
        <div className="flex items-center gap-2.5">
          <label
            htmlFor="gap-filter"
            className="text-[14px] leading-5 font-medium text-on-surface-variant"
          >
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
      </SurfaceCard>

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
            {paged.slice.map((r, idx) => (
              <tr
                key={r.id}
                className={`${idx % 2 === 1 ? 'bg-surface/40' : ''} ${r.archived ? 'opacity-65' : ''} transition-colors hover:bg-surface-container`}
              >
                <TableTd nowrap>
                  <Link
                    to={`/skills/${r.id}`}
                    className="font-medium text-primary underline-offset-2 hover:underline"
                  >
                    {r.name}{r.archived ? ' (Archived)' : ''}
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
                    className="w-24 align-middle accent-primary"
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
                  <div className="inline-flex items-center gap-2">
                    <Link
                      to={`/requests?skill=${encodeURIComponent(r.id)}`}
                      className="ios-press inline-flex min-h-[40px] items-center justify-center rounded-[12px] bg-surface-container px-3 text-[13px] font-medium text-primary transition-colors hover:bg-surface-high"
                    >
                      Create request
                    </Link>
                    {isAdmin ? (
                      <Button
                        variant="secondary"
                        onClick={() => handleArchiveSkill(r.id, r.name, !r.archived)}
                      >
                        {r.archived ? 'Restore' : 'Archive'}
                      </Button>
                    ) : null}
                  </div>
                </TableTd>
              </tr>
            ))}
          </tbody>
        </TableWrapper>
      )}

      <Pagination
        page={paged.page}
        totalPages={paged.totalPages}
        start={paged.start}
        end={paged.end}
        total={paged.total}
        onPageChange={setPage}
      />
    </div>
  );
}
