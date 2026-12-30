import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import api, { getErrorMessage, unwrap } from '../services/api.js';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [academic, setAcademic] = useState({ universities: [], faculties: [], departments: [] });
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'student',
    universityId: '',
    facultyId: '',
    departmentId: '',
    degreeProgram: '',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get('/users/academic')
      .then((res) => setAcademic(unwrap(res) || { universities: [], faculties: [], departments: [] }))
      .catch(() => {});
  }, []);

  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        universityId: form.universityId ? Number(form.universityId) : undefined,
        facultyId: form.facultyId ? Number(form.facultyId) : undefined,
        departmentId: form.departmentId ? Number(form.departmentId) : undefined,
      };
      await register(payload);
      toast.success('Account created');
      navigate('/dashboard', { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const faculties = academic.faculties.filter(
    (f) => !form.universityId || Number(f.universityId) === Number(form.universityId),
  );
  const departments = academic.departments.filter(
    (d) => !form.facultyId || Number(d.facultyId) === Number(form.facultyId),
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h1 className="text-xl font-bold text-ink-900">Create your account</h1>
      <div>
        <label htmlFor="fullName" className="label">Full name</label>
        <input id="fullName" required minLength={2} className="input" value={form.fullName} onChange={(e) => update('fullName', e.target.value)} />
      </div>
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" type="email" required className="input" value={form.email} onChange={(e) => update('email', e.target.value)} />
      </div>
      <div>
        <label htmlFor="password" className="label">Password</label>
        <input id="password" type="password" minLength={8} required className="input" value={form.password} onChange={(e) => update('password', e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="role" className="label">Role</label>
          <select id="role" className="input" value={form.role} onChange={(e) => update('role', e.target.value)}>
            <option value="student">Student</option>
            <option value="mentor">Mentor</option>
          </select>
        </div>
        <div>
          <label htmlFor="degreeProgram" className="label">Degree program</label>
          <input id="degreeProgram" className="input" value={form.degreeProgram} onChange={(e) => update('degreeProgram', e.target.value)} />
        </div>
      </div>
      <div>
        <label htmlFor="universityId" className="label">University</label>
        <select id="universityId" className="input" value={form.universityId} onChange={(e) => setForm({ ...form, universityId: e.target.value, facultyId: '', departmentId: '' })}>
          <option value="">Select university</option>
          {academic.universities.map((u) => (
            <option key={u.id} value={u.id}>{u.name}</option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="facultyId" className="label">Faculty</label>
          <select id="facultyId" className="input" value={form.facultyId} onChange={(e) => setForm({ ...form, facultyId: e.target.value, departmentId: '' })}>
            <option value="">Select faculty</option>
            {faculties.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="departmentId" className="label">Department</label>
          <select id="departmentId" className="input" value={form.departmentId} onChange={(e) => update('departmentId', e.target.value)}>
            <option value="">Select department</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </div>
      </div>
      <button type="submit" disabled={submitting} className="btn-primary w-full">
        {submitting ? 'Creating account...' : 'Create account'}
      </button>
      <p className="text-center text-sm text-ink-500">
        Already have an account? <Link to="/login" className="text-navy-600 hover:underline">Sign in</Link>
      </p>
    </form>
  );
}
