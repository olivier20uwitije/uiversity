import { PageHeader, LoadingState, ErrorState, StatCard } from '../components/common/UI.jsx';
import useApiResource from '../hooks/useApiResource.js';
import api, { API_BASE_URL } from '../services/api.js';

export default function PortfolioPage() {
  const { data, loading, error, reload } = useApiResource(() => api.get('/portfolio/me'), []);
  const origin = API_BASE_URL.replace(/\/api\/?$/, '');

  return (
    <div>
      <PageHeader title="Portfolio" subtitle="Showcase your projects, achievements and skills to employers." />
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (
        <div className="space-y-6">
          {data.user && (
            <div className="card p-6">
              <h2 className="text-xl font-bold text-ink-900">{data.user.fullName}</h2>
              <p className="text-sm text-ink-500">{data.user.degreeProgram} · {data.user.email}</p>
              {data.user.bio && <p className="mt-3 text-sm text-ink-700">{data.user.bio}</p>}
            </div>
          )}
          {data.stats && (
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard label="Projects" value={data.stats.projects ?? '—'} />
              <StatCard label="Skills" value={data.stats.skills ?? '—'} />
              <StatCard label="Items" value={data.stats.items ?? '—'} />
            </div>
          )}
          <div className="card p-5">
            <h3 className="mb-3 text-base font-semibold text-ink-900">Raw portfolio data</h3>
            <pre className="max-h-96 overflow-auto rounded-xl bg-ink-50 p-4 text-xs text-ink-700">{JSON.stringify(data, null, 2)}</pre>
            <p className="mt-2 text-xs text-ink-400">Server: {origin}</p>
          </div>
        </div>
      )}
    </div>
  );
}
