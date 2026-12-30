import { useState } from 'react';
import toast from 'react-hot-toast';
import { PageHeader, LoadingState, ErrorState, EmptyState, asList } from '../components/common/UI.jsx';
import useApiResource from '../hooks/useApiResource.js';
import api, { getErrorMessage, unwrap } from '../services/api.js';

export default function CareerPage() {
  const profiles = useApiResource(() => api.get('/career/profiles'), []);
  const goals = useApiResource(() => api.get('/career/goals'), []);
  const [roadmap, setRoadmap] = useState(null);
  const [goalTitle, setGoalTitle] = useState('');

  const careerProfiles = asList(profiles.data, 'profiles');
  const goalItems = asList(goals.data, 'goals');

  const loadRoadmap = async (id) => {
    try {
      const res = await api.get(`/career/${id}/roadmap`);
      setRoadmap(unwrap(res));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const addGoal = async (event) => {
    event.preventDefault();
    try {
      await api.post('/career/goals', { title: goalTitle });
      setGoalTitle('');
      toast.success('Career goal added');
      goals.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader title="Career" subtitle="Explore career paths, build roadmaps and set professional goals." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {profiles.loading && <LoadingState />}
          {profiles.error && <ErrorState message={profiles.error} onRetry={profiles.reload} />}
          {!profiles.loading && careerProfiles.length === 0 && <EmptyState title="No career profiles available" />}
          <div className="grid gap-4 sm:grid-cols-2">
            {careerProfiles.map((profile) => (
              <div key={profile.id} className="card p-5">
                <h2 className="text-base font-semibold text-ink-900">{profile.title}</h2>
                <p className="mt-2 line-clamp-3 text-sm text-ink-500">{profile.description}</p>
                <button type="button" className="btn-secondary mt-4 !py-1.5 text-xs" onClick={() => loadRoadmap(profile.id)}>
                  View roadmap
                </button>
              </div>
            ))}
          </div>
          {roadmap && (
            <div className="card mt-6 p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-semibold text-ink-900">{roadmap.title || 'Career roadmap'}</h2>
                <button type="button" className="text-xs text-navy-600" onClick={() => setRoadmap(null)}>Close</button>
              </div>
              <pre className="overflow-x-auto whitespace-pre-wrap text-xs text-ink-700">{JSON.stringify(roadmap, null, 2)}</pre>
            </div>
          )}
        </div>
        <div className="card h-fit p-5">
          <h2 className="mb-3 text-base font-semibold text-ink-900">My career goals</h2>
          <form onSubmit={addGoal} className="mb-4 flex gap-2">
            <input className="input" placeholder="New goal" value={goalTitle} onChange={(e) => setGoalTitle(e.target.value)} required />
            <button type="submit" className="btn-primary">Add</button>
          </form>
          {goalItems.length === 0 ? (
            <p className="text-sm text-ink-500">No goals yet.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {goalItems.map((goal) => (
                <li key={goal.id} className="rounded-lg bg-ink-50 p-2.5">{goal.title}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
