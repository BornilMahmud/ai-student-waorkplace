import type { Role } from '../types';

export interface DemoAccount {
  id: string;
  name: string;
  title: string;
  role: Role;
  summary: string;
  startRoute: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: 'demo-student',
    name: 'Maya Patel',
    title: 'Student / Faculty',
    role: 'User',
    summary: 'Create requests, run AI suggestions, edit proposals, and confirm.',
    startRoute: '/requests/REQ-103',
  },
  {
    id: 'demo-provider',
    name: 'David Chen',
    title: 'Industry Partner',
    role: 'Provider',
    summary: 'Review confirmed requests and accept or reject with a note.',
    startRoute: '/requests/REQ-102',
  },
  {
    id: 'demo-admin',
    name: 'Sarah Brooks',
    title: 'Dean / Admin',
    role: 'Admin',
    summary: 'Complete accepted requests, override status, edit outcomes, and reset.',
    startRoute: '/admin',
  },
];

const ACCOUNT_STORAGE_KEY = 'zlt_demo_account';

export function getActiveDemoAccount(role: Role): DemoAccount {
  if (typeof window !== 'undefined') {
    const storedId = window.localStorage.getItem(ACCOUNT_STORAGE_KEY);
    const byId = DEMO_ACCOUNTS.find((a) => a.id === storedId && a.role === role);
    if (byId) return byId;
  }
  return DEMO_ACCOUNTS.find((a) => a.role === role) ?? DEMO_ACCOUNTS[0];
}

export function setActiveDemoAccount(account: DemoAccount): void {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(ACCOUNT_STORAGE_KEY, account.id);
  }
}
