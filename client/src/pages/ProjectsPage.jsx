import { useState } from 'react';
import toast from 'react-hot-toast';
import { PageHeader, LoadingState, ErrorState, EmptyState, asList } from '../components/common/UI.jsx';
import useApiResource from '../hooks/useApiResource.js';
import api, { getErrorMessage } from '../services/api.js';

export default function ProjectsPage() {
  const { data, loading, error, reload } = useApiResource(() => api.get('/projects', { params: { limit: 30 } }), []);
  const [form, setForm] = useState({ title: '', description: '', category: '' });
  const [showForm, setShowForm] = useState(false);

  const projects = asList(data, 'projects');

  const createProject = async (event) => {
    event.preventDefault();
    try {
      await api.post('/projects', form);
      toast.success('Project created');
      setForm({ title: '', description: '', category: '' });
      setShowForm(false);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const joinProject = async (id) => {
    try {
      await api.post(`/projects/${id}/join`);
      toast.success('Joined project');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Projects"
        subtitle="Collaborate on academic and personal projects."
        actions={<button type="button" className="btn-primary" onClick={() => setShowForm(!showForm)}>{showForm ? 'Cancel' : 'New project'}</button>}
      />
      {showForm && (
        <form onSubmit={createProject} className="card mb-6 space-y-3 p-5">
          <input className="input" placeholder="Project title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <input className="input" placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          <textarea className="input" rows={3} placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <button type="submit" className="btn-primary">Create project</button>
        </form>
      )}
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && projects.length === 0 && <EmptyState title="No projects yet" />}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((project) => (
          <div key={project.id} className="card flex flex-col justify-between p-5">
            <div>
              <span className="text-xs font-semibold uppercase text-navy-600">{project.status}</span>
              <h2 className="mt-2 text-lg font-semibold text-ink-900">{project.title}</h2>
              <p className="mt-2 line-clamp-3 text-sm text-ink-500">{project.description}</p>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <span className="text-xs text-ink-400">Progress {project.progress ?? 0}%</span>
              <button type="button" className="btn-secondary !py-1.5 text-xs" onClick={() => joinProject(project.id)}>Join</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
