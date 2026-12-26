import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useRole } from '../App';
import { useToast } from '../components/Toast';
import { Button, EmptyState, PageHeader, SurfaceCard } from '../components/ui';
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../data/repo';
import type { AppNotification } from '../types';

export default function Notifications() {
  const { role } = useRole();
  const { showToast } = useToast();
  const [items, setItems] = useState<AppNotification[]>(() => getNotifications(role));

  useEffect(() => {
    const sync = () => setItems(getNotifications(role));
    sync();
    window.addEventListener('zlt-data-change', sync);
    window.addEventListener('zlt-role-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('zlt-data-change', sync);
      window.removeEventListener('zlt-role-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, [role]);

  const unreadCount = items.filter((n) => !n.read).length;

  const handleMarkAll = () => {
    markAllNotificationsRead(role);
    setItems(getNotifications(role));
    showToast('All notifications marked read.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        badge={
          <span className="text-[13px] font-semibold text-primary">
            {unreadCount} unread ({role})
          </span>
        }
        action={
          unreadCount > 0 ? (
            <Button variant="secondary" onClick={handleMarkAll}>
              Mark all read
            </Button>
          ) : undefined
        }
      />

      {items.length === 0 ? (
        <EmptyState message="No notifications for this role." />
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <SurfaceCard
              key={n.id}
              className={`flex flex-wrap items-start justify-between gap-4 p-4 ${
                n.read ? 'opacity-75' : 'bg-primary-container/35'
              }`}
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[15px] font-semibold text-on-surface">{n.title}</span>
                  <span className="text-[12px] font-medium text-on-surface-variant">
                    {n.read ? 'Read' : 'Unread'}
                  </span>
                </div>
                <p className="text-[14px] text-on-surface-variant">{n.summary}</p>
                <div className="font-mono text-[12px] text-on-surface-variant">
                  {n.timestamp.replace('T', ' ').slice(0, 19)}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {!n.read ? (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      markNotificationRead(n.id);
                      setItems(getNotifications(role));
                    }}
                  >
                    Mark read
                  </Button>
                ) : null}
                <Link
                  to={n.link}
                  onClick={() => {
                    if (!n.read) markNotificationRead(n.id);
                  }}
                  className="ios-press inline-flex min-h-[44px] items-center rounded-[14px] bg-primary px-4 text-[13px] font-medium text-on-primary"
                >
                  Open
                </Link>
              </div>
            </SurfaceCard>
          ))}
        </div>
      )}
    </div>
  );
}
