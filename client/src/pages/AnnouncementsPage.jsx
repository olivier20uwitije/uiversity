import { PageHeader, LoadingState, ErrorState, EmptyState, asList, formatDateTime } from '../components/common/UI.jsx';
import useApiResource from '../hooks/useApiResource.js';
import api from '../services/api.js';

export default function AnnouncementsPage() {
  const { data, loading, error, reload } = useApiResource(() => api.get('/announcements', { params: { limit: 50 } }), []);
  const items = asList(data, 'announcements');

  return (
    <div>
      <PageHeader title="Announcements" subtitle="Official updates from your university and administration." />
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && items.length === 0 && <EmptyState title="No announcements yet" />}
      <div className="space-y-4">
        {items.map((item) => (
          <article key={item.id} className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-ink-900">{item.title}</h2>
              <span className="text-xs text-ink-400">{formatDateTime(item.publishedAt || item.published_at || item.createdAt)}</span>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm text-ink-700">{item.body || item.content}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
