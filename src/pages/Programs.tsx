import { useMemo } from 'react';
import SectionTabs from '../components/SectionTabs';
import { getPrograms, getSkills } from '../data/repo';

const SKILLS_TABS = [
  { label: 'Skills', to: '/skills' },
  { label: 'Programs', to: '/programs' },
];

export default function Programs() {
  const programs = useMemo(() => getPrograms(), []);
  const skills = useMemo(() => getSkills(), []);

  const skillName = (id: string) => skills.find((s) => s.id === id)?.name ?? id;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-black">Programs</h1>

      <SectionTabs tabs={SKILLS_TABS} />

      <div className="overflow-x-auto border border-neutral-300 bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-neutral-300 bg-neutral-100 text-xs uppercase text-neutral-700">
            <tr>
              <th className="border-r border-neutral-200 px-3 py-2">Code</th>
              <th className="border-r border-neutral-200 px-3 py-2">Program</th>
              <th className="border-r border-neutral-200 px-3 py-2">Department</th>
              <th className="border-r border-neutral-200 px-3 py-2">Credits</th>
              <th className="border-r border-neutral-200 px-3 py-2">Enrolled</th>
              <th className="border-r border-neutral-200 px-3 py-2">Placement %</th>
              <th className="px-3 py-2">Skills</th>
            </tr>
          </thead>
          <tbody>
            {programs.map((p) => (
              <tr key={p.id} className="border-t border-neutral-200">
                <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-neutral-700 whitespace-nowrap">
                  {p.code}
                </td>
                <td className="border-r border-neutral-200 px-3 py-2 font-medium text-black whitespace-nowrap">
                  {p.name}
                </td>
                <td className="border-r border-neutral-200 px-3 py-2 text-neutral-700 whitespace-nowrap">
                  {p.department}
                </td>
                <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-black">
                  {p.credits}
                </td>
                <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-black">
                  {p.enrolled}
                </td>
                <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-black">
                  {p.avgPlacementRate}%
                </td>
                <td className="px-3 py-2 text-xs text-neutral-900">
                  {p.coveredSkillIds.map(skillName).join(', ')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
