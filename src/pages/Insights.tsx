import { useMemo, useState } from 'react';
import { getOutcomes, getPrograms, getRole, getSkills, logAudit } from '../data/repo';
import type { InsightsResponse } from '../types';

const FOCUS_OPTIONS = [
  'Overall Workforce Alignment',
  'Top Skill Gap Priorities',
  'Graduate Placement Velocity',
  'Employer Skill Match Rates',
];

export default function Insights() {
  const programs = useMemo(() => getPrograms(), []);
  const skills = useMemo(() => getSkills(), []);
  const outcomes = useMemo(() => getOutcomes(), []);

  const [focus, setFocus] = useState<string>(FOCUS_OPTIONS[0]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [result, setResult] = useState<InsightsResponse | null>(null);

  const handleGenerate = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/ai/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          focus,
          programs: programs.map((p) => ({
            name: p.name,
            enrolled: p.enrolled,
            avgPlacementRate: p.avgPlacementRate,
          })),
          skills: skills.map((s) => ({
            name: s.name,
            gap: s.gap,
            priorityScore: s.priorityScore,
            demand: s.demand,
            coverage: s.coverage,
          })),
          outcomes: outcomes.map((o) => ({
            status: o.status,
            monthsToHire: o.monthsToHire,
            skillMatchPct: o.skillMatchPct,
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
      let data: InsightsResponse;
      try {
        data = (await response.json()) as InsightsResponse;
      } catch {
        throw new Error('Invalid JSON response from server.');
      }
      setResult(data);
      const role = getRole();
      logAudit({
        actor: role,
        role,
        action: 'RUN_INSIGHTS',
        entityType: 'AI',
        entityId: 'INSIGHTS',
        summary: `Generated workforce insights for "${focus}" (${data.mode}).`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Insights request failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-300 pb-3">
        <h1 className="text-xl font-semibold text-black">Workforce Insights</h1>
        {result && (
          <span className="border border-neutral-900 bg-neutral-100 px-2 py-1 text-xs font-medium text-black">
            Mode: {result.mode}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-end gap-4 border border-neutral-300 bg-neutral-100 p-4">
        <label className="flex flex-col gap-1 text-xs font-medium uppercase text-neutral-700">
          Focus Area
          <select
            value={focus}
            onChange={(e) => setFocus(e.target.value)}
            className="border border-neutral-400 bg-white px-2.5 py-2 text-sm font-normal normal-case text-black"
          >
            {FOCUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={() => void handleGenerate()}
          disabled={loading}
          className="border border-neutral-900 bg-black px-4 py-2 text-sm text-white hover:bg-neutral-800 disabled:bg-neutral-400"
        >
          {loading ? '[Running...]' : '[Generate Insights]'}
        </button>
      </div>

      {error && (
        <div className="border border-black bg-neutral-100 px-3 py-2 text-sm text-black">
          Error: {error}
        </div>
      )}

      {result && (
        <div className="space-y-6">
          <section className="border border-neutral-300 bg-white p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold uppercase text-neutral-700">Summary</h2>
              <span className="border border-neutral-400 bg-neutral-100 px-2 py-0.5 text-xs text-black">
                {result.mode}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-black">{result.summary}</p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-semibold uppercase text-neutral-700">Findings</h2>
            <div className="overflow-x-auto border border-neutral-300 bg-white">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-neutral-300 bg-neutral-100 text-xs uppercase text-neutral-700">
                  <tr>
                    <th className="border-r border-neutral-200 px-3 py-2">Area</th>
                    <th className="border-r border-neutral-200 px-3 py-2">Metric</th>
                    <th className="px-3 py-2">Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {result.findings.map((f, idx) => (
                    <tr key={`${f.area}-${idx}`} className="border-t border-neutral-200">
                      <td className="border-r border-neutral-200 px-3 py-2 font-medium text-black">
                        {f.area}
                      </td>
                      <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-black whitespace-nowrap">
                        {f.metric}
                      </td>
                      <td className="px-3 py-2 text-neutral-700">{f.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="border border-neutral-300 bg-white p-4">
            <h2 className="mb-2 text-sm font-semibold uppercase text-neutral-700">
              Recommendations
            </h2>
            <ul className="list-disc space-y-1 pl-5 text-sm text-black">
              {result.recommendations.map((rec, idx) => (
                <li key={idx}>{rec}</li>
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
