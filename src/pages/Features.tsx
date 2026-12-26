import { Link } from 'react-router-dom';
import { PageHeader, TableTd, TableTh, TableWrapper } from '../components/ui';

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
    <div className="space-y-5">
      <PageHeader title="Features" />

      <TableWrapper>
        <thead>
          <tr>
            <TableTh>ID</TableTh>
            <TableTh>Claim</TableTh>
            <TableTh>Route</TableTh>
            <TableTh>Expected Result</TableTh>
          </tr>
        </thead>
        <tbody>
          {CLAIMS.map((row, idx) => (
            <tr
              key={row.id}
              className={`${
                idx % 2 === 1 ? 'bg-surface/40' : ''
              } transition-colors hover:bg-surface-container`}
            >
              <TableTd mono nowrap>
                {row.id}
              </TableTd>
              <TableTd nowrap>{row.claim}</TableTd>
              <TableTd nowrap>
                <Link
                  to={row.route}
                  className="ios-press inline-flex min-h-[44px] items-center rounded-[14px] px-3 font-mono text-[13px] font-medium text-primary hover:bg-primary-container hover:text-on-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  {row.route}
                </Link>
              </TableTd>
              <TableTd>{row.expected}</TableTd>
            </tr>
          ))}
        </tbody>
      </TableWrapper>
    </div>
  );
}
