import { useMemo } from 'react';
import SectionTabs from '../components/SectionTabs';
import {
  EmptyState,
  PageHeader,
  StatusBadge,
  TableTd,
  TableTh,
  TableWrapper,
} from '../components/ui';
import { getOutcomes } from '../data/repo';

const ADMIN_TABS = [
  { label: 'Overrides', to: '/admin' },
  { label: 'Outcomes', to: '/outcomes' },
  { label: 'Audit', to: '/audit' },
];

export default function Outcomes() {
  const outcomes = useMemo(() => getOutcomes(), []);

  return (
    <div className="space-y-6">
      <PageHeader title="Outcomes" />

      <SectionTabs tabs={ADMIN_TABS} />

      {outcomes.length === 0 ? (
        <EmptyState message="No outcomes." />
      ) : (
        <TableWrapper>
          <thead>
            <tr>
              <TableTh>Cohort</TableTh>
              <TableTh>Program</TableTh>
              <TableTh>Placement</TableTh>
              <TableTh>Employer</TableTh>
              <TableTh>Role</TableTh>
              <TableTh align="right">Months to Hire</TableTh>
              <TableTh align="right">Skill Match %</TableTh>
            </tr>
          </thead>
          <tbody>
            {outcomes.map((o) => (
              <tr key={o.id} className="hover:bg-neutral-50">
                <TableTd mono nowrap>
                  {o.cohort}
                </TableTd>
                <TableTd nowrap>{o.programName}</TableTd>
                <TableTd nowrap>
                  <StatusBadge>{o.status}</StatusBadge>
                </TableTd>
                <TableTd nowrap>{o.employer}</TableTd>
                <TableTd nowrap>{o.role}</TableTd>
                <TableTd align="right" mono nowrap>
                  {o.monthsToHire !== null ? o.monthsToHire : '—'}
                </TableTd>
                <TableTd align="right" mono nowrap>
                  {o.skillMatchPct}%
                </TableTd>
              </tr>
            ))}
          </tbody>
        </TableWrapper>
      )}
    </div>
  );
}
