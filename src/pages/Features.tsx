import { Link } from 'react-router-dom';

interface FeatureRow {
  num: number;
  code: string;
  description: string;
  route: string;
  expected: string;
}

const FEATURES: FeatureRow[] = [
  {
    num: 1,
    code: 'F01',
    description: 'Zero login walls — all 13 routes load directly without auth.',
    route: '/',
    expected: 'Every route in the top nav renders directly with no sign-in gate.',
  },
  {
    num: 2,
    code: 'F02',
    description: 'Role switcher (User / Provider / Admin) persists in localStorage.',
    route: '/admin',
    expected: 'Selected role remains active after browser reload and gates actions.',
  },
  {
    num: 3,
    code: 'F03',
    description: 'Create new Alignment Request and persist across browser reload (/requests).',
    route: '/requests',
    expected: 'Newly submitted request stays listed in localStorage after refresh.',
  },
  {
    num: 4,
    code: 'F04',
    description: 'AI Suggestions never auto-approve a request (/requests/:id).',
    route: '/requests',
    expected: 'Running AI sets status to "AI Suggested" only; never Accepted.',
  },
  {
    num: 5,
    code: 'F05',
    description: 'User must explicitly confirm before Provider can accept or reject (/requests/:id).',
    route: '/requests',
    expected: 'Provider decision requires "User Confirmed" status and a note.',
  },
  {
    num: 6,
    code: 'F06',
    description: 'Every state mutation writes an immutable audit log entry (/audit).',
    route: '/audit',
    expected: 'Role switches, requests, AI runs, and overrides appear newest first.',
  },
  {
    num: 7,
    code: 'F07',
    description: 'Planner agent outputs a structured plan with visible execution trace (/planner).',
    route: '/planner',
    expected: 'Returns overview, phases table, skillsToAdd, mode, and trace steps.',
  },
  {
    num: 8,
    code: 'F08',
    description: 'Assistant agent cites exact source titles from the 6 seeded docs (/assistant).',
    route: '/assistant',
    expected: 'Cited titles exactly match DOC-01..DOC-06 titles in reference table.',
  },
  {
    num: 9,
    code: 'F09',
    description: 'Insights agent generates workforce/outcome analysis with visible trace (/insights).',
    route: '/insights',
    expected: 'Returns summary, findings table, recommendations, mode, and trace.',
  },
  {
    num: 10,
    code: 'F10',
    description: 'Server-side AI falls back cleanly to labeled Offline estimate without crashing (/status).',
    route: '/status',
    expected: 'GET /api/health returns HTTP 200; AI endpoints return "Offline estimate" when key is absent.',
  },
];

export default function Features() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-300 pb-3">
        <h1 className="text-xl font-semibold text-black">Feature Matrix</h1>
        <span className="border border-neutral-300 bg-neutral-100 px-2 py-1 text-xs text-neutral-700">
          Claims: F01–F10
        </span>
      </div>

      <div className="overflow-x-auto border border-neutral-300 bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-neutral-300 bg-neutral-100 text-xs uppercase text-neutral-700">
            <tr>
              <th className="border-r border-neutral-200 px-3 py-2">#</th>
              <th className="border-r border-neutral-200 px-3 py-2">ID</th>
              <th className="border-r border-neutral-200 px-3 py-2">Claim</th>
              <th className="border-r border-neutral-200 px-3 py-2">Live Route</th>
              <th className="px-3 py-2">Expected Verification Result</th>
            </tr>
          </thead>
          <tbody>
            {FEATURES.map((row) => (
              <tr key={row.code} className="border-t border-neutral-200">
                <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs text-neutral-700">
                  {row.num}
                </td>
                <td className="border-r border-neutral-200 px-3 py-2 font-mono text-xs font-semibold text-black">
                  {row.code}
                </td>
                <td className="border-r border-neutral-200 px-3 py-2 text-black">
                  {row.description}
                </td>
                <td className="border-r border-neutral-200 px-3 py-2 whitespace-nowrap">
                  <Link
                    to={row.route}
                    className="border border-neutral-900 bg-white px-2 py-0.5 font-mono text-xs text-black hover:bg-neutral-200"
                  >
                    {row.route}
                  </Link>
                </td>
                <td className="px-3 py-2 text-neutral-700">{row.expected}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
