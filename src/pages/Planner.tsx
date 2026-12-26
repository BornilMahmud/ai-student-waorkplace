import { useMemo, useState, type FormEvent } from 'react';
import { getPrograms, getRole, getSkills, logAudit } from '../data/repo';
import type { PlannerResponse } from '../types';

export default function Planner() {
  const programs = useMemo(() => getPrograms(), []);
  const skills = useMemo(() => getSkills(), []);

  const [programId, setProgramId] = useState<string>(programs[0]?.id ?? '');
  const [targetRole, setTargetRole] = useState<string>('AI Systems Engineer');
  const [focusNotes, setFocusNotes] = useState<string>(
    'Prioritize highest employer gap skills and production evaluation labs.'
  );
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [result, setResult] = useState<PlannerResponse | null>(null);

  const selectedProgram = programs.find((p) => p.id === programId);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/ai/planner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          programName: selectedProgram?.name ?? 'Applied AI Engineering',
          targetRole: targetRole.trim(),
          focusNotes: focusNotes.trim(),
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
        throw new Error('Invalid JSON response from server.');
      }
      let data: PlannerResponse;
      try {
        data = (await response.json()) as PlannerResponse;
      } catch {
        throw new Error('Invalid JSON response from server.');
      }
      setResult(data);
      const role = getRole();
      logAudit({
        actor: role,
        role,
        action: 'RUN_PLANNER',
        entityType: 'AI',
        entityId: programId || 'PLANNER',
        summary: `Generated curriculum plan for ${selectedProgram?.name ?? 'program'} (${data.mode}).`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Planner request failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-300 pb-3">
        <h1 className="text-xl font-semibold text-black">Curriculum Planner</h1>
        {result && (
          <span className="border border-neutral-900 bg-neutral-100 px-2 py-1 text-xs font-medium text-black">
            Mode: {result.mode}
          </span>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 border border-neutral-300 bg-neutral-100 p-4"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-xs font-medium uppercase text-neutral-700">
            Program
            <select
              value={programId}
              onChange={(e) => setProgramId(e.target.value)}
              className="border border-neutral-400 bg-white px-2.5 py-2 text-sm font-normal normal-case text-black"
            >
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} - {p.name}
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
              placeholder="e.g. AI Systems Engineer"
              className="border border-neutral-400 bg-white px-2.5 py-2 text-sm font-normal normal-case text-black"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1 text-xs font-medium uppercase text-neutral-700">
          Focus Notes
          <textarea
            rows={2}
            value={focusNotes}
            onChange={(e) => setFocusNotes(e.target.value)}
            placeholder="Specific constraints or priorities"
            className="border border-neutral-400 bg-white px-2.5 py-2 text-sm font-normal normal-case text-black"
          />
        </label>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={loading}
            className="border border-neutral-900 bg-black px-4 py-2 text-sm text-white hover:bg-neutral-800 disabled:bg-neutral-400"
          >
            {loading ? '[Running...]' : '[Run Planner]'}
          </button>
        </div>
      </form>

      {error && (
        <div className="border border-black bg-neutral-100 px-3 py-2 text-sm text-black">
          Error: {error}
        </div>
      )}

      {result && (
        <div className="space-y-6">
          <section className="border border-neutral-300 bg-white p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold uppercase text-neutral-700">Overview</h2>
              <span className="border border-neutral-400 bg-neutral-100 px-2 py-0.5 text-xs text-black">
                {result.mode}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-black">{result.overview}</p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-semibold uppercase text-neutral-700">
              Implementation Phases
            </h2>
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
                      <td className="border-r border-neutral-200 px-3 py-2 font-medium text-black">
                        {p.phase}
                      </td>
                      <td className="border-r border-neutral-200 px-3 py-2 text-neutral-700">
                        {p.focus}
                      </td>
                      <td className="border-r border-neutral-200 px-3 py-2 text-neutral-900">
                        <ul className="list-disc space-y-0.5 pl-4">
                          {p.deliverables.map((d, dIdx) => (
                            <li key={dIdx}>{d}</li>
                          ))}
                        </ul>
                      </td>
                      <td className="px-3 py-2 font-mono text-xs text-black">{p.weeks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="border border-neutral-300 bg-white p-4">
            <h2 className="mb-2 text-sm font-semibold uppercase text-neutral-700">
              Skills To Add
            </h2>
            <ul className="flex flex-wrap gap-2">
              {result.skillsToAdd.map((skill) => (
                <li
                  key={skill}
                  className="border border-neutral-400 bg-neutral-100 px-2.5 py-1 text-xs text-black"
                >
                  {skill}
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-semibold uppercase text-neutral-700">
              Execution Trace
            </h2>
            <div className="overflow-x-auto border border-neutral-300 bg-white">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-neutral-300 bg-neutral-100 text-xs uppercase text-neutral-700">
                  <tr>
                    <th className="border-r border-neutral-200 px-3 py-2">Step</th>
                    <th className="border-r border-neutral-200 px-3 py-2">Detail</th>
                    <th className="px-3 py-2">Duration (ms)</th>
                  </tr>
                </thead>
                <tbody>
                  {result.trace.map((t, idx) => (
                    <tr key={`${t.step}-${idx}`} className="border-t border-neutral-200">
                      <td className="border-r border-neutral-200 px-3 py-2 font-medium text-black whitespace-nowrap">
                        {t.step}
                      </td>
                      <td className="border-r border-neutral-200 px-3 py-2 text-neutral-700">
                        {t.detail}
                      </td>
                      <td className="px-3 py-2 font-mono text-xs text-black">{t.durationMs}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
