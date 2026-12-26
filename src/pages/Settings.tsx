import { useState, type FormEvent } from 'react';
import { useToast } from '../components/Toast';
import { Button, Field, PageHeader, SurfaceCard } from '../components/ui';
import { getSettings, updateSettings } from '../data/repo';
import { useUnsavedWarning } from '../hooks/useUnsavedWarning';
import type { Role } from '../types';

const INPUT_CLASS =
  'w-full min-h-[44px] rounded-[14px] bg-surface-container px-4 py-2.5 text-[14px] text-on-surface';

export default function Settings() {
  const { showToast } = useToast();
  const initial = getSettings();
  const [displayName, setDisplayName] = useState(initial.displayName);
  const [defaultRole, setDefaultRole] = useState<Role>(initial.defaultRole);
  const [savedSnapshot, setSavedSnapshot] = useState(initial);

  const isDirty =
    displayName !== savedSnapshot.displayName || defaultRole !== savedSnapshot.defaultRole;
  useUnsavedWarning(isDirty);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const updated = updateSettings({ displayName, defaultRole });
    setSavedSnapshot(updated);
    setDisplayName(updated.displayName);
    setDefaultRole(updated.defaultRole);
    showToast('Settings saved.');
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" />

      <form onSubmit={handleSave}>
        <SurfaceCard className="max-w-lg space-y-5">
          <Field label="Display name" htmlFor="settings-display-name">
            <input
              id="settings-display-name"
              type="text"
              placeholder="e.g. Dr. Maya Patel"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className={INPUT_CLASS}
            />
          </Field>

          <Field label="Default role" htmlFor="settings-default-role">
            <select
              id="settings-default-role"
              value={defaultRole}
              onChange={(e) => setDefaultRole(e.target.value as Role)}
              className={INPUT_CLASS}
            >
              <option value="User">User (Student / Faculty)</option>
              <option value="Provider">Provider (Industry Partner)</option>
              <option value="Admin">Admin (Dean / Governance)</option>
            </select>
          </Field>

          <div className="flex items-center gap-3 pt-1">
            <Button type="submit" variant="primary" disabled={!isDirty}>
              Save settings
            </Button>
            {isDirty ? (
              <span className="text-[13px] font-medium text-warn">Unsaved changes</span>
            ) : null}
          </div>
        </SurfaceCard>
      </form>
    </div>
  );
}
