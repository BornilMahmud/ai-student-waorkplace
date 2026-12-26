import {
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="flex flex-wrap items-center gap-1.5 text-[13px] text-on-surface-variant"
    >
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
            {idx > 0 ? (
              <svg
                aria-hidden="true"
                className="h-3.5 w-3.5 opacity-60"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M7.5 4.5L13 10l-5.5 5.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : null}
            {item.to && !isLast ? (
              <Link
                to={item.to}
                className="rounded-[8px] px-1 py-0.5 transition-colors hover:bg-surface-container hover:text-primary"
              >
                {item.label}
              </Link>
            ) : (
              <span className={isLast ? 'font-medium text-on-surface' : ''}>{item.label}</span>
            )}
          </span>
        );
      })}
    </nav>
  );
}

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  badge?: ReactNode;
}

export function PageHeader({ title, subtitle, action, badge }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 pb-1">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[28px] leading-[34px] font-bold tracking-tight text-on-surface sm:text-[32px] sm:leading-[38px]">
            {title}
          </h1>
          {badge}
        </div>
        {subtitle ? (
          <p className="text-[14px] leading-5 text-on-surface-variant">{subtitle}</p>
        ) : null}
      </div>
      {action ? <div className="flex flex-wrap items-center gap-2.5">{action}</div> : null}
    </header>
  );
}

export interface TabItem {
  label: string;
  to: string;
}

export interface TabsProps {
  items: TabItem[];
}

/**
 * Replaces horizontal row tab menus with a clean, borderless contextual
 * section switcher menu (iOS popover on desktop, bottom action sheet on mobile).
 */
export function Tabs({ items }: TabsProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeItem =
    items.find((item) => item.to === pathname) ??
    items.find((item) => item.to !== '/' && pathname.startsWith(`${item.to}/`)) ??
    items[0];

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [open]);

  if (!items.length) return null;

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="ios-press inline-flex min-h-[44px] items-center gap-2.5 rounded-[14px] bg-surface-low px-4 py-2 text-[14px] font-medium text-on-surface hover:bg-surface-container"
      >
        <span className="text-on-surface-variant">View</span>
        <span className="font-semibold text-primary">{activeItem?.label}</span>
        <svg
          aria-hidden="true"
          className={`h-4 w-4 text-on-surface-variant transition-transform duration-200 ease-ios-spring ${
            open ? 'rotate-180' : ''
          }`}
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M5.5 7.5L10 12l4.5-4.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open ? (
        <>
          {/* Mobile bottom sheet */}
          <div className="fixed inset-0 z-50 flex items-end sm:hidden">
            <div
              className="ios-scrim-enter fixed inset-0 bg-scrim"
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <div
              role="menu"
              aria-label="Section menu"
              className="ios-sheet-enter relative z-10 w-full rounded-t-[28px] bg-surface-low px-4 pt-3 pb-safe"
            >
              <div className="mx-auto mb-3 h-1 w-9 rounded-[2px] bg-surface-high" />
              <div className="px-2 pb-2 text-[13px] font-semibold text-on-surface-variant">
                Switch view
              </div>
              <div className="flex flex-col gap-1.5">
                {items.map((item) => {
                  const isActive = item.to === activeItem?.to;
                  return (
                    <button
                      key={item.to}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setOpen(false);
                        navigate(item.to);
                      }}
                      className={`ios-press flex min-h-[48px] w-full items-center justify-between rounded-[14px] px-4 text-left text-[15px] transition-colors ${
                        isActive
                          ? 'bg-primary-container font-semibold text-on-primary-container'
                          : 'bg-surface-container text-on-surface hover:bg-surface-high'
                      }`}
                    >
                      <span>{item.label}</span>
                      {isActive ? (
                        <svg
                          aria-hidden="true"
                          className="h-4 w-4"
                          viewBox="0 0 20 20"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.4"
                        >
                          <path d="M4.5 10.5l3.5 3.5 7.5-8" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Desktop popover menu */}
          <div
            role="menu"
            aria-label="Section menu"
            className="ios-popover-enter absolute left-0 top-[calc(100%+8px)] z-40 hidden min-w-[216px] flex-col gap-1 rounded-[18px] bg-surface-low p-1.5 sm:flex"
            style={{ outline: 'none' }}
          >
            {items.map((item) => {
              const isActive = item.to === activeItem?.to;
              return (
                <button
                  key={item.to}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    navigate(item.to);
                  }}
                  className={`ios-press flex min-h-[42px] w-full items-center justify-between rounded-[12px] px-3.5 text-left text-[14px] transition-colors ${
                    isActive
                      ? 'bg-primary-container font-semibold text-on-primary-container'
                      : 'text-on-surface hover:bg-surface-container'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive ? (
                    <svg
                      aria-hidden="true"
                      className="h-4 w-4"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                    >
                      <path d="M4.5 10.5l3.5 3.5 7.5-8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : null}
                </button>
              );
            })}
          </div>
        </>
      ) : null}
    </div>
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'tonal' | 'danger';
}

export function Button({
  variant = 'secondary',
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  const base =
    'ios-press inline-flex min-h-[44px] items-center justify-center rounded-[14px] px-4 py-2 text-[14px] leading-5 font-medium whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-45';
  const styles =
    variant === 'primary'
      ? 'bg-primary text-on-primary hover:opacity-90'
      : variant === 'tonal'
      ? 'bg-primary-container text-on-primary-container hover:opacity-90'
      : variant === 'danger'
      ? 'bg-danger-container text-on-danger-container hover:opacity-90'
      : 'bg-surface-container text-on-surface hover:bg-surface-high';

  return (
    <button
      type={type}
      className={`${base} ${styles} ${className}`.trim()}
      {...props}
    />
  );
}

export function SurfaceCard({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-[20px] bg-surface-low p-5 ${className}`.trim()}>
      {children}
    </div>
  );
}

export function BottomSheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div
        className="ios-scrim-enter fixed inset-0 bg-scrim"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="ios-sheet-enter relative z-10 max-h-[88vh] w-full overflow-y-auto rounded-t-[28px] bg-surface-low px-5 pt-3 pb-safe sm:max-w-md sm:rounded-[28px] sm:pb-6"
      >
        <div className="mx-auto mb-3 h-1 w-9 rounded-[2px] bg-surface-high sm:hidden" />
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-[18px] font-semibold text-on-surface">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="ios-press inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-[12px] bg-surface-container text-on-surface-variant hover:bg-surface-high hover:text-on-surface"
            aria-label="Close"
          >
            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function TableWrapper({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-[20px] bg-surface-low">
      <table className="w-full border-collapse text-left text-[14px] leading-5">
        {children}
      </table>
    </div>
  );
}

export interface TableThProps {
  align?: 'left' | 'right';
  children: ReactNode;
}

export function TableTh({ align = 'left', children }: TableThProps) {
  return (
    <th
      scope="col"
      className={`bg-surface-container px-4 py-3 text-[12px] font-semibold uppercase tracking-wide text-on-surface-variant whitespace-nowrap ${
        align === 'right' ? 'text-right' : 'text-left'
      }`}
    >
      {children}
    </th>
  );
}

export interface TableTdProps {
  align?: 'left' | 'right';
  mono?: boolean;
  nowrap?: boolean;
  children: ReactNode;
}

export function TableTd({
  align = 'left',
  mono = false,
  nowrap = false,
  children,
}: TableTdProps) {
  return (
    <td
      className={`px-4 py-3.5 text-[14px] leading-5 text-on-surface ${
        align === 'right' ? 'text-right tabular-nums' : 'text-left'
      } ${mono ? 'font-mono text-[13px]' : ''} ${nowrap ? 'whitespace-nowrap' : ''}`.trim()}
    >
      {children}
    </td>
  );
}

const STATUS_TEXT_MAP: Record<string, string> = {
  Draft: 'text-on-surface-variant',
  'AI Suggested': 'text-primary',
  'User Confirmed': 'text-primary',
  'Provider Accepted': 'text-success',
  'Provider Rejected': 'text-danger',
  Completed: 'text-success',
  Cancelled: 'text-on-surface-variant',
  Placed: 'text-success',
  'In Process': 'text-primary',
  Continuing: 'text-on-surface-variant',
  live: 'text-success',
  'Offline estimate': 'text-warn',
};

/**
 * Quiet inline status text label — no pill badges, no capsule borders, no pulsing dots.
 */
export function StatusBadge({ children }: { children: ReactNode }) {
  const key = typeof children === 'string' ? children : '';
  const colorClass = STATUS_TEXT_MAP[key] ?? 'text-on-surface-variant';

  return (
    <span className={`inline-flex items-center text-[13px] font-semibold whitespace-nowrap ${colorClass}`}>
      {children}
    </span>
  );
}

export type GapLevel = 'High' | 'Medium' | 'Low';

export function getGapLevel(gap: number): GapLevel {
  if (gap >= 30) return 'High';
  if (gap >= 15) return 'Medium';
  return 'Low';
}

const GAP_TEXT_MAP: Record<GapLevel, string> = {
  High: 'text-danger',
  Medium: 'text-warn',
  Low: 'text-success',
};

/**
 * Quiet inline gap severity label — no pill capsule badges or borders.
 */
export function GapBadge({ gap }: { gap: number }) {
  const level = getGapLevel(gap);
  return (
    <span className={`inline-flex items-center text-[13px] font-semibold whitespace-nowrap ${GAP_TEXT_MAP[level]}`}>
      {level}
    </span>
  );
}

export interface FieldProps {
  label: string;
  htmlFor?: string;
  error?: string;
  children: ReactNode;
}

export function Field({ label, htmlFor, error, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={htmlFor}
        className="text-[13px] leading-5 font-medium text-on-surface-variant"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-[13px] font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export type StatBoxAccent = 'blue' | 'slate' | 'emerald' | 'amber' | 'red';

const STAT_VALUE_MAP: Record<StatBoxAccent, string> = {
  blue: 'text-primary',
  slate: 'text-on-surface',
  emerald: 'text-success',
  amber: 'text-warn',
  red: 'text-danger',
};

export interface StatBoxProps {
  label: string;
  value: ReactNode;
  accent?: StatBoxAccent;
}

export function StatBox({ label, value, accent = 'slate' }: StatBoxProps) {
  return (
    <div className="rounded-[20px] bg-surface-low px-5 py-4">
      <div className="text-[12px] font-medium text-on-surface-variant">{label}</div>
      <div
        className={`mt-1.5 text-[26px] leading-8 font-bold tracking-tight tabular-nums ${STAT_VALUE_MAP[accent]}`}
      >
        {value}
      </div>
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-[20px] bg-surface-low px-6 py-8 text-center text-[14px] leading-5 text-on-surface-variant">
      {message}
    </div>
  );
}
