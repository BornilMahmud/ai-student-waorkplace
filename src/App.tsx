import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { getRole, getUnreadNotificationCount, setRole as saveRole } from './data/repo';
import type { Role } from './types';
import { BottomSheet, EmptyState, PageHeader } from './components/ui';
import DemoAccountSheet from './components/DemoAccountSheet';
import { ThemeProvider, ThemeToggle } from './components/ThemeContext';
import { ToastProvider } from './components/Toast';
import { getActiveDemoAccount } from './data/demoAccounts';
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
import Search from './pages/Search';
import Notifications from './pages/Notifications';
import Report from './pages/Report';
import Settings from './pages/Settings';
import Help from './pages/Help';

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

interface NavItem {
  label: string;
  to: string;
  match: string[];
  icon: (active: boolean) => ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Home',
    to: '/',
    match: ['/'],
    icon: (active) => (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.2 : 1.8}>
        <path d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5.5v-6.5h-5V21H4a1 1 0 01-1-1v-9.5z" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    label: 'Skills',
    to: '/skills',
    match: ['/skills', '/programs'],
    icon: (active) => (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.2 : 1.8}>
        <path d="M4 19V5a1 1 0 011-1h5l2 2h7a1 1 0 011 1v12a1 1 0 01-1 1H5a1 1 0 01-1-1z" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    label: 'Requests',
    to: '/requests',
    match: ['/requests'],
    icon: (active) => (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.2 : 1.8}>
        <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    label: 'AI',
    to: '/planner',
    match: ['/planner', '/assistant', '/insights'],
    icon: (active) => (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.2 : 1.8}>
        <path d="M12 3l2.4 5.6L20 11l-5.6 2.4L12 19l-2.4-5.6L4 11l5.6-2.4L12 3z" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    label: 'Admin',
    to: '/admin',
    match: ['/admin', '/outcomes', '/audit'],
    icon: (active) => (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.2 : 1.8}>
        <path d="M12 15.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7z" />
        <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
];

function RoleSelector({
  role,
  onChange,
}: {
  role: Role;
  onChange: (next: Role) => void;
}) {
  const activeIdx = Math.max(0, ROLES.indexOf(role));
  return (
    <div
      role="radiogroup"
      aria-label="Role"
      className="relative grid grid-cols-3 rounded-[14px] bg-surface-container p-1"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1 bottom-1 left-1 rounded-[10px] bg-surface-low transition-transform duration-200 ease-ios-spring"
        style={{
          width: 'calc((100% - 8px) / 3)',
          transform: `translateX(${activeIdx * 100}%)`,
        }}
      />
      {ROLES.map((r) => {
        const active = role === r;
        return (
          <button
            key={r}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(r)}
            className={`ios-press relative z-10 min-h-[36px] rounded-[10px] px-2 text-[12px] font-medium transition-colors ${
              active ? 'font-semibold text-on-surface' : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {r}
          </button>
        );
      })}
    </div>
  );
}

export default function App() {
  const [role, setRoleState] = useState<Role>(() => getRole());
  const [unreadCount, setUnreadCount] = useState<number>(() =>
    getUnreadNotificationCount(getRole())
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountsOpen, setAccountsOpen] = useState(false);
  const { pathname } = useLocation();
  const activeAccount = getActiveDemoAccount(role);

  useEffect(() => {
    const syncRole = () => {
      const nextRole = getRole();
      setRoleState(nextRole);
      setUnreadCount(getUnreadNotificationCount(nextRole));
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

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const handleRoleChange = (nextRole: Role) => {
    saveRole(nextRole);
    setRoleState(nextRole);
    window.dispatchEvent(new Event('zlt-role-change'));
  };

  return (
    <ThemeProvider>
      <RoleContext.Provider value={{ role, setRole: handleRoleChange }}>
        <ToastProvider>
          <div className="flex min-h-screen flex-col bg-surface text-on-surface lg:flex-row">
            {/* Desktop Left Inset Navigation Rail */}
            <aside className="hidden print:hidden lg:flex lg:w-[264px] lg:shrink-0 lg:flex-col lg:p-4">
              <div className="sticky top-4 flex h-[calc(100vh-32px)] flex-col rounded-[24px] bg-surface-low p-4">
                <div className="px-2 pb-5 pt-1">
                  <Link to="/" className="block rounded-[12px] py-1">
                    <div className="text-[17px] leading-5 font-bold tracking-tight text-on-surface">
                      Workforce Alignment
                    </div>
                    <div className="mt-1 text-[12px] text-on-surface-variant">
                      AI School &amp; Skills
                    </div>
                  </Link>
                </div>

                <nav aria-label="Primary" className="flex flex-1 flex-col gap-1">
                  {NAV_ITEMS.map((item) => {
                    const active = isSectionActive(pathname, item.match);
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        className={`ios-press flex min-h-[46px] items-center gap-3 rounded-[14px] px-3.5 text-[14px] transition-colors ${
                          active
                            ? 'bg-primary-container font-semibold text-on-primary-container'
                            : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                        }`}
                      >
                        {item.icon(active)}
                        <span>{item.label}</span>
                      </NavLink>
                    );
                  })}
                </nav>

                <div className="space-y-4 pt-4">
                  <button
                    type="button"
                    onClick={() => setAccountsOpen(true)}
                    className="ios-press flex w-full items-center justify-between gap-2 rounded-[16px] bg-surface-container px-3.5 py-2.5 text-left transition-colors hover:bg-surface-high"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-semibold text-on-surface">
                        {activeAccount.name}
                      </div>
                      <div className="truncate text-[11px] text-on-surface-variant">
                        {activeAccount.title} · Switch
                      </div>
                    </div>
                    <span aria-hidden="true" className="text-on-surface-variant">›</span>
                  </button>

                  <div className="space-y-1.5">
                    <div className="px-1 text-[12px] font-medium text-on-surface-variant">
                      Role
                    </div>
                    <RoleSelector role={role} onChange={handleRoleChange} />
                  </div>

                  <div className="space-y-1.5">
                    <div className="px-1 text-[12px] font-medium text-on-surface-variant">
                      Appearance
                    </div>
                    <ThemeToggle />
                  </div>

                  <div className="flex flex-col gap-0.5 rounded-[16px] bg-surface-container p-2">
                    <Link
                      to="/search"
                      className="ios-press flex min-h-[36px] items-center justify-between rounded-[10px] px-3 text-[13px] font-medium text-on-surface-variant hover:bg-surface-high hover:text-on-surface"
                    >
                      <span>Search</span>
                      <span aria-hidden="true" className="opacity-60">›</span>
                    </Link>
                    <Link
                      to="/notifications"
                      className="ios-press flex min-h-[36px] items-center justify-between rounded-[10px] px-3 text-[13px] font-medium text-on-surface-variant hover:bg-surface-high hover:text-on-surface"
                    >
                      <span>Notifications{unreadCount > 0 ? ` (${unreadCount})` : ''}</span>
                      <span aria-hidden="true" className="opacity-60">›</span>
                    </Link>
                    <Link
                      to="/report"
                      className="ios-press flex min-h-[36px] items-center justify-between rounded-[10px] px-3 text-[13px] font-medium text-on-surface-variant hover:bg-surface-high hover:text-on-surface"
                    >
                      <span>Report</span>
                      <span aria-hidden="true" className="opacity-60">›</span>
                    </Link>
                    <Link
                      to="/settings"
                      className="ios-press flex min-h-[36px] items-center justify-between rounded-[10px] px-3 text-[13px] font-medium text-on-surface-variant hover:bg-surface-high hover:text-on-surface"
                    >
                      <span>Settings</span>
                      <span aria-hidden="true" className="opacity-60">›</span>
                    </Link>
                    <Link
                      to="/help"
                      className="ios-press flex min-h-[36px] items-center justify-between rounded-[10px] px-3 text-[13px] font-medium text-on-surface-variant hover:bg-surface-high hover:text-on-surface"
                    >
                      <span>Help</span>
                      <span aria-hidden="true" className="opacity-60">›</span>
                    </Link>
                    <Link
                      to="/features"
                      className="ios-press flex min-h-[36px] items-center justify-between rounded-[10px] px-3 text-[13px] font-medium text-on-surface-variant hover:bg-surface-high hover:text-on-surface"
                    >
                      <span>Features</span>
                      <span aria-hidden="true" className="opacity-60">›</span>
                    </Link>
                    <Link
                      to="/status"
                      className="ios-press flex min-h-[36px] items-center justify-between rounded-[10px] px-3 text-[13px] font-medium text-on-surface-variant hover:bg-surface-high hover:text-on-surface"
                    >
                      <span>System Status</span>
                      <span aria-hidden="true" className="opacity-60">›</span>
                    </Link>
                    <div className="px-3 pt-1 pb-0.5 text-[11px] font-medium text-on-surface-variant opacity-80">
                      Demo data
                    </div>
                  </div>
                </div>
              </div>
            </aside>

            {/* Mobile Top Header */}
            <header className="flex items-center justify-between gap-3 px-4 pb-2 pt-safe print:hidden lg:hidden">
              <Link to="/" className="min-w-0">
                <div className="truncate text-[17px] leading-5 font-bold tracking-tight text-on-surface">
                  Workforce Alignment
                </div>
              </Link>
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label="Open menu"
                className="ios-press inline-flex min-h-[44px] items-center gap-2 rounded-[14px] bg-surface-low px-3.5 text-[14px] font-medium text-on-surface hover:bg-surface-container"
              >
                <span>{role}</span>
                <svg className="h-4 w-4 text-on-surface-variant" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3.5 6h13M3.5 10h13M3.5 14h13" strokeLinecap="round" />
                </svg>
              </button>
            </header>

            {/* Main Content Area */}
            <div className="flex min-w-0 flex-1 flex-col">
              <main
                key={pathname}
                className="ios-page-enter mx-auto w-full max-w-[1120px] flex-1 px-4 pb-28 pt-3 sm:px-6 lg:px-8 lg:pb-10 lg:pt-8"
              >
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
                  <Route path="/search" element={<Search />} />
                  <Route path="/notifications" element={<Notifications />} />
                  <Route path="/report" element={<Report />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/help" element={<Help />} />
                  <Route
                    path="*"
                    element={
                      <div className="space-y-5">
                        <PageHeader
                          title="Not Found"
                          subtitle="The requested page could not be found."
                          action={
                            <Link
                              to="/"
                              className="ios-press inline-flex min-h-[44px] items-center justify-center rounded-[14px] bg-primary px-4 text-[14px] font-medium text-on-primary"
                            >
                              Go Home
                            </Link>
                          }
                        />
                        <EmptyState message="Page not found." />
                      </div>
                    }
                  />
                </Routes>
              </main>
            </div>

            {/* Mobile Solid Bottom Navigation Bar (No Glass/Blur) */}
            <nav
              aria-label="Primary mobile"
              className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 bg-surface-low px-2 pt-2 pb-safe print:hidden lg:hidden"
            >
              {NAV_ITEMS.map((item) => {
                const active = isSectionActive(pathname, item.match);
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={`ios-press flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-[14px] px-1 text-[11px] transition-colors ${
                      active
                        ? 'bg-primary-container font-semibold text-on-primary-container'
                        : 'text-on-surface-variant'
                    }`}
                  >
                    {item.icon(active)}
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            {/* Mobile Settings & Menu Bottom Sheet */}
            <BottomSheet
              open={menuOpen}
              onClose={() => setMenuOpen(false)}
              title="Menu"
            >
              <div className="space-y-5">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setAccountsOpen(true);
                  }}
                  className="ios-press flex w-full items-center justify-between gap-2 rounded-[18px] bg-surface-container px-4 py-3 text-left transition-colors hover:bg-surface-high"
                >
                  <div className="min-w-0">
                    <div className="truncate text-[14px] font-semibold text-on-surface">
                      {activeAccount.name}
                    </div>
                    <div className="truncate text-[12px] text-on-surface-variant">
                      {activeAccount.title} · Demo accounts
                    </div>
                  </div>
                  <span aria-hidden="true" className="text-on-surface-variant">›</span>
                </button>

                <div className="space-y-2">
                  <div className="px-1 text-[13px] font-medium text-on-surface-variant">
                    Role
                  </div>
                  <RoleSelector role={role} onChange={handleRoleChange} />
                </div>

                <div className="space-y-2">
                  <div className="px-1 text-[13px] font-medium text-on-surface-variant">
                    Appearance
                  </div>
                  <ThemeToggle />
                </div>

                <div className="flex flex-col gap-1 rounded-[20px] bg-surface-container p-2">
                  <Link
                    to="/search"
                    className="ios-press flex min-h-[44px] items-center justify-between rounded-[14px] px-4 text-[15px] font-medium text-on-surface hover:bg-surface-high"
                  >
                    <span>Search</span>
                    <span aria-hidden="true" className="text-on-surface-variant">›</span>
                  </Link>
                  <Link
                    to="/notifications"
                    className="ios-press flex min-h-[44px] items-center justify-between rounded-[14px] px-4 text-[15px] font-medium text-on-surface hover:bg-surface-high"
                  >
                    <span>Notifications{unreadCount > 0 ? ` (${unreadCount})` : ''}</span>
                    <span aria-hidden="true" className="text-on-surface-variant">›</span>
                  </Link>
                  <Link
                    to="/report"
                    className="ios-press flex min-h-[44px] items-center justify-between rounded-[14px] px-4 text-[15px] font-medium text-on-surface hover:bg-surface-high"
                  >
                    <span>Report</span>
                    <span aria-hidden="true" className="text-on-surface-variant">›</span>
                  </Link>
                  <Link
                    to="/settings"
                    className="ios-press flex min-h-[44px] items-center justify-between rounded-[14px] px-4 text-[15px] font-medium text-on-surface hover:bg-surface-high"
                  >
                    <span>Settings</span>
                    <span aria-hidden="true" className="text-on-surface-variant">›</span>
                  </Link>
                  <Link
                    to="/help"
                    className="ios-press flex min-h-[44px] items-center justify-between rounded-[14px] px-4 text-[15px] font-medium text-on-surface hover:bg-surface-high"
                  >
                    <span>Help</span>
                    <span aria-hidden="true" className="text-on-surface-variant">›</span>
                  </Link>
                  <Link
                    to="/features"
                    className="ios-press flex min-h-[44px] items-center justify-between rounded-[14px] px-4 text-[15px] font-medium text-on-surface hover:bg-surface-high"
                  >
                    <span>Features</span>
                    <span aria-hidden="true" className="text-on-surface-variant">›</span>
                  </Link>
                  <Link
                    to="/status"
                    className="ios-press flex min-h-[44px] items-center justify-between rounded-[14px] px-4 text-[15px] font-medium text-on-surface hover:bg-surface-high"
                  >
                    <span>System Status</span>
                    <span aria-hidden="true" className="text-on-surface-variant">›</span>
                  </Link>
                  <div className="px-4 pt-1 pb-1 text-[12px] font-medium text-on-surface-variant opacity-80">
                    Demo data
                  </div>
                </div>
              </div>
            </BottomSheet>

            <DemoAccountSheet
              open={accountsOpen}
              onClose={() => setAccountsOpen(false)}
              role={role}
              onSwitchRole={handleRoleChange}
            />
          </div>
        </ToastProvider>
      </RoleContext.Provider>
    </ThemeProvider>
  );
}
