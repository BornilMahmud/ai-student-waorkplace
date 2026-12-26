import { createContext, useContext, useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes } from 'react-router-dom';
import type { Role } from './types';
import { getRole, setRole as persistRole } from './data/repo';
import Home from './pages/Home';
import Programs from './pages/Programs';
import SkillsMap from './pages/SkillsMap';
import Requests from './pages/Requests';
import RequestDetail from './pages/RequestDetail';
import Planner from './pages/Planner';
import Assistant from './pages/Assistant';
import Insights from './pages/Insights';
import Outcomes from './pages/Outcomes';
import Admin from './pages/Admin';
import Audit from './pages/Audit';
import Features from './pages/Features';
import Status from './pages/Status';

interface RoleContextValue {
  role: Role;
  setRole: (next: Role) => void;
}

const RoleContext = createContext<RoleContextValue>({
  role: 'User',
  setRole: () => {},
});

export function useRole(): RoleContextValue {
  return useContext(RoleContext);
}

const NAV_ITEMS: Array<{ to: string; label: string; end?: boolean }> = [
  { to: '/', label: 'Home', end: true },
  { to: '/programs', label: 'Programs' },
  { to: '/skills', label: 'Skills' },
  { to: '/requests', label: 'Requests' },
  { to: '/planner', label: 'Planner' },
  { to: '/assistant', label: 'Assistant' },
  { to: '/insights', label: 'Insights' },
  { to: '/outcomes', label: 'Outcomes' },
  { to: '/admin', label: 'Admin' },
  { to: '/audit', label: 'Audit' },
  { to: '/features', label: 'Features' },
  { to: '/status', label: 'Status' },
];

const ROLES: Role[] = ['User', 'Provider', 'Admin'];

export default function App() {
  const [role, setRoleState] = useState<Role>(() => getRole());

  const handleSetRole = (next: Role) => {
    persistRole(next);
    setRoleState(next);
    window.dispatchEvent(new CustomEvent('zlt-role-change', { detail: next }));
  };

  useEffect(() => {
    const syncRole = () => {
      setRoleState(getRole());
    };
    window.addEventListener('storage', syncRole);
    window.addEventListener('zlt-role-change', syncRole);
    window.addEventListener('zlt-data-change', syncRole);
    return () => {
      window.removeEventListener('storage', syncRole);
      window.removeEventListener('zlt-role-change', syncRole);
      window.removeEventListener('zlt-data-change', syncRole);
    };
  }, []);

  return (
    <RoleContext.Provider value={{ role, setRole: handleSetRole }}>
      <div className="min-h-screen bg-white text-neutral-900">
        <header className="border-b border-neutral-300 bg-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2">
            <nav
              aria-label="Primary"
              className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm"
            >
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    isActive
                      ? 'border-b-2 border-black py-1 font-semibold text-black'
                      : 'border-b-2 border-transparent py-1 text-neutral-700 hover:border-neutral-300 hover:text-black'
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="flex items-center gap-1" role="group" aria-label="Role switcher">
              <span className="mr-1 text-xs text-neutral-500">Role:</span>
              {ROLES.map((r) => {
                const active = role === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleSetRole(r)}
                    className={
                      active
                        ? 'border border-black bg-black px-2 py-1 text-xs font-medium text-white'
                        : 'border border-neutral-300 bg-white px-2 py-1 text-xs text-neutral-700 hover:border-black hover:text-black'
                    }
                  >
                    {r}
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/programs" element={<Programs />} />
            <Route path="/skills" element={<SkillsMap />} />
            <Route path="/requests" element={<Requests />} />
            <Route path="/requests/:id" element={<RequestDetail />} />
            <Route path="/planner" element={<Planner />} />
            <Route path="/assistant" element={<Assistant />} />
            <Route path="/insights" element={<Insights />} />
            <Route path="/outcomes" element={<Outcomes />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/audit" element={<Audit />} />
            <Route path="/features" element={<Features />} />
            <Route path="/status" element={<Status />} />
            <Route
              path="*"
              element={
                <div className="space-y-4">
                  <h1 className="text-2xl font-semibold text-black">Not Found</h1>
                  <div className="border border-neutral-300 bg-neutral-100 p-4 text-sm text-neutral-900">
                    Page not found.
                  </div>
                  <Link
                    to="/"
                    className="inline-block border border-neutral-300 bg-white px-3 py-1.5 text-sm text-black hover:border-black"
                  >
                    Back to Home
                  </Link>
                </div>
              }
            />
          </Routes>
        </main>
      </div>
    </RoleContext.Provider>
  );
}
