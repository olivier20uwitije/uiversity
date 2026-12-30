import { useState } from 'react';
import toast from 'react-hot-toast';
import { PageHeader, LoadingState, ErrorState, EmptyState, asList } from '../components/common/UI.jsx';
import useApiResource from '../hooks/useApiResource.js';
import api, { getErrorMessage } from '../services/api.js';

export default function SkillsPage() {
  const profile = useApiResource(() => api.get('/skills/profile'), []);
  const catalog = useApiResource(() => api.get('/skills/catalog', { params: { limit: 50 } }), []);
  const [selectedSkill, setSelectedSkill] = useState('');
  const [level, setLevel] = useState('intermediate');

  const userSkills = asList(profile.data, 'skills').length ? asList(profile.data, 'skills') : asList(profile.data);
  const skillsCatalog = asList(catalog.data, 'skills');

  const addSkill = async (event) => {
    event.preventDefault();
    if (!selectedSkill) return;
    try {
      await api.post('/skills', { skillId: Number(selectedSkill), level });
      toast.success('Skill saved to your profile');
      profile.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader title="Skills" subtitle="Track your competencies and close gaps towards your career goals." />
      <form onSubmit={addSkill} className="card mb-6 grid gap-3 p-4 sm:grid-cols-4">
        <select className="input sm:col-span-2" value={selectedSkill} onChange={(e) => setSelectedSkill(e.target.value)} required>
          <option value="">Select a skill to add</option>
          {skillsCatalog.map((skill) => (
            <option key={skill.id} value={skill.id}>{skill.name}</option>
          ))}
        </select>
        <select className="input" value={level} onChange={(e) => setLevel(e.target.value)}>
          <option value="beginner">Beginner</option>
          <option value="developing">Developing</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
        <button type="submit" className="btn-primary">Add skill</button>
      </form>

      {profile.loading && <LoadingState />}
      {profile.error && <ErrorState message={profile.error} onRetry={profile.reload} />}
      {!profile.loading && !profile.error && userSkills.length === 0 && (
        <EmptyState title="No skills added yet" description="Pick a skill from the catalogue above to get started." />
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {userSkills.map((skill) => (
          <div key={skill.id || skill.skill_id} className="card p-5">
            <p className="text-base font-semibold text-ink-900">{skill.name}</p>
            <p className="mt-1 text-xs uppercase tracking-wide text-ink-400">{skill.category}</p>
            <p className="mt-3 text-sm text-navy-600">Level: {skill.level || '—'}</p>
            {skill.selfRating !== undefined && (
              <p className="text-xs text-ink-500">Self rating: {skill.selfRating}/5</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
