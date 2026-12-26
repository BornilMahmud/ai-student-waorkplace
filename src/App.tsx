import { createContext, useContext, useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { getRole, setRole as saveRole } from './data/repo';
import type { Role } from './types';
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
      <div className="min-h-screen flex flex-col bg-white text-black font-sans">
        <header className="border-b border-neutral-300 bg-white">
          <div className="mx-auto flex max-w-[1100px] flex-wrap items-center justify-between gap-4 px-5 py-4">
            <nav aria-label="Primary" className="flex flex-wrap items-center gap-2">
              {NAV_ITEMS.map((item) => {
                const active = isSectionActive(pathname, item.match);
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={`border px-3 py-1.5 text-sm whitespace-nowrap ${
                      active
                        ? 'border-black bg-black text-white'
                        : 'border-neutral-300 bg-white text-black hover:bg-neutral-100'
                    }`}
                  >
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>

            <div className="flex items-center gap-2">
              <span className="text-xs uppercase text-neutral-600">Role</span>
              <div className="flex border border-neutral-300" role="group" aria-label="Role">
                {ROLES.map((r, idx) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleRoleChange(r)}
                    className={`px-3 py-1.5 text-xs ${
                      idx > 0 ? 'border-l border-neutral-300' : ''
                    } ${
                      role === r
                        ? 'bg-black text-white'
                        : 'bg-white text-black hover:bg-neutral-100'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1100px] flex-1 px-5 py-8">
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
                <div className="space-y-4">
                  <h1 className="text-2xl font-semibold text-black">Not Found</h1>
                  <Link
                    to="/"
                    className="inline-block border border-neutral-900 bg-white px-4 py-2 text-sm text-black hover:bg-neutral-100"
                  >
                    Dashboard
                  </Link>
                </div>
              }
            />
          </Routes>
        </main>

        <footer className="border-t border-neutral-300 bg-white">
          <div className="mx-auto flex max-w-[1100px] items-center gap-6 px-5 py-4 text-xs">
            <Link to="/features" className="text-neutral-700 hover:text-black underline">
              Features
            </Link>
            <Link to="/status" className="text-neutral-700 hover:text-black underline">
              Status
            </Link>
          </div>
        </footer>
      </div>
    </RoleContext.Provider>
  );
}
