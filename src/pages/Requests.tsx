import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { AlignmentRequest, RequestStatus } from '../types';
import {
  createRequest,
  getPrograms,
  getRequests,
  getSkills,
} from '../data/repo';

const STATUSES: RequestStatus[] = [
  'Draft',
  'AI Suggested',
  'User Confirmed',
  'Provider Accepted',
  'Provider Rejected',
  'Completed',
];

const PRIORITIES: Array<'High' | 'Medium' | 'Low'> = ['High', 'Medium', 'Low'];

export default function Requests() {
  const programs = useMemo(() => getPrograms(), []);
  const skills = useMemo(() => getSkills(), []);
  const programById = useMemo(
    () => new Map(programs.map((p) => [p.id, p.name])),
    [programs]
  );

  const [requests, setRequests] = useState<AlignmentRequest[]>(() => getRequests());

  useEffect(() => {
    const sync = () => setRequests(getRequests());
    window.addEventListener('zlt-data-change', sync);
    window.addEventListener('zlt-role-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('zlt-data-change', sync);
      window.removeEventListener('zlt-role-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [priorityFilter, setPriorityFilter] = useState<string>('All');
  const [programFilter, setProgramFilter] = useState<string>('All');

  // New request form state
  const [title, setTitle] = useState('');
  const [programId, setProgramId] = useState(programs[0]?.id ?? '');
  const [priority, setPriority] = useState<'High' | 'Medium' | 'Low'>('Medium');
  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>([]);
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [createdId, setCreatedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return requests.filter((req) => {
      if (statusFilter !== 'All' && req.status !== statusFilter) return false;
      if (priorityFilter !== 'All' && req.priority !== priorityFilter) return false;
      if (programFilter !== 'All' && req.programId !== programFilter) return false;
      return true;
    });
  }, [requests, statusFilter, priorityFilter, programFilter]);

  const toggleSkill = (id: string) => {
    setSelectedSkillIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setCreatedId(null);

    if (!title.trim()) {
      setFormError('Title is required.');
      return;
    }
    if (!programId) {
      setFormError('Program is required.');
      return;
    }
    if (!description.trim()) {
      setFormError('Description is required.');
      return;
    }

    const created = createRequest({
      title: title.trim(),
      programId,
      skillIds: selectedSkillIds,
      priority,
      description: description.trim(),
    });

    setRequests(getRequests());
    setCreatedId(created.id);
    setTitle('');
    setSelectedSkillIds([]);
    setDescription('');
    setPriority('Medium');
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-black">Alignment Requests</h1>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-3 border border-neutral-300 bg-white p-3 text-sm">
          <div className="flex items-center gap-2">
            <label htmlFor="status-filter" className="text-neutral-700">
              Status:
            </label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-neutral-300 bg-white px-2 py-1 text-sm text-black"
            >
              <option value="All">All</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="priority-filter" className="text-neutral-700">
              Priority:
            </label>
            <select
              id="priority-filter"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="border border-neutral-300 bg-white px-2 py-1 text-sm text-black"
            >
              <option value="All">All</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="program-filter" className="text-neutral-700">
              Program:
            </label>
            <select
              id="program-filter"
              value={programFilter}
              onChange={(e) => setProgramFilter(e.target.value)}
              className="border border-neutral-300 bg-white px-2 py-1 text-sm text-black"
            >
              <option value="All">All</option>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="ml-auto text-xs text-neutral-500">
            Showing {filtered.length} of {requests.length}
          </div>
        </div>

        <div className="overflow-x-auto border border-neutral-300">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-neutral-300 bg-neutral-100 text-xs text-neutral-700">
              <tr>
                <th className="px-3 py-2 font-medium">ID</th>
                <th className="px-3 py-2 font-medium">Title</th>
                <th className="px-3 py-2 font-medium">Program</th>
                <th className="px-3 py-2 font-medium">Priority</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">Updated</th>
                <th className="px-3 py-2 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3 py-4 text-center text-neutral-500">
                    No matching requests.
                  </td>
                </tr>
              ) : (
                filtered.map((req) => (
                  <tr key={req.id} className="border-b border-neutral-200 last:border-b-0">
                    <td className="whitespace-nowrap px-3 py-2 text-xs text-neutral-500">
                      {req.id}
                    </td>
                    <td className="px-3 py-2 font-medium text-neutral-900">
                      {req.title}
                    </td>
                    <td className="px-3 py-2 text-neutral-700">
                      {programById.get(req.programId) ?? req.programId}
                    </td>
                    <td className="px-3 py-2 text-neutral-900">{req.priority}</td>
                    <td className="whitespace-nowrap px-3 py-2">
                      <span className="border border-neutral-300 bg-neutral-100 px-1.5 py-0.5 text-xs text-black">
                        {req.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-xs text-neutral-500">
                      {new Date(req.updatedAt).toLocaleDateString()}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-right">
                      <Link
                        to={`/requests/${req.id}`}
                        className="border border-neutral-300 bg-white px-2 py-1 text-xs text-black hover:border-black hover:bg-neutral-100"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="border border-neutral-300 bg-white p-4">
        <h2 className="mb-3 text-base font-semibold text-black">New Request</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="md:col-span-2">
              <label htmlFor="req-title" className="mb-1 block text-xs font-medium text-neutral-700">
                Title
              </label>
              <input
                id="req-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Add RAG evaluation lab to capstone"
                className="w-full border border-neutral-300 bg-white px-3 py-1.5 text-sm text-black"
              />
            </div>

            <div>
              <label htmlFor="req-priority" className="mb-1 block text-xs font-medium text-neutral-700">
                Priority
              </label>
              <select
                id="req-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'High' | 'Medium' | 'Low')}
                className="w-full border border-neutral-300 bg-white px-3 py-1.5 text-sm text-black"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="req-program" className="mb-1 block text-xs font-medium text-neutral-700">
              Program
            </label>
            <select
              id="req-program"
              value={programId}
              onChange={(e) => setProgramId(e.target.value)}
              className="w-full border border-neutral-300 bg-white px-3 py-1.5 text-sm text-black"
            >
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} - {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="mb-1 text-xs font-medium text-neutral-700">Linked Skills</div>
            <div className="grid grid-cols-1 gap-1.5 border border-neutral-200 bg-neutral-100 p-2 sm:grid-cols-2 lg:grid-cols-3">
              {skills.map((skill) => {
                const checked = selectedSkillIds.includes(skill.id);
                return (
                  <label
                    key={skill.id}
                    className="flex cursor-pointer items-center gap-2 text-xs text-neutral-900"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSkill(skill.id)}
                      className="accent-black"
                    />
                    <span>{skill.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="req-description" className="mb-1 block text-xs font-medium text-neutral-700">
              Description
            </label>
            <textarea
              id="req-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the requested curriculum alignment change."
              className="w-full border border-neutral-300 bg-white px-3 py-1.5 text-sm text-black"
            />
          </div>

          {formError && (
            <div className="border border-black bg-neutral-100 px-3 py-2 text-xs text-black">
              {formError}
            </div>
          )}

          {createdId && (
            <div className="flex flex-wrap items-center gap-2 border border-neutral-300 bg-neutral-100 px-3 py-2 text-xs text-black">
              <span>Created request {createdId}.</span>
              <Link
                to={`/requests/${createdId}`}
                className="border border-black bg-white px-2 py-0.5 text-black hover:bg-neutral-200"
              >
                View
              </Link>
            </div>
          )}

          <button
            type="submit"
            className="border border-black bg-black px-4 py-1.5 text-sm font-medium text-white hover:bg-neutral-700"
          >
            [Create Request]
          </button>
        </form>
      </section>
    </div>
  );
}
