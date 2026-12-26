import { useMemo, useState } from 'react';
import { getOutcomes, getPrograms } from '../data/repo';
import type { GraduateOutcome } from '../types';

const STATUS_OPTIONS: Array<'All' | GraduateOutcome['status']> = [
  'All',
  'Placed',
  'In Process',
  'Continuing',
];

export default function Outcomes() {
  const outcomes = useMemo(() => getOutcomes(), []);
  const programs = useMemo(() => getPrograms(), []);

  const [programFilter, setProgramFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | GraduateOutcome['status']>('All');
  const [cohortFilter, setCohortFilter] = useState<string>('All');

  const cohorts = useMemo(() => {
    const unique = Array.from(new Set(outcomes.map((o) => o.cohort))).sort();
    return ['All', ...unique];
  }, [outcomes]);

  const filtered = useMemo(() => {
    return outcomes.filter((o) => {
      if (programFilter !== 'All' && o.programId !== programFilter) return false;
      if (statusFilter !== 'All' && o.status !== statusFilter) return false;
      if (cohortFilter !== 'All' && o.cohort !== cohortFilter) return false;
      return true;
    });
  }, [outcomes, programFilter, statusFilter, cohortFilter]);

  const stats = useMemo(() => {
    const total = filtered.length;
    if (total === 0) {
      return { total: 0, placed: 0, placementRate: 0, avgMonths: 'N/A', avgMatch: 0 };
    }
    const placedRows = filtered.filter((o) => o.status === 'Placed');
    const placementRate = Math.round((placedRows.length / total) * 100);
    const hireMonths = placedRows
      .map((o) => o.monthsToHire)
      .filter((m): m is number => typeof m === 'number');
    const avgMonths =
      hireMonths.length > 0
        ? (hireMonths.reduce((acc, v) => acc + v, 0) / hireMonths.length).toFixed(1)
        : 'N/A';
    const avgMatch = Math.round(
      filtered.reduce((acc, o) => acc + o.skillMatchPct, 0) / total
    );
    return {
      total,
      placed: placedRows.length,
      placementRate,
      avgMonths,
      avgMatch,
    };
  }, [filtered]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-300 pb-3">
        <h1 className="text-xl font-semibold text-black">Graduate Outcomes</h1>
        <span className="border border-neutral-300 bg-neutral-100 px-2 py-1 text-xs text-neutral-700">
          Records: {filtered.length} / {outcomes.length}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="border border-neutral-300 bg-white p-3">
          <div className="text-xs uppercase text-neutral-500">Total Outcomes</div>
          <div className="mt-1 text-2xl font-semibold text-black">{stats.total}</div>
        </div>
        <div className="border border-neutral-300 bg-white p-3">
          <div className="text-xs uppercase text-neutral-500">Placement Rate</div>
          <div className="mt-1 text-2xl font-semibold text-black">{stats.placementRate}%</div>
        </div>
        <div className="border border-neutral-300 bg-white p-3">
          <div className="text-xs uppercase text-neutral-500">Avg Months To Hire</div>
          <div className="mt-1 text-2xl font-semibold text-black">{stats.avgMonths}</div>
        </div>
        <div className="border border-neutral-300 bg-white p-3">
          <div className="text-xs uppercase text-neutral-500">Avg Skill Match</div>
          <div className="mt-1 text-2xl font-semibold text-black">{stats.avgMatch}%</div>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-4 border border-neutral-300 bg-neutral-100 p-3">
        <label className="flex flex-col gap-1 text-xs text-neutral-700">
          Cohort
          <select
            value={cohortFilter}
            onChange={(e) => setCohortFilter(e.target.value)}
            className="border border-neutral-400 bg-white px-2 py-1.5 text-sm text-black"
          >
            {cohorts.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs text-neutral-700">
          Program
          <select
            value={programFilter}
            onChange={(e) => setProgramFilter(e.target.value)}
            className="border border-neutral-400 bg-white px-2 py-1.5 text-sm text-black"
          >
            <option value="All">All</option>
            {programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} - {p.name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs text-neutral-700">
          Status
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'All' | GraduateOutcome['status'])
            }
            className="border border-neutral-400 bg-white px-2 py-1.5 text-sm text-black"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={() => {
            setCohortFilter('All');
            setProgramFilter('All');
            setStatusFilter('All');
          }}
          className="border border-neutral-900 bg-white px-3 py-1.5 text-xs text-black hover:bg-neutral-200"
        >
          [Reset Filters]
        </button>
      </div>

      <div className="overflow-x-auto border border-neutral-300 bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-neutral-300 bg-neutral-100 text-xs uppercase text-neutral-700">
            <tr>
              <th className="border-r border-neutral-200 px-3 py-2">Cohort</th>
              <th className="border-r border-neutral-200 px-3 py-2">Program</th>
              <th className="border-r border-neutral-200 px-3 py-2">Employer</th>
              <th className="border-r border-neutral-200 px-3 py-2">Role</th>
              <th className="border-r border-neutral-200 px-3 py-2">Status</th>
              <th className="border-r border-neutral-200 px-3 py-2">Months to Hire</th>
              <th className="px-3 py-2">Skill Match %</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-neutral-500">
                  No outcomes match current filters.
                </td>
              </tr>
            ) : (
              filtered.map((o) => (
                <tr key={o.id} className="border-t border-neutral-200">
                  <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-neutral-700">
                    {o.cohort}
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2 text-black">
                    {o.programName}
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2 text-neutral-900">
                    {o.employer}
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2 text-neutral-700">
                    {o.role}
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2">
                    <span className="border border-neutral-400 bg-neutral-100 px-2 py-0.5 text-xs text-black">
                      {o.status}
                    </span>
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2 text-neutral-900">
                    {o.monthsToHire !== null ? o.monthsToHire : '—'}
                  </td>
                  <td className="px-3 py-2 text-neutral-900">{o.skillMatchPct}%</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
