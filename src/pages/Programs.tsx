import { useState } from 'react';
import { getPrograms, getSkills } from '../data/repo';

export default function Programs() {
  const programs = getPrograms();
  const skills = getSkills();
  const skillById = new Map(skills.map((s) => [s.id, s.name]));

  const departments = Array.from(new Set(programs.map((p) => p.department))).sort();
  const [departmentFilter, setDepartmentFilter] = useState<string>('All');

  const filtered =
    departmentFilter === 'All'
      ? programs
      : programs.filter((p) => p.department === departmentFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-black">Programs</h1>

        <div className="flex items-center gap-2 text-sm">
          <label htmlFor="department-filter" className="text-neutral-700">
            Department:
          </label>
          <select
            id="department-filter"
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="border border-neutral-300 bg-white px-2 py-1 text-sm text-black"
          >
            <option value="All">All</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto border border-neutral-300">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-neutral-300 bg-neutral-100 text-xs text-neutral-700">
            <tr>
              <th className="px-3 py-2 font-medium">Code</th>
              <th className="px-3 py-2 font-medium">Name</th>
              <th className="px-3 py-2 font-medium">Department</th>
              <th className="px-3 py-2 text-right font-medium">Credits</th>
              <th className="px-3 py-2 text-right font-medium">Enrolled</th>
              <th className="px-3 py-2 text-right font-medium">Placement Rate</th>
              <th className="px-3 py-2 font-medium">Covered Skills</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((program) => (
              <tr key={program.id} className="border-b border-neutral-200 last:border-b-0">
                <td className="whitespace-nowrap px-3 py-2 font-medium text-black">
                  {program.code}
                </td>
                <td className="px-3 py-2 text-neutral-900">{program.name}</td>
                <td className="px-3 py-2 text-neutral-700">{program.department}</td>
                <td className="px-3 py-2 text-right text-neutral-900">{program.credits}</td>
                <td className="px-3 py-2 text-right text-neutral-900">{program.enrolled}</td>
                <td className="px-3 py-2 text-right text-neutral-900">
                  {program.avgPlacementRate}%
                </td>
                <td className="px-3 py-2 text-neutral-700">
                  <div className="flex flex-wrap gap-1">
                    {program.coveredSkillIds.map((skillId) => (
                      <span
                        key={skillId}
                        className="border border-neutral-300 bg-neutral-100 px-1.5 py-0.5 text-xs text-neutral-900"
                      >
                        {skillById.get(skillId) ?? skillId}
                      </span>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
