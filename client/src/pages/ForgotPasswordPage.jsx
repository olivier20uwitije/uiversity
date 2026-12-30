import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { getErrorMessage, unwrap } from '../services/api.js';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setResult(unwrap(res));
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h1 className="text-xl font-bold text-ink-900">Reset your password</h1>
      <p className="text-sm text-ink-500">Enter your email address and we will prepare reset instructions.</p>
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      {result && (
        <div className="rounded-xl bg-ink-100 p-3 text-sm text-ink-700">
          <p>{result.message}</p>
          {result.devToken && (
            <p className="mt-2 break-all text-xs">
              Dev token: <Link className="text-navy-600 underline" to={`/reset-password/${result.devToken}`}>Reset now</Link>
            </p>
          )}
        </div>
      )}
      <button type="submit" disabled={submitting} className="btn-primary w-full">
        {submitting ? 'Sending...' : 'Send reset instructions'}
      </button>
      <p className="text-center text-sm">
        <Link to="/login" className="text-navy-600 hover:underline">Back to sign in</Link>
      </p>
    </form>
  );
}
