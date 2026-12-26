import { createContext, useContext, useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { getRole, setRole as saveRole } from './data/repo';
import type { Role } from './types';
import { EmptyState, PageHeader } from './components/ui';
import { ToastProvider } from './components/Toast';
import Home from './pages/Home';
import SkillsMap from './pages/SkillsMap';
import SkillDetail from './pages/SkillDetail';
import Programs from './pages/Programs';
import ProgramDetail from './pages/ProgramDetail';
import ProgramCompare from './pages/ProgramCompare';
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
      <ToastProvider>
        <div className="flex min-h-screen flex-col bg-slate-50 font-sans text-slate-900 lg:flex-row">
          {/* Desktop Left Sidebar */}
          <aside className="hidden lg:flex lg:w-56 lg:shrink-0 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white">
            <div className="border-b border-slate-200 px-4 py-4">
              <Link
                to="/"
                className="text-[15px] leading-5 font-semibold text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
              >
                Workforce Alignment
              </Link>
            </div>

            <nav aria-label="Primary" className="flex-1 space-y-0.5 px-2 py-3">
              {NAV_ITEMS.map((item) => {
                const active = isSectionActive(pathname, item.match);
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={`block rounded-[4px] border-l-2 px-3 py-2 text-[13px] leading-5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 ${
                      active
                        ? 'border-blue-800 bg-slate-50 font-semibold text-blue-900'
                        : 'border-transparent text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>

            <div className="space-y-3 border-t border-slate-200 p-4">
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Role
                </div>
                <div
                  className="grid grid-cols-3 overflow-hidden rounded-[4px] border border-slate-200"
                  role="group"
                  aria-label="Role"
                >
                  {ROLES.map((r, idx) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => handleRoleChange(r)}
                      className={`px-1.5 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-800 ${
                        idx > 0 ? 'border-l border-slate-200' : ''
                      } ${
                        role === r
                          ? 'bg-blue-800 text-white'
                          : 'bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1 border-t border-slate-200 pt-3 text-xs text-slate-600">
                <span className="font-medium text-slate-500">Demo data</span>
                <div className="flex items-center gap-3">
                  <Link
                    to="/features"
                    className="underline-offset-2 hover:text-blue-900 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
                  >
                    Features
                  </Link>
                  <Link
                    to="/status"
                    className="underline-offset-2 hover:text-blue-900 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
                  >
                    Status
                  </Link>
                </div>
              </div>
            </div>
          </aside>

          {/* Mobile Top Bar */}
          <header className="border-b border-slate-200 bg-white lg:hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <Link
                to="/"
                className="whitespace-nowrap text-[15px] leading-5 font-semibold text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
              >
                Workforce Alignment
              </Link>

              <div
                className="flex overflow-hidden rounded-[4px] border border-slate-200"
                role="group"
                aria-label="Role"
              >
                {ROLES.map((r, idx) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleRoleChange(r)}
                    className={`px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-800 ${
                      idx > 0 ? 'border-l border-slate-200' : ''
                    } ${
                      role === r
                        ? 'bg-blue-800 text-white'
                        : 'bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <nav
              aria-label="Primary mobile"
              className="flex flex-wrap items-center gap-4 border-t border-slate-200 px-4 py-2"
            >
              {NAV_ITEMS.map((item) => {
                const active = isSectionActive(pathname, item.match);
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={`whitespace-nowrap border-b-2 pb-1 text-[13px] leading-5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 ${
                      active
                        ? 'border-blue-800 font-semibold text-blue-900'
                        : 'border-transparent text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
          </header>

          {/* Main Content Area */}
          <div className="flex min-w-0 flex-1 flex-col">
            <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 py-6">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/skills" element={<SkillsMap />} />
                <Route path="/skills/:id" element={<SkillDetail />} />
                <Route path="/programs" element={<Programs />} />
                <Route path="/programs/compare" element={<ProgramCompare />} />
                <Route path="/programs/:id" element={<ProgramDetail />} />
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
                    <div className="space-y-4">
                      <PageHeader
                        title="Not Found"
                        action={
                          <Link
                            to="/"
                            className="inline-flex items-center justify-center rounded-[4px] border border-slate-200 bg-white px-3.5 py-1.5 text-[13px] leading-5 font-medium text-slate-900 hover:border-slate-300 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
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

            <footer className="border-t border-slate-200 bg-white lg:hidden">
              <div className="flex flex-wrap items-center gap-4 px-4 py-3 text-xs text-slate-600">
                <span className="font-medium text-slate-500">Demo data</span>
                <Link to="/features" className="underline-offset-2 hover:text-blue-900 hover:underline">
                  Features
                </Link>
                <Link to="/status" className="underline-offset-2 hover:text-blue-900 hover:underline">
                  Status
                </Link>
              </div>
            </footer>
          </div>
        </div>
      </ToastProvider>
    </RoleContext.Provider>
  );
}
