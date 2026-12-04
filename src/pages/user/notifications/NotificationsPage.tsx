import { CheckCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/common/PageHeader';
import { SeverityBadge } from '@/components/common/SeverityBadge';
import { ROUTES } from '@/config/routes';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '@/queries/systemQueries';
import { formatRelativeTime } from '@/utils/formatters';

export function NotificationsPage() {
  const { data: notifications = [] } = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notifications"
        description="Real-time alerts and camera status notifications."
        breadcrumbs={[
          { label: 'Dashboard', to: ROUTES.USER.DASHBOARD },
          { label: 'Notifications' },
        ]}
        actions={
          <Button variant="outline" size="sm" onClick={() => markAllRead.mutate()}>
            <CheckCheck className="h-4 w-4" />
            Mark All Read
          </Button>
        }
      />

      <Card className="divide-y divide-[#E2E8F0]">
        {notifications.map((n) => (
          <div
            key={n.id}
            className={`flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between ${
              !n.read ? 'bg-emerald-50/40' : ''
            }`}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-900">{n.title}</span>
                <SeverityBadge severity={n.severity} />
                {!n.read && (
                  <span className="rounded-full bg-[#16A36A] px-2 py-0.5 text-[10px] font-semibold text-white">
                    New
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600">{n.message}</p>
              <p className="text-[11px] text-slate-400">{formatRelativeTime(n.createdAt)}</p>
            </div>
            {!n.read && (
              <Button variant="ghost" size="sm" onClick={() => markRead.mutate(n.id)}>
                Mark read
              </Button>
            )}
          </div>
        ))}
      </Card>
    </div>
  );
}
