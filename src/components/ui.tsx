import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
            {idx > 0 ? <span className="text-slate-400">/</span> : null}
            {item.to && !isLast ? (
              <Link
                to={item.to}
                className="underline-offset-2 hover:text-blue-900 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
              >
                {item.label}
              </Link>
            ) : (
              <span className={isLast ? 'font-medium text-slate-900' : ''}>{item.label}</span>
            )}
          </span>
        );
      })}
    </nav>
  );
}

export interface PageHeaderProps {
  title: string;
  action?: ReactNode;
  badge?: ReactNode;
}

export function PageHeader({ title, action, badge }: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-[22px] leading-7 font-semibold tracking-tight text-slate-900">
          {title}
        </h1>
        {badge}
      </div>
      {action ? <div className="flex flex-wrap items-center gap-2">{action}</div> : null}
    </div>
  );
}

export interface TabItem {
  label: string;
  to: string;
}

export interface TabsProps {
  items: TabItem[];
}

export function Tabs({ items }: TabsProps) {
  return (
    <nav aria-label="Section navigation" className="flex flex-wrap gap-5 border-b border-slate-200">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end
          className={({ isActive }) =>
            `whitespace-nowrap border-b-2 pb-2 text-[14px] leading-5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 ${
              isActive
                ? 'border-blue-800 font-semibold text-blue-900'
                : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
            }`
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary';
}

export function Button({
  variant = 'secondary',
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center rounded-[4px] border px-3.5 py-1.5 text-[13px] leading-5 font-medium whitespace-nowrap transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800 disabled:cursor-not-allowed disabled:opacity-50';
  const styles =
    variant === 'primary'
      ? 'border-blue-800 bg-blue-800 text-white hover:border-blue-900 hover:bg-blue-900'
      : 'border-slate-200 bg-white text-slate-900 hover:border-slate-300 hover:bg-slate-50';

  return (
    <button
      type={type}
      className={`${base} ${styles} ${className}`.trim()}
      {...props}
    />
  );
}

export function TableWrapper({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-[4px] border border-slate-200 bg-white">
      <table className="w-full border-collapse text-left text-[13px] leading-5">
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
      className={`border-b border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-600 whitespace-nowrap ${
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
      className={`border-t border-slate-200 px-3 py-2 text-[13px] leading-5 text-slate-900 ${
        align === 'right' ? 'text-right tabular-nums' : 'text-left'
      } ${mono ? 'font-mono text-xs' : ''} ${nowrap ? 'whitespace-nowrap' : ''}`.trim()}
    >
      {children}
    </td>
  );
}

const STATUS_BADGE_MAP: Record<string, string> = {
  Draft: 'bg-slate-100 text-slate-700 border-slate-300',
  'AI Suggested': 'bg-blue-50 text-blue-800 border-blue-200',
  'User Confirmed': 'bg-blue-50 text-blue-900 border-blue-300',
  'Provider Accepted': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'Provider Rejected': 'bg-red-50 text-red-800 border-red-200',
  Completed: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  Placed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'In Process': 'bg-blue-50 text-blue-800 border-blue-200',
  Continuing: 'bg-slate-100 text-slate-700 border-slate-300',
  live: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'Offline estimate': 'bg-amber-50 text-amber-800 border-amber-200',
};

export function StatusBadge({ children }: { children: ReactNode }) {
  const key = typeof children === 'string' ? children : '';
  const colorClass =
    STATUS_BADGE_MAP[key] ?? 'bg-slate-100 text-slate-700 border-slate-300';

  return (
    <span
      className={`inline-flex items-center rounded-[4px] border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${colorClass}`}
    >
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

const GAP_BADGE_MAP: Record<GapLevel, string> = {
  High: 'bg-red-50 text-red-800 border-red-200',
  Medium: 'bg-amber-50 text-amber-800 border-amber-200',
  Low: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

export function GapBadge({ gap }: { gap: number }) {
  const level = getGapLevel(gap);
  return (
    <span
      className={`inline-flex items-center rounded-[4px] border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${GAP_BADGE_MAP[level]}`}
    >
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
    <div className="flex flex-col gap-1">
      <label
        htmlFor={htmlFor}
        className="text-[13px] leading-5 font-medium text-slate-900"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-xs font-medium text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export type StatBoxAccent = 'blue' | 'slate' | 'emerald' | 'amber' | 'red';

const STAT_ACCENT_MAP: Record<StatBoxAccent, string> = {
  blue: 'border-t-2 border-t-blue-800',
  slate: 'border-t-2 border-t-slate-400',
  emerald: 'border-t-2 border-t-emerald-700',
  amber: 'border-t-2 border-t-amber-600',
  red: 'border-t-2 border-t-red-700',
};

export interface StatBoxProps {
  label: string;
  value: ReactNode;
  accent?: StatBoxAccent;
}

export function StatBox({ label, value, accent }: StatBoxProps) {
  return (
    <div
      className={`rounded-[4px] border border-slate-200 bg-white px-4 py-3 ${
        accent ? STAT_ACCENT_MAP[accent] : ''
      }`.trim()}
    >
      <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
        {label}
      </div>
      <div className="mt-1 text-[22px] leading-7 font-semibold tabular-nums text-slate-900">
        {value}
      </div>
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-[4px] border border-slate-200 bg-white p-5 text-center text-[13px] leading-5 text-slate-600">
      {message}
    </div>
  );
}
