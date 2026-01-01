// fe/src/components/Dashboard/ActivityFeed.jsx
import { Card, Spinner, Badge } from 'flowbite-react';
import { HiPhone, HiMail, HiUsers, HiClipboardList, HiCalendar, HiClock } from 'react-icons/hi';
import { useActivityFeed } from '../../hooks/useDashboard';
import { EmptyState } from '../Shared/EmptyState';

const getActivityIcon = (type) => {
  const icons = {
    call: HiPhone,
    email: HiMail,
    meeting: HiUsers,
    task: HiClipboardList,
    note: HiClipboardList,
    demo: HiCalendar,
  };
  return icons[type] || HiClipboardList;
};

const getStatusColor = (status) => {
  const colors = {
    completed: 'success',
    in_progress: 'warning',
    planned: 'info',
    cancelled: 'failure',
    overdue: 'failure',
  };
  return colors[status] || 'gray';
};

const formatRelativeTime = (dateString) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);

  if (diffInSeconds < 60) return 'právě teď';
  if (diffInSeconds < 3600) return `před ${Math.floor(diffInSeconds / 60)} min`;
  if (diffInSeconds < 86400) return `před ${Math.floor(diffInSeconds / 3600)} h`;
  if (diffInSeconds < 604800) return `před ${Math.floor(diffInSeconds / 86400)} dny`;

  return date.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'short' });
};

export const ActivityFeed = ({ limit = 10 }) => {
  const { data, loading, error } = useActivityFeed(limit);

  if (loading) {
    return (
      <Card>
        <div className="flex items-center justify-center h-64">
          <Spinner size="lg" />
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <EmptyState
          message="Nelze načíst aktivity"
          description={error}
        />
      </Card>
    );
  }

  if (!data || !data.items || data.items.length === 0) {
    return (
      <Card>
        <h3 className="text-lg font-semibold mb-4">Poslední aktivity</h3>
        <EmptyState
          message="Žádné aktivity"
          description="Zatím nebyly zaznamenány žádné aktivity"
        />
      </Card>
    );
  }

  return (
    <Card>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Poslední aktivity</h3>
        {data.has_more && (
          <span className="text-sm text-gray-500">
            {data.total_count} celkem
          </span>
        )}
      </div>

      <div className="space-y-3">
        {data.items.map((activity) => {
          const Icon = getActivityIcon(activity.activity_type);

          return (
            <div
              key={activity.id}
              className="flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              <div className="flex-shrink-0 mt-1">
                <div className="p-2 bg-gray-100 dark:bg-gray-700 rounded-lg">
                  <Icon className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                </div>
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                  {activity.title}
                </p>

                {activity.description && (
                  <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2">
                    {activity.description}
                  </p>
                )}

                <div className="flex items-center gap-2 mt-1">
                  <HiClock className="w-3 h-3 text-gray-400" />
                  <span className="text-xs text-gray-500">
                    {formatRelativeTime(activity.created_at)}
                  </span>

                  {activity.status && (
                    <Badge color={getStatusColor(activity.status)} size="xs">
                      {activity.status}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {data.has_more && (
        <div className="mt-4 text-center">
          <a
            href="/activities"
            className="text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
          >
            Zobrazit všechny aktivity →
          </a>
        </div>
      )}
    </Card>
  );
};
