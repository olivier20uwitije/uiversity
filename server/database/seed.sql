INSERT INTO universities (id, name, short_name, country, city) VALUES
(1, 'University of Rwanda', 'UR', 'Rwanda', 'Kigali'),
(2, 'Rwanda Polytechnic', 'RP', 'Rwanda', 'Kigali');

INSERT INTO faculties (id, university_id, name, code) VALUES
(1, 1, 'College of Science and Technology', 'CST'),
(2, 1, 'College of Business and Economics', 'CBE'),
(3, 2, 'Faculty of Computing', 'FOC');

INSERT INTO departments (id, faculty_id, name, code) VALUES
(1, 1, 'Computer Science', 'CS'),
(2, 1, 'Information Technology', 'IT'),
(3, 1, 'Electrical Engineering', 'EE'),
(4, 2, 'Business Administration', 'BA'),
(5, 3, 'Software Engineering', 'SE');

INSERT INTO users (id, full_name, email, password_hash, role, university_id, faculty_id, department_id, degree_program, academic_year, student_id, career_interest, avatar_url, bio, phone, is_active) VALUES
(1, 'Aline Umutoni', 'student@uni360.demo', '$2a$10$kbg1Yc/vQXN5sTchllqbVuSy6d7p9QxheuzQ2l2JkmcAAkK8GuOvu', 'student', 1, 1, 1, 'BSc Computer Science', 'Year 3', 'UR-CS-2023014', 'Full Stack Developer', NULL, 'Computer science student interested in building useful products for African communities.', '+250788000001', 1),
(2, 'Dr. Pierre Nkurunziza', 'lecturer@uni360.demo', '$2a$10$kbg1Yc/vQXN5sTchllqbVuSy6d7p9QxheuzQ2l2JkmcAAkK8GuOvu', 'lecturer', 1, 1, 1, 'MSc Software Engineering', NULL, 'LECT-0091', NULL, NULL, 'Lecturer in software engineering and web development.', '+250788000002', 1),
(3, 'Grace Mbaye', 'mentor@uni360.demo', '$2a$10$kbg1Yc/vQXN5sTchllqbVuSy6d7p9QxheuzQ2l2JkmcAAkK8GuOvu', 'mentor', 1, 1, 2, 'MSc Information Systems', NULL, NULL, 'Engineering leadership', NULL, 'Senior engineer mentoring students on career growth and practical skills.', '+250788000003', 1),
(4, 'Jean Claude Bizimana', 'university.admin@uni360.demo', '$2a$10$kbg1Yc/vQXN5sTchllqbVuSy6d7p9QxheuzQ2l2JkmcAAkK8GuOvu', 'university_admin', 1, 1, 1, NULL, NULL, NULL, NULL, NULL, 'University administrator responsible for student support services.', '+250788000004', 1),
(5, 'Platform Administrator', 'admin@uni360.demo', '$2a$10$kbg1Yc/vQXN5sTchllqbVuSy6d7p9QxheuzQ2l2JkmcAAkK8GuOvu', 'platform_admin', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Platform administrator account for demonstration purposes.', NULL, 1),
(6, 'Brian Twagirayezu', 'student2@uni360.demo', '$2a$10$kbg1Yc/vQXN5sTchllqbVuSy6d7p9QxheuzQ2l2JkmcAAkK8GuOvu', 'student', 1, 1, 2, 'BSc Information Technology', 'Year 2', 'UR-IT-2024021', 'Data Analyst', NULL, 'Interested in data, analytics and product design.', '+250788000006', 1),
(7, 'Diane Ingabire', 'student3@uni360.demo', '$2a$10$kbg1Yc/vQXN5sTchllqbVuSy6d7p9QxheuzQ2l2JkmcAAkK8GuOvu', 'student', 1, 1, 1, 'BSc Computer Science', 'Year 4', 'UR-CS-2022007', 'Product Designer', NULL, 'Final year student working on her capstone project.', '+250788000007', 1);

INSERT INTO user_settings (user_id, theme, weekly_study_goal_hours) VALUES
(1, 'light', 14), (2, 'light', 8), (3, 'dark', 8), (4, 'light', 4), (5, 'dark', 4), (6, 'light', 10), (7, 'light', 16);

INSERT INTO courses (id, university_id, department_id, lecturer_id, code, title, description, credits, semester, academic_year, color, status) VALUES
(1, 1, 1, 2, 'CS301', 'Web Application Development', 'Modern full-stack web development with React, Node.js and MySQL.', 4, 'Semester I', '2026/2027', '#2563eb', 'published'),
(2, 1, 1, 2, 'CS302', 'Database Systems', 'Relational database design, SQL, transactions and normalization.', 3, 'Semester I', '2026/2027', '#7c3aed', 'published'),
(3, 1, 1, 2, 'CS303', 'Software Engineering', 'Software processes, requirements, architecture and teamwork.', 3, 'Semester I', '2026/2027', '#0891b2', 'published'),
(4, 1, 2, 2, 'IT205', 'Data Structures and Algorithms', 'Core data structures, algorithms and problem solving.', 4, 'Semester I', '2026/2027', '#db2777', 'published'),
(5, 1, 2, 2, 'IT210', 'Human Computer Interaction', 'User-centered design, usability and accessibility.', 3, 'Semester I', '2026/2027', '#ea580c', 'published');

INSERT INTO student_courses (student_id, course_id, progress, status) VALUES
(1, 1, 68, 'enrolled'), (1, 2, 52, 'enrolled'), (1, 3, 41, 'enrolled'), (1, 4, 76, 'completed'), (1, 5, 30, 'enrolled'),
(6, 1, 45, 'enrolled'), (6, 4, 60, 'enrolled'), (7, 3, 88, 'enrolled'), (7, 5, 72, 'enrolled');

INSERT INTO learning_materials (id, course_id, uploader_id, title, material_type, url, description, sort_order) VALUES
(1, 1, 2, 'React component fundamentals', 'video', 'https://www.youtube.com/results?search_query=react+components', 'Introduction to components, props and state.', 1),
(2, 1, 2, 'REST API design guide', 'link', 'https://developer.mozilla.org/en-US/docs/Web/HTTP', 'HTTP methods, status codes and API conventions.', 2),
(3, 1, 2, 'JavaScript revision notes', 'note', NULL, 'Key JavaScript concepts for the web development course.', 3),
(4, 2, 2, 'Normalization explained', 'pdf', 'https://www.w3.org/Style/Examples/007/units.en.html', 'First, second and third normal form with examples.', 1),
(5, 3, 2, 'Software project plan template', 'document', NULL, 'Template used for group project planning.', 1),
(6, 5, 2, 'Usability checklist', 'link', 'https://www.nngroup.com/articles/ten-usability-heuristics/', 'Heuristics for evaluating interfaces.', 1);

INSERT INTO assignments (id, course_id, lecturer_id, title, description, due_at, max_score, status) VALUES
(1, 1, 2, 'Build a task manager API', 'Implement REST endpoints with validation and MySQL persistence.', DATE_ADD(NOW(), INTERVAL 3 DAY), 100.00, 'published'),
(2, 2, 2, 'Database design case study', 'Design a normalized schema for a campus library system.', DATE_ADD(NOW(), INTERVAL 6 DAY), 80.00, 'published'),
(3, 3, 2, 'Software requirements document', 'Write SRS for your team project.', DATE_ADD(NOW(), INTERVAL 10 DAY), 60.00, 'published'),
(4, 1, 2, 'React component quiz', 'Submit your component hierarchy and state design.', DATE_SUB(NOW(), INTERVAL 4 DAY), 40.00, 'published'),
(5, 5, 2, 'Usability evaluation report', 'Evaluate an existing university application.', DATE_ADD(NOW(), INTERVAL 14 DAY), 70.00, 'published');

INSERT INTO assignment_submissions (assignment_id, student_id, content, status, score, feedback, submitted_at, graded_at) VALUES
(4, 1, 'Submitted component hierarchy diagram and state notes.', 'graded', 36.00, 'Good structure. Review derived state next time.', DATE_SUB(NOW(), INTERVAL 5 DAY), DATE_SUB(NOW(), INTERVAL 2 DAY));

INSERT INTO exams (id, course_id, lecturer_id, title, description, exam_date, start_time, end_time, location) VALUES
(1, 1, 2, 'Web Development Midterm', 'Covers JavaScript, React, Node.js and SQL.', DATE_ADD(CURDATE(), INTERVAL 8 DAY), '09:00:00', '11:00:00', 'Room CST-204'),
(2, 2, 2, 'Database Systems Test', 'Normalization, joins, indexes and transactions.', DATE_ADD(CURDATE(), INTERVAL 13 DAY), '14:00:00', '16:00:00', 'Room CST-101'),
(3, 3, 2, 'Software Engineering Exam', 'Processes, requirements and architecture.', DATE_ADD(CURDATE(), INTERVAL 21 DAY), '08:30:00', '11:30:00', 'Main Hall');

INSERT INTO timetable_events (id, user_id, course_id, title, event_type, location, start_at, end_at) VALUES
(1, 1, 1, 'Web Development lecture', 'class', 'CST-204', DATE_ADD(NOW(), INTERVAL 2 HOUR), DATE_ADD(NOW(), INTERVAL 4 HOUR)),
(2, 1, 2, 'Database lab', 'lab', 'Lab B', DATE_ADD(NOW(), INTERVAL 1 DAY), DATE_ADD(NOW(), INTERVAL 26 HOUR)),
(3, 1, 3, 'Software Engineering seminar', 'class', 'CST-108', DATE_ADD(NOW(), INTERVAL 2 DAY), DATE_ADD(NOW(), INTERVAL 50 HOUR)),
(4, 6, 1, 'Web Development lecture', 'class', 'CST-204', DATE_ADD(NOW(), INTERVAL 5 HOUR), DATE_ADD(NOW(), INTERVAL 7 HOUR));

INSERT INTO tasks (id, user_id, course_id, title, description, category, priority, status, due_at, reminder_at, completed_at) VALUES
(1, 1, 1, 'Finish task manager API', 'Complete endpoints and validation tests.', 'assignment', 'urgent', 'in_progress', DATE_ADD(NOW(), INTERVAL 2 DAY), DATE_ADD(NOW(), INTERVAL 1 DAY), NULL),
(2, 1, 2, 'Revise normalization notes', 'Focus on BCNF and denormalization tradeoffs.', 'revision', 'high', 'pending', DATE_ADD(NOW(), INTERVAL 4 DAY), NULL, NULL),
(3, 1, 3, 'Draft SRS document', 'Write introduction and functional requirements.', 'project', 'high', 'pending', DATE_ADD(NOW(), INTERVAL 7 DAY), NULL, NULL),
(4, 1, 1, 'Review React hooks', 'Practice useEffect and custom hooks.', 'reading', 'medium', 'completed', DATE_SUB(NOW(), INTERVAL 2 DAY), NULL, DATE_SUB(NOW(), INTERVAL 1 DAY)),
(5, 1, NULL, 'Update portfolio', 'Add latest project and certificate.', 'personal', 'low', 'pending', DATE_ADD(NOW(), INTERVAL 12 DAY), NULL, NULL),
(6, 1, 4, 'Algorithm practice', 'Solve five array problems.', 'revision', 'medium', 'completed', DATE_SUB(NOW(), INTERVAL 5 DAY), NULL, DATE_SUB(NOW(), INTERVAL 5 DAY)),
(7, 6, 1, 'Set up React project', 'Create Vite project and folder structure.', 'assignment', 'medium', 'pending', DATE_ADD(NOW(), INTERVAL 5 DAY), NULL, NULL),
(8, 7, 3, 'Prepare capstone presentation', 'Create slides and demo script.', 'project', 'urgent', 'in_progress', DATE_ADD(NOW(), INTERVAL 2 DAY), NULL, NULL);

INSERT INTO study_sessions (user_id, course_id, task_id, title, started_at, ended_at, duration_minutes, notes) VALUES
(1, 1, 4, 'React hooks revision', DATE_SUB(NOW(), INTERVAL 6 DAY), DATE_SUB(NOW(), INTERVAL 6 DAY) + INTERVAL 90 MINUTE, 90, 'Focused on useEffect.'),
(1, 2, 2, 'Database normalization', DATE_SUB(NOW(), INTERVAL 5 DAY), DATE_SUB(NOW(), INTERVAL 5 DAY) + INTERVAL 60 MINUTE, 60, 'Reviewed 1NF to 3NF.'),
(1, 4, 6, 'Algorithm practice', DATE_SUB(NOW(), INTERVAL 4 DAY), DATE_SUB(NOW(), INTERVAL 4 DAY) + INTERVAL 120 MINUTE, 120, 'Solved array problems.'),
(1, 1, 1, 'API implementation', DATE_SUB(NOW(), INTERVAL 3 DAY), DATE_SUB(NOW(), INTERVAL 3 DAY) + INTERVAL 75 MINUTE, 75, 'Implemented validation.'),
(1, 3, 3, 'Requirements engineering', DATE_SUB(NOW(), INTERVAL 2 DAY), DATE_SUB(NOW(), INTERVAL 2 DAY) + INTERVAL 45 MINUTE, 45, 'Wrote actor list.'),
(1, 1, 4, 'React revision', DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_SUB(NOW(), INTERVAL 1 DAY) + INTERVAL 100 MINUTE, 100, ' practiced state lifting.'),
(6, 1, 7, 'React setup', DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_SUB(NOW(), INTERVAL 1 DAY) + INTERVAL 50 MINUTE, 50, 'Created project structure.');

INSERT INTO skills (id, name, slug, category, description) VALUES
(1, 'JavaScript', 'javascript', 'technical', 'Core programming language for web applications.'),
(2, 'React', 'react', 'technical', 'Frontend library for building interactive interfaces.'),
(3, 'Node.js', 'node-js', 'technical', 'JavaScript runtime for backend services.'),
(4, 'MySQL', 'mysql', 'technical', 'Relational database management system.'),
(5, 'UI/UX Design', 'ui-ux-design', 'technical', 'Design of usable and accessible digital products.'),
(6, 'Communication', 'communication', 'soft', 'Clear written and verbal communication.'),
(7, 'Problem Solving', 'problem-solving', 'soft', 'Structured approach to solving difficult problems.'),
(8, 'Python', 'python', 'technical', 'General purpose programming language.'),
(9, 'Data Analysis', 'data-analysis', 'technical', 'Interpreting and visualizing data.'),
(10, 'Project Management', 'project-management', 'soft', 'Planning and delivering work with teams.'),
(11, 'Public Speaking', 'public-speaking', 'soft', 'Presenting ideas confidently to audiences.'),
(12, 'Teamwork', 'teamwork', 'soft', 'Collaborating effectively with others.');

INSERT INTO user_skills (user_id, skill_id, level, self_rating, evidence_status, notes, evidence_url) VALUES
(1, 1, 'advanced', 5, 'verified', 'Coursework and project work.', 'https://github.com/uni360-demo/task-manager-api'),
(1, 2, 'intermediate', 4, 'verified', 'Built portfolio and several interfaces.', 'https://github.com/uni360-demo/task-manager-api'),
(1, 3, 'developing', 3, 'unverified', 'Currently building REST APIs.', NULL),
(1, 4, 'intermediate', 4, 'verified', 'Database Systems coursework.', 'https://github.com/uni360-demo/task-manager-api'),
(1, 6, 'intermediate', 4, 'unverified', 'Group presentations.', NULL),
(1, 7, 'advanced', 5, 'verified', 'Algorithm competitions and projects.', 'https://github.com/uni360-demo'),
(1, 12, 'intermediate', 4, 'unverified', 'Team project member.', NULL),
(6, 9, 'intermediate', 4, 'unverified', 'Analytics coursework.', NULL),
(6, 8, 'developing', 3, 'unverified', 'Learning Python.', NULL),
(7, 5, 'advanced', 5, 'verified', 'Designed multiple student interfaces.', 'https://github.com/uni360-demo/portfolio'),
(7, 11, 'intermediate', 4, 'unverified', 'Presentation practice.', NULL);

INSERT INTO career_profiles (id, title, slug, description, track, outlook) VALUES
(1, 'Full Stack Developer', 'full-stack-developer', 'Builds complete web applications across frontend and backend.', 'Engineering', 'Strong demand across Rwanda and Africa.'),
(2, 'Frontend Developer', 'frontend-developer', 'Builds user interfaces and interactive web experiences.', 'Engineering', 'Growing demand with remote opportunities.'),
(3, 'Data Analyst', 'data-analyst', 'Turns raw data into insights that support decisions.', 'Data', 'Demand across banking, telecom and public sectors.'),
(4, 'Product Designer', 'product-designer', 'Designs useful, usable and accessible digital products.', 'Design', 'Growing role in product teams.');

INSERT INTO career_skill_requirements (career_profile_id, skill_id, importance, required_level) VALUES
(1, 1, 'essential', 'advanced'), (1, 2, 'essential', 'intermediate'), (1, 3, 'essential', 'intermediate'),
(1, 4, 'essential', 'intermediate'), (1, 7, 'important', 'intermediate'), (1, 12, 'important', 'intermediate'),
(2, 1, 'essential', 'intermediate'), (2, 2, 'essential', 'advanced'), (2, 5, 'important', 'intermediate'), (2, 7, 'important', 'intermediate'),
(3, 4, 'essential', 'intermediate'), (3, 8, 'essential', 'intermediate'), (3, 9, 'essential', 'intermediate'), (3, 6, 'important', 'intermediate'),
(4, 5, 'essential', 'advanced'), (4, 6, 'essential', 'intermediate'), (4, 7, 'important', 'intermediate'), (4, 12, 'important', 'intermediate');

INSERT INTO user_career_goals (user_id, career_profile_id, target_date, notes, status) VALUES
(1, 1, DATE_ADD(CURDATE(), INTERVAL 12 MONTH), 'Target internship before graduation.', 'active'),
(6, 3, DATE_ADD(CURDATE(), INTERVAL 18 MONTH), 'Transition into analytics.', 'active'),
(7, 4, DATE_ADD(CURDATE(), INTERVAL 10 MONTH), 'Build a design portfolio.', 'active');

INSERT INTO learning_goals (user_id, skill_id, title, target_date, status) VALUES
(1, 3, 'Build two REST APIs with Node.js', DATE_ADD(CURDATE(), INTERVAL 3 MONTH), 'active'),
(1, 2, 'Complete advanced React course', DATE_ADD(CURDATE(), INTERVAL 2 MONTH), 'active'),
(6, 8, 'Learn Python for data analysis', DATE_ADD(CURDATE(), INTERVAL 4 MONTH), 'active');

INSERT INTO skill_evidence (user_id, skill_id, title, evidence_type, url, description, issued_by, issued_at, status) VALUES
(1, 1, 'Task Manager API', 'project', 'https://github.com/uni360-demo/task-manager-api', 'REST API built with Node.js and MySQL.', 'Web Development Course', CURDATE(), 'approved'),
(1, 2, 'Student Portfolio UI', 'project', 'https://github.com/uni360-demo/portfolio', 'Responsive React portfolio interface.', 'Web Development Course', CURDATE(), 'approved'),
(7, 5, 'Campus navigation app design', 'certificate', 'https://example.org/demo-design-certificate', 'Demo certificate for UI design fundamentals.', 'Design Workshop', CURDATE(), 'approved');

INSERT INTO opportunities (id, title, description, organization, category, required_skills, eligibility, location, is_remote, application_deadline, application_link, posted_at, status, created_by) VALUES
(1, 'Junior Frontend Intern', 'Work with the product team to build accessible web interfaces.', 'Kigali Innovation Lab', 'internship', 'javascript,react,ui-ux-design', 'Year 2 students and above with portfolio.', 'Kigali, Rwanda', 0, DATE_ADD(CURDATE(), INTERVAL 18 DAY), 'https://example.org/careers/frontend-intern', CURDATE(), 'open', 5),
(2, 'Full Stack Engineering Intern', 'Build and maintain internal student success tools.', 'Rwanda Digital Services', 'internship', 'javascript,react,node-js,mysql', 'Computer Science or IT students.', 'Kigali, Rwanda', 1, DATE_ADD(CURDATE(), INTERVAL 25 DAY), 'https://example.org/careers/fullstack-intern', CURDATE(), 'open', 5),
(3, 'Data Analytics Scholarship', 'Scholarship for students pursuing data careers.', 'Africa Data Foundation', 'scholarship', 'python,mysql,data-analysis', 'Students with strong academic record.', 'Remote', 1, DATE_ADD(CURDATE(), INTERVAL 35 DAY), 'https://example.org/scholarships/data', CURDATE(), 'open', 5),
(4, 'Student Hackathon 2026', 'Build a solution for a real university challenge.', 'UNI360 Community', 'hackathon', 'javascript,react,problem-solving,teamwork', 'Currently enrolled students.', 'Kigali, Rwanda', 0, DATE_ADD(CURDATE(), INTERVAL 12 DAY), 'https://example.org/events/hackathon', CURDATE(), 'open', 5),
(5, 'Research Assistant Opportunity', 'Support a study on student learning analytics.', 'University of Rwanda', 'research', 'python,data-analysis,communication', 'Year 3 students and above.', 'Kigali, Rwanda', 0, DATE_ADD(CURDATE(), INTERVAL 30 DAY), 'https://example.org/research/assistant', CURDATE(), 'open', 4),
(6, 'Community Volunteer Coordinator', 'Coordinate student volunteering activities.', 'Youth Impact Rwanda', 'volunteering', 'communication,teamwork,public-speaking', 'All students.', 'Kigali, Rwanda', 0, DATE_ADD(CURDATE(), INTERVAL 40 DAY), 'https://example.org/volunteer/coordinator', CURDATE(), 'open', 5);

INSERT INTO saved_opportunities (user_id, opportunity_id) VALUES
(1, 2), (1, 4), (6, 3);

INSERT INTO applications (user_id, opportunity_id, status, notes) VALUES
(1, 4, 'applied', 'Submitted team idea.'),
(7, 1, 'shortlisted', 'Portfolio reviewed.');

INSERT INTO projects (id, owner_id, title, description, category, status, visibility, start_date, end_date, repository_url, live_url, progress) VALUES
(1, 1, 'Student Task Manager', 'A focused planner for university tasks and deadlines.', 'web-app', 'in_progress', 'public', DATE_SUB(CURDATE(), INTERVAL 40 DAY), DATE_ADD(CURDATE(), INTERVAL 60 DAY), 'https://github.com/uni360-demo/task-manager-api', 'https://example.org/demo-task-manager', 68),
(2, 7, 'Campus Navigator', 'Helps new students find buildings and services.', 'mobile-app', 'planning', 'public', CURDATE(), DATE_ADD(CURDATE(), INTERVAL 90 DAY), 'https://github.com/uni360-demo/campus-navigator', NULL, 20),
(3, 6, 'Study Insights Dashboard', 'Visualizes study time and academic progress.', 'data', 'idea', 'private', NULL, NULL, NULL, NULL, 5);

INSERT INTO project_members (project_id, user_id, role) VALUES
(1, 1, 'owner'), (1, 7, 'designer'), (2, 7, 'owner'), (2, 6, 'researcher'), (3, 6, 'owner');

INSERT INTO project_invitations (project_id, inviter_id, invitee_id, status) VALUES
(2, 7, 1, 'pending');

INSERT INTO project_tasks (id, project_id, assignee_id, title, description, status, priority, due_at) VALUES
(1, 1, 1, 'Implement authentication', 'JWT auth and protected routes.', 'done', 'high', DATE_SUB(NOW(), INTERVAL 10 DAY)),
(2, 1, 1, 'Build planner API', 'CRUD endpoints for tasks.', 'in_progress', 'urgent', DATE_ADD(NOW(), INTERVAL 4 DAY)),
(3, 1, 7, 'Design dashboard', 'Finalize dashboard layout.', 'todo', 'medium', DATE_ADD(NOW(), INTERVAL 8 DAY)),
(4, 2, 6, 'Campus survey', 'Collect data from first year students.', 'in_progress', 'medium', DATE_ADD(NOW(), INTERVAL 12 DAY));

INSERT INTO project_milestones (id, project_id, title, description, due_at, status, completed_at) VALUES
(1, 1, 'Planning complete', 'Requirements and architecture documented.', DATE_SUB(NOW(), INTERVAL 25 DAY), 'completed', DATE_SUB(NOW(), INTERVAL 24 DAY)),
(2, 1, 'Beta release', 'Core features working.', DATE_ADD(NOW(), INTERVAL 20 DAY), 'pending', NULL),
(3, 2, 'Research complete', 'Survey data collected.', DATE_ADD(NOW(), INTERVAL 15 DAY), 'pending', NULL);

INSERT INTO project_documents (project_id, uploader_id, title, url) VALUES
(1, 1, 'Project charter', 'https://example.org/demo/project-charter'),
(1, 7, 'Dashboard design notes', 'https://example.org/demo/design-notes');

INSERT INTO portfolio_items (user_id, item_type, title, description, url, display_order, visibility) VALUES
(1, 'achievement', 'Best Final Year Project Nominee', 'Nominated by department for innovative student planner.', NULL, 1, 'public'),
(1, 'certificate', 'Web Development Fundamentals', 'Completed practical web development program.', 'https://example.org/demo/web-certificate', 2, 'public'),
(7, 'achievement', 'Design Competition Winner', 'Won campus UX design challenge.', 'https://example.org/demo/design-award', 1, 'public');

INSERT INTO study_groups (id, name, description, course_id, owner_id, visibility) VALUES
(1, 'Web Dev Builders', 'Weekly peer learning and code review for web development.', 1, 1, 'public'),
(2, 'Database Study Circle', 'Practice SQL and database design together.', 2, 6, 'public'),
(3, 'Capstone Team', 'Private group for final year project coordination.', 3, 7, 'private');

INSERT INTO group_members (group_id, user_id, role) VALUES
(1, 1, 'owner'), (1, 6, 'member'), (1, 7, 'member'), (2, 6, 'owner'), (2, 1, 'member'), (3, 7, 'owner');

INSERT INTO group_invitations (group_id, inviter_id, invitee_id, status) VALUES
(1, 1, 6, 'accepted'), (3, 7, 1, 'pending');

INSERT INTO posts (id, user_id, group_id, title, body, visibility, is_pinned) VALUES
(1, 1, 1, 'Code review session', 'We will review REST API implementations this Friday at 4pm.', 'group', 1),
(2, 6, 2, 'SQL practice questions', 'I uploaded five practice questions. Let us solve them together.', 'group', 0),
(3, 2, NULL, 'Midterm revision guide', 'A short revision guide is available for the web development midterm.', 'university', 1),
(4, 7, NULL, 'Portfolio tips', 'Share your project links and get feedback from peers.', 'university', 0);

INSERT INTO comments (post_id, user_id, body) VALUES
(1, 6, 'I will bring my API project for review.'),
(1, 7, 'Can we also discuss authentication?'),
(2, 1, 'Thanks, I will try them tonight.'),
(4, 1, 'I will share my portfolio after the update.');

INSERT INTO reactions (post_id, user_id, reaction_type) VALUES
(1, 6, 'like'), (1, 7, 'insightful'), (2, 1, 'like'), (3, 1, 'like'), (4, 6, 'like');

INSERT INTO content_reports (reporter_id, target_type, target_id, reason, status) VALUES
(6, 'post', 4, 'Please add more context to this post.', 'resolved');

INSERT INTO mentors (id, user_id, headline, expertise, skills, experience_years, availability, description, is_available) VALUES
(1, 3, 'Software Engineer and Career Mentor', 'Full stack development, career planning, internships', 'javascript,react,node-js,mysql,communication', 8, 'Tuesdays and Thursdays, 16:00-18:00', 'I help students build practical skills and prepare for technology careers.', 1);

INSERT INTO mentorship_requests (id, mentor_id, student_id, message, goal, status) VALUES
(1, 1, 1, 'I would like guidance on becoming a full stack developer.', 'Prepare for internship applications', 'active'),
(2, 1, 6, 'I need help choosing a data career path.', 'Explore data roles', 'pending');

INSERT INTO mentorship_sessions (mentorship_request_id, mentor_id, student_id, title, scheduled_at, duration_minutes, meeting_link, notes, status) VALUES
(1, 1, 1, 'Career roadmap review', DATE_ADD(NOW(), INTERVAL 3 DAY), 45, 'https://meet.example.org/uni360-demo', 'Review skill gap and internship plan.', 'scheduled'),
(1, 1, 1, 'Portfolio review', DATE_SUB(NOW(), INTERVAL 7 DAY), 30, 'https://meet.example.org/uni360-demo', 'Improved project descriptions.', 'completed');

INSERT INTO budgets (id, user_id, month, total_limit) VALUES
(1, 1, DATE_FORMAT(CURDATE(), '%Y-%m'), 180000.00);

INSERT INTO budget_categories (budget_id, category, limit_amount) VALUES
(1, 'Food', 60000.00), (1, 'Transport', 40000.00), (1, 'Internet', 25000.00), (1, 'Academic materials', 30000.00), (1, 'Personal', 25000.00);

INSERT INTO expenses (id, user_id, budget_id, category, amount, description, spent_at) VALUES
(1, 1, 1, 'Food', 12500.00, 'Weekly groceries', DATE_SUB(CURDATE(), INTERVAL 20 DAY)),
(2, 1, 1, 'Transport', 8000.00, 'Campus transport', DATE_SUB(CURDATE(), INTERVAL 17 DAY)),
(3, 1, 1, 'Internet', 20000.00, 'Monthly data bundle', DATE_SUB(CURDATE(), INTERVAL 14 DAY)),
(4, 1, 1, 'Academic materials', 15000.00, 'Books and printing', DATE_SUB(CURDATE(), INTERVAL 10 DAY)),
(5, 1, 1, 'Food', 18000.00, 'Meals', DATE_SUB(CURDATE(), INTERVAL 6 DAY)),
(6, 1, 1, 'Personal', 9000.00, 'Personal items', DATE_SUB(CURDATE(), INTERVAL 2 DAY));

INSERT INTO savings_goals (id, user_id, title, target_amount, current_amount, target_date, status) VALUES
(1, 1, 'Laptop upgrade', 450000.00, 125000.00, DATE_ADD(CURDATE(), INTERVAL 8 MONTH), 'active'),
(2, 1, 'Emergency fund', 150000.00, 45000.00, DATE_ADD(CURDATE(), INTERVAL 6 MONTH), 'active');

INSERT INTO issue_reports (id, user_id, university_id, category, title, description, priority, status, is_anonymous, created_at) VALUES
(1, 1, 1, 'Internet issues', 'Slow Wi-Fi in CST building', 'The connection drops during online classes in the afternoon.', 'high', 'in_progress', 0, DATE_SUB(NOW(), INTERVAL 5 DAY)),
(2, 6, 1, 'Library problems', 'Missing reference books', 'Several recommended books are not available in the library.', 'medium', 'under_review', 0, DATE_SUB(NOW(), INTERVAL 3 DAY)),
(3, 7, 1, 'Classroom problems', 'Projector not working', 'The projector in CST-108 does not display correctly.', 'high', 'submitted', 1, DATE_SUB(NOW(), INTERVAL 1 DAY)),
(4, 1, 1, 'Laboratory equipment', 'Lab computers need maintenance', 'Two lab computers fail to start.', 'medium', 'resolved', 0, DATE_SUB(NOW(), INTERVAL 20 DAY));

INSERT INTO issue_report_updates (report_id, author_id, status, message, created_at) VALUES
(1, 4, 'under_review', 'IT team has received the report.', DATE_SUB(NOW(), INTERVAL 4 DAY)),
(1, 4, 'in_progress', 'Network switch replacement scheduled.', DATE_SUB(NOW(), INTERVAL 2 DAY)),
(2, 4, 'under_review', 'Library team is checking inventory.', DATE_SUB(NOW(), INTERVAL 2 DAY)),
(4, 4, 'resolved', 'Computers repaired and tested.', DATE_SUB(NOW(), INTERVAL 15 DAY));

INSERT INTO notifications (id, user_id, type, title, body, link, priority, is_read, created_at) VALUES
(1, 1, 'assignment', 'Assignment due soon', 'Build a task manager API is due in 3 days.', '/planner', 'high', 0, DATE_SUB(NOW(), INTERVAL 4 HOUR)),
(2, 1, 'exam', 'Upcoming exam', 'Web Development Midterm is in 8 days.', '/planner', 'high', 0, DATE_SUB(NOW(), INTERVAL 8 HOUR)),
(3, 1, 'project', 'Project update', 'Student Task Manager progress reached 68%.', '/projects/1', 'normal', 1, DATE_SUB(NOW(), INTERVAL 1 DAY)),
(4, 1, 'mentorship', 'Session scheduled', 'Career roadmap review is scheduled.', '/mentorship', 'normal', 0, DATE_SUB(NOW(), INTERVAL 2 DAY)),
(5, 1, 'opportunity', 'New opportunity match', 'Full Stack Engineering Intern matches your skills.', '/opportunities/2', 'normal', 1, DATE_SUB(NOW(), INTERVAL 3 DAY)),
(6, 6, 'assignment', 'Assignment reminder', 'Set up React project is due soon.', '/planner', 'normal', 0, DATE_SUB(NOW(), INTERVAL 5 HOUR));

INSERT INTO announcements (id, author_id, university_id, faculty_id, department_id, audience, title, body, published_at) VALUES
(1, 4, 1, NULL, NULL, 'university', 'Midterm revision week', 'Revision sessions will be held across campus next week.', DATE_SUB(NOW(), INTERVAL 2 DAY)),
(2, 5, NULL, NULL, NULL, 'all', 'Welcome to UNI360', 'Use UNI360 to plan your studies, build skills and discover opportunities.', DATE_SUB(NOW(), INTERVAL 20 DAY)),
(3, 2, 1, 1, 1, 'department', 'Web Development project briefing', 'Project briefing moved to Thursday at 2pm.', DATE_SUB(NOW(), INTERVAL 1 DAY));

INSERT INTO announcement_reads (announcement_id, user_id) VALUES (2, 1), (2, 6), (1, 1);

INSERT INTO ai_conversations (id, user_id, title, context_type) VALUES
(1, 1, 'React hooks explanation', 'learning'),
(2, 1, 'Full stack roadmap', 'career');

INSERT INTO ai_messages (conversation_id, role, content, metadata) VALUES
(1, 'user', 'Explain React hooks in a simple way.', NULL),
(1, 'assistant', 'Hooks let function components use state and lifecycle behavior. useState stores values between renders, while useEffect runs side effects after render. Start by using useState for data that changes and useEffect only when you need to synchronize with something outside React.', JSON_OBJECT('style', 'simple')),
(2, 'user', 'What should I learn after JavaScript?', NULL),
(2, 'assistant', 'Based on your goal of becoming a Full Stack Developer, the next useful steps are React for interfaces, Node.js for APIs, and MySQL for data storage. Build one small project after each step so the knowledge becomes practical.', JSON_OBJECT('source', 'success-engine'));

INSERT INTO ai_recommendations (user_id, type, title, description, action_link, reason, status) VALUES
(1, 'skill', 'Strengthen Node.js fundamentals', 'Practice routing, validation and error handling in a small REST API.', '/learning?topic=node', 'Your career goal requires Node.js and your current level is developing.', 'active'),
(1, 'project', 'Build a student attendance tracker', 'Create a small full stack app that uses React, Node.js and MySQL.', '/projects', 'This project demonstrates three skills required for Full Stack Developer.', 'active'),
(1, 'opportunity', 'Review matching internships', 'Check open roles that match your JavaScript and React skills.', '/opportunities', 'Two open opportunities match your profile.', 'active'),
(1, 'study', 'Schedule a React revision session', 'Add a focused 60-minute revision session this week.', '/planner', 'Your upcoming exam covers React.', 'dismissed');

INSERT INTO learning_history (user_id, activity_type, title, details) VALUES
(1, 'ai_chat', 'React hooks explanation', 'Requested a simple explanation.'),
(1, 'material', 'React component fundamentals', 'Opened learning material.'),
(1, 'skill_goal', 'Build two REST APIs with Node.js', 'Created learning goal.'),
(6, 'ai_chat', 'Python basics', 'Requested step-by-step explanation.');
