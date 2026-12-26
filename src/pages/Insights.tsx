import { useMemo, useState, type FormEvent } from 'react';
import SectionTabs from '../components/SectionTabs';
import { useToast } from '../components/Toast';
import TraceTable from '../components/TraceTable';
import {
  Button,
  Field,
  PageHeader,
  StatusBadge,
  TableTd,
  TableTh,
  TableWrapper,
} from '../components/ui';
import { getOutcomes, getPrograms, getRole, getSkills, logAudit } from '../data/repo';
import type { InsightsResponse } from '../types';

const AI_TABS = [
  { label: 'Planner', to: '/planner' },
  { label: 'Assistant', to: '/assistant' },
  { label: 'Insights', to: '/insights' },
];

const CONTROL_CLASS =
  'w-full rounded-[6px] border border-slate-200 bg-white px-3 py-2 text-[14px] leading-5 text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600';

export default function Insights() {
  const programs = useMemo(() => getPrograms(), []);
  const skills = useMemo(() => getSkills(), []);
  const outcomes = useMemo(() => getOutcomes(), []);
  const { showToast } = useToast();
  const [focus, setFocus] = useState<string>('Overall Workforce Alignment');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [result, setResult] = useState<InsightsResponse | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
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
      showToast(`Insights ready (${data.mode}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Insights"
        badge={result ? <StatusBadge>{result.mode}</StatusBadge> : undefined}
      />

      <SectionTabs tabs={AI_TABS} />

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-[6px] border border-slate-200 bg-white p-6 shadow-sm"
      >
        <Field label="Focus" htmlFor="insights-focus" error={error || undefined}>
          <select
            id="insights-focus"
            value={focus}
            onChange={(e) => setFocus(e.target.value)}
            className={CONTROL_CLASS}
          >
            <option value="Overall Workforce Alignment">Overall Workforce Alignment</option>
            <option value="High-Priority Skill Gaps">High-Priority Skill Gaps</option>
            <option value="Graduate Placement Velocity">Graduate Placement Velocity</option>
          </select>
        </Field>

        <div className="pt-2">
          <Button type="submit" variant="primary" disabled={loading}>
            {loading ? 'Running...' : 'Generate Insights'}
          </Button>
        </div>
      </form>

      {result && (
        <div className="space-y-8">
          <section className="rounded-[6px] border border-slate-200 bg-white p-6 text-[14px] leading-5 text-slate-900 shadow-sm">
            {result.summary}
          </section>

          <section className="space-y-4">
            <h2 className="text-[16px] leading-6 font-semibold text-slate-900">Findings</h2>
            <TableWrapper>
              <thead>
                <tr>
                  <TableTh>Area</TableTh>
                  <TableTh align="right">Metric</TableTh>
                  <TableTh>Detail</TableTh>
                </tr>
              </thead>
              <tbody>
                {result.findings.map((f, idx) => (
                  <tr key={`${f.area}-${idx}`} className="hover:bg-slate-50">
                    <TableTd nowrap>{f.area}</TableTd>
                    <TableTd align="right" mono nowrap>
                      {f.metric}
                    </TableTd>
                    <TableTd>{f.detail}</TableTd>
                  </tr>
                ))}
              </tbody>
            </TableWrapper>
          </section>

          <section className="space-y-4">
            <h2 className="text-[16px] leading-6 font-semibold text-slate-900">
              Recommendations
            </h2>
            <ul className="list-disc space-y-2 rounded-[6px] border border-slate-200 bg-white py-4 pl-8 pr-6 text-[14px] leading-5 text-slate-900 shadow-sm">
              {result.recommendations.map((rec, idx) => (
                <li key={idx}>{rec}</li>
              ))}
            </ul>
          </section>

          <section className="space-y-4">
            <h2 className="text-[16px] leading-6 font-semibold text-slate-900">Trace</h2>
            <TraceTable trace={result.trace} />
          </section>
        </div>
      )}
    </div>
  );
}
