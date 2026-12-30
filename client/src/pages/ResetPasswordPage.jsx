import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../services/api.js';

export default function ResetPasswordPage() {
  const { token: routeToken } = useParams();
  const navigate = useNavigate();
  const [token, setToken] = useState(routeToken || '');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await api.post(`/auth/reset-password/${token}`, { password });
      toast.success('Password updated. Please sign in.');
      navigate('/login', { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h1 className="text-xl font-bold text-ink-900">Choose a new password</h1>
      {!routeToken && (
        <div>
          <label htmlFor="token" className="label">Reset token</label>
          <input id="token" required className="input" value={token} onChange={(e) => setToken(e.target.value)} />
        </div>
      )}
      <div>
        <label htmlFor="password" className="label">New password</label>
        <input id="password" type="password" minLength={8} required className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      <button type="submit" disabled={submitting} className="btn-primary w-full">
        {submitting ? 'Updating...' : 'Update password'}
      </button>
      <p className="text-center text-sm">
        <Link to="/login" className="text-navy-600 hover:underline">Back to sign in</Link>
      </p>
    </form>
  );
}
