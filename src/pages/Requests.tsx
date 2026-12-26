import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { createRequest, getPrograms, getRequests, getSkills } from '../data/repo';
import type { AlignmentRequest } from '../types';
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

const INPUT_CLASS =
  'w-full rounded-[6px] border border-neutral-300 bg-white px-3 py-2 text-[14px] leading-5 text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black';

export default function Requests() {
  const programs = useMemo(() => getPrograms(), []);
  const skills = useMemo(() => getSkills(), []);
  const [requests, setRequests] = useState<AlignmentRequest[]>(() => getRequests());
  const [title, setTitle] = useState<string>('');
  const [programId, setProgramId] = useState<string>(programs[0]?.id ?? '');
  const [priority, setPriority] = useState<'High' | 'Medium' | 'Low'>('High');
  const [skillIds, setSkillIds] = useState<string[]>(skills[0] ? [skills[0].id] : []);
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

  const programName = (id: string) => programs.find((p) => p.id === id)?.name ?? id;

  const toggleSkill = (id: string) => {
    setSkillIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      createRequest({
        title,
        programId,
        skillIds,
        priority,
        description,
      });
      setTitle('');
      setDescription('');
      setRequests(getRequests());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create request.');
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader title="Requests" />

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-[6px] border border-neutral-300 bg-white p-6"
      >
        <h2 className="text-[16px] leading-6 font-semibold text-black">
          Create Request
        </h2>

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

        <fieldset className="space-y-2">
          <legend className="text-[14px] leading-5 font-medium text-neutral-900">
            Skills
          </legend>
          <div className="flex flex-wrap gap-2">
            {skills.map((s) => {
              const checked = skillIds.includes(s.id);
              return (
                <label
                  key={s.id}
                  className={`inline-flex cursor-pointer items-center rounded-[4px] border px-2.5 py-1 text-xs font-medium transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-black ${
                    checked
                      ? 'border-black bg-black text-white'
                      : 'border-neutral-300 bg-white text-black hover:border-neutral-400 hover:bg-neutral-50'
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
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={INPUT_CLASS}
          />
        </Field>

        <div>
          <Button type="submit" variant="primary">
            Create Request
          </Button>
        </div>
      </form>

      <section className="space-y-4">
        <h2 className="text-[16px] leading-6 font-semibold text-black">
          All Requests
        </h2>
        {requests.length === 0 ? (
          <EmptyState message="No requests." />
        ) : (
          <TableWrapper>
            <thead>
              <tr>
                <TableTh>ID</TableTh>
                <TableTh>Title</TableTh>
                <TableTh>Program</TableTh>
                <TableTh>Priority</TableTh>
                <TableTh>Status</TableTh>
                <TableTh align="right">Action</TableTh>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id} className="hover:bg-neutral-50">
                  <TableTd mono nowrap>
                    {r.id}
                  </TableTd>
                  <TableTd>{r.title}</TableTd>
                  <TableTd nowrap>{programName(r.programId)}</TableTd>
                  <TableTd nowrap>{r.priority}</TableTd>
                  <TableTd nowrap>
                    <StatusBadge>{r.status}</StatusBadge>
                  </TableTd>
                  <TableTd align="right" nowrap>
                    <Link
                      to={`/requests/${r.id}`}
                      className="inline-flex items-center justify-center rounded-[6px] border border-neutral-300 bg-white px-3 py-1 text-xs font-medium text-black hover:border-neutral-400 hover:bg-neutral-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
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
