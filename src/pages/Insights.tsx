import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import SectionTabs from '../components/SectionTabs';
import { useToast } from '../components/Toast';
import TraceTable from '../components/TraceTable';
import {
  Button,
  Field,
  PageHeader,
  StatusBadge,
  SurfaceCard,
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
  'w-full min-h-[44px] rounded-[14px] bg-surface-container px-4 py-2.5 text-[14px] leading-5 text-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

export default function Insights() {
  const programs = useMemo(() => getPrograms(), []);
  const skills = useMemo(() => getSkills(), []);
  const outcomes = useMemo(() => getOutcomes(), []);
  const { showToast } = useToast();
  const [focus, setFocus] = useState<string>('Overall Workforce Alignment');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [result, setResult] = useState<InsightsResponse | null>(null);

  const topSkillId = useMemo(() => {
    const sorted = [...skills].sort((a, b) => b.priorityScore - a.priorityScore);
    return sorted[0]?.id ?? '';
  }, [skills]);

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

      <form onSubmit={handleSubmit}>
        <SurfaceCard className="space-y-4">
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

          <div className="pt-1">
            <Button type="submit" variant="primary" disabled={loading}>
              {loading ? 'Running...' : 'Generate Insights'}
            </Button>
          </div>
        </SurfaceCard>
      </form>

      {result && (
        <div className="space-y-6">
          <SurfaceCard className="space-y-2.5">
            <StatusBadge>{result.mode}</StatusBadge>
            <p className="text-[14px] leading-6 text-on-surface">{result.summary}</p>
          </SurfaceCard>

          <section className="space-y-3">
            <h2 className="text-[18px] leading-6 font-semibold tracking-tight text-on-surface">
              Findings
            </h2>
            <TableWrapper>
              <thead>
                <tr>
                  <TableTh>Area</TableTh>
                  <TableTh align="right">Metric</TableTh>
                  <TableTh>Detail</TableTh>
                  <TableTh>Source</TableTh>
                  <TableTh align="right">Action</TableTh>
                </tr>
              </thead>
              <tbody>
                {result.findings.map((f, idx) => {
                  const isSkillFinding = /skill|gap|priority/i.test(f.area);
                  const createHref =
                    isSkillFinding && topSkillId
                      ? `/requests?skill=${encodeURIComponent(topSkillId)}`
                      : '/requests';
                  return (
                    <tr
                      key={`${f.area}-${idx}`}
                      className={`transition-colors hover:bg-surface-container ${
                        idx % 2 === 1 ? 'bg-surface/40' : ''
                      }`}
                    >
                      <TableTd nowrap>{f.area}</TableTd>
                      <TableTd align="right" mono nowrap>
                        {f.metric}
                      </TableTd>
                      <TableTd>{f.detail}</TableTd>
                      <TableTd nowrap>
                        {f.link ? (
                          <Link
                            to={f.link}
                            className="text-[13px] font-medium text-primary hover:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                          >
                            {f.source ?? f.link}
                          </Link>
                        ) : (
                          <span className="text-[13px] text-on-surface-variant">
                            {f.source ?? '—'}
                          </span>
                        )}
                      </TableTd>
                      <TableTd align="right" nowrap>
                        <Link
                          to={createHref}
                          className="ios-press inline-flex min-h-[44px] items-center justify-center rounded-[14px] bg-surface-container px-4 py-2 text-[13px] font-medium text-on-surface transition-colors hover:bg-surface-high focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                          Create request
                        </Link>
                      </TableTd>
                    </tr>
                  );
                })}
              </tbody>
            </TableWrapper>
          </section>

          <section className="space-y-3">
            <h2 className="text-[18px] leading-6 font-semibold tracking-tight text-on-surface">
              Recommendations
            </h2>
            <SurfaceCard>
              <ul className="list-disc space-y-2 pl-5 text-[14px] leading-6 text-on-surface">
                {result.recommendations.map((rec, idx) => (
                  <li key={idx}>{rec}</li>
                ))}
              </ul>
            </SurfaceCard>
          </section>

          <section className="space-y-3">
            <h2 className="text-[18px] leading-6 font-semibold tracking-tight text-on-surface">
              Trace
            </h2>
            <TraceTable trace={result.trace} />
          </section>
        </div>
      )}
    </div>
  );
}
