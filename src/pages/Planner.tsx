import { useEffect, useMemo, useState, type FormEvent } from 'react';
import SectionTabs from '../components/SectionTabs';
import { useToast } from '../components/Toast';
import TraceTable from '../components/TraceTable';
import {
  Button,
  EmptyState,
  Field,
  PageHeader,
  StatusBadge,
  SurfaceCard,
  TableTd,
  TableTh,
  TableWrapper,
} from '../components/ui';
import {
  deleteSavedPlan,
  getPrograms,
  getRole,
  getSavedPlans,
  getSkills,
  logAudit,
  savePlan,
} from '../data/repo';
import type { PlannerResponse, SavedPlan } from '../types';
import { downloadCsv } from '../utils/csv';

const AI_TABS = [
  { label: 'Planner', to: '/planner' },
  { label: 'Assistant', to: '/assistant' },
  { label: 'Insights', to: '/insights' },
];

const CONTROL_CLASS =
  'w-full min-h-[44px] rounded-[14px] bg-surface-container px-4 py-2.5 text-[14px] leading-5 text-on-surface placeholder:text-on-surface-variant focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

export default function Planner() {
  const programs = useMemo(() => getPrograms(), []);
  const skills = useMemo(() => getSkills(), []);
  const { showToast } = useToast();

  const [programId, setProgramId] = useState<string>(programs[0]?.id ?? '');
  const [targetSkill, setTargetSkill] = useState<string>(skills[0]?.name ?? '');
  const [weeklyHours, setWeeklyHours] = useState<number>(6);
  const [targetRole, setTargetRole] = useState<string>('AI Systems Engineer');
  const [focusNotes, setFocusNotes] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [result, setResult] = useState<PlannerResponse | null>(null);
  const [resultMeta, setResultMeta] = useState<{
    programId: string;
    programName: string;
    targetSkill: string;
    weeklyHours: number;
  } | null>(null);
  const [savedPlans, setSavedPlans] = useState<SavedPlan[]>(() => getSavedPlans());

  const syncPlans = () => setSavedPlans(getSavedPlans());

  useEffect(() => {
    window.addEventListener('zlt-data-change', syncPlans);
    window.addEventListener('storage', syncPlans);
    return () => {
      window.removeEventListener('zlt-data-change', syncPlans);
      window.removeEventListener('storage', syncPlans);
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const clampedHours = Math.max(1, Math.min(40, Math.round(Number(weeklyHours) || 6)));
    setWeeklyHours(clampedHours);
    setLoading(true);
    setError('');
    const program = programs.find((p) => p.id === programId);
    const programName = program?.name ?? programId;

    try {
      const response = await fetch('/api/ai/planner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          programName,
          targetSkill,
          weeklyHours: clampedHours,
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
      setResultMeta({
        programId: program?.id ?? programId,
        programName,
        targetSkill,
        weeklyHours: clampedHours,
      });
      const role = getRole();
      logAudit({
        actor: role,
        role,
        action: 'RUN_PLANNER',
        entityType: 'AI',
        entityId: program?.id ?? 'PLANNER',
        summary: `Generated roadmap for ${programName} (${targetSkill}, ${clampedHours}h/wk, ${data.mode})`,
      });
      showToast(`Plan generated (${data.mode}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSavePlan = () => {
    if (!result || !resultMeta) return;
    const saved = savePlan({
      programId: resultMeta.programId,
      programName: resultMeta.programName,
      targetSkill: resultMeta.targetSkill,
      weeklyHours: resultMeta.weeklyHours,
      mode: result.mode,
      plan: result,
    });
    syncPlans();
    showToast(`Saved plan ${saved.id}.`);
  };

  const handleExportCsv = () => {
    if (!result) return;
    downloadCsv(
      `study-plan-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Phase', 'Focus', 'Deliverables', 'Weeks'],
      result.phases.map((p) => [p.phase, p.focus, p.deliverables.join('; '), p.weeks])
    );
    showToast('Plan CSV exported.');
  };

  const handleLoadSaved = (saved: SavedPlan) => {
    setResult(saved.plan);
    setResultMeta({
      programId: saved.programId,
      programName: saved.programName,
      targetSkill: saved.targetSkill,
      weeklyHours: saved.weeklyHours,
    });
    setProgramId(saved.programId);
    setTargetSkill(saved.targetSkill);
    setWeeklyHours(saved.weeklyHours);
    showToast(`Loaded plan ${saved.id}.`);
  };

  const handleDeleteSaved = (id: string) => {
    deleteSavedPlan(id);
    syncPlans();
    showToast(`Deleted plan ${id}.`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Planner"
        badge={result ? <StatusBadge>{result.mode}</StatusBadge> : undefined}
      />

      <SectionTabs tabs={AI_TABS} />

      <form onSubmit={handleSubmit}>
        <SurfaceCard className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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

            <Field label="Target Skill" htmlFor="planner-skill">
              <select
                id="planner-skill"
                value={targetSkill}
                onChange={(e) => setTargetSkill(e.target.value)}
                className={CONTROL_CLASS}
              >
                {skills.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Weekly Hours" htmlFor="planner-hours">
              <input
                id="planner-hours"
                type="number"
                min={1}
                max={40}
                value={weeklyHours}
                onChange={(e) => setWeeklyHours(Number(e.target.value))}
                required
                className={CONTROL_CLASS}
              />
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
          </div>

          <Field label="Focus" htmlFor="planner-focus" error={error || undefined}>
            <textarea
              id="planner-focus"
              rows={2}
              value={focusNotes}
              onChange={(e) => setFocusNotes(e.target.value)}
              className={CONTROL_CLASS}
            />
          </Field>

          <div className="pt-1">
            <Button type="submit" variant="primary" disabled={loading}>
              {loading ? 'Running...' : 'Run plan'}
            </Button>
          </div>
        </SurfaceCard>
      </form>

      {result && (
        <div className="space-y-6">
          <SurfaceCard className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge>{result.mode}</StatusBadge>
                {resultMeta ? (
                  <span className="text-[13px] text-on-surface-variant">
                    {resultMeta.programName} / {resultMeta.targetSkill} / {resultMeta.weeklyHours}h per week
                  </span>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Button variant="secondary" onClick={handleSavePlan}>
                  Save plan
                </Button>
                <Button variant="secondary" onClick={handleExportCsv}>
                  Export CSV
                </Button>
              </div>
            </div>
            <p className="text-[14px] leading-6 text-on-surface">{result.overview}</p>
          </SurfaceCard>

          <section className="space-y-3">
            <h2 className="text-[18px] leading-6 font-semibold tracking-tight text-on-surface">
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
                  <tr
                    key={`${p.phase}-${idx}`}
                    className={`transition-colors hover:bg-surface-container ${
                      idx % 2 === 1 ? 'bg-surface/40' : ''
                    }`}
                  >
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

          <section className="space-y-3">
            <h2 className="text-[18px] leading-6 font-semibold tracking-tight text-on-surface">
              Skills
            </h2>
            <SurfaceCard className="p-4">
              <div className="flex flex-wrap gap-2">
                {result.skillsToAdd.map((s) => (
                  <span
                    key={s}
                    className="rounded-[10px] bg-surface-container px-3 py-1.5 text-[13px] font-medium text-on-surface"
                  >
                    {s}
                  </span>
                ))}
              </div>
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

      <section className="space-y-3">
        <h2 className="text-[18px] leading-6 font-semibold tracking-tight text-on-surface">
          Saved plans ({savedPlans.length})
        </h2>
        {savedPlans.length === 0 ? (
          <EmptyState message="No saved plans." />
        ) : (
          <TableWrapper>
            <thead>
              <tr>
                <TableTh>Created</TableTh>
                <TableTh>Program</TableTh>
                <TableTh>Target Skill</TableTh>
                <TableTh align="right">Hours/Wk</TableTh>
                <TableTh>Mode</TableTh>
                <TableTh align="right">Actions</TableTh>
              </tr>
            </thead>
            <tbody>
              {savedPlans.map((sp, idx) => (
                <tr
                  key={sp.id}
                  className={`transition-colors hover:bg-surface-container ${
                    idx % 2 === 1 ? 'bg-surface/40' : ''
                  }`}
                >
                  <TableTd mono nowrap>
                    {sp.createdAt.replace('T', ' ').slice(0, 16)}
                  </TableTd>
                  <TableTd nowrap>{sp.programName}</TableTd>
                  <TableTd nowrap>{sp.targetSkill}</TableTd>
                  <TableTd align="right" mono nowrap>
                    {sp.weeklyHours}
                  </TableTd>
                  <TableTd nowrap>
                    <StatusBadge>{sp.mode}</StatusBadge>
                  </TableTd>
                  <TableTd align="right" nowrap>
                    <div className="inline-flex gap-2">
                      <Button variant="secondary" onClick={() => handleLoadSaved(sp)}>
                        View
                      </Button>
                      <Button variant="danger" onClick={() => handleDeleteSaved(sp.id)}>
                        Delete
                      </Button>
                    </div>
                  </TableTd>
                </tr>
              ))}
            </tbody>
          </TableWrapper>
        )}
      </section>
    </div>
  );
}
