import { useNavigate } from 'react-router-dom';
import {
  DEMO_ACCOUNTS,
  getActiveDemoAccount,
  setActiveDemoAccount,
  type DemoAccount,
} from '../data/demoAccounts';
import { useToast } from './Toast';
import { BottomSheet } from './ui';
import type { Role } from '../types';

interface DemoAccountSheetProps {
  open: boolean;
  onClose: () => void;
  role: Role;
  onSwitchRole: (role: Role) => void;
}

const JUDGE_LINKS = [
  { label: 'Skills & what-if slider', to: '/skills' },
  { label: '12-week AI planner', to: '/planner' },
  { label: 'Cited policy assistant', to: '/assistant' },
  { label: 'Outcome insights', to: '/insights' },
  { label: 'Audit log', to: '/audit' },
  { label: 'Test claims (F01-F10)', to: '/features' },
];

export default function DemoAccountSheet({
  open,
  onClose,
  role,
  onSwitchRole,
}: DemoAccountSheetProps) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const active = getActiveDemoAccount(role);

  const handleSelect = (account: DemoAccount) => {
    setActiveDemoAccount(account);
    onSwitchRole(account.role);
    onClose();
    showToast(`Signed in as ${account.name} (${account.role})`);
    navigate(account.startRoute);
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Demo accounts">
      <div className="space-y-5">
        <div className="space-y-2">
          {DEMO_ACCOUNTS.map((account) => {
            const isActive = account.id === active.id;
            return (
              <button
                key={account.id}
                type="button"
                onClick={() => handleSelect(account)}
                className={`ios-press flex w-full flex-col items-start gap-1 rounded-[18px] p-4 text-left transition-colors ${
                  isActive
                    ? 'bg-primary-container text-on-primary-container'
                    : 'bg-surface-container text-on-surface hover:bg-surface-high'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-[15px] font-semibold">{account.name}</span>
                  <span className="text-[12px] font-semibold opacity-80">
                    {isActive ? 'Active' : account.role}
                  </span>
                </div>
                <div className="text-[13px] font-medium opacity-85">{account.title}</div>
                <div className="text-[12px] leading-4 opacity-75">{account.summary}</div>
              </button>
            );
          })}
        </div>

        <div className="space-y-2">
          <div className="px-1 text-[12px] font-semibold uppercase tracking-wide text-on-surface-variant">
            Quick tour
          </div>
          <div className="flex flex-col gap-1 rounded-[18px] bg-surface-container p-2">
            {JUDGE_LINKS.map((item) => (
              <button
                key={item.to}
                type="button"
                onClick={() => {
                  onClose();
                  navigate(item.to);
                }}
                className="ios-press flex min-h-[42px] items-center justify-between rounded-[12px] px-3 text-left text-[14px] text-on-surface hover:bg-surface-high"
              >
                <span>{item.label}</span>
                <span aria-hidden="true" className="text-on-surface-variant">›</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}
