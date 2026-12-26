import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { createRequest, getPrograms, getRequests, getSkills } from '../data/repo';
import { useToast } from '../components/Toast';
import { downloadCsv } from '../utils/csv';
import type { AlignmentRequest, RequestStatus } from '../types';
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

const STATUS_OPTIONS: Array<'All' | RequestStatus> = [
  'All',
  'Draft',
  'AI Suggested',
  'User Confirmed',
  'Provider Accepted',
  'Provider Rejected',
  'Completed',
];

const INPUT_CLASS =
  'w-full rounded-[4px] border border-slate-200 bg-white px-3 py-1.5 text-[13px] leading-5 text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800';

export default function Requests() {
  const programs = useMemo(() => getPrograms(), []);
  const skills = useMemo(() => getSkills(), []);
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const urlStatus = searchParams.get('status');
  const validStatus: 'All' | RequestStatus =
    urlStatus && STATUS_OPTIONS.includes(urlStatus as 'All' | RequestStatus)
      ? (urlStatus as 'All' | RequestStatus)
      : 'All';

  const urlSkillId = searchParams.get('skill');
  const matchedUrlSkill = useMemo(
    () => (urlSkillId ? skills.find((s) => s.id === urlSkillId) : undefined),
    [skills, urlSkillId]
  );

  const [requests, setRequests] = useState<AlignmentRequest[]>(() => getRequests());
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'All' | RequestStatus>(validStatus);
  const [programFilter, setProgramFilter] = useState<string>('All');

  const [title, setTitle] = useState<string>(() =>
    matchedUrlSkill ? `Address ${matchedUrlSkill.name} gap` : ''
  );
  const [programId, setProgramId] = useState<string>(programs[0]?.id ?? '');
  const [priority, setPriority] = useState<'High' | 'Medium' | 'Low'>('High');
  const [dueDate, setDueDate] = useState<string>('');
  const [skillIds, setSkillIds] = useState<string[]>(() =>
    matchedUrlSkill ? [matchedUrlSkill.id] : skills[0] ? [skills[0].id] : []
  );
  const [description, setDescription] = useState<string>('');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const sync = () => setRequests(getRequests());
    window.addEventListener('zlt-data-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('zlt-data-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    const nextStatus = searchParams.get('status');
    if (nextStatus && STATUS_OPTIONS.includes(nextStatus as 'All' | RequestStatus)) {
      setStatusFilter(nextStatus as 'All' | RequestStatus);
    } else if (!nextStatus) {
      setStatusFilter('All');
    }
  }, [searchParams]);

  useEffect(() => {
    if (matchedUrlSkill) {
      setSkillIds((prev) =>
        prev.includes(matchedUrlSkill.id) ? prev : [...prev, matchedUrlSkill.id]
      );
      setTitle((prev) => (prev.trim() ? prev : `Address ${matchedUrlSkill.name} gap`));
    }
  }, [matchedUrlSkill]);

  const updateStatusFilter = (next: 'All' | RequestStatus) => {
    setStatusFilter(next);
    const params = new URLSearchParams(searchParams);
    if (next === 'All') params.delete('status');
    else params.set('status', next);
    setSearchParams(params, { replace: true });
  };

  const programName = (id: string) => programs.find((p) => p.id === id)?.name ?? id;

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requests.filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (programFilter !== 'All' && r.programId !== programFilter) return false;
      if (q) {
        const prog = programName(r.programId).toLowerCase();
        if (
          !r.id.toLowerCase().includes(q) &&
          !r.title.toLowerCase().includes(q) &&
          !prog.includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [requests, searchQuery, statusFilter, programFilter, programs]);

  const toggleSkill = (id: string) => {
    setSkillIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const created = createRequest({
        title,
        programId,
        skillIds,
        priority,
        description,
        dueDate: dueDate || undefined,
      });
      setTitle('');
      setDueDate('');
      setDescription('');
      setRequests(getRequests());
      showToast(`Created ${created.id}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create request.');
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      'alignment-requests.csv',
      ['ID', 'Title', 'Program', 'Priority', 'Status', 'Due Date', 'Created By'],
      filteredRequests.map((r) => [
        r.id,
        r.title,
        programName(r.programId),
        r.priority,
        r.status,
        r.dueDate ?? '',
        r.createdBy,
      ])
    );
    showToast('Exported alignment-requests.csv');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Requests"
        action={
          <Button variant="secondary" onClick={handleExportCsv}>
            Export CSV
          </Button>
        }
      />

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-[4px] border border-slate-200 bg-white p-4"
      >
        <h2 className="text-[15px] leading-6 font-semibold text-slate-900">
          Create request
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <Field label="Title" htmlFor="req-title" error={error || undefined}>
              <input
                id="req-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className={INPUT_CLASS}
              />
            </Field>
          </div>

          <Field label="Priority" htmlFor="req-priority">
            <select
              id="req-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as 'High' | 'Medium' | 'Low')}
              className={INPUT_CLASS}
            >
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </Field>

          <Field label="Due date" htmlFor="req-due-date">
            <input
              id="req-due-date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className={INPUT_CLASS}
            />
          </Field>
        </div>

        <Field label="Program" htmlFor="req-program">
          <select
            id="req-program"
            value={programId}
            onChange={(e) => setProgramId(e.target.value)}
            className={INPUT_CLASS}
          >
            {programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>

        <fieldset className="space-y-1.5">
          <legend className="text-[13px] leading-5 font-medium text-slate-900">
            Skills
          </legend>
          <div className="flex flex-wrap gap-1.5">
            {skills.map((s) => {
              const checked = skillIds.includes(s.id);
              return (
                <label
                  key={s.id}
                  className={`inline-flex cursor-pointer items-center rounded-[4px] border px-2.5 py-1 text-xs font-medium transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-blue-800 ${
                    checked
                      ? 'border-blue-800 bg-blue-800 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSkill(s.id)}
                    className="sr-only"
                  />
                  {s.name}
                </label>
              );
            })}
          </div>
        </fieldset>

        <Field label="Description" htmlFor="req-description">
          <textarea
            id="req-description"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={INPUT_CLASS}
          />
        </Field>

        <div>
          <Button type="submit" variant="primary">
            Create request
          </Button>
        </div>
      </form>

      <section className="space-y-3">
        <h2 className="text-[15px] leading-6 font-semibold text-slate-900">
          All requests ({filteredRequests.length})
        </h2>

        <div className="flex flex-wrap items-center gap-3 rounded-[4px] border border-slate-200 bg-white p-3">
          <input
            type="search"
            aria-label="Search requests"
            placeholder="Search requests"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="min-w-[200px] flex-1 rounded-[4px] border border-slate-200 bg-white px-3 py-1.5 text-[13px] leading-5 text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
          />

          <div className="flex items-center gap-2">
            <label
              htmlFor="status-filter"
              className="text-[13px] leading-5 font-medium text-slate-700"
            >
              Status
            </label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) => updateStatusFilter(e.target.value as 'All' | RequestStatus)}
              className="rounded-[4px] border border-slate-200 bg-white px-3 py-1.5 text-[13px] leading-5 text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="program-filter"
              className="text-[13px] leading-5 font-medium text-slate-700"
            >
              Program
            </label>
            <select
              id="program-filter"
              value={programFilter}
              onChange={(e) => setProgramFilter(e.target.value)}
              className="rounded-[4px] border border-slate-200 bg-white px-3 py-1.5 text-[13px] leading-5 text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
            >
              <option value="All">All</option>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredRequests.length === 0 ? (
          <EmptyState message="No matching requests." />
        ) : (
          <TableWrapper>
            <thead>
              <tr>
                <TableTh>ID</TableTh>
                <TableTh>Title</TableTh>
                <TableTh>Program</TableTh>
                <TableTh>Priority</TableTh>
                <TableTh>Status</TableTh>
                <TableTh>Due</TableTh>
                <TableTh align="right">Action</TableTh>
              </tr>
            </thead>
            <tbody>
              {filteredRequests.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <TableTd mono nowrap>
                    {r.id}
                  </TableTd>
                  <TableTd>
                    <Link
                      to={`/requests/${r.id}`}
                      className="font-medium text-blue-900 underline-offset-2 hover:underline"
                    >
                      {r.title}
                    </Link>
                  </TableTd>
                  <TableTd nowrap>{programName(r.programId)}</TableTd>
                  <TableTd nowrap>{r.priority}</TableTd>
                  <TableTd nowrap>
                    <StatusBadge>{r.status}</StatusBadge>
                  </TableTd>
                  <TableTd mono nowrap>
                    {r.dueDate ?? '-'}
                  </TableTd>
                  <TableTd align="right" nowrap>
                    <Link
                      to={`/requests/${r.id}`}
                      className="inline-flex items-center justify-center rounded-[4px] border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-900 hover:border-slate-300 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
                    >
                      View
                    </Link>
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
