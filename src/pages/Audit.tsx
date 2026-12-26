import { useEffect, useMemo, useState } from 'react';
import SectionTabs from '../components/SectionTabs';
import Pagination, { paginate } from '../components/Pagination';
import { usePersistedState } from '../hooks/usePersistedState';
import {
  Button,
  EmptyState,
  Field,
  PageHeader,
  StatusBadge,
  SurfaceCard,
  TableTd,
  TableTh,
  TableWrapper,
} from '../components/ui';
import { getAuditLog } from '../data/repo';
import type { AuditEntry, Role } from '../types';

const ADMIN_TABS = [
  { label: 'Overrides', to: '/admin' },
  { label: 'Outcomes', to: '/outcomes' },
  { label: 'Audit', to: '/audit' },
];

const CONTROL_CLASS =
  'w-full min-h-[44px] rounded-[14px] bg-surface-container px-4 py-2 text-[14px] leading-5 text-on-surface placeholder:text-on-surface-variant focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

export default function Audit() {
  const [entries, setEntries] = useState<AuditEntry[]>(() => getAuditLog());
  const [roleFilter, setRoleFilter] = usePersistedState<'All' | Role>('zlt_filter_audit_role', 'All');
  const [actionFilter, setActionFilter] = usePersistedState<string>('zlt_filter_audit_action', 'All');
  const [dateFrom, setDateFrom] = usePersistedState<string>('zlt_filter_audit_from', '');
  const [dateTo, setDateTo] = usePersistedState<string>('zlt_filter_audit_to', '');
  const [page, setPage] = useState<number>(1);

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

  const actionOptions = useMemo(() => {
    const unique = Array.from(new Set(entries.map((e) => e.action))).sort();
    return ['All', ...unique];
  }, [entries]);

  const filtered = useMemo(() => {
    return entries.filter((e) => {
      if (roleFilter !== 'All' && e.role !== roleFilter) return false;
      if (actionFilter !== 'All' && e.action !== actionFilter) return false;
      const day = e.timestamp.slice(0, 10);
      if (dateFrom && day < dateFrom) return false;
      if (dateTo && day > dateTo) return false;
      return true;
    });
  }, [entries, roleFilter, actionFilter, dateFrom, dateTo]);

  const paged = useMemo(() => paginate(filtered, page), [filtered, page]);

  const hasFilters =
    roleFilter !== 'All' || actionFilter !== 'All' || dateFrom !== '' || dateTo !== '';

  return (
    <div className="space-y-5">
      <PageHeader title="Audit" />

      <SectionTabs tabs={ADMIN_TABS} />

      <SurfaceCard className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
        <Field label="Role" htmlFor="audit-role">
          <select
            id="audit-role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'All' | Role)}
            className={CONTROL_CLASS}
          >
            <option value="All">All</option>
            <option value="User">User</option>
            <option value="Provider">Provider</option>
            <option value="Admin">Admin</option>
          </select>
        </Field>

        <Field label="Action" htmlFor="audit-action">
          <select
            id="audit-action"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className={CONTROL_CLASS}
          >
            {actionOptions.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </Field>

        <Field label="From Date" htmlFor="audit-from">
          <input
            id="audit-from"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className={CONTROL_CLASS}
          />
        </Field>

        <Field label="To Date" htmlFor="audit-to">
          <input
            id="audit-to"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className={CONTROL_CLASS}
          />
        </Field>

        <div>
          <Button
            variant="secondary"
            disabled={!hasFilters}
            onClick={() => {
              setRoleFilter('All');
              setActionFilter('All');
              setDateFrom('');
              setDateTo('');
            }}
            className="w-full"
          >
            Clear
          </Button>
        </div>
      </SurfaceCard>

      {filtered.length === 0 ? (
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
            {paged.slice.map((e, idx) => (
              <tr
                key={e.id}
                className={`${
                  idx % 2 === 1 ? 'bg-surface/40' : ''
                } transition-colors hover:bg-surface-container`}
              >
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

      <Pagination
        page={paged.page}
        totalPages={paged.totalPages}
        start={paged.start}
        end={paged.end}
        total={paged.total}
        onPageChange={setPage}
      />
    </div>
  );
}
