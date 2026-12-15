import { query, queryOne } from '../../config/database.js';
import { notFound } from '../../utils/ApiError.js';
import { completePrompt } from '../../services/aiProvider.js';

const LEVEL_RANK = { beginner: 1, developing: 2, intermediate: 3, advanced: 4 };

export async function listProfiles() {
  return query(
    `SELECT cp.id, cp.title, cp.slug, cp.description, cp.track, cp.outlook, cp.created_at AS createdAt,
      COUNT(csr.id) AS requirementCount
     FROM career_profiles cp
     LEFT JOIN career_skill_requirements csr ON csr.career_profile_id = cp.id
     GROUP BY cp.id
     ORDER BY cp.title`,
  );
}

export async function getProfileDetails(id) {
  const profile = await queryOne(
    `SELECT id, title, slug, description, track, outlook, created_at AS createdAt FROM career_profiles WHERE id = ?`,
    [id],
  );
  if (!profile) throw notFound('Career profile not found');
  const requiredSkills = await query(
    `SELECT csr.skill_id AS skillId, s.name, s.slug, s.category, csr.importance, csr.required_level AS requiredLevel
     FROM career_skill_requirements csr
     JOIN skills s ON s.id = csr.skill_id
     WHERE csr.career_profile_id = ?
     ORDER BY FIELD(csr.importance, 'critical', 'important', 'nice_to_have'), s.name`,
    [id],
  );
  return { ...profile, requiredSkills };
}

export async function getRoadmap(id) {
  const profile = await getProfileDetails(id);
  const requirements = profile.requiredSkills;
  const fundamentals = requirements.filter((r) => ['critical'].includes(r.importance)).slice(0, 4);
  const core = requirements.filter((r) => r.importance === 'important');
  const portfolio = requirements.slice(0, 4).map((r) => ({ ...r, objective: `Build a portfolio artifact demonstrating ${r.name}` }));
  return {
    careerProfile: { id: profile.id, title: profile.title, slug: profile.slug, track: profile.track },
    phases: [
      {
        key: 'fundamentals',
        title: 'Fundamentals',
        description: 'Build baseline knowledge for critical requirements.',
        items: fundamentals,
      },
      {
        key: 'core_skills',
        title: 'Core Skills',
        description: 'Develop core role-specific capabilities.',
        items: core,
      },
      {
        key: 'portfolio',
        title: 'Portfolio',
        description: 'Apply skills in evidence-producing projects.',
        items: portfolio,
      },
      {
        key: 'applications',
        title: 'Applications',
        description: 'Prepare applications and target opportunities aligned with this path.',
        items: requirements.slice(0, 3).map((r) => ({ skillId: r.skillId, name: r.name, action: `Highlight ${r.name} in applications` })),
      },
    ],
  };
}

export async function listGoals(userId) {
  return query(
    `SELECT ucg.id, ucg.career_profile_id AS careerProfileId, cp.title AS careerTitle, cp.slug AS careerSlug,
      ucg.target_date AS targetDate, ucg.notes, ucg.status, ucg.created_at AS createdAt
     FROM user_career_goals ucg
     JOIN career_profiles cp ON cp.id = ucg.career_profile_id
     WHERE ucg.user_id = ?
     ORDER BY ucg.created_at DESC`,
    [userId],
  );
}

export async function createGoal(userId, payload) {
  const profile = await queryOne('SELECT id FROM career_profiles WHERE id = ?', [payload.careerProfileId]);
  if (!profile) throw notFound('Career profile not found');
  await query(
    `INSERT INTO user_career_goals (user_id, career_profile_id, target_date, notes, status)
     VALUES (?, ?, ?, ?, 'active')
     ON DUPLICATE KEY UPDATE target_date = VALUES(target_date), notes = VALUES(notes), status = 'active'`,
    [userId, payload.careerProfileId, payload.targetDate || null, payload.notes || null],
  );
  return queryOne(
    `SELECT ucg.id, ucg.career_profile_id AS careerProfileId, cp.title AS careerTitle, cp.slug AS careerSlug,
      ucg.target_date AS targetDate, ucg.notes, ucg.status, ucg.created_at AS createdAt
     FROM user_career_goals ucg JOIN career_profiles cp ON cp.id = ucg.career_profile_id
     WHERE ucg.user_id = ? AND ucg.career_profile_id = ?`,
    [userId, payload.careerProfileId],
  );
}

export async function deleteGoal(userId, id) {
  const existing = await queryOne('SELECT id FROM user_career_goals WHERE id = ? AND user_id = ?', [id, userId]);
  if (!existing) throw notFound('Career goal not found');
  await query('DELETE FROM user_career_goals WHERE id = ? AND user_id = ?', [id, userId]);
  return { id: Number(id) };
}

const buildFallbackRecommendation = (profile, requirements, userSkills) => {
  const userMap = new Map(userSkills.map((s) => [Number(s.skill_id), s]));
  const missing = [];
  const improve = [];
  for (const req of requirements) {
    const current = userMap.get(Number(req.skillId));
    const requiredRank = LEVEL_RANK[req.requiredLevel] || 1;
    const currentRank = current ? (LEVEL_RANK[current.level] || 1) : 0;
    if (!current) missing.push(req.name);
    else if (currentRank < requiredRank) improve.push(`${req.name} (${current.level} -> ${req.requiredLevel})`);
  }
  return {
    careerProfile: { id: profile.id, title: profile.title },
    summary: `Focus on ${missing.length} missing and ${improve.length} improvement areas for ${profile.title}.`,
    missingSkills: missing,
    improveSkills: improve,
    nextSteps: [
      ...missing.slice(0, 3).map((name) => `Learn ${name}`),
      ...improve.slice(0, 2).map((name) => `Improve ${name}`),
    ].slice(0, 5),
    source: 'database',
  };
};

export async function recommendPath(userId, careerProfileId) {
  let profileId = careerProfileId;
  if (!profileId) {
    const goal = await queryOne(
      'SELECT career_profile_id FROM user_career_goals WHERE user_id = ? ORDER BY created_at DESC LIMIT 1',
      [userId],
    );
    profileId = goal?.career_profile_id;
  }
  if (!profileId) {
    const first = await queryOne('SELECT id FROM career_profiles ORDER BY id LIMIT 1');
    profileId = first?.id;
  }
  if (!profileId) throw notFound('No career profile available');

  const profile = await queryOne('SELECT id, title, description, track FROM career_profiles WHERE id = ?', [profileId]);
  if (!profile) throw notFound('Career profile not found');
  const [requirements, userSkills] = await Promise.all([
    query(
      `SELECT csr.skill_id AS skillId, s.name, csr.required_level AS requiredLevel, csr.importance
       FROM career_skill_requirements csr JOIN skills s ON s.id = csr.skill_id WHERE csr.career_profile_id = ?`,
      [profileId],
    ),
    query('SELECT skill_id, level, self_rating, evidence_status FROM user_skills WHERE user_id = ?', [userId]),
  ]);

  const fallback = buildFallbackRecommendation(profile, requirements, userSkills);
  try {
    const ai = await completePrompt({
      system: 'You are a career advisor. Give concise, practical guidance grounded in provided skills data. Return plain text.',
      prompt: `Career: ${profile.title}. Missing: ${fallback.missingSkills.join(', ') || 'none'}. Improve: ${fallback.improveSkills.join(', ') || 'none'}. Suggest a practical next path.`,
      maxTokens: 250,
    });
    if (!ai.fallback && ai.content) {
      return { ...fallback, recommendation: ai.content, source: 'database+ai' };
    }
  } catch {
    return fallback;
  }
  return fallback;
}
