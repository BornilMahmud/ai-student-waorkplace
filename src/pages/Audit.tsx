import { useEffect, useState } from 'react';
import SectionTabs from '../components/SectionTabs';
import {
  EmptyState,
  PageHeader,
  StatusBadge,
  TableTd,
  TableTh,
  TableWrapper,
} from '../components/ui';
import { getAuditLog } from '../data/repo';
import type { AuditEntry } from '../types';

const ADMIN_TABS = [
  { label: 'Overrides', to: '/admin' },
  { label: 'Outcomes', to: '/outcomes' },
  { label: 'Audit', to: '/audit' },
];

export default function Audit() {
  const [entries, setEntries] = useState<AuditEntry[]>(() => getAuditLog());

  useEffect(() => {
    const sync = () => setEntries(getAuditLog());
    window.addEventListener('zlt-role-change', sync);
    window.addEventListener('zlt-data-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('zlt-role-change', sync);
      window.removeEventListener('zlt-data-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader title="Audit" />

      <SectionTabs tabs={ADMIN_TABS} />

      {entries.length === 0 ? (
        <EmptyState message="No entries." />
      ) : (
        <TableWrapper>
          <thead>
            <tr>
              <TableTh>Timestamp</TableTh>
              <TableTh>Actor</TableTh>
              <TableTh>Role</TableTh>
              <TableTh>Action</TableTh>
              <TableTh>Entity</TableTh>
              <TableTh>ID</TableTh>
              <TableTh>Summary</TableTh>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => (
              <tr key={e.id} className="hover:bg-neutral-50">
                <TableTd mono nowrap>
                  {e.timestamp.replace('T', ' ').slice(0, 19)}
                </TableTd>
                <TableTd nowrap>{e.actor}</TableTd>
                <TableTd nowrap>
                  <StatusBadge>{e.role}</StatusBadge>
                </TableTd>
                <TableTd mono nowrap>
                  {e.action}
                </TableTd>
                <TableTd nowrap>{e.entityType}</TableTd>
                <TableTd mono nowrap>
                  {e.entityId}
                </TableTd>
                <TableTd>{e.summary}</TableTd>
              </tr>
            ))}
          </tbody>
        </TableWrapper>
      )}
    </div>
  );
}
