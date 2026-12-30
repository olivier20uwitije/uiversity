import { PageHeader, LoadingState, ErrorState, StatCard, asList } from '../components/common/UI.jsx';
import useApiResource from '../hooks/useApiResource.js';
import api from '../services/api.js';

export default function AdminPage() {
  const overview = useApiResource(() => api.get('/admin/overview'), []);
  const users = useApiResource(() => api.get('/admin/users', { params: { limit: 20 } }), []);

  return (
    <div>
      <PageHeader title="Administration" subtitle="Platform overview, user management and institutional data." />
      {overview.loading && <LoadingState />}
      {overview.error && <ErrorState message={overview.error} onRetry={overview.reload} />}
      {overview.data && (
        <div className="mb-6 grid gap-4 sm:grid-cols-4">
          <StatCard label="Total users" value={overview.data.users?.total ?? overview.data.totalUsers ?? '—'} />
          <StatCard label="Students" value={overview.data.students ?? overview.data.users?.students ?? '—'} />
          <StatCard label="Universities" value={overview.data.universities ?? '—'} />
          <StatCard label="Courses" value={overview.data.courses ?? '—'} />
        </div>
      )}
      <div className="card p-5">
        <h2 className="mb-4 text-base font-semibold text-ink-900">Users</h2>
        {users.loading && <LoadingState />}
        {users.error && <ErrorState message={users.error} onRetry={users.reload} />}
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-ink-200 text-xs uppercase text-ink-400">
              <tr>
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Role</th>
              </tr>
            </thead>
            <tbody>
              {asList(users.data, 'users').map((u) => (
                <tr key={u.id} className="border-b border-ink-100 last:border-none">
                  <td className="py-2.5 pr-4 font-medium text-ink-900">{u.fullName}</td>
                  <td className="py-2.5 pr-4 text-ink-500">{u.email}</td>
                  <td className="py-2.5 pr-4 text-ink-700">{u.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
