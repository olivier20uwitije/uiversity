import { useState } from 'react';
import toast from 'react-hot-toast';
import { PageHeader, LoadingState, ErrorState, EmptyState, asList } from '../components/common/UI.jsx';
import useApiResource from '../hooks/useApiResource.js';
import api, { getErrorMessage } from '../services/api.js';

export default function StudyGroupsPage() {
  const { data, loading, error, reload } = useApiResource(() => api.get('/study-groups', { params: { limit: 30 } }), []);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const groups = asList(data, 'groups');

  const createGroup = async (event) => {
    event.preventDefault();
    try {
      await api.post('/study-groups', { name, description });
      setName('');
      setDescription('');
      toast.success('Study group created');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const join = async (id) => {
    try {
      await api.post(`/study-groups/${id}/join`);
      toast.success('Joined study group');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader title="Study Groups" subtitle="Find peers to study and revise together." />
      <form onSubmit={createGroup} className="card mb-6 grid gap-3 p-5 sm:grid-cols-3">
        <input className="input" placeholder="Group name" required value={name} onChange={(e) => setName(e.target.value)} />
        <input className="input" placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
        <button type="submit" className="btn-primary">Create group</button>
      </form>
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && groups.length === 0 && <EmptyState title="No study groups found" />}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map((group) => (
          <div key={group.id} className="card flex flex-col justify-between p-5">
            <div>
              <h2 className="text-base font-semibold text-ink-900">{group.name}</h2>
              <p className="mt-2 line-clamp-3 text-sm text-ink-500">{group.description}</p>
            </div>
            <button type="button" className="btn-secondary mt-4 !py-1.5 text-xs" onClick={() => join(group.id)}>Join group</button>
          </div>
        ))}
      </div>
    </div>
  );
}
