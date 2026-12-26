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
import { getPrograms, getRole, getSkills, logAudit } from '../data/repo';
import type { PlannerResponse } from '../types';

const AI_TABS = [
  { label: 'Planner', to: '/planner' },
  { label: 'Assistant', to: '/assistant' },
  { label: 'Insights', to: '/insights' },
];

const CONTROL_CLASS =
  'w-full rounded-[6px] border border-slate-200 bg-white px-3 py-2 text-[14px] leading-5 text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600';

export default function Planner() {
  const programs = useMemo(() => getPrograms(), []);
  const skills = useMemo(() => getSkills(), []);
  const { showToast } = useToast();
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
      showToast(`Planner complete (${data.mode}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Planner"
        badge={result ? <StatusBadge>{result.mode}</StatusBadge> : undefined}
      />

      <SectionTabs tabs={AI_TABS} />

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-[6px] border border-slate-200 bg-white p-6 shadow-sm"
      >
        <Field label="Program" htmlFor="planner-program">
          <select
            id="planner-program"
            value={programId}
            onChange={(e) => setProgramId(e.target.value)}
            className={CONTROL_CLASS}
          >
            {programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Target Role" htmlFor="planner-role">
          <input
            id="planner-role"
            type="text"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            required
            className={CONTROL_CLASS}
          />
        </Field>

        <Field label="Focus" htmlFor="planner-focus" error={error || undefined}>
          <textarea
            id="planner-focus"
            rows={2}
            value={focusNotes}
            onChange={(e) => setFocusNotes(e.target.value)}
            className={CONTROL_CLASS}
          />
        </Field>

        <div className="pt-2">
          <Button type="submit" variant="primary" disabled={loading}>
            {loading ? 'Running...' : 'Run Planner'}
          </Button>
        </div>
      </form>

      {result && (
        <div className="space-y-8">
          <section className="rounded-[6px] border border-slate-200 bg-white p-6 text-[14px] leading-5 text-slate-900 shadow-sm">
            {result.overview}
          </section>

          <section className="space-y-4">
            <h2 className="text-[16px] leading-6 font-semibold text-slate-900">
              12-Week Roadmap
            </h2>
            <TableWrapper>
              <thead>
                <tr>
                  <TableTh>Phase</TableTh>
                  <TableTh>Focus</TableTh>
                  <TableTh>Deliverables</TableTh>
                  <TableTh align="right">Weeks</TableTh>
                </tr>
              </thead>
              <tbody>
                {result.phases.map((p, idx) => (
                  <tr key={`${p.phase}-${idx}`} className="hover:bg-slate-50">
                    <TableTd nowrap>{p.phase}</TableTd>
                    <TableTd>{p.focus}</TableTd>
                    <TableTd>{p.deliverables.join('; ')}</TableTd>
                    <TableTd align="right" mono nowrap>
                      {p.weeks}
                    </TableTd>
                  </tr>
                ))}
              </tbody>
            </TableWrapper>
          </section>

          <section className="space-y-4">
            <h2 className="text-[16px] leading-6 font-semibold text-slate-900">Skills</h2>
            <div className="flex flex-wrap gap-2">
              {result.skillsToAdd.map((s) => (
                <StatusBadge key={s}>{s}</StatusBadge>
              ))}
            </div>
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
