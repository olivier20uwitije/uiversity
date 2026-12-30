import { useState } from 'react';
import toast from 'react-hot-toast';
import { PageHeader, LoadingState, ErrorState, EmptyState, asList } from '../components/common/UI.jsx';
import useApiResource from '../hooks/useApiResource.js';
import api, { getErrorMessage } from '../services/api.js';

export default function MentorshipPage() {
  const { data, loading, error, reload } = useApiResource(() => api.get('/mentorship/mentors', { params: { limit: 30 } }), []);
  const [search, setSearch] = useState('');

  const mentors = asList(data, 'mentors').filter(
    (m) => !search || (m.fullName || m.name || m.headline || '').toLowerCase().includes(search.toLowerCase()),
  );

  const requestMentor = async (mentorId) => {
    try {
      await api.post(`/mentorship/requests/${mentorId}`, {
        message: 'I would appreciate your guidance in my academic and professional journey.',
        goal: 'Academic and career development',
      });
      toast.success('Mentorship request sent');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Mentorship"
        subtitle="Connect with experienced mentors for guidance and career advice."
        actions={<input className="input !w-56" placeholder="Search mentors..." value={search} onChange={(e) => setSearch(e.target.value)} />}
      />
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && mentors.length === 0 && <EmptyState title="No mentors found" />}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {mentors.map((mentor) => (
          <div key={mentor.id || mentor.mentorId} className="card flex flex-col justify-between p-5">
            <div>
              <h2 className="text-base font-semibold text-ink-900">{mentor.fullName || mentor.name}</h2>
              <p className="text-xs text-ink-500">{mentor.headline || mentor.expertise || ''}</p>
              {mentor.bio && <p className="mt-2 line-clamp-3 text-sm text-ink-700">{mentor.bio}</p>}
            </div>
            <button type="button" className="btn-primary mt-4" onClick={() => requestMentor(mentor.id || mentor.userId)}>
              Request mentorship
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
