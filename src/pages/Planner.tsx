import { useMemo, useState, type FormEvent } from 'react';
import SectionTabs from '../components/SectionTabs';
import TraceTable from '../components/TraceTable';
import { getPrograms, getRole, getSkills, logAudit } from '../data/repo';
import type { PlannerResponse } from '../types';

const AI_TABS = [
  { label: 'Planner', to: '/planner' },
  { label: 'Assistant', to: '/assistant' },
  { label: 'Insights', to: '/insights' },
];

export default function Planner() {
  const programs = useMemo(() => getPrograms(), []);
  const skills = useMemo(() => getSkills(), []);
  const [programId, setProgramId] = useState<string>(programs[0]?.id ?? '');
  const [targetRole, setTargetRole] = useState<string>('AI Systems Engineer');
  const [focusNotes, setFocusNotes] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [result, setResult] = useState<PlannerResponse | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const program = programs.find((p) => p.id === programId);
    try {
      const response = await fetch('/api/ai/planner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          programName: program?.name ?? programId,
          targetRole,
          focusNotes,
          skills: skills.map((s) => ({
            name: s.name,
            gap: s.gap,
            priorityScore: s.priorityScore,
          })),
        }),
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        throw new Error('Invalid JSON response.');
      }
      const data = (await response.json()) as PlannerResponse;
      setResult(data);
      const role = getRole();
      logAudit({
        actor: role,
        role,
        action: 'RUN_PLANNER',
        entityType: 'AI',
        entityId: program?.id ?? 'PLANNER',
        summary: `Generated roadmap (${data.mode})`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-black">Planner</h1>
        {result && (
          <span className="border border-neutral-900 bg-neutral-100 px-2 py-1 text-xs text-black">
            {result.mode}
          </span>
        )}
      </div>

      <SectionTabs tabs={AI_TABS} />

      <form
        onSubmit={handleSubmit}
        className="space-y-4 border border-neutral-300 bg-neutral-100 p-5"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-xs font-medium uppercase text-neutral-700">
            Program
            <select
              value={programId}
              onChange={(e) => setProgramId(e.target.value)}
              className="border border-neutral-400 bg-white px-3 py-2 text-sm font-normal normal-case text-black"
            >
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium uppercase text-neutral-700">
            Target Role
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              required
              className="border border-neutral-400 bg-white px-3 py-2 text-sm font-normal normal-case text-black"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1 text-xs font-medium uppercase text-neutral-700">
          Focus
          <textarea
            rows={2}
            value={focusNotes}
            onChange={(e) => setFocusNotes(e.target.value)}
            className="border border-neutral-400 bg-white px-3 py-2 text-sm font-normal normal-case text-black"
          />
        </label>

        <div>
          <button
            type="submit"
            disabled={loading}
            className="border border-black bg-black px-4 py-2 text-sm text-white hover:bg-neutral-800 disabled:bg-neutral-400"
          >
            {loading ? 'Running...' : 'Run Planner'}
          </button>
        </div>
      </form>

      {error && (
        <div className="border border-black bg-neutral-100 px-3 py-2 text-sm text-black">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-6">
          <div className="border border-neutral-300 bg-white p-4 text-sm text-black">
            {result.overview}
          </div>

          <section className="space-y-2">
            <h2 className="text-sm font-semibold uppercase text-neutral-700">12-Week Roadmap</h2>
            <div className="overflow-x-auto border border-neutral-300 bg-white">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-neutral-300 bg-neutral-100 text-xs uppercase text-neutral-700">
                  <tr>
                    <th className="border-r border-neutral-200 px-3 py-2">Phase</th>
                    <th className="border-r border-neutral-200 px-3 py-2">Focus</th>
                    <th className="border-r border-neutral-200 px-3 py-2">Deliverables</th>
                    <th className="px-3 py-2">Weeks</th>
                  </tr>
                </thead>
                <tbody>
                  {result.phases.map((p, idx) => (
                    <tr key={`${p.phase}-${idx}`} className="border-t border-neutral-200">
                      <td className="border-r border-neutral-200 px-3 py-2 font-medium text-black whitespace-nowrap">
                        {p.phase}
                      </td>
                      <td className="border-r border-neutral-200 px-3 py-2 text-neutral-900">
                        {p.focus}
                      </td>
                      <td className="border-r border-neutral-200 px-3 py-2 text-neutral-700">
                        {p.deliverables.join('; ')}
                      </td>
                      <td className="px-3 py-2 font-mono text-xs text-black">{p.weeks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-semibold uppercase text-neutral-700">Skills</h2>
            <div className="flex flex-wrap gap-2">
              {result.skillsToAdd.map((s) => (
                <span key={s} className="border border-neutral-400 bg-neutral-100 px-2.5 py-1 text-xs text-black">
                  {s}
                </span>
              ))}
            </div>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-semibold uppercase text-neutral-700">Trace</h2>
            <TraceTable trace={result.trace} />
          </section>
        </div>
      )}
    </div>
  );
}
