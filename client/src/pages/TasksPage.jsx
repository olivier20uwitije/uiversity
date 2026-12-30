import { useState } from 'react';
import toast from 'react-hot-toast';
import { PageHeader, LoadingState, ErrorState, EmptyState, asList, formatDateTime } from '../components/common/UI.jsx';
import useApiResource from '../hooks/useApiResource.js';
import api, { getErrorMessage } from '../services/api.js';

export default function TasksPage() {
  const { data, loading, error, reload } = useApiResource(() => api.get('/tasks', { params: { limit: 50 } }), []);
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueAt, setDueAt] = useState('');

  const tasks = asList(data, 'tasks');

  const addTask = async (event) => {
    event.preventDefault();
    try {
      await api.post('/tasks', {
        title,
        priority,
        dueAt: dueAt ? new Date(dueAt).toISOString() : undefined,
      });
      setTitle('');
      setDueAt('');
      toast.success('Task added');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const toggleTask = async (id) => {
    try {
      await api.patch(`/tasks/${id}/complete`);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const removeTask = async (id) => {
    try {
      await api.delete(`/tasks/${id}`);
      toast.success('Task deleted');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader title="Tasks" subtitle="Organise your assignments, revisions and personal tasks." />
      <form onSubmit={addTask} className="card mb-6 grid gap-3 p-4 sm:grid-cols-4">
        <input className="input sm:col-span-2" placeholder="What needs to be done?" required value={title} onChange={(e) => setTitle(e.target.value)} />
        <select className="input" value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option value="low">Low priority</option>
          <option value="medium">Medium priority</option>
          <option value="high">High priority</option>
          <option value="urgent">Urgent</option>
        </select>
        <div className="flex gap-2">
          <input type="date" className="input" value={dueAt} onChange={(e) => setDueAt(e.target.value)} />
          <button type="submit" className="btn-primary">Add</button>
        </div>
      </form>

      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && tasks.length === 0 && <EmptyState title="No tasks yet" description="Add your first task above to stay on track." />}

      <ul className="space-y-3">
        {tasks.map((task) => (
          <li key={task.id} className="card flex items-center justify-between gap-4 p-4">
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 accent-navy-500"
                checked={task.status === 'completed'}
                onChange={() => toggleTask(task.id)}
              />
              <div>
                <p className={`text-sm font-medium ${task.status === 'completed' ? 'text-ink-400 line-through' : 'text-ink-900'}`}>
                  {task.title}
                </p>
                <p className="text-xs text-ink-500">
                  {task.priority} priority
                  {task.dueAt ? ` · Due ${formatDateTime(task.dueAt)}` : ''}
                  {task.courseTitle ? ` · ${task.courseTitle}` : ''}
                </p>
              </div>
            </div>
            <button type="button" className="text-xs font-medium text-red-600 hover:underline" onClick={() => removeTask(task.id)}>
              Delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
