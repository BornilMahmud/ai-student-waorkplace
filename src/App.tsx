import { createContext, useContext, useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { getRole, setRole as saveRole } from './data/repo';
import type { Role } from './types';
import { EmptyState, PageHeader } from './components/ui';
import Home from './pages/Home';
import SkillsMap from './pages/SkillsMap';
import Programs from './pages/Programs';
import Requests from './pages/Requests';
import RequestDetail from './pages/RequestDetail';
import Planner from './pages/Planner';
import Assistant from './pages/Assistant';
import Insights from './pages/Insights';
import Admin from './pages/Admin';
import Outcomes from './pages/Outcomes';
import Audit from './pages/Audit';
import Features from './pages/Features';
import Status from './pages/Status';

interface RoleContextValue {
  role: Role;
  setRole: (role: Role) => void;
}

const RoleContext = createContext<RoleContextValue | null>(null);

export function useRole(): RoleContextValue {
  const ctx = useContext(RoleContext);
  if (!ctx) {
    throw new Error('useRole must be used inside RoleContext');
  }
  return ctx;
}

const ROLES: Role[] = ['User', 'Provider', 'Admin'];

function isSectionActive(pathname: string, prefixes: string[]): boolean {
  return prefixes.some((p) =>
    p === '/' ? pathname === '/' : pathname === p || pathname.startsWith(`${p}/`)
  );
}

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/', match: ['/'] },
  { label: 'Skills', to: '/skills', match: ['/skills', '/programs'] },
  { label: 'Requests', to: '/requests', match: ['/requests'] },
  { label: 'AI', to: '/planner', match: ['/planner', '/assistant', '/insights'] },
  { label: 'Admin', to: '/admin', match: ['/admin', '/outcomes', '/audit'] },
];

export default function App() {
  const [role, setRoleState] = useState<Role>(() => getRole());
  const { pathname } = useLocation();

  useEffect(() => {
    const syncRole = () => setRoleState(getRole());
    window.addEventListener('storage', syncRole);
    window.addEventListener('zlt-role-change', syncRole);
    window.addEventListener('zlt-data-change', syncRole);
    return () => {
      window.removeEventListener('storage', syncRole);
      window.removeEventListener('zlt-role-change', syncRole);
      window.removeEventListener('zlt-data-change', syncRole);
    };
  }, []);

  const handleRoleChange = (nextRole: Role) => {
    saveRole(nextRole);
    setRoleState(nextRole);
    window.dispatchEvent(new Event('zlt-role-change'));
  };

  return (
    <RoleContext.Provider value={{ role, setRole: handleRoleChange }}>
      <div className="flex min-h-screen flex-col bg-white font-sans text-black">
        <header className="border-b border-neutral-300 bg-white">
          <div className="mx-auto flex max-w-[1100px] flex-wrap items-center justify-between gap-4 px-4 py-4">
            <div className="flex flex-wrap items-center gap-6">
              <Link
                to="/"
                className="whitespace-nowrap text-[16px] leading-6 font-semibold text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
              >
                Workforce Alignment
              </Link>

              <nav aria-label="Primary" className="flex flex-wrap items-center gap-6">
                {NAV_ITEMS.map((item) => {
                  const active = isSectionActive(pathname, item.match);
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={`whitespace-nowrap border-b-2 pb-1 text-[14px] leading-5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
                        active
                          ? 'border-black font-semibold text-black'
                          : 'border-transparent text-neutral-600 hover:border-neutral-400 hover:text-black'
                      }`}
                    >
                      {item.label}
                    </NavLink>
                  );
                })}
              </nav>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-medium uppercase tracking-wide text-neutral-600">
                Role
              </span>
              <div
                className="flex overflow-hidden rounded-[6px] border border-neutral-300"
                role="group"
                aria-label="Role"
              >
                {ROLES.map((r, idx) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleRoleChange(r)}
                    className={`px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-black ${
                      idx > 0 ? 'border-l border-neutral-300' : ''
                    } ${
                      role === r
                        ? 'bg-black text-white'
                        : 'bg-white text-black hover:bg-neutral-50'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1100px] flex-1 px-4 py-8">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/skills" element={<SkillsMap />} />
            <Route path="/programs" element={<Programs />} />
            <Route path="/requests" element={<Requests />} />
            <Route path="/requests/:id" element={<RequestDetail />} />
            <Route path="/planner" element={<Planner />} />
            <Route path="/assistant" element={<Assistant />} />
            <Route path="/insights" element={<Insights />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/outcomes" element={<Outcomes />} />
            <Route path="/audit" element={<Audit />} />
            <Route path="/features" element={<Features />} />
            <Route path="/status" element={<Status />} />
            <Route
              path="*"
              element={
                <div className="space-y-6">
                  <PageHeader
                    title="Not Found"
                    action={
                      <Link
                        to="/"
                        className="inline-flex items-center justify-center rounded-[6px] border border-neutral-300 bg-white px-4 py-2 text-[14px] leading-5 font-medium text-black hover:border-neutral-400 hover:bg-neutral-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                      >
                        Dashboard
                      </Link>
                    }
                  />
                  <EmptyState message="Page not found." />
                </div>
              }
            />
          </Routes>
        </main>

        <footer className="border-t border-neutral-300 bg-white">
          <div className="mx-auto flex max-w-[1100px] flex-wrap items-center gap-6 px-4 py-4 text-[14px] leading-5">
            <Link
              to="/features"
              className="text-neutral-700 underline hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
            >
              Features
            </Link>
            <Link
              to="/status"
              className="text-neutral-700 underline hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
            >
              Status
            </Link>
          </div>
        </footer>
      </div>
    </RoleContext.Provider>
  );
}
