import { useState } from 'react';
import toast from 'react-hot-toast';
import { PageHeader, LoadingState, ErrorState, EmptyState, asList } from '../components/common/UI.jsx';
import useApiResource from '../hooks/useApiResource.js';
import api, { getErrorMessage } from '../services/api.js';

export default function OpportunitiesPage() {
  const { data, loading, error, reload } = useApiResource(() => api.get('/opportunities', { params: { limit: 30 } }), []);
  const [filter, setFilter] = useState('');

  const opportunities = asList(data, 'opportunities').filter(
    (item) => !filter || item.type === filter,
  );

  const apply = async (id) => {
    try {
      await api.post(`/opportunities/${id}/apply`, {});
      toast.success('Application submitted');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const save = async (id) => {
    try {
      await api.post(`/opportunities/${id}/save`);
      toast.success('Opportunity saved');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Opportunities"
        subtitle="Discover internships, scholarships, jobs and campus programs."
        actions={
          <select className="input !w-48" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">All types</option>
            <option value="internship">Internships</option>
            <option value="job">Jobs</option>
            <option value="scholarship">Scholarships</option>
            <option value="program">Programs</option>
          </select>
        }
      />
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && opportunities.length === 0 && <EmptyState title="No opportunities found" />}
      <div className="grid gap-4 md:grid-cols-2">
        {opportunities.map((item) => (
          <div key={item.id} className="card flex flex-col justify-between p-5">
            <div>
              <span className="rounded-full bg-navy-50 px-2.5 py-1 text-xs font-semibold text-navy-600">{item.type}</span>
              <h2 className="mt-3 text-lg font-semibold text-ink-900">{item.title}</h2>
              <p className="text-sm text-ink-500">{item.organization || item.company || item.provider}</p>
              {item.description && <p className="mt-2 line-clamp-3 text-sm text-ink-700">{item.description}</p>}
            </div>
            <div className="mt-4 flex gap-2">
              <button type="button" className="btn-primary" onClick={() => apply(item.id)}>Apply</button>
              <button type="button" className="btn-secondary" onClick={() => save(item.id)}>Save</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
