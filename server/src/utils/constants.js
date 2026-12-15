export const ROLES = {
  STUDENT: 'student',
  LECTURER: 'lecturer',
  MENTOR: 'mentor',
  UNIVERSITY_ADMIN: 'university_admin',
  PLATFORM_ADMIN: 'platform_admin',
};

export const ADMIN_ROLES = [ROLES.UNIVERSITY_ADMIN, ROLES.PLATFORM_ADMIN];
export const STAFF_ROLES = [ROLES.LECTURER, ROLES.MENTOR, ...ADMIN_ROLES];

export const TASK_CATEGORIES = ['assignment', 'revision', 'project', 'examination', 'reading', 'personal'];
export const TASK_PRIORITIES = ['low', 'medium', 'high', 'urgent'];
export const TASK_STATUSES = ['pending', 'in_progress', 'completed'];
export const SKILL_LEVELS = ['beginner', 'developing', 'intermediate', 'advanced'];
export const PROJECT_STATUSES = ['idea', 'planning', 'in_progress', 'testing', 'completed', 'archived'];
export const REPORT_STATUSES = ['submitted', 'under_review', 'in_progress', 'resolved', 'closed'];
export const MENTORSHIP_STATUSES = ['pending', 'accepted', 'declined', 'active', 'completed'];
export const EXPENSE_CATEGORIES = ['transport', 'food', 'accommodation', 'tuition', 'internet', 'academic materials', 'personal', 'other'];
export const OPPORTUNITY_CATEGORIES = ['internship', 'job', 'scholarship', 'hackathon', 'competition', 'volunteering', 'research', 'entrepreneurship'];

export const parseList = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  return String(value)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
};

export const numericOrNull = (value) => {
  if (value === undefined || value === null || value === '') return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
};

export const boolValue = (value) => value === true || value === 1 || value === '1' || value === 'true';

export const sanitizeSearch = (value) => (value ? `%${String(value).trim()}%` : '%');
