import { useEffect, useMemo, useState, type FormEvent } from 'react';
import SectionTabs from '../components/SectionTabs';
import { useToast } from '../components/Toast';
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
  addOutcome,
  getOutcomes,
  getPrograms,
  getRole,
  updateOutcome,
} from '../data/repo';
import type { GraduateOutcome, Role } from '../types';
import { downloadCsv } from '../utils/csv';

const ADMIN_TABS = [
  { label: 'Overrides', to: '/admin' },
  { label: 'Outcomes', to: '/outcomes' },
  { label: 'Audit', to: '/audit' },
];

const CONTROL_CLASS =
  'w-full rounded-[4px] border border-slate-200 bg-white px-2.5 py-1.5 text-[13px] leading-5 text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800';

const STATUS_CHOICES: GraduateOutcome['status'][] = ['Placed', 'In Process', 'Continuing'];

interface OutcomeFormState {
  cohort: string;
  programId: string;
  employer: string;
  role: string;
  status: GraduateOutcome['status'];
  monthsToHire: string;
  skillMatchPct: string;
}

export default function Outcomes() {
  const { showToast } = useToast();
  const programs = useMemo(() => getPrograms(), []);
  const [role, setRole] = useState<Role>(() => getRole());
  const [outcomes, setOutcomes] = useState<GraduateOutcome[]>(() => getOutcomes());
  const [programFilter, setProgramFilter] = useState<string>('All');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string>('');
  const [showForm, setShowForm] = useState<boolean>(false);

  const emptyForm = (): OutcomeFormState => ({
    cohort: '2026-Q2',
    programId: programs[0]?.id ?? '',
    employer: '',
    role: '',
    status: 'Placed',
    monthsToHire: '2.5',
    skillMatchPct: '82',
  });

  const [form, setForm] = useState<OutcomeFormState>(emptyForm);

  const sync = () => {
    setRole(getRole());
    setOutcomes(getOutcomes());
  };

  useEffect(() => {
    window.addEventListener('zlt-role-change', sync);
    window.addEventListener('zlt-data-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('zlt-role-change', sync);
      window.removeEventListener('zlt-data-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const isAdmin = role === 'Admin';

  const filtered = useMemo(() => {
    if (programFilter === 'All') return outcomes;
    return outcomes.filter((o) => o.programId === programFilter);
  }, [outcomes, programFilter]);

  const handleExportCsv = () => {
    downloadCsv(
      `outcomes-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Cohort', 'Program', 'Placement', 'Employer', 'Role', 'Months to Hire', 'Skill Match %'],
      filtered.map((o) => [
        o.cohort,
        o.programName,
        o.status,
        o.employer,
        o.role,
        o.monthsToHire,
        o.skillMatchPct,
      ])
    );
    showToast('Outcomes CSV exported.');
  };

  const startAdd = () => {
    setEditingId(null);
    setForm(emptyForm());
    setFormError('');
    setShowForm(true);
  };

  const startEdit = (outcome: GraduateOutcome) => {
    setEditingId(outcome.id);
    setForm({
      cohort: outcome.cohort,
      programId: outcome.programId,
      employer: outcome.employer,
      role: outcome.role,
      status: outcome.status,
      monthsToHire: outcome.monthsToHire !== null ? String(outcome.monthsToHire) : '',
      skillMatchPct: String(outcome.skillMatchPct),
    });
    setFormError('');
    setShowForm(true);
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingId(null);
    setFormError('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const program = programs.find((p) => p.id === form.programId);
    const cohort = form.cohort.trim();
    const employer = form.employer.trim();
    const targetRole = form.role.trim();
    const skillMatchPct = Number(form.skillMatchPct);
    const monthsRaw = form.monthsToHire.trim();
    const monthsToHire = monthsRaw === '' ? null : Number(monthsRaw);

    if (!cohort || !employer || !targetRole || !program) {
      setFormError('Cohort, program, employer, and role are required.');
      return;
    }
    if (!Number.isFinite(skillMatchPct) || skillMatchPct < 0 || skillMatchPct > 100) {
      setFormError('Skill match must be between 0 and 100.');
      return;
    }
    if (monthsToHire !== null && (!Number.isFinite(monthsToHire) || monthsToHire < 0)) {
      setFormError('Months to hire must be 0 or greater.');
      return;
    }

    try {
      const payload: Omit<GraduateOutcome, 'id'> = {
        cohort,
        programId: program.id,
        programName: program.name,
        employer,
        role: targetRole,
        status: form.status,
        monthsToHire,
        skillMatchPct: Math.round(skillMatchPct),
      };
      if (editingId) {
        updateOutcome(editingId, payload);
        showToast(`Outcome ${editingId} updated.`);
      } else {
        const created = addOutcome(payload);
        showToast(`Outcome ${created.id} added.`);
      }
      cancelForm();
      sync();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Outcomes"
        action={
          <>
            <Button variant="secondary" onClick={handleExportCsv}>
              Export CSV
            </Button>
            {isAdmin && !showForm ? (
              <Button variant="primary" onClick={startAdd}>
                Add Outcome
              </Button>
            ) : null}
          </>
        }
      />

      <SectionTabs tabs={ADMIN_TABS} />

      <div className="flex flex-wrap items-end gap-3 rounded-[4px] border border-slate-200 bg-white p-3">
        <div className="w-64">
          <Field label="Program" htmlFor="outcomes-program-filter">
            <select
              id="outcomes-program-filter"
              value={programFilter}
              onChange={(e) => setProgramFilter(e.target.value)}
              className={CONTROL_CLASS}
            >
              <option value="All">All Programs</option>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
        {programFilter !== 'All' ? (
          <Button variant="secondary" onClick={() => setProgramFilter('All')}>
            Clear
          </Button>
        ) : null}
      </div>

      {isAdmin && showForm ? (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-[4px] border border-slate-200 bg-white p-4"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <h2 className="text-[14px] font-semibold text-slate-900">
              {editingId ? `Edit Outcome (${editingId})` : 'Add Outcome'}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Cohort" htmlFor="out-cohort">
              <input
                id="out-cohort"
                type="text"
                required
                value={form.cohort}
                onChange={(e) => setForm((p) => ({ ...p, cohort: e.target.value }))}
                className={CONTROL_CLASS}
              />
            </Field>

            <Field label="Program" htmlFor="out-program">
              <select
                id="out-program"
                value={form.programId}
                onChange={(e) => setForm((p) => ({ ...p, programId: e.target.value }))}
                className={CONTROL_CLASS}
              >
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Placement" htmlFor="out-status">
              <select
                id="out-status"
                value={form.status}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    status: e.target.value as GraduateOutcome['status'],
                  }))
                }
                className={CONTROL_CLASS}
              >
                {STATUS_CHOICES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Employer" htmlFor="out-employer">
              <input
                id="out-employer"
                type="text"
                required
                value={form.employer}
                onChange={(e) => setForm((p) => ({ ...p, employer: e.target.value }))}
                className={CONTROL_CLASS}
              />
            </Field>

            <Field label="Role" htmlFor="out-role">
              <input
                id="out-role"
                type="text"
                required
                value={form.role}
                onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
                className={CONTROL_CLASS}
              />
            </Field>

            <Field label="Months to Hire" htmlFor="out-months">
              <input
                id="out-months"
                type="number"
                step="0.1"
                min="0"
                value={form.monthsToHire}
                onChange={(e) => setForm((p) => ({ ...p, monthsToHire: e.target.value }))}
                className={CONTROL_CLASS}
              />
            </Field>

            <Field label="Skill Match %" htmlFor="out-match">
              <input
                id="out-match"
                type="number"
                min="0"
                max="100"
                required
                value={form.skillMatchPct}
                onChange={(e) => setForm((p) => ({ ...p, skillMatchPct: e.target.value }))}
                className={CONTROL_CLASS}
              />
            </Field>
          </div>

          {formError ? (
            <p role="alert" className="text-xs font-medium text-red-700">
              {formError}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="primary">
              {editingId ? 'Save Changes' : 'Save Outcome'}
            </Button>
            <Button variant="secondary" onClick={cancelForm}>
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState message="No outcomes." />
      ) : (
        <TableWrapper>
          <thead>
            <tr>
              <TableTh>Cohort</TableTh>
              <TableTh>Program</TableTh>
              <TableTh>Placement</TableTh>
              <TableTh>Employer</TableTh>
              <TableTh>Role</TableTh>
              <TableTh align="right">Months to Hire</TableTh>
              <TableTh align="right">Skill Match %</TableTh>
              {isAdmin ? <TableTh align="right">Action</TableTh> : null}
            </tr>
          </thead>
          <tbody>
            {filtered.map((o) => (
              <tr key={o.id} className="hover:bg-slate-50">
                <TableTd mono nowrap>
                  {o.cohort}
                </TableTd>
                <TableTd nowrap>{o.programName}</TableTd>
                <TableTd nowrap>
                  <StatusBadge>{o.status}</StatusBadge>
                </TableTd>
                <TableTd nowrap>{o.employer}</TableTd>
                <TableTd nowrap>{o.role}</TableTd>
                <TableTd align="right" mono nowrap>
                  {o.monthsToHire !== null ? o.monthsToHire : '—'}
                </TableTd>
                <TableTd align="right" mono nowrap>
                  {o.skillMatchPct}%
                </TableTd>
                {isAdmin ? (
                  <TableTd align="right" nowrap>
                    <Button
                      variant="secondary"
                      onClick={() => startEdit(o)}
                      className="px-2.5 py-1 text-xs"
                    >
                      Edit
                    </Button>
                  </TableTd>
                ) : null}
              </tr>
            ))}
          </tbody>
        </TableWrapper>
      )}
    </div>
  );
}
