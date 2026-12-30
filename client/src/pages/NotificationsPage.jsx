import toast from 'react-hot-toast';
import { PageHeader, LoadingState, ErrorState, EmptyState, asList, formatDateTime } from '../components/common/UI.jsx';
import useApiResource from '../hooks/useApiResource.js';
import api from '../services/api.js';

export default function NotificationsPage() {
  const { data, loading, error, reload } = useApiResource(() => api.get('/notifications', { params: { limit: 50 } }), []);
  const items = asList(data, 'notifications');

  const markAll = async () => {
    await api.patch('/notifications/read-all');
    toast.success('All notifications marked as read');
    reload();
  };

  const markOne = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    reload();
  };

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle="Stay updated on deadlines, announcements and activity."
        actions={<button type="button" className="btn-secondary" onClick={markAll}>Mark all read</button>}
      />
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && items.length === 0 && <EmptyState title="No notifications" />}
      <ul className="space-y-3">
        {items.map((n) => (
          <li key={n.id} className={`card p-4 ${!n.isRead && n.isRead !== undefined ? 'border-navy-500' : ''}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-ink-900">{n.title}</p>
                <p className="mt-1 text-sm text-ink-500">{n.body || n.message}</p>
                <p className="mt-2 text-xs text-ink-400">{formatDateTime(n.createdAt || n.created_at)}</p>
              </div>
              {!n.isRead && (
                <button type="button" className="btn-secondary !py-1 text-xs" onClick={() => markOne(n.id)}>Mark read</button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
