import { PageHeader, LoadingState, ErrorState, StatCard, formatDateTime, asList } from '../components/common/UI.jsx';
import useApiResource from '../hooks/useApiResource.js';
import api from '../services/api.js';

export default function PlannerPage() {
  const { data, loading, error, reload } = useApiResource(() => api.get('/planner/overview'), []);

  return (
    <div>
      <PageHeader title="Planner" subtitle="Your timetable, calendar and study sessions at a glance." />
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (
        <div className="space-y-6">
          {data.stats && (
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard label="Study sessions" value={data.stats.totalSessions ?? data.stats.sessions ?? '—'} />
              <StatCard label="Study minutes" value={data.stats.totalMinutes ?? data.stats.minutes ?? '—'} />
              <StatCard label="Scheduled events" value={asList(data.timetable || data.events).length} />
            </div>
          )}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card p-5">
              <h2 className="mb-4 text-base font-semibold text-ink-900">Timetable</h2>
              {asList(data.timetable || data.events).length === 0 ? (
                <p className="text-sm text-ink-500">No timetable events found.</p>
              ) : (
                <ul className="space-y-3">
                  {asList(data.timetable || data.events).map((item) => (
                    <li key={item.id} className="border-b border-ink-100 pb-2 last:border-none">
                      <p className="text-sm font-medium text-ink-900">{item.title}</p>
                      <p className="text-xs text-ink-500">{formatDateTime(item.startAt || item.start_at)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="card p-5">
              <h2 className="mb-4 text-base font-semibold text-ink-900">Study sessions</h2>
              {asList(data.studySessions).length === 0 ? (
                <p className="text-sm text-ink-500">No study sessions recorded.</p>
              ) : (
                <ul className="space-y-3">
                  {asList(data.studySessions).map((item) => (
                    <li key={item.id} className="border-b border-ink-100 pb-2 last:border-none">
                      <p className="text-sm font-medium text-ink-900">{item.topic || item.title || 'Study session'}</p>
                      <p className="text-xs text-ink-500">{item.duration_minutes || item.durationMinutes || 0} minutes</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
