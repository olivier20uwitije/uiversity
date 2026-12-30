import { useState } from 'react';
import toast from 'react-hot-toast';
import { PageHeader, LoadingState, ErrorState, EmptyState, asList } from '../components/common/UI.jsx';
import useApiResource from '../hooks/useApiResource.js';
import api, { getErrorMessage, unwrap } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function CoursesPage() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useApiResource(() => api.get('/courses', { params: { limit: 50 } }), []);
  const [search, setSearch] = useState('');
  const canTeach = ['lecturer', 'admin', 'platform_admin', 'university_admin'].includes(user?.role);
  const [newCourse, setNewCourse] = useState({ code: '', title: '' });
  const [showForm, setShowForm] = useState(false);

  const courses = asList(data, 'courses').filter(
    (c) =>
      c.title?.toLowerCase().includes(search.toLowerCase()) ||
      c.code?.toLowerCase().includes(search.toLowerCase()),
  );

  const enroll = async (id) => {
    try {
      await api.post(`/courses/${id}/enroll`);
      toast.success('Enrolled in course');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const createCourse = async (event) => {
    event.preventDefault();
    try {
      await api.post('/courses', newCourse);
      toast.success('Course created');
      setNewCourse({ code: '', title: '' });
      setShowForm(false);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Courses"
        subtitle="Browse your catalogue, track progress and access course materials."
        actions={
          <div className="flex gap-2">
            <input
              type="search"
              placeholder="Search courses..."
              className="input !w-56"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {canTeach && (
              <button type="button" className="btn-primary" onClick={() => setShowForm(!showForm)}>
                {showForm ? 'Cancel' : 'New course'}
              </button>
            )}
          </div>
        }
      />

      {showForm && (
        <form onSubmit={createCourse} className="card mb-6 grid gap-4 p-5 sm:grid-cols-3">
          <input className="input" placeholder="Course code" required value={newCourse.code} onChange={(e) => setNewCourse({ ...newCourse, code: e.target.value })} />
          <input className="input" placeholder="Course title" required value={newCourse.title} onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })} />
          <button type="submit" className="btn-primary">Save course</button>
        </form>
      )}

      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && courses.length === 0 && <EmptyState title="No courses found" description="Try a different search or check back later." />}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {courses.map((course) => (
          <div key={course.id} className="card flex flex-col justify-between p-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-navy-600">{course.code}</span>
                {course.credits && <span className="text-xs text-ink-400">{course.credits} credits</span>}
              </div>
              <h2 className="mt-2 text-lg font-semibold text-ink-900">{course.title}</h2>
              {course.description && <p className="mt-2 line-clamp-3 text-sm text-ink-500">{course.description}</p>}
              {typeof course.progress === 'number' && (
                <div className="mt-4">
                  <div className="flex justify-between text-xs text-ink-500">
                    <span>Progress</span>
                    <span>{course.progress}%</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-ink-100">
                    <div className="h-2 rounded-full bg-navy-500" style={{ width: `${Math.min(course.progress, 100)}%` }} />
                  </div>
                </div>
              )}
            </div>
            <div className="mt-4 flex items-center justify-between">
              {course.lecturerName && <span className="text-xs text-ink-500">{course.lecturerName}</span>}
              <button type="button" onClick={() => enroll(course.id)} className="btn-secondary !py-1.5 text-xs">
                Enroll
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
