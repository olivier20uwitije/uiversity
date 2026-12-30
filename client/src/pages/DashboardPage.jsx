import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PageHeader, StatCard, LoadingState, ErrorState, formatDateTime, asList } from '../components/common/UI.jsx';
import useApiResource from '../hooks/useApiResource.js';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function DashboardPage() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useApiResource(() => api.get('/dashboard'), []);

  if (loading) return <LoadingState label="Loading your dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <ErrorState message="Dashboard data is unavailable." onRetry={reload} />;

  const stats = data.stats || {};
  const weekly = data.charts?.weeklyProductivity || [];

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${(data.user?.fullName || user?.fullName || '').split(' ')[0] || 'Student'}`}
        subtitle="Here is an overview of your academic and personal growth."
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Active courses" value={stats.activeCourses ?? 0} hint={`Avg progress ${stats.averageCourseProgress ?? 0}%`} />
        <StatCard label="Pending tasks" value={stats.pendingTasks ?? 0} hint={`${stats.upcomingDeadlines ?? 0} upcoming deadlines`} />
        <StatCard label="Study hours (week)" value={stats.studyHoursThisWeek ?? 0} hint="Time logged in study sessions" />
        <StatCard label="Profile completion" value={`${stats.profileCompletion ?? 0}%`} hint={`${stats.unreadNotifications ?? 0} unread notifications`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h2 className="mb-4 text-base font-semibold text-ink-900">Weekly productivity</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Bar dataKey="minutes" name="Minutes" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="mb-4 text-base font-semibold text-ink-900">Today&apos;s schedule</h2>
          {asList(data.todaySchedule).length === 0 ? (
            <p className="text-sm text-ink-500">No events scheduled for today.</p>
          ) : (
            <ul className="space-y-3">
              {data.todaySchedule.map((item) => (
                <li key={item.id} className="border-b border-ink-100 pb-2 last:border-none">
                  <p className="text-sm font-medium text-ink-900">{item.title}</p>
                  <p className="text-xs text-ink-500">{formatDateTime(item.startAt)} {item.location ? `· ${item.location}` : ''}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-4 text-base font-semibold text-ink-900">Upcoming assignments</h2>
          {asList(data.upcomingAssignments).length === 0 ? (
            <p className="text-sm text-ink-500">You are all caught up on assignments.</p>
          ) : (
            <ul className="space-y-3">
              {data.upcomingAssignments.map((item) => (
                <li key={item.id} className="flex items-center justify-between border-b border-ink-100 pb-2 last:border-none">
                  <div>
                    <p className="text-sm font-medium text-ink-900">{item.title}</p>
                    <p className="text-xs text-ink-500">{item.courseTitle}</p>
                  </div>
                  <span className="text-xs font-medium text-ink-700">{formatDateTime(item.dueAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card p-5">
          <h2 className="mb-4 text-base font-semibold text-ink-900">Recommended for you</h2>
          {asList(data.recommendations).length === 0 ? (
            <p className="text-sm text-ink-500">Complete tasks and skills to receive recommendations.</p>
          ) : (
            <ul className="space-y-3">
              {data.recommendations.map((item) => (
                <li key={item.id} className="rounded-xl bg-ink-50 p-3">
                  <p className="text-sm font-medium text-ink-900">{item.title}</p>
                  <p className="text-xs text-ink-500">{item.description}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
