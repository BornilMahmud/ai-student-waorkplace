import { Link } from 'react-router-dom';
import { PageHeader, SurfaceCard } from '../components/ui';

const ROLE_GUIDES = [
  {
    role: 'User (Student / Faculty)',
    steps: [
      'Open Requests and create a new Draft alignment request.',
      'Open the request to edit or cancel it while in Draft, or click Ask AI to attach a suggestion.',
      'Edit the AI suggestion summary or recommended changes if needed.',
      'Click Confirm Request to move it to User Confirmed for Provider review.',
      'If a request is rejected, click Revise to return it to Draft while keeping the rejection in the timeline.',
    ],
    route: '/requests',
    cta: 'Open Requests',
  },
  {
    role: 'Provider (Industry Partner)',
    steps: [
      'Check Dashboard under Needs your action or Notifications for User Confirmed requests.',
      'Open the request and review the scope, skills, AI suggestion, and comments.',
      'Enter a required written rationale note.',
      'Click Accept or Reject. Every decision is logged in the audit trail.',
    ],
    route: '/requests?status=User%20Confirmed',
    cta: 'Review queue',
  },
  {
    role: 'Admin (Dean / Governance)',
    steps: [
      'Mark Provider Accepted requests as Completed.',
      'Override request status with a required reason and inline confirmation on Admin.',
      'Add, edit, or archive Programs and Skills (archived items preserve history).',
      'Add, edit, or CSV-import graduate outcomes on Outcomes.',
      'Export JSON backups, restore validated backups, print the workforce report, or reset demo data.',
    ],
    route: '/admin',
    cta: 'Open Admin',
  },
];

export default function Help() {
  return (
    <div className="space-y-6">
      <PageHeader title="Help" />

      <div className="space-y-4">
        {ROLE_GUIDES.map((g) => (
          <SurfaceCard key={g.role} className="space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[18px] font-semibold text-on-surface">{g.role}</h2>
              <Link
                to={g.route}
                className="ios-press inline-flex min-h-[40px] items-center rounded-[12px] bg-surface-container px-3.5 text-[13px] font-medium text-primary hover:bg-surface-high"
              >
                {g.cta}
              </Link>
            </div>
            <ol className="list-decimal space-y-1.5 pl-5 text-[14px] leading-6 text-on-surface-variant">
              {g.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </SurfaceCard>
        ))}
      </div>
    </div>
  );
}
