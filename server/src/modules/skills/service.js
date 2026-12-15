import { query, queryOne } from '../../config/database.js';
import { badRequest, notFound } from '../../utils/ApiError.js';
import { completePrompt } from '../../services/aiProvider.js';

const LEVEL_RANK = { beginner: 1, developing: 2, intermediate: 3, advanced: 4 };
const rankToLevel = (rank) => Object.keys(LEVEL_RANK).find((level) => LEVEL_RANK[level] === rank) || 'beginner';

const ensureSkill = async (skillId) => {
  const skill = await queryOne('SELECT id, name, slug, category FROM skills WHERE id = ?', [skillId]);
  if (!skill) throw notFound('Skill not found');
  return skill;
};

const hasApprovedEvidence = async (userId, skillId) => {
  const row = await queryOne(
    `SELECT id FROM skill_evidence WHERE user_id = ? AND skill_id = ? AND status = 'approved' LIMIT 1`,
    [userId, skillId],
  );
  return Boolean(row);
};

const normalizeEvidenceStatus = async (userId, skillId, requestedStatus) => {
  if (requestedStatus === 'verified' && !(await hasApprovedEvidence(userId, skillId))) {
    return 'unverified';
  }
  return requestedStatus || 'unverified';
};

export async function listCatalog(userId, filters = {}) {
  const where = [];
  const params = [userId];
  if (filters.category) {
    where.push('s.category = ?');
    params.push(String(filters.category).trim());
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  return query(
    `SELECT s.id, s.name, s.slug, s.category, s.description,
      us.level AS userLevel, us.self_rating AS selfRating, us.evidence_status AS evidenceStatus
     FROM skills s
     LEFT JOIN user_skills us ON us.skill_id = s.id AND us.user_id = ?
     ${whereSql}
     ORDER BY s.category, s.name`,
    params,
  );
}

export async function getProfile(userId) {
  const [skills, learningGoals, evidence, careerGoals, statsRows] = await Promise.all([
    query(
      `SELECT us.id, us.skill_id AS skillId, s.name, s.slug, s.category, us.level, us.self_rating AS selfRating,
        us.evidence_status AS evidenceStatus, us.notes, us.evidence_url AS evidenceUrl, us.updated_at AS updatedAt
       FROM user_skills us
       JOIN skills s ON s.id = us.skill_id
       WHERE us.user_id = ?
       ORDER BY s.category, s.name`,
      [userId],
    ),
    query(
      `SELECT lg.id, lg.skill_id AS skillId, s.name AS skillName, lg.title, lg.target_date AS targetDate,
        lg.status, lg.created_at AS createdAt, lg.updated_at AS updatedAt
       FROM learning_goals lg
       LEFT JOIN skills s ON s.id = lg.skill_id
       WHERE lg.user_id = ?
       ORDER BY lg.status, lg.target_date IS NULL, lg.target_date, lg.created_at DESC`,
      [userId],
    ),
    query(
      `SELECT se.id, se.skill_id AS skillId, s.name AS skillName, se.title, se.evidence_type AS evidenceType,
        se.url, se.description, se.issued_by AS issuedBy, se.issued_at AS issuedAt, se.status, se.created_at AS createdAt
       FROM skill_evidence se
       JOIN skills s ON s.id = se.skill_id
       WHERE se.user_id = ?
       ORDER BY se.created_at DESC`,
      [userId],
    ),
    query(
      `SELECT ucg.id, ucg.career_profile_id AS careerProfileId, cp.title AS careerTitle, cp.slug AS careerSlug,
        ucg.target_date AS targetDate, ucg.notes, ucg.status, ucg.created_at AS createdAt
       FROM user_career_goals ucg
       JOIN career_profiles cp ON cp.id = ucg.career_profile_id
       WHERE ucg.user_id = ?
       ORDER BY ucg.created_at DESC`,
      [userId],
    ),
    query(
      `SELECT us.level, s.category, COUNT(*) AS total
       FROM user_skills us
       JOIN skills s ON s.id = us.skill_id
       WHERE us.user_id = ?
       GROUP BY us.level, s.category`,
      [userId],
    ),
  ]);

  const byLevel = {};
  const byCategory = {};
  for (const row of statsRows) {
    byLevel[row.level] = (byLevel[row.level] || 0) + Number(row.total);
    byCategory[row.category] = (byCategory[row.category] || 0) + Number(row.total);
  }

  return {
    skills,
    learningGoals,
    evidence,
    careerGoals,
    stats: {
      totalSkills: skills.length,
      byLevel,
      byCategory,
      verifiedSkills: skills.filter((skill) => skill.evidenceStatus === 'verified').length,
    },
  };
}

export async function upsertUserSkill(userId, payload) {
  const skill = await ensureSkill(payload.skillId);
  const existing = await queryOne(
    'SELECT id, level, self_rating, evidence_status, notes, evidence_url FROM user_skills WHERE user_id = ? AND skill_id = ?',
    [userId, payload.skillId],
  );
  const level = payload.level ?? existing?.level ?? 'beginner';
  const selfRating = payload.selfRating ?? existing?.self_rating ?? LEVEL_RANK[level] ?? 1;
  const evidenceStatus = await normalizeEvidenceStatus(userId, payload.skillId, payload.evidenceStatus ?? existing?.evidence_status ?? 'unverified');
  const notes = payload.notes !== undefined ? payload.notes : existing?.notes ?? null;
  const evidenceUrl = payload.evidenceUrl !== undefined ? (payload.evidenceUrl || null) : existing?.evidence_url ?? null;

  if (existing) {
    await query(
      `UPDATE user_skills SET level = ?, self_rating = ?, evidence_status = ?, notes = ?, evidence_url = ?
       WHERE user_id = ? AND skill_id = ?`,
      [level, selfRating, evidenceStatus, notes, evidenceUrl, userId, payload.skillId],
    );
  } else {
    await query(
      `INSERT INTO user_skills (user_id, skill_id, level, self_rating, evidence_status, notes, evidence_url)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [userId, payload.skillId, level, selfRating, evidenceStatus, notes, evidenceUrl],
    );
  }

  return queryOne(
    `SELECT us.id, us.skill_id AS skillId, s.name, s.slug, s.category, us.level, us.self_rating AS selfRating,
      us.evidence_status AS evidenceStatus, us.notes, us.evidence_url AS evidenceUrl
     FROM user_skills us JOIN skills s ON s.id = us.skill_id
     WHERE us.user_id = ? AND us.skill_id = ?`,
    [userId, skill.id],
  );
}

export async function removeUserSkill(userId, skillId) {
  const existing = await queryOne('SELECT id FROM user_skills WHERE user_id = ? AND skill_id = ?', [userId, skillId]);
  if (!existing) throw notFound('User skill not found');
  await query('DELETE FROM user_skills WHERE user_id = ? AND skill_id = ?', [userId, skillId]);
  return { skillId: Number(skillId) };
}

const buildGapSuggestions = (missing, improve) => {
  const missingNames = missing.map((item) => item.name);
  const improveNames = improve.map((item) => item.name);
  return {
    suggestedActivities: missingNames.slice(0, 4).map((name) => `Complete a focused practice exercise for ${name}`),
    suggestedProjects: missingNames.slice(0, 3).map((name) => `Build a small project that demonstrates ${name}`),
    nextSteps: [
      ...missingNames.slice(0, 3).map((name) => `Start learning ${name} to cover a missing requirement`),
      ...improveNames.slice(0, 2).map((name) => `Improve ${name} to meet the required level`),
    ].slice(0, 5),
  };
};

export async function getSkillGap(userId, careerProfileId) {
  const career = await queryOne('SELECT id, title, slug, description, track FROM career_profiles WHERE id = ?', [careerProfileId]);
  if (!career) throw notFound('Career profile not found');

  const [requirements, userSkills] = await Promise.all([
    query(
      `SELECT csr.skill_id AS skillId, s.name, s.slug, s.category, csr.importance, csr.required_level AS requiredLevel
       FROM career_skill_requirements csr
       JOIN skills s ON s.id = csr.skill_id
       WHERE csr.career_profile_id = ?
       ORDER BY FIELD(csr.importance, 'critical', 'important', 'nice_to_have'), s.name`,
      [careerProfileId],
    ),
    query(
      `SELECT us.skill_id AS skillId, us.level, us.self_rating AS selfRating, us.evidence_status AS evidenceStatus
       FROM user_skills us
       WHERE us.user_id = ?`,
      [userId],
    ),
  ]);

  const userSkillMap = new Map(userSkills.map((skill) => [Number(skill.skillId), skill]));
  const strong = [];
  const improve = [];
  const missing = [];
  let scoreTotal = 0;
  let scoreEarned = 0;

  for (const req of requirements) {
    const requiredRank = LEVEL_RANK[req.requiredLevel] || 1;
    scoreTotal += requiredRank;
    const userSkill = userSkillMap.get(Number(req.skillId));
    const userRank = userSkill ? (LEVEL_RANK[userSkill.level] || 1) : 0;
    const evidenceStatus = userSkill?.evidenceStatus || 'unverified';
    const verified = evidenceStatus === 'verified';
    scoreEarned += Math.min(userRank, requiredRank);
    const item = {
      skillId: req.skillId,
      name: req.name,
      slug: req.slug,
      category: req.category,
      importance: req.importance,
      requiredLevel: req.requiredLevel,
      currentLevel: userSkill?.level || null,
      evidenceStatus,
      verified,
    };
    if (!userSkill) missing.push(item);
    else if (userRank >= requiredRank) strong.push(item);
    else improve.push(item);
  }

  const matchPercentage = scoreTotal ? Math.round((scoreEarned / scoreTotal) * 100) : 0;
  const suggestions = buildGapSuggestions(missing, improve);
  const base = {
    careerProfile: career,
    matchPercentage,
    summary: { total: requirements.length, strong: strong.length, improve: improve.length, missing: missing.length },
    strong,
    improve,
    missing,
    ...suggestions,
    source: 'database',
  };

  try {
    const prompt = `Career: ${career.title}. Match ${matchPercentage}%. Missing: ${missing.map((s) => s.name).join(', ') || 'none'}. Improve: ${improve.map((s) => `${s.name}(${s.currentLevel}->${s.requiredLevel})`).join(', ') || 'none'}. Provide concise guidance as JSON with keys summary, nextSteps.`;
    const ai = await completePrompt({
      system: 'You are a career guidance assistant. Return concise JSON only.',
      prompt,
      maxTokens: 300,
    });
    if (!ai.fallback && ai.content) {
      try {
        const parsed = JSON.parse(ai.content);
        return { ...base, ai: parsed, source: 'database+ai' };
      } catch {
        return { ...base, ai: { summary: ai.content }, source: 'database+ai' };
      }
    }
  } catch {
    return base;
  }

  return base;
}

export async function listGoals(userId) {
  return query(
    `SELECT lg.id, lg.skill_id AS skillId, s.name AS skillName, lg.title, lg.target_date AS targetDate, lg.status,
      lg.created_at AS createdAt, lg.updated_at AS updatedAt
     FROM learning_goals lg LEFT JOIN skills s ON s.id = lg.skill_id
     WHERE lg.user_id = ?
     ORDER BY lg.status, lg.target_date IS NULL, lg.target_date, lg.created_at DESC`,
    [userId],
  );
}

export async function createGoal(userId, payload) {
  if (payload.skillId) await ensureSkill(payload.skillId);
  const result = await query(
    `INSERT INTO learning_goals (user_id, skill_id, title, target_date, status) VALUES (?, ?, ?, ?, ?)`,
    [userId, payload.skillId || null, payload.title.trim(), payload.targetDate || null, payload.status || 'active'],
  );
  return queryOne(
    `SELECT lg.id, lg.skill_id AS skillId, s.name AS skillName, lg.title, lg.target_date AS targetDate, lg.status,
      lg.created_at AS createdAt, lg.updated_at AS updatedAt
     FROM learning_goals lg LEFT JOIN skills s ON s.id = lg.skill_id WHERE lg.id = ? AND lg.user_id = ?`,
    [result.insertId, userId],
  );
}

export async function updateGoal(userId, id, payload) {
  const current = await queryOne('SELECT * FROM learning_goals WHERE id = ? AND user_id = ?', [id, userId]);
  if (!current) throw notFound('Goal not found');
  if (payload.skillId !== undefined && payload.skillId !== null) await ensureSkill(payload.skillId);
  await query(
    `UPDATE learning_goals SET skill_id = ?, title = ?, target_date = ?, status = ? WHERE id = ? AND user_id = ?`,
    [
      payload.skillId !== undefined ? payload.skillId : current.skill_id,
      payload.title !== undefined ? payload.title.trim() : current.title,
      payload.targetDate !== undefined ? (payload.targetDate || null) : current.target_date,
      payload.status !== undefined ? payload.status : current.status,
      id,
      userId,
    ],
  );
  return queryOne(
    `SELECT lg.id, lg.skill_id AS skillId, s.name AS skillName, lg.title, lg.target_date AS targetDate, lg.status,
      lg.created_at AS createdAt, lg.updated_at AS updatedAt
     FROM learning_goals lg LEFT JOIN skills s ON s.id = lg.skill_id WHERE lg.id = ? AND lg.user_id = ?`,
    [id, userId],
  );
}

export async function deleteGoal(userId, id) {
  const current = await queryOne('SELECT id FROM learning_goals WHERE id = ? AND user_id = ?', [id, userId]);
  if (!current) throw notFound('Goal not found');
  await query('DELETE FROM learning_goals WHERE id = ? AND user_id = ?', [id, userId]);
  return { id: Number(id) };
}

export async function listEvidence(userId) {
  return query(
    `SELECT se.id, se.skill_id AS skillId, s.name AS skillName, se.title, se.evidence_type AS evidenceType, se.url,
      se.description, se.issued_by AS issuedBy, se.issued_at AS issuedAt, se.status, se.created_at AS createdAt
     FROM skill_evidence se JOIN skills s ON s.id = se.skill_id
     WHERE se.user_id = ?
     ORDER BY se.created_at DESC`,
    [userId],
  );
}

export async function createEvidence(userId, payload) {
  await ensureSkill(payload.skillId);
  const result = await query(
    `INSERT INTO skill_evidence (user_id, skill_id, title, evidence_type, url, description, issued_by, issued_at, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'submitted')`,
    [
      userId,
      payload.skillId,
      payload.title.trim(),
      payload.evidenceType || 'project',
      payload.url || null,
      payload.description || null,
      payload.issuedBy || null,
      payload.issuedAt || null,
    ],
  );
  await query(
    `UPDATE user_skills SET evidence_status = CASE WHEN evidence_status = 'verified' THEN evidence_status ELSE 'submitted' END
     WHERE user_id = ? AND skill_id = ?`,
    [userId, payload.skillId],
  );
  return queryOne(
    `SELECT se.id, se.skill_id AS skillId, s.name AS skillName, se.title, se.evidence_type AS evidenceType, se.url,
      se.description, se.issued_by AS issuedBy, se.issued_at AS issuedAt, se.status, se.created_at AS createdAt
     FROM skill_evidence se JOIN skills s ON s.id = se.skill_id WHERE se.id = ? AND se.user_id = ?`,
    [result.insertId, userId],
  );
}

export async function updateEvidence(userId, id, payload) {
  const current = await queryOne('SELECT * FROM skill_evidence WHERE id = ? AND user_id = ?', [id, userId]);
  if (!current) throw notFound('Evidence not found');
  const skillId = payload.skillId !== undefined ? payload.skillId : current.skill_id;
  await ensureSkill(skillId);
  await query(
    `UPDATE skill_evidence SET skill_id = ?, title = ?, evidence_type = ?, url = ?, description = ?, issued_by = ?, issued_at = ?, status = 'submitted'
     WHERE id = ? AND user_id = ?`,
    [
      skillId,
      payload.title !== undefined ? payload.title.trim() : current.title,
      payload.evidenceType !== undefined ? payload.evidenceType : current.evidence_type,
      payload.url !== undefined ? (payload.url || null) : current.url,
      payload.description !== undefined ? (payload.description || null) : current.description,
      payload.issuedBy !== undefined ? (payload.issuedBy || null) : current.issued_by,
      payload.issuedAt !== undefined ? (payload.issuedAt || null) : current.issued_at,
      id,
      userId,
    ],
  );
  await query(
    `UPDATE user_skills SET evidence_status = CASE WHEN evidence_status = 'verified' THEN 'verified' ELSE 'submitted' END
     WHERE user_id = ? AND skill_id = ?`,
    [userId, skillId],
  );
  return queryOne(
    `SELECT se.id, se.skill_id AS skillId, s.name AS skillName, se.title, se.evidence_type AS evidenceType, se.url,
      se.description, se.issued_by AS issuedBy, se.issued_at AS issuedAt, se.status, se.created_at AS createdAt
     FROM skill_evidence se JOIN skills s ON s.id = se.skill_id WHERE se.id = ? AND se.user_id = ?`,
    [id, userId],
  );
}

export async function deleteEvidence(userId, id) {
  const current = await queryOne('SELECT id, skill_id FROM skill_evidence WHERE id = ? AND user_id = ?', [id, userId]);
  if (!current) throw notFound('Evidence not found');
  await query('DELETE FROM skill_evidence WHERE id = ? AND user_id = ?', [id, userId]);
  const approved = await hasApprovedEvidence(userId, current.skill_id);
  if (!approved) {
    await query(
      `UPDATE user_skills SET evidence_status = CASE WHEN evidence_status = 'verified' THEN 'unverified' ELSE evidence_status END
       WHERE user_id = ? AND skill_id = ?`,
      [userId, current.skill_id],
    );
  }
  return { id: Number(id) };
}

export async function getCharts(userId) {
  const [distribution, categoryAverages] = await Promise.all([
    query(
      `SELECT level, COUNT(*) AS total FROM user_skills WHERE user_id = ? GROUP BY level ORDER BY FIELD(level, 'beginner','developing','intermediate','advanced')`,
      [userId],
    ),
    query(
      `SELECT s.category, ROUND(AVG(us.self_rating), 2) AS average, COUNT(*) AS total
       FROM user_skills us JOIN skills s ON s.id = us.skill_id
       WHERE us.user_id = ?
       GROUP BY s.category
       ORDER BY s.category`,
      [userId],
    ),
  ]);
  return {
    distribution: distribution.map((row) => ({ level: row.level, total: Number(row.total) })),
    categoryAverages: categoryAverages.map((row) => ({ category: row.category, average: Number(row.average || 0), total: Number(row.total) })),
  };
}
