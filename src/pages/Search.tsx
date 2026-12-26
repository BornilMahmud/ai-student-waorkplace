import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  EmptyState,
  GapBadge,
  PageHeader,
  StatusBadge,
  SurfaceCard,
  TableTd,
  TableTh,
  TableWrapper,
} from '../components/ui';
import { getPrograms, getRequests, getSkills } from '../data/repo';

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const sync = () => setVersion((v) => v + 1);
    window.addEventListener('zlt-data-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('zlt-data-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const q = query.trim().toLowerCase();

  const { programs, skills, requests } = useMemo(() => {
    void version;
    const allPrograms = getPrograms();
    const allSkills = getSkills();
    const allRequests = getRequests();
    if (!q) {
      return { programs: [], skills: [], requests: [] };
    }
    return {
      programs: allPrograms.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q) ||
          p.department.toLowerCase().includes(q)
      ),
      skills: allSkills.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q)
      ),
      requests: allRequests.filter(
        (r) =>
          r.id.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.status.toLowerCase().includes(q)
      ),
    };
  }, [q, version]);

  const totalMatches = programs.length + skills.length + requests.length;

  return (
    <div className="space-y-6">
      <PageHeader title="Search" />

      <SurfaceCard>
        <input
          type="search"
          aria-label="Global search"
          placeholder="Search programs, skills, or requests..."
          value={query}
          onChange={(e) => {
            const val = e.target.value;
            setQuery(val);
            setSearchParams(val ? { q: val } : {}, { replace: true });
          }}
          className="w-full min-h-[48px] rounded-[14px] bg-surface-container px-4 text-[15px] text-on-surface placeholder:text-on-surface-variant"
        />
      </SurfaceCard>

      {!q ? (
        <EmptyState message="Enter a term to search across programs, skills, and requests." />
      ) : totalMatches === 0 ? (
        <EmptyState message={`No matches found for "${query}".`} />
      ) : (
        <div className="space-y-6">
          {programs.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-[18px] font-semibold text-on-surface">
                Programs ({programs.length})
              </h2>
              <TableWrapper>
                <thead>
                  <tr>
                    <TableTh>Code</TableTh>
                    <TableTh>Name</TableTh>
                    <TableTh>Department</TableTh>
                    <TableTh>State</TableTh>
                  </tr>
                </thead>
                <tbody>
                  {programs.map((p) => (
                    <tr key={p.id} className="transition-colors hover:bg-surface-container">
                      <TableTd mono nowrap>{p.code}</TableTd>
                      <TableTd>
                        <Link to={`/programs/${p.id}`} className="font-medium text-primary hover:underline">
                          {p.name}
                        </Link>
                      </TableTd>
                      <TableTd nowrap>{p.department}</TableTd>
                      <TableTd nowrap>{p.archived ? 'Archived' : 'Active'}</TableTd>
                    </tr>
                  ))}
                </tbody>
              </TableWrapper>
            </section>
          ) : null}

          {skills.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-[18px] font-semibold text-on-surface">
                Skills ({skills.length})
              </h2>
              <TableWrapper>
                <thead>
                  <tr>
                    <TableTh>Skill</TableTh>
                    <TableTh>Category</TableTh>
                    <TableTh>Level</TableTh>
                    <TableTh align="right">Priority</TableTh>
                  </tr>
                </thead>
                <tbody>
                  {skills.map((s) => (
                    <tr key={s.id} className="transition-colors hover:bg-surface-container">
                      <TableTd>
                        <Link to={`/skills/${s.id}`} className="font-medium text-primary hover:underline">
                          {s.name}
                        </Link>
                      </TableTd>
                      <TableTd nowrap>{s.category}</TableTd>
                      <TableTd nowrap><GapBadge gap={s.gap} /></TableTd>
                      <TableTd align="right" mono nowrap>{s.priorityScore}</TableTd>
                    </tr>
                  ))}
                </tbody>
              </TableWrapper>
            </section>
          ) : null}

          {requests.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-[18px] font-semibold text-on-surface">
                Requests ({requests.length})
              </h2>
              <TableWrapper>
                <thead>
                  <tr>
                    <TableTh>ID</TableTh>
                    <TableTh>Title</TableTh>
                    <TableTh>Status</TableTh>
                    <TableTh>Priority</TableTh>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((r) => (
                    <tr key={r.id} className="transition-colors hover:bg-surface-container">
                      <TableTd mono nowrap>{r.id}</TableTd>
                      <TableTd>
                        <Link to={`/requests/${r.id}`} className="font-medium text-primary hover:underline">
                          {r.title}
                        </Link>
                      </TableTd>
                      <TableTd nowrap><StatusBadge>{r.status}</StatusBadge></TableTd>
                      <TableTd nowrap>{r.priority}</TableTd>
                    </tr>
                  ))}
                </tbody>
              </TableWrapper>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
