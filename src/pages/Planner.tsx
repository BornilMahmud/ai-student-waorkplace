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
  'w-full rounded-[4px] border border-slate-200 bg-white px-2.5 py-1.5 text-[13px] leading-5 text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800';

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

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-[4px] border border-slate-200 bg-white p-4"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
      </form>

      {result && (
        <div className="space-y-6">
          <section className="space-y-3 rounded-[4px] border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge>{result.mode}</StatusBadge>
                {resultMeta ? (
                  <span className="text-xs text-slate-600">
                    {resultMeta.programName} / {resultMeta.targetSkill} / {resultMeta.weeklyHours}h per week
                  </span>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={handleSavePlan}>
                  Save plan
                </Button>
                <Button variant="secondary" onClick={handleExportCsv}>
                  Export CSV
                </Button>
              </div>
            </div>
            <p className="text-[13px] leading-5 text-slate-900">{result.overview}</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-[15px] leading-6 font-semibold text-slate-900">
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

          <section className="space-y-2">
            <h2 className="text-[15px] leading-6 font-semibold text-slate-900">Skills</h2>
            <div className="flex flex-wrap gap-2">
              {result.skillsToAdd.map((s) => (
                <StatusBadge key={s}>{s}</StatusBadge>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-[15px] leading-6 font-semibold text-slate-900">Trace</h2>
            <TraceTable trace={result.trace} />
          </section>
        </div>
      )}

      <section className="space-y-3">
        <h2 className="text-[15px] leading-6 font-semibold text-slate-900">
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
              {savedPlans.map((sp) => (
                <tr key={sp.id} className="hover:bg-slate-50">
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
                    <div className="inline-flex gap-1.5">
                      <Button
                        variant="secondary"
                        onClick={() => handleLoadSaved(sp)}
                        className="px-2.5 py-1 text-xs"
                      >
                        View
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => handleDeleteSaved(sp.id)}
                        className="px-2.5 py-1 text-xs"
                      >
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
