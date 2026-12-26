import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { NavLink } from 'react-router-dom';

export interface PageHeaderProps {
  title: string;
  action?: ReactNode;
  badge?: ReactNode;
}

export function PageHeader({ title, action, badge }: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-300 pb-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-[24px] leading-8 font-semibold tracking-tight text-black">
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
    <nav aria-label="Section navigation" className="flex flex-wrap gap-6 border-b border-neutral-300">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end
          className={({ isActive }) =>
            `whitespace-nowrap border-b-2 pb-2.5 text-[14px] leading-5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
              isActive
                ? 'border-black font-semibold text-black'
                : 'border-transparent text-neutral-600 hover:border-neutral-400 hover:text-black'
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
    'inline-flex items-center justify-center rounded-[6px] border px-4 py-2 text-[14px] leading-5 font-medium whitespace-nowrap transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:cursor-not-allowed disabled:opacity-50';
  const styles =
    variant === 'primary'
      ? 'border-black bg-black text-white hover:bg-neutral-800'
      : 'border-neutral-300 bg-white text-black hover:border-neutral-400 hover:bg-neutral-50';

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
    <div className="overflow-x-auto rounded-[6px] border border-neutral-300 bg-white">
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
      className={`border-b border-neutral-300 bg-neutral-50 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-neutral-700 whitespace-nowrap ${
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
      className={`border-t border-neutral-200 px-4 py-3 text-[14px] leading-5 text-neutral-900 ${
        align === 'right' ? 'text-right tabular-nums' : 'text-left'
      } ${mono ? 'font-mono text-xs' : ''} ${nowrap ? 'whitespace-nowrap' : ''}`.trim()}
    >
      {children}
    </td>
  );
}

export function StatusBadge({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-[4px] border border-neutral-300 bg-neutral-50 px-2 py-0.5 text-xs font-medium text-neutral-900 whitespace-nowrap">
      {children}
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
        className="text-[14px] leading-5 font-medium text-neutral-900"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-xs font-medium text-black">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export interface StatBoxProps {
  label: string;
  value: ReactNode;
}

export function StatBox({ label, value }: StatBoxProps) {
  return (
    <div className="rounded-[6px] border border-neutral-300 bg-white p-6">
      <div className="text-xs font-medium uppercase tracking-wide text-neutral-600">
        {label}
      </div>
      <div className="mt-2 text-[24px] leading-8 font-semibold tabular-nums text-black">
        {value}
      </div>
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-[6px] border border-neutral-300 bg-neutral-50 p-6 text-center text-[14px] leading-5 text-neutral-700">
      {message}
    </div>
  );
}
