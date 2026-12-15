import { query, queryOne } from '../../config/database.js';
import { badRequest, notFound } from '../../utils/ApiError.js';
import { getPagination, buildPagination } from '../../utils/response.js';
import { parseList, sanitizeSearch } from '../../utils/constants.js';

const normalizeSkill = (value) => String(value || '').trim().toLowerCase();

const getUserSkillSet = async (userId) => {
  const rows = await query(
    `SELECT s.name, s.slug FROM user_skills us JOIN skills s ON s.id = us.skill_id WHERE us.user_id = ?`,
    [userId],
  );
  const set = new Set();
  for (const row of rows) {
    set.add(normalizeSkill(row.name));
    set.add(normalizeSkill(row.slug));
  }
  return set;
};

const getOpportunityState = async (userId, opportunityId) => {
  const [saved, application] = await Promise.all([
    queryOne('SELECT id FROM saved_opportunities WHERE user_id = ? AND opportunity_id = ?', [userId, opportunityId]),
    queryOne('SELECT id, status FROM applications WHERE user_id = ? AND opportunity_id = ?', [userId, opportunityId]),
  ]);
  return { saved: Boolean(saved), applicationStatus: application?.status || null };
};

const computeMatch = (opportunity, userSkillSet, careerInterest) => {
  const required = parseList(opportunity.required_skills || opportunity.requiredSkills || '');
  if (!required.length) {
    const interest = normalizeSkill(careerInterest);
    const haystack = `${normalizeSkill(opportunity.title)} ${normalizeSkill(opportunity.description)} ${normalizeSkill(opportunity.category)}`;
    const interestHit = interest && haystack.includes(interest);
    return { matchScore: interestHit ? 55 : 35, matchedSkills: [], missingSkills: [] };
  }
  const matchedSkills = [];
  const missingSkills = [];
  for (const skill of required) {
    const key = normalizeSkill(skill);
    if (userSkillSet.has(key)) matchedSkills.push(skill);
    else missingSkills.push(skill);
  }
  const ratio = matchedSkills.length / required.length;
  let score = Math.round(ratio * 80);
  const interest = normalizeSkill(careerInterest);
  if (interest) {
    const text = `${normalizeSkill(opportunity.title)} ${normalizeSkill(opportunity.description)} ${normalizeSkill(opportunity.category)}`;
    if (text.includes(interest)) score += 20;
  }
  return { matchScore: Math.max(0, Math.min(100, score)), matchedSkills, missingSkills };
};

const mapOpportunity = (row, userSkillSet, user) => {
  const match = computeMatch(row, userSkillSet, user.career_interest);
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    organization: row.organization,
    category: row.category,
    requiredSkills: parseList(row.required_skills),
    eligibility: row.eligibility,
    location: row.location,
    isRemote: Boolean(row.is_remote),
    applicationDeadline: row.application_deadline,
    applicationLink: row.application_link,
    postedAt: row.posted_at,
    status: row.status,
    saved: Boolean(row.saved),
    applicationStatus: row.applicationStatus || null,
    matchScore: match.matchScore,
    matchedSkills: match.matchedSkills,
    missingSkills: match.missingSkills,
  };
};

export async function listOpportunities(user, filters = {}) {
  const { page, limit, offset } = getPagination(filters);
  const userSkillSet = await getUserSkillSet(user.id);
  const where = ['1=1'];
  const params = [];
  if (filters.search) {
    const term = sanitizeSearch(filters.search);
    where.push('(o.title LIKE ? OR o.description LIKE ? OR o.organization LIKE ?)');
    params.push(term, term, term);
  }
  if (filters.category) {
    where.push('o.category = ?');
    params.push(String(filters.category));
  }
  if (filters.location) {
    where.push('o.location LIKE ?');
    params.push(sanitizeSearch(filters.location));
  }
  if (filters.remote !== undefined) {
    const remote = ['1', 'true', true, 1].includes(filters.remote);
    where.push('o.is_remote = ?');
    params.push(remote ? 1 : 0);
  }
  if (filters.deadline) {
    where.push('o.application_deadline <= ?');
    params.push(String(filters.deadline));
  }
  const whereSql = where.join(' AND ');
  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM opportunities o WHERE ${whereSql}`, params);
  const rows = await query(
    `SELECT o.*, CASE WHEN so.id IS NULL THEN 0 ELSE 1 END AS saved, a.status AS applicationStatus
     FROM opportunities o
     LEFT JOIN saved_opportunities so ON so.opportunity_id = o.id AND so.user_id = ?
     LEFT JOIN applications a ON a.opportunity_id = o.id AND a.user_id = ?
     WHERE ${whereSql}
     ORDER BY o.application_deadline IS NULL, o.application_deadline, o.posted_at DESC
     LIMIT ? OFFSET ?`,
    [user.id, user.id, ...params, limit, offset],
  );
  const items = rows.map((row) => mapOpportunity(row, userSkillSet, user));
  return { items, pagination: buildPagination(Number(countRow?.total || 0), page, limit) };
}

export async function getOpportunity(user, id) {
  const row = await queryOne(
    `SELECT o.*, CASE WHEN so.id IS NULL THEN 0 ELSE 1 END AS saved, a.status AS applicationStatus
     FROM opportunities o
     LEFT JOIN saved_opportunities so ON so.opportunity_id = o.id AND so.user_id = ?
     LEFT JOIN applications a ON a.opportunity_id = o.id AND a.user_id = ?
     WHERE o.id = ?`,
    [user.id, user.id, id],
  );
  if (!row) throw notFound('Opportunity not found');
  const userSkillSet = await getUserSkillSet(user.id);
  return mapOpportunity(row, userSkillSet, user);
}

export async function saveOpportunity(userId, opportunityId) {
  const opportunity = await queryOne('SELECT id FROM opportunities WHERE id = ?', [opportunityId]);
  if (!opportunity) throw notFound('Opportunity not found');
  await query(
    'INSERT IGNORE INTO saved_opportunities (user_id, opportunity_id) VALUES (?, ?)',
    [userId, opportunityId],
  );
  return { opportunityId: Number(opportunityId), saved: true };
}

export async function unsaveOpportunity(userId, opportunityId) {
  await query('DELETE FROM saved_opportunities WHERE user_id = ? AND opportunity_id = ?', [userId, opportunityId]);
  return { opportunityId: Number(opportunityId), saved: false };
}

export async function applyOpportunity(userId, opportunityId, payload) {
  const opportunity = await queryOne('SELECT id, status FROM opportunities WHERE id = ?', [opportunityId]);
  if (!opportunity) throw notFound('Opportunity not found');
  if (opportunity.status !== 'open') throw badRequest('This opportunity is not open for applications');
  await query(
    `INSERT INTO applications (user_id, opportunity_id, status, notes)
     VALUES (?, ?, 'applied', ?)
     ON DUPLICATE KEY UPDATE notes = VALUES(notes), status = 'applied', updated_at = CURRENT_TIMESTAMP`,
    [userId, opportunityId, payload.notes || null],
  );
  return queryOne(
    `SELECT a.id, a.opportunity_id AS opportunityId, a.status, a.notes, a.applied_at AS appliedAt, a.updated_at AS updatedAt
     FROM applications a WHERE a.user_id = ? AND a.opportunity_id = ?`,
    [userId, opportunityId],
  );
}

export async function updateApplication(userId, applicationId, payload) {
  const existing = await queryOne('SELECT id FROM applications WHERE id = ? AND user_id = ?', [applicationId, userId]);
  if (!existing) throw notFound('Application not found');
  await query('UPDATE applications SET status = ? WHERE id = ? AND user_id = ?', [payload.status, applicationId, userId]);
  return queryOne(
    `SELECT a.id, a.opportunity_id AS opportunityId, a.status, a.notes, a.applied_at AS appliedAt, a.updated_at AS updatedAt
     FROM applications a WHERE a.id = ? AND a.user_id = ?`,
    [applicationId, userId],
  );
}

export async function listApplications(userId) {
  return query(
    `SELECT a.id, a.status, a.notes, a.applied_at AS appliedAt, a.updated_at AS updatedAt,
      o.id AS opportunityId, o.title, o.organization, o.category, o.location, o.is_remote AS isRemote,
      o.application_deadline AS applicationDeadline, o.application_link AS applicationLink, o.status AS opportunityStatus
     FROM applications a
     JOIN opportunities o ON o.id = a.opportunity_id
     WHERE a.user_id = ?
     ORDER BY a.updated_at DESC`,
    [userId],
  );
}

export async function createOpportunity(userId, payload) {
  const result = await query(
    `INSERT INTO opportunities (title, description, organization, category, required_skills, eligibility, location, is_remote, application_deadline, application_link, posted_at, status, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      payload.title.trim(),
      payload.description.trim(),
      payload.organization.trim(),
      payload.category,
      payload.requiredSkills || null,
      payload.eligibility || null,
      payload.location || null,
      payload.isRemote ? 1 : 0,
      payload.applicationDeadline || null,
      payload.applicationLink || null,
      payload.postedAt || new Date().toISOString().slice(0, 10),
      payload.status || 'open',
      userId,
    ],
  );
  return queryOne('SELECT * FROM opportunities WHERE id = ?', [result.insertId]);
}

export async function updateOpportunity(id, payload) {
  const current = await queryOne('SELECT * FROM opportunities WHERE id = ?', [id]);
  if (!current) throw notFound('Opportunity not found');
  await query(
    `UPDATE opportunities SET title = ?, description = ?, organization = ?, category = ?, required_skills = ?, eligibility = ?, location = ?,
      is_remote = ?, application_deadline = ?, application_link = ?, posted_at = ?, status = ?
     WHERE id = ?`,
    [
      payload.title !== undefined ? payload.title.trim() : current.title,
      payload.description !== undefined ? payload.description.trim() : current.description,
      payload.organization !== undefined ? payload.organization.trim() : current.organization,
      payload.category !== undefined ? payload.category : current.category,
      payload.requiredSkills !== undefined ? (payload.requiredSkills || null) : current.required_skills,
      payload.eligibility !== undefined ? (payload.eligibility || null) : current.eligibility,
      payload.location !== undefined ? (payload.location || null) : current.location,
      payload.isRemote !== undefined ? (payload.isRemote ? 1 : 0) : current.is_remote,
      payload.applicationDeadline !== undefined ? (payload.applicationDeadline || null) : current.application_deadline,
      payload.applicationLink !== undefined ? (payload.applicationLink || null) : current.application_link,
      payload.postedAt !== undefined ? (payload.postedAt || null) : current.posted_at,
      payload.status !== undefined ? payload.status : current.status,
      id,
    ],
  );
  return queryOne('SELECT * FROM opportunities WHERE id = ?', [id]);
}

export async function deleteOpportunity(id) {
  const current = await queryOne('SELECT id FROM opportunities WHERE id = ?', [id]);
  if (!current) throw notFound('Opportunity not found');
  await query('DELETE FROM opportunities WHERE id = ?', [id]);
  return { id: Number(id) };
}

export async function getRecommendations(user) {
  const userSkillSet = await getUserSkillSet(user.id);
  const rows = await query(
    `SELECT o.*, CASE WHEN so.id IS NULL THEN 0 ELSE 1 END AS saved, a.status AS applicationStatus
     FROM opportunities o
     LEFT JOIN saved_opportunities so ON so.opportunity_id = o.id AND so.user_id = ?
     LEFT JOIN applications a ON a.opportunity_id = o.id AND a.user_id = ?
     WHERE o.status = 'open'
     ORDER BY o.application_deadline IS NULL, o.application_deadline, o.posted_at DESC
     LIMIT 50`,
    [user.id, user.id],
  );
  return rows
    .map((row) => mapOpportunity(row, userSkillSet, user))
    .sort((a, b) => b.matchScore - a.matchScore || Number(Boolean(b.saved)) - Number(Boolean(a.saved)))
    .slice(0, 10);
}
