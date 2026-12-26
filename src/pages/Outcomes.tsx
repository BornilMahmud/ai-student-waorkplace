import { useEffect, useMemo, useState, type FormEvent } from 'react';
import SectionTabs from '../components/SectionTabs';
import Pagination, { paginate } from '../components/Pagination';
import { useToast } from '../components/Toast';
import { usePersistedState } from '../hooks/usePersistedState';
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
  addOutcome,
  getOutcomes,
  getPrograms,
  getRole,
  importOutcomesBulk,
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
  'w-full min-h-[44px] rounded-[14px] bg-surface-container px-4 py-2 text-[14px] leading-5 text-on-surface placeholder:text-on-surface-variant focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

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
  const [programFilter, setProgramFilter] = usePersistedState<string>('zlt_filter_outcomes_program', 'All');
  const [page, setPage] = useState<number>(1);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string>('');
  const [showForm, setShowForm] = useState<boolean>(false);

  // CSV Import state
  const [csvText, setCsvText] = useState<string>('');
  const [showImport, setShowImport] = useState<boolean>(false);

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

  const paged = useMemo(() => paginate(filtered, page), [filtered, page]);

  const csvPreview = useMemo(() => {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    if (lines.length === 0) return { valid: [] as Array<Omit<GraduateOutcome, 'id'>>, errors: [] as string[] };
    const startIdx = lines[0].toLowerCase().includes('cohort') ? 1 : 0;
    const valid: Array<Omit<GraduateOutcome, 'id'>> = [];
    const errors: string[] = [];

    for (let i = startIdx; i < lines.length; i += 1) {
      const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
      const rowNum = i + 1;
      if (cols.length < 7) {
        errors.push(`Row ${rowNum}: expected 7 columns (cohort, program, status, employer, role, monthsToHire, skillMatchPct).`);
        continue;
      }
      const [cohort, progRef, statusRaw, employer, roleName, monthsRaw, matchRaw] = cols;
      const prog = programs.find(
        (p) =>
          p.id.toLowerCase() === progRef.toLowerCase() ||
          p.code.toLowerCase() === progRef.toLowerCase() ||
          p.name.toLowerCase() === progRef.toLowerCase()
      );
      if (!prog) {
        errors.push(`Row ${rowNum}: unknown program "${progRef}".`);
        continue;
      }
      const status = STATUS_CHOICES.find((s) => s.toLowerCase() === statusRaw.toLowerCase());
      if (!status) {
        errors.push(`Row ${rowNum}: invalid status "${statusRaw}" (use Placed, In Process, or Continuing).`);
        continue;
      }
      const skillMatchPct = Number(matchRaw);
      if (!Number.isFinite(skillMatchPct) || skillMatchPct < 0 || skillMatchPct > 100) {
        errors.push(`Row ${rowNum}: invalid skill match "${matchRaw}".`);
        continue;
      }
      const monthsToHire = monthsRaw === '' ? null : Number(monthsRaw);
      if (monthsToHire !== null && (!Number.isFinite(monthsToHire) || monthsToHire < 0)) {
        errors.push(`Row ${rowNum}: invalid months to hire "${monthsRaw}".`);
        continue;
      }
      if (!cohort || !employer || !roleName) {
        errors.push(`Row ${rowNum}: cohort, employer, and role are required.`);
        continue;
      }
      valid.push({
        cohort,
        programId: prog.id,
        programName: prog.name,
        status,
        employer,
        role: roleName,
        monthsToHire,
        skillMatchPct: Math.round(skillMatchPct),
      });
    }
    return { valid, errors };
  }, [csvText, programs]);

  const handleImportCsvFile = async (file: File | undefined) => {
    if (!file) return;
    setCsvText(await file.text());
  };

  const handleConfirmImport = () => {
    if (csvPreview.valid.length === 0) return;
    try {
      const added = importOutcomesBulk(csvPreview.valid);
      setCsvText('');
      setShowImport(false);
      showToast(`Imported ${added.length} outcomes.`);
      sync();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Import failed.');
    }
  };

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
            {isAdmin && (
              <Button
                variant="secondary"
                onClick={() => setShowImport((prev) => !prev)}
              >
                {showImport ? 'Hide CSV Import' : 'Import CSV'}
              </Button>
            )}
            {isAdmin && !showForm ? (
              <Button variant="primary" onClick={startAdd}>
                Add Outcome
              </Button>
            ) : null}
          </>
        }
      />

      <SectionTabs tabs={ADMIN_TABS} />

      {isAdmin && showImport ? (
        <SurfaceCard className="space-y-4">
          <h2 className="text-[18px] font-semibold text-on-surface">Import Outcomes CSV</h2>
          <input
            type="file"
            accept=".csv,text/csv"
            aria-label="Upload outcomes CSV"
            onChange={(e) => void handleImportCsvFile(e.target.files?.[0])}
            className="text-[13px] text-on-surface-variant"
          />
          <textarea
            rows={4}
            placeholder="cohort,program,status,employer,role,monthsToHire,skillMatchPct&#10;2026-Summer,AI-401,Placed,Vertex Labs,ML Engineer,2.0,90"
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className={`${CONTROL_CLASS} font-mono text-[12px]`}
          />
          {csvPreview.errors.length > 0 ? (
            <div role="alert" className="space-y-1 rounded-[14px] bg-danger-container px-4 py-3 text-[13px] text-on-danger-container">
              {csvPreview.errors.map((err) => (
                <div key={err}>{err}</div>
              ))}
            </div>
          ) : null}
          {csvPreview.valid.length > 0 ? (
            <div className="space-y-2">
              <div className="text-[13px] font-medium text-on-surface">
                Preview: {csvPreview.valid.length} valid row(s)
              </div>
              <TableWrapper>
                <thead>
                  <tr>
                    <TableTh>Cohort</TableTh>
                    <TableTh>Program</TableTh>
                    <TableTh>Status</TableTh>
                    <TableTh>Employer</TableTh>
                    <TableTh>Role</TableTh>
                  </tr>
                </thead>
                <tbody>
                  {csvPreview.valid.slice(0, 5).map((r, i) => (
                    <tr key={i}>
                      <TableTd mono>{r.cohort}</TableTd>
                      <TableTd>{r.programName}</TableTd>
                      <TableTd><StatusBadge>{r.status}</StatusBadge></TableTd>
                      <TableTd>{r.employer}</TableTd>
                      <TableTd>{r.role}</TableTd>
                    </tr>
                  ))}
                </tbody>
              </TableWrapper>
            </div>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              disabled={csvPreview.valid.length === 0}
              onClick={handleConfirmImport}
            >
              Import {csvPreview.valid.length} row(s)
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setShowImport(false);
                setCsvText('');
              }}
            >
              Cancel
            </Button>
          </div>
        </SurfaceCard>
      ) : null}

      <SurfaceCard className="flex flex-wrap items-end gap-4">
        <div className="w-full sm:w-64">
          <Field label="Program" htmlFor="outcomes-program-filter">
            <select
              id="outcomes-program-filter"
              value={programFilter}
              onChange={(e) => {
                setProgramFilter(e.target.value);
                setPage(1);
              }}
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
      </SurfaceCard>

      {isAdmin && showForm ? (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-[20px] bg-surface-low p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-[18px] font-semibold text-on-surface">
              {editingId ? `Edit Outcome (${editingId})` : 'Add Outcome'}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
            <p
              role="alert"
              className="rounded-[14px] bg-danger-container px-4 py-3 text-[13px] font-medium text-on-danger-container"
            >
              {formError}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2.5">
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
            {paged.slice.map((o, idx) => (
              <tr
                key={o.id}
                className={`${
                  idx % 2 === 1 ? 'bg-surface/40' : ''
                } transition-colors hover:bg-surface-container`}
              >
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
                      className="text-[13px]"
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

      <Pagination
        page={paged.page}
        totalPages={paged.totalPages}
        start={paged.start}
        end={paged.end}
        total={paged.total}
        onPageChange={setPage}
      />
    </div>
  );
}
