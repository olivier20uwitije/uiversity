import { query, queryOne } from '../../config/database.js';
import { forbidden, notFound } from '../../utils/ApiError.js';

const PROFILE_SELECT = `SELECT id, full_name AS fullName, email, role, university_id AS universityId,
  faculty_id AS facultyId, department_id AS departmentId, degree_program AS degreeProgram,
  academic_year AS academicYear, student_id AS studentId, career_interest AS careerInterest,
  avatar_url AS avatarUrl, bio, phone, created_at AS createdAt
  FROM users WHERE id = ?`;

const SKILL_SELECT = `SELECT s.id, s.name, s.slug, s.category, us.level, us.self_rating AS selfRating,
  us.evidence_status AS evidenceStatus, us.notes, us.evidence_url AS evidenceUrl
  FROM user_skills us JOIN skills s ON s.id = us.skill_id
  WHERE us.user_id = ? ORDER BY us.self_rating DESC, s.name`;

const PROJECT_SELECT = `SELECT p.id, p.title, p.description, p.category, p.status, p.progress, p.visibility,
  pm.role, pm.joined_at AS joinedAt
  FROM project_members pm JOIN projects p ON p.id = pm.project_id
  WHERE pm.user_id = ?`;

const ITEM_SELECT = `SELECT id, item_type AS itemType, title, description, url, file_path AS filePath,
  display_order AS displayOrder, visibility, created_at AS createdAt, updated_at AS updatedAt
  FROM portfolio_items WHERE user_id = ?`;

const getProfile = async (userId) => {
  const profile = await queryOne(PROFILE_SELECT, [userId]);
  if (!profile) throw notFound('User not found');
  return profile;
};

const getItem = async (userId, itemId) => {
  const item = await queryOne(`${ITEM_SELECT} AND id = ?`, [userId, itemId]);
  if (!item) throw notFound('Portfolio item not found');
  return item;
};

const splitItems = (items) => ({
  items,
  achievements: items.filter((item) => ['achievement', 'certificate'].includes(item.itemType)),
  certificates: items.filter((item) => item.itemType === 'certificate'),
});

export async function getMyPortfolio(userId) {
  const profile = await getProfile(userId);
  const [skills, projects, items] = await Promise.all([
    query(SKILL_SELECT, [userId]),
    query(`${PROJECT_SELECT} ORDER BY pm.joined_at DESC`, [userId]),
    query(`${ITEM_SELECT} ORDER BY display_order, created_at DESC`, [userId]),
  ]);
  return {
    profile,
    skills,
    projects,
    ...splitItems(items),
    careerInterest: profile.careerInterest,
  };
}

export async function getPublicPortfolio(userId) {
  const profile = await getProfile(userId);
  const settings = await queryOne('SELECT profile_public AS profilePublic FROM user_settings WHERE user_id = ?', [userId]);
  if (settings && !settings.profilePublic) throw forbidden('This portfolio is private');
  const [skills, projects, items] = await Promise.all([
    query(SKILL_SELECT, [userId]),
    query(`${PROJECT_SELECT} AND p.visibility = 'public' ORDER BY pm.joined_at DESC`, [userId]),
    query(`${ITEM_SELECT} AND visibility = 'public' ORDER BY display_order, created_at DESC`, [userId]),
  ]);
  return {
    profile,
    skills,
    projects,
    ...splitItems(items),
    careerInterest: profile.careerInterest,
  };
}

export async function listItems(userId) {
  return query(`${ITEM_SELECT} ORDER BY display_order, created_at DESC`, [userId]);
}

export async function createItem(userId, payload, filePath) {
  const result = await query(
    `INSERT INTO portfolio_items (user_id, item_type, title, description, url, file_path, display_order, visibility)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      payload.itemType,
      payload.title.trim(),
      payload.description || null,
      payload.url || null,
      filePath || null,
      payload.displayOrder ?? 0,
      payload.visibility || 'public',
    ],
  );
  return getItem(userId, result.insertId);
}

export async function updateItem(userId, itemId, payload, filePath) {
  await getItem(userId, itemId);
  const fields = {
    item_type: payload.itemType,
    title: payload.title,
    description: payload.description,
    url: payload.url,
    display_order: payload.displayOrder,
    visibility: payload.visibility,
  };
  if (filePath) fields.file_path = filePath;
  const assignments = [];
  const params = [];
  Object.entries(fields).forEach(([column, value]) => {
    if (value !== undefined) {
      assignments.push(`${column} = ?`);
      params.push(value);
    }
  });
  if (assignments.length) {
    await query(`UPDATE portfolio_items SET ${assignments.join(', ')} WHERE id = ? AND user_id = ?`, [...params, itemId, userId]);
  }
  return getItem(userId, itemId);
}

export async function deleteItem(userId, itemId) {
  await getItem(userId, itemId);
  await query('DELETE FROM portfolio_items WHERE id = ? AND user_id = ?', [itemId, userId]);
  return { id: Number(itemId) };
}

export async function updatePrivacy(userId, profilePublic) {
  await query(
    `INSERT INTO user_settings (user_id, profile_public) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE profile_public = VALUES(profile_public)`,
    [userId, profilePublic ? 1 : 0],
  );
  return { profilePublic: Boolean(profilePublic) };
}
