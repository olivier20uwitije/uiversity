import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { PageHeader, LoadingState, ErrorState } from '../components/common/UI.jsx';
import useApiResource from '../hooks/useApiResource.js';
import api, { getErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function SettingsPage() {
  const { refreshUser } = useAuth();
  const { data, loading, error, reload } = useApiResource(() => api.get('/users/profile'), []);
  const [profile, setProfile] = useState({ fullName: '', degreeProgram: '', academicYear: '', phone: '', bio: '', careerInterest: '' });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });

  useEffect(() => {
    if (data?.user) {
      const u = data.user;
      setProfile({
        fullName: u.fullName || '',
        degreeProgram: u.degreeProgram || '',
        academicYear: u.academicYear || '',
        phone: u.phone || '',
        bio: u.bio || '',
        careerInterest: u.careerInterest || '',
      });
    }
  }, [data]);

  const saveProfile = async (event) => {
    event.preventDefault();
    try {
      await api.put('/users/profile', profile);
      toast.success('Profile updated');
      refreshUser();
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    try {
      await api.post('/users/change-password', passwords);
      toast.success('Password changed');
      setPasswords({ currentPassword: '', newPassword: '' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader title="Settings" subtitle="Manage your profile, security and preferences." />
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={saveProfile} className="card space-y-4 p-6">
            <h2 className="text-base font-semibold text-ink-900">Profile</h2>
            <div>
              <label className="label">Full name</label>
              <input className="input" value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} />
            </div>
            <div>
              <label className="label">Degree program</label>
              <input className="input" value={profile.degreeProgram} onChange={(e) => setProfile({ ...profile, degreeProgram: e.target.value })} />
            </div>
            <div>
              <label className="label">Academic year</label>
              <input className="input" value={profile.academicYear} onChange={(e) => setProfile({ ...profile, academicYear: e.target.value })} />
            </div>
            <div>
              <label className="label">Career interest</label>
              <input className="input" value={profile.careerInterest} onChange={(e) => setProfile({ ...profile, careerInterest: e.target.value })} />
            </div>
            <div>
              <label className="label">Phone</label>
              <input className="input" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
            </div>
            <div>
              <label className="label">Bio</label>
              <textarea className="input" rows={3} value={profile.bio} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} />
            </div>
            <button type="submit" className="btn-primary">Save profile</button>
          </form>

          <form onSubmit={changePassword} className="card h-fit space-y-4 p-6">
            <h2 className="text-base font-semibold text-ink-900">Change password</h2>
            <div>
              <label className="label">Current password</label>
              <input type="password" required className="input" value={passwords.currentPassword} onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })} />
            </div>
            <div>
              <label className="label">New password</label>
              <input type="password" minLength={8} required className="input" value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} />
            </div>
            <button type="submit" className="btn-primary">Update password</button>
          </form>
        </div>
      )}
    </div>
  );
}
