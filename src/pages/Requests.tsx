import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { createRequest, getPrograms, getRequests, getSkills } from '../data/repo';
import type { AlignmentRequest } from '../types';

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
      <h1 className="text-2xl font-semibold text-black">Requests</h1>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 border border-neutral-300 bg-neutral-100 p-5"
      >
        <h2 className="text-sm font-semibold uppercase text-neutral-700">Create Request</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="flex flex-col gap-1 text-xs font-medium uppercase text-neutral-700 sm:col-span-2">
            Title
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="border border-neutral-400 bg-white px-3 py-2 text-sm font-normal normal-case text-black"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium uppercase text-neutral-700">
            Priority
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as 'High' | 'Medium' | 'Low')}
              className="border border-neutral-400 bg-white px-3 py-2 text-sm font-normal normal-case text-black"
            >
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </label>
        </div>

        <label className="flex flex-col gap-1 text-xs font-medium uppercase text-neutral-700">
          Program
          <select
            value={programId}
            onChange={(e) => setProgramId(e.target.value)}
            className="border border-neutral-400 bg-white px-3 py-2 text-sm font-normal normal-case text-black"
          >
            {programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>

        <fieldset className="space-y-2">
          <legend className="text-xs font-medium uppercase text-neutral-700">Skills</legend>
          <div className="flex flex-wrap gap-2">
            {skills.map((s) => {
              const checked = skillIds.includes(s.id);
              return (
                <label
                  key={s.id}
                  className={`flex cursor-pointer items-center gap-1.5 border px-2.5 py-1 text-xs ${
                    checked
                      ? 'border-black bg-black text-white'
                      : 'border-neutral-400 bg-white text-black'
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

        <label className="flex flex-col gap-1 text-xs font-medium uppercase text-neutral-700">
          Description
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="border border-neutral-400 bg-white px-3 py-2 text-sm font-normal normal-case text-black"
          />
        </label>

        {error && (
          <div className="border border-black bg-white px-3 py-2 text-sm text-black">{error}</div>
        )}

        <div>
          <button
            type="submit"
            className="border border-black bg-black px-4 py-2 text-sm text-white hover:bg-neutral-800"
          >
            Create Request
          </button>
        </div>
      </form>

      <div className="overflow-x-auto border border-neutral-300 bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-neutral-300 bg-neutral-100 text-xs uppercase text-neutral-700">
            <tr>
              <th className="border-r border-neutral-200 px-3 py-2">ID</th>
              <th className="border-r border-neutral-200 px-3 py-2">Title</th>
              <th className="border-r border-neutral-200 px-3 py-2">Program</th>
              <th className="border-r border-neutral-200 px-3 py-2">Priority</th>
              <th className="border-r border-neutral-200 px-3 py-2">Status</th>
              <th className="px-3 py-2">Action</th>
            </tr>
          </thead>
          <tbody>
            {requests.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-neutral-600">
                  No requests.
                </td>
              </tr>
            ) : (
              requests.map((r) => (
                <tr key={r.id} className="border-t border-neutral-200">
                  <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-neutral-700 whitespace-nowrap">
                    {r.id}
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2 font-medium text-black">
                    {r.title}
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2 text-neutral-700 whitespace-nowrap">
                    {programName(r.programId)}
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2 text-xs text-black whitespace-nowrap">
                    {r.priority}
                  </td>
                  <td className="border-r border-neutral-200 px-3 py-2 text-xs text-black whitespace-nowrap">
                    {r.status}
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    <Link
                      to={`/requests/${r.id}`}
                      className="border border-neutral-900 bg-white px-2.5 py-1 text-xs text-black hover:bg-neutral-100"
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
    </div>
  );
}
