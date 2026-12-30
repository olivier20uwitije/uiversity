import { useState } from 'react';
import toast from 'react-hot-toast';
import { PageHeader, LoadingState, ErrorState, EmptyState, asList, formatDate } from '../components/common/UI.jsx';
import useApiResource from '../hooks/useApiResource.js';
import api, { getErrorMessage } from '../services/api.js';

export default function ReportsPage() {
  const { data, loading, error, reload } = useApiResource(() => api.get('/reports/my'), []);
  const [form, setForm] = useState({ title: '', category: 'academic', description: '' });

  const reports = asList(data, 'reports');

  const submit = async (event) => {
    event.preventDefault();
    try {
      await api.post('/reports/my', form);
      toast.success('Report submitted');
      setForm({ title: '', category: 'academic', description: '' });
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader title="Reports & Support" subtitle="Submit academic, facility or platform issues and track their resolution." />
      <form onSubmit={submit} className="card mb-6 space-y-3 p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <input className="input" placeholder="Report title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <input className="input" placeholder="Category (e.g. academic)" required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
        </div>
        <textarea className="input" rows={3} placeholder="Describe the issue" required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <button type="submit" className="btn-primary">Submit report</button>
      </form>
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && reports.length === 0 && <EmptyState title="No reports submitted" />}
      <ul className="space-y-3">
        {reports.map((r) => (
          <li key={r.id} className="card p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-ink-900">{r.title}</p>
              <span className="rounded-full bg-ink-100 px-2.5 py-1 text-xs font-medium text-ink-700">{r.status}</span>
            </div>
            <p className="mt-1 text-xs text-ink-400">{r.category} · {formatDate(r.createdAt || r.created_at)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
