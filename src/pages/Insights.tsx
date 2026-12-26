import { useMemo, useState } from 'react';
import SectionTabs from '../components/SectionTabs';
import TraceTable from '../components/TraceTable';
import { getOutcomes, getPrograms, getRole, getSkills, logAudit } from '../data/repo';
import type { InsightsResponse } from '../types';

const AI_TABS = [
  { label: 'Planner', to: '/planner' },
  { label: 'Assistant', to: '/assistant' },
  { label: 'Insights', to: '/insights' },
];

export default function Insights() {
  const programs = useMemo(() => getPrograms(), []);
  const skills = useMemo(() => getSkills(), []);
  const outcomes = useMemo(() => getOutcomes(), []);
  const [focus, setFocus] = useState<string>('Overall Workforce Alignment');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [result, setResult] = useState<InsightsResponse | null>(null);

  const handleRun = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/ai/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ focus, programs, skills, outcomes }),
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        throw new Error('Invalid JSON response.');
      }
      const data = (await response.json()) as InsightsResponse;
      setResult(data);
      const role = getRole();
      logAudit({
        actor: role,
        role,
        action: 'RUN_INSIGHTS',
        entityType: 'AI',
        entityId: 'INSIGHTS',
        summary: `Generated insights (${data.mode})`,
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
        <h1 className="text-2xl font-semibold text-black">Insights</h1>
        {result && (
          <span className="border border-neutral-900 bg-neutral-100 px-2 py-1 text-xs text-black">
            {result.mode}
          </span>
        )}
      </div>

      <SectionTabs tabs={AI_TABS} />

      <div className="flex flex-wrap items-end gap-4 border border-neutral-300 bg-neutral-100 p-5">
        <label className="flex min-w-[240px] flex-1 flex-col gap-1 text-xs font-medium uppercase text-neutral-700">
          Focus
          <select
            value={focus}
            onChange={(e) => setFocus(e.target.value)}
            className="border border-neutral-400 bg-white px-3 py-2 text-sm font-normal normal-case text-black"
          >
            <option value="Overall Workforce Alignment">Overall Workforce Alignment</option>
            <option value="High-Priority Skill Gaps">High-Priority Skill Gaps</option>
            <option value="Graduate Placement Velocity">Graduate Placement Velocity</option>
          </select>
        </label>
        <button
          type="button"
          disabled={loading}
          onClick={() => void handleRun()}
          className="border border-black bg-black px-4 py-2 text-sm text-white hover:bg-neutral-800 disabled:bg-neutral-400"
        >
          {loading ? 'Running...' : 'Generate Insights'}
        </button>
      </div>

      {error && (
        <div className="border border-black bg-neutral-100 px-3 py-2 text-sm text-black">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-6">
          <div className="border border-neutral-300 bg-white p-4 text-sm text-black">
            {result.summary}
          </div>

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
                      <td className="border-r border-neutral-200 px-3 py-2 font-medium text-black whitespace-nowrap">
                        {f.area}
                      </td>
                      <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-black whitespace-nowrap">
                        {f.metric}
                      </td>
                      <td className="px-3 py-2 text-neutral-900">{f.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-semibold uppercase text-neutral-700">Recommendations</h2>
            <ul className="list-disc border border-neutral-300 bg-white py-3 pl-8 pr-4 text-sm text-black space-y-1">
              {result.recommendations.map((rec, idx) => (
                <li key={idx}>{rec}</li>
              ))}
            </ul>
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
