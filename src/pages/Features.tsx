import { Link } from 'react-router-dom';

const CLAIMS = [
  { id: 'F01', claim: 'No login.', route: '/', expected: 'All 13 routes load directly.' },
  { id: 'F02', claim: 'Role persists.', route: '/', expected: 'Role survives refresh.' },
  { id: 'F03', claim: 'Requests persist.', route: '/requests', expected: 'Created request survives refresh.' },
  { id: 'F04', claim: 'AI never auto-approves.', route: '/requests/REQ-103', expected: 'Ask AI sets AI Suggested only.' },
  { id: 'F05', claim: 'User confirmation required.', route: '/requests/REQ-101', expected: 'Provider acts only after Confirm Request.' },
  { id: 'F06', claim: 'Changes are logged.', route: '/audit', expected: 'Newest-first entry appended.' },
  { id: 'F07', claim: 'Planner shows trace.', route: '/planner', expected: '12-week roadmap and trace table.' },
  { id: 'F08', claim: 'Assistant cites documents.', route: '/assistant', expected: 'Exact DOC-01 to DOC-06 titles.' },
  { id: 'F09', claim: 'Insights show trace.', route: '/insights', expected: 'Findings and trace table.' },
  { id: 'F10', claim: 'Offline estimate works.', route: '/status', expected: 'Fallback labeled Offline estimate.' },
];

export default function Features() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-black">Features</h1>

      <div className="overflow-x-auto border border-neutral-300 bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-neutral-300 bg-neutral-100 text-xs uppercase text-neutral-700">
            <tr>
              <th className="border-r border-neutral-200 px-3 py-2">ID</th>
              <th className="border-r border-neutral-200 px-3 py-2">Claim</th>
              <th className="border-r border-neutral-200 px-3 py-2">Route</th>
              <th className="px-3 py-2">Expected Result</th>
            </tr>
          </thead>
          <tbody>
            {CLAIMS.map((row) => (
              <tr key={row.id} className="border-t border-neutral-200">
                <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-black whitespace-nowrap">
                  {row.id}
                </td>
                <td className="border-r border-neutral-200 px-3 py-2 font-medium text-black whitespace-nowrap">
                  {row.claim}
                </td>
                <td className="border-r border-neutral-200 px-3 py-2 whitespace-nowrap">
                  <Link to={row.route} className="font-mono text-xs text-black underline">
                    {row.route}
                  </Link>
                </td>
                <td className="px-3 py-2 text-neutral-900">{row.expected}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
