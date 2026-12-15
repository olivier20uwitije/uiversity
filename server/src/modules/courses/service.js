import { query, queryOne } from '../../config/database.js';
import { badRequest, forbidden, notFound } from '../../utils/ApiError.js';
import { getPagination, buildPagination } from '../../utils/response.js';
import { ROLES, sanitizeSearch } from '../../utils/constants.js';
import { isAdmin } from '../../middleware/authorize.js';
import { validateAcademicRefs } from '../auth/service.js';

const COURSE_SELECT = `SELECT c.id, c.university_id AS universityId, c.department_id AS departmentId,
  c.lecturer_id AS lecturerId, c.code, c.title, c.description, c.credits, c.semester,
  c.academic_year AS academicYear, c.color, c.status, c.created_at AS createdAt, c.updated_at AS updatedAt,
  u.full_name AS lecturerName, d.name AS departmentName, un.name AS universityName`;

const COURSE_JOINS = `FROM courses c
  LEFT JOIN users u ON u.id = c.lecturer_id
  LEFT JOIN departments d ON d.id = c.department_id
  LEFT JOIN universities un ON un.id = c.university_id
  LEFT JOIN student_courses sc ON sc.course_id = c.id AND sc.student_id = ?
  LEFT JOIN bookmarks b ON b.target_type = 'course' AND b.target_id = c.id AND b.user_id = ?`;

const MATERIAL_SELECT = `SELECT id, course_id AS courseId, uploader_id AS uploaderId, title,
  material_type AS materialType, url, file_path AS filePath, description, sort_order AS sortOrder, created_at AS createdAt`;

const ASSIGNMENT_SELECT = `SELECT a.id, a.course_id AS courseId, a.lecturer_id AS lecturerId, a.title,
  a.description, a.due_at AS dueAt, a.max_score AS maxScore, a.status, a.created_at AS createdAt,
  a.updated_at AS updatedAt, c.title AS courseTitle, c.color AS courseColor`;

const EXAM_SELECT = `SELECT e.id, e.course_id AS courseId, e.lecturer_id AS lecturerId, e.title,
  e.description, e.exam_date AS examDate, e.start_time AS startTime, e.end_time AS endTime,
  e.location, e.created_at AS createdAt, c.title AS courseTitle, c.color AS courseColor`;

const SUBMISSION_SELECT = `SELECT id, assignment_id AS assignmentId, student_id AS studentId, content,
  file_path AS filePath, status, score, feedback, submitted_at AS submittedAt, graded_at AS gradedAt`;

const mapCourse = (row) => ({
  ...row,
  enrolled: Boolean(row.enrolled),
  bookmarked: Boolean(row.bookmarked),
  progress: Number(row.progress || 0),
  ...(row.enrolledCount !== undefined ? { enrolledCount: Number(row.enrolledCount) } : {}),
});

const mapAssignment = (row) => ({
  ...row,
  maxScore: Number(row.maxScore),
  submitted: Boolean(row.submitted),
  ...(row.enrolled !== undefined ? { enrolled: Boolean(row.enrolled) } : {}),
});

const mapSubmission = (row) => (row ? { ...row, score: row.score === null ? null : Number(row.score) } : null);

const getCourseRow = async (courseId) => {
  const course = await queryOne('SELECT * FROM courses WHERE id = ?', [courseId]);
  if (!course) throw notFound('Course not found');
  return course;
};

const assertCourseOwner = (user, course) => {
  if (!isAdmin(user) && course.lecturer_id !== user.id) {
    throw forbidden('You can only manage your own courses');
  }
};

const getAssignmentRow = async (assignmentId) => {
  const row = await queryOne(
    'SELECT a.*, c.lecturer_id AS course_lecturer_id FROM assignments a JOIN courses c ON c.id = a.course_id WHERE a.id = ?',
    [assignmentId],
  );
  if (!row) throw notFound('Assignment not found');
  return row;
};

const assertAssignmentManager = (user, row) => {
  if (!isAdmin(user) && row.course_lecturer_id !== user.id) {
    throw forbidden('You can only manage assignments for your own courses');
  }
};

const getExamRow = async (examId) => {
  const row = await queryOne(
    'SELECT e.*, c.lecturer_id AS course_lecturer_id FROM exams e JOIN courses c ON c.id = e.course_id WHERE e.id = ?',
    [examId],
  );
  if (!row) throw notFound('Exam not found');
  return row;
};

const assertExamManager = (user, row) => {
  if (!isAdmin(user) && row.course_lecturer_id !== user.id) {
    throw forbidden('You can only manage exams for your own courses');
  }
};

const enrollmentRow = (userId, courseId) => queryOne(
  'SELECT id, course_id AS courseId, progress, status, enrolled_at AS enrolledAt FROM student_courses WHERE student_id = ? AND course_id = ?',
  [userId, courseId],
);

const contentScope = (user) => {
  if (isAdmin(user)) return { sql: '1 = 1', params: [] };
  if (user.role === ROLES.LECTURER) return { sql: 'c.lecturer_id = ?', params: [user.id] };
  return { sql: 'sc.id IS NOT NULL', params: [] };
};

export async function listCourses(user, filters) {
  const { page, limit, offset } = getPagination(filters);
  const where = ['(c.status = ? OR c.lecturer_id = ? OR ? = 1)'];
  const params = ['published', user.id, Number(isAdmin(user))];
  if (filters.search) {
    const term = sanitizeSearch(filters.search);
    where.push('(c.title LIKE ? OR c.code LIKE ? OR c.description LIKE ?)');
    params.push(term, term, term);
  }
  if (filters.departmentId) {
    where.push('c.department_id = ?');
    params.push(Number(filters.departmentId));
  }
  if (filters.category) {
    where.push('(d.name = ? OR d.code = ?)');
    params.push(String(filters.category), String(filters.category));
  }
  if (filters.semester) {
    where.push('c.semester = ?');
    params.push(String(filters.semester));
  }
  const whereSql = where.join(' AND ');
  const countRow = await queryOne(
    `SELECT COUNT(*) AS total ${COURSE_JOINS} WHERE ${whereSql}`,
    [user.id, user.id, ...params],
  );
  const rows = await query(
    `${COURSE_SELECT},
      CASE WHEN sc.id IS NOT NULL THEN 1 ELSE 0 END AS enrolled,
      COALESCE(sc.progress, 0) AS progress,
      CASE WHEN b.id IS NOT NULL THEN 1 ELSE 0 END AS bookmarked,
      (SELECT COUNT(*) FROM student_courses ec WHERE ec.course_id = c.id) AS enrolledCount
     ${COURSE_JOINS} WHERE ${whereSql}
     ORDER BY c.created_at DESC, c.id DESC LIMIT ? OFFSET ?`,
    [user.id, user.id, ...params, limit, offset],
  );
  return { items: rows.map(mapCourse), pagination: buildPagination(Number(countRow.total), page, limit) };
}

export async function getCourse(user, courseId) {
  const row = await queryOne(
    `${COURSE_SELECT},
      CASE WHEN sc.id IS NOT NULL THEN 1 ELSE 0 END AS enrolled,
      COALESCE(sc.progress, 0) AS progress,
      sc.status AS enrollmentStatus,
      CASE WHEN b.id IS NOT NULL THEN 1 ELSE 0 END AS bookmarked
     ${COURSE_JOINS} WHERE c.id = ?`,
    [user.id, user.id, courseId],
  );
  if (!row) throw notFound('Course not found');
  if (row.status === 'draft' && !isAdmin(user) && row.lecturerId !== user.id) {
    throw notFound('Course not found');
  }
  const [materials, assignments, exams] = await Promise.all([
    query(`${MATERIAL_SELECT} FROM learning_materials WHERE course_id = ? ORDER BY sort_order, id`, [courseId]),
    query(
      `SELECT a.id, a.title, a.description, a.due_at AS dueAt, a.max_score AS maxScore, a.status,
        CASE WHEN s.id IS NOT NULL THEN 1 ELSE 0 END AS submitted
       FROM assignments a
       LEFT JOIN assignment_submissions s ON s.assignment_id = a.id AND s.student_id = ?
       WHERE a.course_id = ? ORDER BY a.due_at IS NULL, a.due_at`,
      [user.id, courseId],
    ),
    query(
      'SELECT id, title, description, exam_date AS examDate, start_time AS startTime, end_time AS endTime, location FROM exams WHERE course_id = ? ORDER BY exam_date',
      [courseId],
    ),
  ]);
  return {
    ...mapCourse(row),
    enrollmentStatus: row.enrollmentStatus || null,
    materials,
    assignments: assignments.map(mapAssignment),
    exams,
  };
}

export async function createCourse(user, payload) {
  await validateAcademicRefs({ universityId: payload.universityId, departmentId: payload.departmentId });
  const lecturerId = isAdmin(user) ? (payload.lecturerId ?? user.id) : user.id;
  const result = await query(
    `INSERT INTO courses (university_id, department_id, lecturer_id, code, title, description, credits, semester, academic_year, color, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      payload.universityId,
      payload.departmentId || null,
      lecturerId,
      payload.code.trim(),
      payload.title.trim(),
      payload.description || null,
      payload.credits ?? 3,
      payload.semester || null,
      payload.academicYear || null,
      payload.color || '#2563eb',
      payload.status || 'published',
    ],
  );
  return getCourse(user, result.insertId);
}

export async function updateCourse(user, courseId, payload) {
  const course = await getCourseRow(courseId);
  assertCourseOwner(user, course);
  const universityId = payload.universityId ?? course.university_id;
  const departmentId = payload.departmentId !== undefined ? payload.departmentId : course.department_id;
  await validateAcademicRefs({ universityId, departmentId });
  const lecturerId = isAdmin(user) && payload.lecturerId !== undefined ? payload.lecturerId : course.lecturer_id;
  await query(
    `UPDATE courses SET university_id = ?, department_id = ?, lecturer_id = ?, code = ?, title = ?,
      description = ?, credits = ?, semester = ?, academic_year = ?, color = ?, status = ?
     WHERE id = ?`,
    [
      universityId,
      departmentId || null,
      lecturerId,
      payload.code ?? course.code,
      payload.title ?? course.title,
      payload.description !== undefined ? payload.description : course.description,
      payload.credits ?? course.credits,
      payload.semester !== undefined ? payload.semester : course.semester,
      payload.academicYear !== undefined ? payload.academicYear : course.academic_year,
      payload.color ?? course.color,
      payload.status ?? course.status,
      courseId,
    ],
  );
  return getCourse(user, courseId);
}

export async function deleteCourse(user, courseId) {
  const course = await getCourseRow(courseId);
  assertCourseOwner(user, course);
  await query('DELETE FROM courses WHERE id = ?', [courseId]);
  return { id: courseId };
}

export async function enroll(user, courseId) {
  const course = await getCourseRow(courseId);
  if (course.status !== 'published') throw badRequest('This course is not open for enrollment');
  await query(
    "INSERT INTO student_courses (student_id, course_id) VALUES (?, ?) ON DUPLICATE KEY UPDATE status = 'enrolled'",
    [user.id, courseId],
  );
  return enrollmentRow(user.id, courseId);
}

export async function updateProgress(user, courseId, progress) {
  const enrollment = await enrollmentRow(user.id, courseId);
  if (!enrollment) throw badRequest('Enroll in this course before updating progress');
  const status = progress >= 100 ? 'completed' : 'enrolled';
  await query(
    'UPDATE student_courses SET progress = ?, status = ? WHERE student_id = ? AND course_id = ?',
    [progress, status, user.id, courseId],
  );
  return enrollmentRow(user.id, courseId);
}

export async function listMaterials(courseId) {
  await getCourseRow(courseId);
  return query(`${MATERIAL_SELECT} FROM learning_materials WHERE course_id = ? ORDER BY sort_order, id`, [courseId]);
}

export async function createMaterial(user, courseId, payload, filePath) {
  const course = await getCourseRow(courseId);
  assertCourseOwner(user, course);
  const result = await query(
    `INSERT INTO learning_materials (course_id, uploader_id, title, material_type, url, file_path, description, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      courseId,
      user.id,
      payload.title.trim(),
      payload.materialType || 'note',
      payload.url || null,
      filePath || null,
      payload.description || null,
      payload.sortOrder ?? 0,
    ],
  );
  return queryOne(`${MATERIAL_SELECT} FROM learning_materials WHERE id = ?`, [result.insertId]);
}

export async function deleteMaterial(user, materialId) {
  const material = await queryOne(
    'SELECT lm.id, c.lecturer_id FROM learning_materials lm JOIN courses c ON c.id = lm.course_id WHERE lm.id = ?',
    [materialId],
  );
  if (!material) throw notFound('Material not found');
  if (!isAdmin(user) && material.lecturer_id !== user.id) {
    throw forbidden('You can only delete materials from your own courses');
  }
  await query('DELETE FROM learning_materials WHERE id = ?', [materialId]);
  return { id: materialId };
}

export async function setCourseBookmark(user, courseId, bookmarked) {
  await getCourseRow(courseId);
  if (bookmarked) {
    await query(
      "INSERT IGNORE INTO bookmarks (user_id, target_type, target_id) VALUES (?, 'course', ?)",
      [user.id, courseId],
    );
  } else {
    await query(
      "DELETE FROM bookmarks WHERE user_id = ? AND target_type = 'course' AND target_id = ?",
      [user.id, courseId],
    );
  }
  return { courseId, bookmarked };
}

export async function listAssignments(user, filters) {
  const { page, limit, offset } = getPagination(filters);
  const scope = contentScope(user);
  const where = [scope.sql];
  const params = [...scope.params];
  if (filters.courseId) {
    where.push('a.course_id = ?');
    params.push(Number(filters.courseId));
  }
  if (filters.status) {
    where.push('a.status = ?');
    params.push(String(filters.status));
  }
  const joins = `FROM assignments a
    JOIN courses c ON c.id = a.course_id
    LEFT JOIN student_courses sc ON sc.course_id = a.course_id AND sc.student_id = ?
    LEFT JOIN assignment_submissions s ON s.assignment_id = a.id AND s.student_id = ?`;
  const whereSql = where.join(' AND ');
  const countRow = await queryOne(
    `SELECT COUNT(*) AS total ${joins} WHERE ${whereSql}`,
    [user.id, user.id, ...params],
  );
  const rows = await query(
    `${ASSIGNMENT_SELECT},
      CASE WHEN sc.id IS NOT NULL THEN 1 ELSE 0 END AS enrolled,
      CASE WHEN s.id IS NOT NULL THEN 1 ELSE 0 END AS submitted
     ${joins} WHERE ${whereSql}
     ORDER BY a.due_at IS NULL, a.due_at, a.id DESC LIMIT ? OFFSET ?`,
    [user.id, user.id, ...params, limit, offset],
  );
  return { items: rows.map(mapAssignment), pagination: buildPagination(Number(countRow.total), page, limit) };
}

export async function getAssignment(user, assignmentId) {
  const row = await getAssignmentRow(assignmentId);
  const enrolled = await enrollmentRow(user.id, row.course_id);
  const canManage = isAdmin(user) || row.course_lecturer_id === user.id;
  if (!canManage && !enrolled) throw forbidden('You do not have access to this assignment');
  const assignment = await queryOne(`${ASSIGNMENT_SELECT} WHERE a.id = ?`, [assignmentId]);
  const submission = await queryOne(
    `${SUBMISSION_SELECT} FROM assignment_submissions WHERE assignment_id = ? AND student_id = ?`,
    [assignmentId, user.id],
  );
  return { ...mapAssignment({ ...assignment, submitted: Boolean(submission) }), submission: mapSubmission(submission) };
}

export async function createAssignment(user, payload) {
  const course = await getCourseRow(payload.courseId);
  assertCourseOwner(user, course);
  const result = await query(
    'INSERT INTO assignments (course_id, lecturer_id, title, description, due_at, max_score, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [
      payload.courseId,
      user.id,
      payload.title.trim(),
      payload.description || null,
      payload.dueAt ? new Date(payload.dueAt) : null,
      payload.maxScore ?? 100,
      payload.status || 'published',
    ],
  );
  return getAssignment(user, result.insertId);
}

export async function updateAssignment(user, assignmentId, payload) {
  const row = await getAssignmentRow(assignmentId);
  assertAssignmentManager(user, row);
  await query(
    'UPDATE assignments SET title = ?, description = ?, due_at = ?, max_score = ?, status = ? WHERE id = ?',
    [
      payload.title ?? row.title,
      payload.description !== undefined ? payload.description : row.description,
      payload.dueAt !== undefined ? (payload.dueAt ? new Date(payload.dueAt) : null) : row.due_at,
      payload.maxScore ?? row.max_score,
      payload.status ?? row.status,
      assignmentId,
    ],
  );
  return getAssignment(user, assignmentId);
}

export async function deleteAssignment(user, assignmentId) {
  const row = await getAssignmentRow(assignmentId);
  assertAssignmentManager(user, row);
  await query('DELETE FROM assignments WHERE id = ?', [assignmentId]);
  return { id: assignmentId };
}

export async function submitAssignment(user, assignmentId, content) {
  const row = await getAssignmentRow(assignmentId);
  if (row.status === 'closed') throw badRequest('This assignment is closed for submissions');
  const enrolled = await enrollmentRow(user.id, row.course_id);
  if (!enrolled) throw badRequest('Enroll in this course before submitting');
  await query(
    `INSERT INTO assignment_submissions (assignment_id, student_id, content, status)
     VALUES (?, ?, ?, 'submitted')
     ON DUPLICATE KEY UPDATE content = VALUES(content), status = 'submitted', submitted_at = CURRENT_TIMESTAMP`,
    [assignmentId, user.id, content],
  );
  const submission = await queryOne(
    `${SUBMISSION_SELECT} FROM assignment_submissions WHERE assignment_id = ? AND student_id = ?`,
    [assignmentId, user.id],
  );
  return mapSubmission(submission);
}

export async function getSubmission(user, assignmentId) {
  const row = await getAssignmentRow(assignmentId);
  if (isAdmin(user) || row.course_lecturer_id === user.id) {
    const submissions = await query(
      `SELECT s.id, s.assignment_id AS assignmentId, s.student_id AS studentId, u.full_name AS studentName,
        s.content, s.file_path AS filePath, s.status, s.score, s.feedback, s.submitted_at AS submittedAt, s.graded_at AS gradedAt
       FROM assignment_submissions s JOIN users u ON u.id = s.student_id
       WHERE s.assignment_id = ? ORDER BY s.submitted_at DESC`,
      [assignmentId],
    );
    return { assignmentId, submissions: submissions.map(mapSubmission) };
  }
  const submission = await queryOne(
    `${SUBMISSION_SELECT} FROM assignment_submissions WHERE assignment_id = ? AND student_id = ?`,
    [assignmentId, user.id],
  );
  return { assignmentId, submission: mapSubmission(submission) };
}

export async function listExams(user, filters) {
  const { page, limit, offset } = getPagination(filters);
  const scope = contentScope(user);
  const where = [scope.sql];
  const params = [...scope.params];
  if (filters.courseId) {
    where.push('e.course_id = ?');
    params.push(Number(filters.courseId));
  }
  const joins = `FROM exams e
    JOIN courses c ON c.id = e.course_id
    LEFT JOIN student_courses sc ON sc.course_id = e.course_id AND sc.student_id = ?`;
  const whereSql = where.join(' AND ');
  const countRow = await queryOne(`SELECT COUNT(*) AS total ${joins} WHERE ${whereSql}`, [user.id, ...params]);
  const rows = await query(
    `${EXAM_SELECT}, CASE WHEN sc.id IS NOT NULL THEN 1 ELSE 0 END AS enrolled
     ${joins} WHERE ${whereSql}
     ORDER BY e.exam_date, e.start_time LIMIT ? OFFSET ?`,
    [user.id, ...params, limit, offset],
  );
  return {
    items: rows.map((row) => ({ ...row, enrolled: Boolean(row.enrolled) })),
    pagination: buildPagination(Number(countRow.total), page, limit),
  };
}

export async function createExam(user, payload) {
  const course = await getCourseRow(payload.courseId);
  assertCourseOwner(user, course);
  const result = await query(
    'INSERT INTO exams (course_id, lecturer_id, title, description, exam_date, start_time, end_time, location) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [
      payload.courseId,
      user.id,
      payload.title.trim(),
      payload.description || null,
      payload.examDate,
      payload.startTime || null,
      payload.endTime || null,
      payload.location || null,
    ],
  );
  return queryOne(`${EXAM_SELECT} WHERE e.id = ?`, [result.insertId]);
}

export async function updateExam(user, examId, payload) {
  const row = await getExamRow(examId);
  assertExamManager(user, row);
  await query(
    'UPDATE exams SET title = ?, description = ?, exam_date = ?, start_time = ?, end_time = ?, location = ? WHERE id = ?',
    [
      payload.title ?? row.title,
      payload.description !== undefined ? payload.description : row.description,
      payload.examDate ?? row.exam_date,
      payload.startTime !== undefined ? (payload.startTime || null) : row.start_time,
      payload.endTime !== undefined ? (payload.endTime || null) : row.end_time,
      payload.location !== undefined ? payload.location : row.location,
      examId,
    ],
  );
  return queryOne(`${EXAM_SELECT} WHERE e.id = ?`, [examId]);
}

export async function deleteExam(user, examId) {
  const row = await getExamRow(examId);
  assertExamManager(user, row);
  await query('DELETE FROM exams WHERE id = ?', [examId]);
  return { id: examId };
}
