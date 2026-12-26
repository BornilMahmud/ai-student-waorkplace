import { useMemo } from 'react';
import SectionTabs from '../components/SectionTabs';
import { useToast } from '../components/Toast';
import {
  Button,
  EmptyState,
  PageHeader,
  StatusBadge,
  TableTd,
  TableTh,
  TableWrapper,
} from '../components/ui';
import { getOutcomes } from '../data/repo';
import { downloadCsv } from '../utils/csv';

const ADMIN_TABS = [
  { label: 'Overrides', to: '/admin' },
  { label: 'Outcomes', to: '/outcomes' },
  { label: 'Audit', to: '/audit' },
];

export default function Outcomes() {
  const outcomes = useMemo(() => getOutcomes(), []);
  const { showToast } = useToast();

  const handleExportCsv = () => {
    downloadCsv(
      `outcomes-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Cohort', 'Program', 'Placement', 'Employer', 'Role', 'Months to Hire', 'Skill Match %'],
      outcomes.map((o) => [
        o.cohort,
        o.programName,
        o.status,
        o.employer,
        o.role,
        o.monthsToHire,
        o.skillMatchPct,
      ])
    );
    showToast('Outcomes CSV exported.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Outcomes"
        action={
          <Button variant="secondary" onClick={handleExportCsv}>
            Export CSV
          </Button>
        }
      />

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
              <tr key={o.id} className="hover:bg-slate-50">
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
