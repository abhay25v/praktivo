-- ============================================================================
-- InternBridge — Sample Seed Data
-- All sample internships are explicitly flagged with is_sample_data = TRUE
-- and contain zero fake employer partnerships or unverified accreditations.
-- ============================================================================

-- 1. Platform Settings (Configurable Freemium Model — Payments Disabled in v1)
INSERT INTO public.platform_settings (key, value, description)
VALUES
  (
    'freemium_config',
    '{
      "payments_enabled": false,
      "payment_provider": "razorpay",
      "currency": "INR",
      "premium_monthly_price": null,
      "premium_cohort_price": null,
      "pricing_note": "Premium cohorts are currently managed via administrator invitations while payment gateway integration is being finalized. Certificates for completed eligible internships never require an additional purchase.",
      "free_features": [
        "Student account & portfolio profile",
        "Browse all public internship programs",
        "Apply to & enroll in free internship tracks",
        "Structured weekly modules & practical tasks",
        "Mentor submission reviews & rubric feedback",
        "Verifiable PDF + QR completion certificate upon approval"
      ],
      "premium_features": [
        "Everything included in the Free plan",
        "Access to advanced premium internship cohorts",
        "Deep-dive architecture & capstone tracks",
        "Additional mentor review cycles & office hours",
        "Portfolio & GitHub repository review",
        "Career readiness & interview preparation resources"
      ]
    }'::jsonb,
    'Configurable freemium plan settings and feature entitlements.'
  ),
  (
    'certificate_config',
    '{
      "issuer_name": "InternBridge",
      "issuer_subtitle": "Virtual Internship & Project Evaluation Platform",
      "id_prefix": "IB-CERT"
    }'::jsonb,
    'Centralized certificate issuer branding.'
  )
ON CONFLICT (key) DO NOTHING;

-- 2. Categories
INSERT INTO public.internship_categories (id, name, slug, description, sort_order)
VALUES
  ('11111111-1111-1111-1111-111111111101', 'Frontend Engineering', 'frontend-engineering', 'Modern web interfaces, TypeScript, React, accessibility and UI architecture.', 1),
  ('11111111-1111-1111-1111-111111111102', 'Backend & APIs', 'backend-apis', 'REST APIs, relational databases, authentication, and server architecture.', 2),
  ('11111111-1111-1111-1111-111111111103', 'Data Analytics', 'data-analytics', 'SQL querying, exploratory data analysis, dashboards and business insights.', 3),
  ('11111111-1111-1111-1111-111111111104', 'UI/UX Product Design', 'ui-ux-design', 'User research, wireframing, design systems, and interactive prototyping.', 4),
  ('11111111-1111-1111-1111-111111111105', 'Full-Stack Engineering', 'full-stack-engineering', 'End-to-end SaaS application design, security, testing and deployment.', 5)
ON CONFLICT (slug) DO NOTHING;

-- 3. Skills
INSERT INTO public.skills (name, slug, category)
VALUES
  ('React', 'react', 'Frontend'),
  ('TypeScript', 'typescript', 'Frontend'),
  ('Tailwind CSS', 'tailwind-css', 'Frontend'),
  ('HTML & CSS', 'html-css', 'Frontend'),
  ('Accessibility', 'accessibility', 'Frontend'),
  ('Node.js', 'nodejs', 'Backend'),
  ('PostgreSQL', 'postgresql', 'Backend'),
  ('REST APIs', 'rest-apis', 'Backend'),
  ('SQL', 'sql', 'Data'),
  ('Python', 'python', 'Data'),
  ('Data Visualization', 'data-visualization', 'Data'),
  ('Figma', 'figma', 'Design'),
  ('Design Systems', 'design-systems', 'Design'),
  ('Git & GitHub', 'git-github', 'General'),
  ('Testing', 'testing', 'General')
ON CONFLICT (slug) DO NOTHING;

-- 4. Sample Internships (Clearly marked is_sample_data = TRUE)
INSERT INTO public.internships (
  id, title, slug, short_description, description, category_id, level, duration_weeks,
  access_tier, status, capacity, application_deadline, learning_objectives, required_skills,
  eligibility, evaluation_criteria, completion_criteria, is_featured, is_sample_data
)
VALUES
  (
    '22222222-2222-2222-2222-222222222201',
    'Frontend Web Engineering Virtual Internship',
    'frontend-web-engineering',
    'Build responsive, accessible React & TypeScript applications with component architecture and automated tests.',
    'This structured 4-week project-based virtual internship (Sample Program) guides students through building a production-grade web application from component primitives to state management, accessibility compliance, and deployment.',
    '11111111-1111-1111-1111-111111111101',
    'beginner',
    4,
    'free',
    'published',
    50,
    NOW() + INTERVAL '45 days',
    '["Architect reusable React + TypeScript UI components", "Implement accessible forms with client-side schema validation", "Integrate asynchronous API state with caching and error boundaries", "Ship a tested, responsive capstone web application"]'::jsonb,
    ARRAY['React', 'TypeScript', 'Tailwind CSS', 'Git & GitHub'],
    'Open to undergraduate students and self-taught learners with basic JavaScript and HTML/CSS knowledge.',
    '["Code readability & TypeScript type safety (35%)", "UI responsiveness & accessibility (30%)", "Feature completeness & edge-case handling (35%)"]'::jsonb,
    '{"require_all_mandatory_tasks": true, "require_final_project": true, "min_average_score_pct": 70, "require_mentor_recommendation": true, "require_admin_approval": true}'::jsonb,
    TRUE,
    TRUE
  ),
  (
    '22222222-2222-2222-2222-222222222202',
    'SQL & Business Data Analytics Virtual Internship',
    'sql-business-data-analytics',
    'Analyze real-world style datasets using PostgreSQL, KPI modeling, and executive-ready reporting.',
    'A practical 4-week virtual internship (Sample Program) focused on writing analytical SQL queries, cleaning messy transactional data, defining retention cohorts, and presenting actionable insights.',
    '11111111-1111-1111-1111-111111111103',
    'beginner',
    4,
    'free',
    'published',
    60,
    NOW() + INTERVAL '60 days',
    '["Write complex SQL joins, CTEs, and window functions", "Design clean analytical data models and KPI definitions", "Build a structured metric report with clear recommendations", "Document analytical assumptions and data quality checks"]'::jsonb,
    ARRAY['SQL', 'PostgreSQL', 'Data Visualization'],
    'Open to students from any discipline interested in data analytics. Basic spreadsheet familiarity recommended.',
    '["Query accuracy & performance (40%)", "Analytical rigor & business insight (35%)", "Report clarity & documentation (25%)"]'::jsonb,
    '{"require_all_mandatory_tasks": true, "require_final_project": true, "min_average_score_pct": 70, "require_mentor_recommendation": true, "require_admin_approval": true}'::jsonb,
    TRUE,
    TRUE
  ),
  (
    '22222222-2222-2222-2222-222222222203',
    'Backend API & PostgreSQL Systems Internship',
    'backend-api-postgresql-systems',
    'Design secure REST APIs, relational schemas, authentication flows, and role-based access control.',
    'An intermediate 6-week virtual internship (Sample Program) covering database schema design, indexing, input validation, authentication security, and structured API documentation.',
    '11111111-1111-1111-1111-111111111102',
    'intermediate',
    6,
    'free',
    'published',
    40,
    NOW() + INTERVAL '50 days',
    '["Model normalized relational schemas with constraints and indexes", "Build validated REST endpoints with structured error handling", "Implement role-based authorization and audit logging", "Write automated integration tests for core workflows"]'::jsonb,
    ARRAY['Node.js', 'PostgreSQL', 'REST APIs', 'TypeScript'],
    'Recommended for students familiar with JavaScript/TypeScript and basic HTTP concepts.',
    '["Schema design & data integrity (35%)", "Security & authorization checks (35%)", "API clarity & test coverage (30%)"]'::jsonb,
    '{"require_all_mandatory_tasks": true, "require_final_project": true, "min_average_score_pct": 75, "require_mentor_recommendation": true, "require_admin_approval": true}'::jsonb,
    TRUE,
    TRUE
  ),
  (
    '22222222-2222-2222-2222-222222222204',
    'Product UI/UX & Design Systems Internship',
    'product-ui-ux-design-systems',
    'Create user flows, low-to-high fidelity wireframes, and a reusable component design system.',
    'A 4-week project-based design internship (Sample Program) teaching structured product discovery, accessible color and typography tokens, and developer handoff specifications.',
    '11111111-1111-1111-1111-111111111104',
    'beginner',
    4,
    'free',
    'published',
    45,
    NOW() + INTERVAL '55 days',
    '["Conduct structured user journey mapping and information architecture", "Define accessible typography, spacing, and color tokens", "Design responsive desktop and mobile screens", "Prepare annotated handoff documentation"]'::jsonb,
    ARRAY['Figma', 'Design Systems', 'Accessibility'],
    'Open to students interested in product design and frontend collaboration.',
    '["Usability & information hierarchy (40%)", "Visual consistency & accessibility contrast (35%)", "Documentation quality (25%)"]'::jsonb,
    '{"require_all_mandatory_tasks": true, "require_final_project": true, "min_average_score_pct": 70, "require_mentor_recommendation": true, "require_admin_approval": true}'::jsonb,
    FALSE,
    TRUE
  ),
  (
    '22222222-2222-2222-2222-222222222205',
    'Full-Stack SaaS Architecture Cohort',
    'full-stack-saas-architecture-cohort',
    'Architect and ship a multi-role SaaS product with row-level security, workflows, and CI testing.',
    'An intensive 8-week Premium Cohort (Sample Program) designed for advanced students ready to build an end-to-end SaaS platform with structured architecture reviews, security audits, and portfolio feedback.',
    '11111111-1111-1111-1111-111111111105',
    'advanced',
    8,
    'premium',
    'published',
    25,
    NOW() + INTERVAL '30 days',
    '["Design multi-role relational databases with Row Level Security", "Build modular frontend applications with TanStack Query and Zod", "Implement end-to-end automated test suites", "Complete an architecture & portfolio review with a mentor"]'::jsonb,
    ARRAY['React', 'TypeScript', 'PostgreSQL', 'Node.js', 'Testing'],
    'Recommended for final-year students or learners with prior full-stack project experience.',
    '["System architecture & security (40%)", "Code quality & automated tests (35%)", "Production readiness & UX polish (25%)"]'::jsonb,
    '{"require_all_mandatory_tasks": true, "require_final_project": true, "min_average_score_pct": 80, "require_mentor_recommendation": true, "require_admin_approval": true}'::jsonb,
    TRUE,
    TRUE
  ),
  (
    '22222222-2222-2222-2222-222222222206',
    'Python Data Engineering & Analytics Cohort',
    'python-data-engineering-cohort',
    'Build reproducible ETL workflows, data validation pipelines, and analytical dashboards.',
    'A 6-week Premium Cohort (Sample Program) focusing on Python data pipelines, schema validation, SQL warehousing concepts, and mentor-reviewed capstone projects.',
    '11111111-1111-1111-1111-111111111103',
    'intermediate',
    6,
    'premium',
    'published',
    30,
    NOW() + INTERVAL '40 days',
    '["Write modular Python data ingestion and cleaning scripts", "Implement automated data quality assertions", "Model analytical summary tables in PostgreSQL", "Deliver a documented capstone pipeline with mentor review"]'::jsonb,
    ARRAY['Python', 'SQL', 'PostgreSQL', 'Git & GitHub'],
    'Recommended for students with working knowledge of Python and basic SQL.',
    '["Pipeline reliability & modularity (40%)", "Data validation & test rigor (35%)", "Documentation & reproducibility (25%)"]'::jsonb,
    '{"require_all_mandatory_tasks": true, "require_final_project": true, "min_average_score_pct": 75, "require_mentor_recommendation": true, "require_admin_approval": true}'::jsonb,
    FALSE,
    TRUE
  )
ON CONFLICT (slug) DO NOTHING;

-- 5. Modules & Tasks for Featured Internships
INSERT INTO public.internship_modules (id, internship_id, title, description, week_number, sort_order, content_markdown, resource_links)
VALUES
  (
    '33333333-3333-3333-3333-333333333301',
    '22222222-2222-2222-2222-222222222201',
    'Week 1: Component Architecture & Semantic HTML',
    'Establish a clean TypeScript + React project structure with accessible semantic landmarks.',
    1, 1,
    'Focus on reusable UI primitives, clean TypeScript interfaces, and accessible keyboard navigation. Avoid deeply nested prop drilling and keep styles consistent with design tokens.',
    '[{"label": "React TypeScript Guide", "url": "https://react.dev/learn/typescript"}, {"label": "MDN Accessibility Fundamentals", "url": "https://developer.mozilla.org/en-US/docs/Web/Accessibility"}]'::jsonb
  ),
  (
    '33333333-3333-3333-3333-333333333302',
    '22222222-2222-2222-2222-222222222201',
    'Week 2: Forms, Validation & Async State',
    'Build schema-validated forms and handle loading, empty, and error states gracefully.',
    2, 2,
    'Use React Hook Form with Zod schemas for deterministic validation. Ensure all form fields have explicit labels, helpful error messages, and clean focus management.',
    '[{"label": "Zod Documentation", "url": "https://zod.dev/"}, {"label": "TanStack Query Overview", "url": "https://tanstack.com/query/latest"}]'::jsonb
  ),
  (
    '33333333-3333-3333-3333-333333333303',
    '22222222-2222-2222-2222-222222222201',
    'Week 3-4: Capstone Web Application & Verification',
    'Combine your components into a responsive, deployed capstone web app with unit tests.',
    3, 3,
    'Assemble your full application, write unit tests for core utilities and validation logic, verify mobile layouts, and publish a clear README explaining architecture decisions.',
    '[{"label": "Vitest Getting Started", "url": "https://vitest.dev/guide/"}]'::jsonb
  ),
  (
    '33333333-3333-3333-3333-333333333304',
    '22222222-2222-2222-2222-222222222202',
    'Week 1-2: Analytical SQL & Data Cleaning',
    'Master joins, CTEs, window functions, and anomaly detection queries.',
    1, 1,
    'Profile raw tables for missing values, duplicate keys, and date anomalies before computing business KPIs.',
    '[{"label": "PostgreSQL Window Functions", "url": "https://www.postgresql.org/docs/current/tutorial-window.html"}]'::jsonb
  ),
  (
    '33333333-3333-3333-3333-333333333305',
    '22222222-2222-2222-2222-222222222202',
    'Week 3-4: Cohort Retention & Capstone Report',
    'Produce a complete analytical report answering stakeholder questions.',
    3, 2,
    'Translate SQL query outputs into a concise, decision-oriented executive summary backed by reproducible scripts.',
    '[]'::jsonb
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.internship_tasks (
  id, internship_id, module_id, title, description, instructions, deliverables,
  is_mandatory, is_final_project, max_score, due_offset_days, sort_order
)
VALUES
  (
    '44444444-4444-4444-4444-444444444401',
    '22222222-2222-2222-2222-222222222201',
    '33333333-3333-3333-3333-333333333301',
    'Task 1: Accessible Component Library Foundation',
    'Create a typed set of Button, Card, Badge, and Input components with keyboard focus states.',
    'Push a clean GitHub repository containing your component primitives, TypeScript types, and a demo page showing all states (default, hover, focus, disabled, error).',
    '["GitHub repository URL", "Live preview URL or screenshots", "Brief architectural note"]'::jsonb,
    TRUE, FALSE, 100, 7, 1
  ),
  (
    '44444444-4444-4444-4444-444444444402',
    '22222222-2222-2222-2222-222222222201',
    '33333333-3333-3333-3333-333333333302',
    'Task 2: Validated Multi-Step Form & Data Table',
    'Implement a Zod-validated form and a filterable, paginated data table.',
    'Build a searchable table with sorting and pagination alongside a validated creation dialog. Ensure zero TypeScript errors and accessible labels.',
    '["GitHub repository URL", "Live demo URL", "Test report or screenshots"]'::jsonb,
    TRUE, FALSE, 100, 14, 2
  ),
  (
    '44444444-4444-4444-4444-444444444403',
    '22222222-2222-2222-2222-222222222201',
    '33333333-3333-3333-3333-333333333303',
    'Final Project: Production-Ready Task & Project Tracker',
    'Deliver a complete responsive frontend application with tests and deployment documentation.',
    'Combine your components, validated forms, and state management into a complete deployed application. Include unit tests and a clear README.',
    '["Deployed application URL", "GitHub repository URL", "README with architecture & test instructions"]'::jsonb,
    TRUE, TRUE, 100, 28, 3
  ),
  (
    '44444444-4444-4444-4444-444444444404',
    '22222222-2222-2222-2222-222222222202',
    '33333333-3333-3333-3333-333333333304',
    'Task 1: SQL Data Quality Audit & KPI Queries',
    'Write reproducible SQL queries to audit dataset integrity and compute core metrics.',
    'Submit a documented SQL script covering null checks, duplicate detection, and monthly revenue/activity aggregations.',
    '["SQL script (GitHub link or uploaded file)", "Short findings summary"]'::jsonb,
    TRUE, FALSE, 100, 10, 1
  ),
  (
    '44444444-4444-4444-4444-444444444405',
    '22222222-2222-2222-2222-222222222202',
    '33333333-3333-3333-3333-333333333305',
    'Final Project: Cohort Retention & Executive Insights Report',
    'Deliver a complete retention analysis with visual charts and business recommendations.',
    'Submit a PDF report and repository containing all SQL queries used to generate your cohort tables and recommendations.',
    '["PDF report upload or link", "SQL repository URL"]'::jsonb,
    TRUE, TRUE, 100, 28, 2
  )
ON CONFLICT (id) DO NOTHING;

-- 6. Sample Platform Announcement
INSERT INTO public.announcements (title, body, audience, is_published)
VALUES (
  'Welcome to InternBridge',
  'Complete your student profile to unlock personalized, skill-based internship recommendations. Remember: completion certificates are earned strictly through task approvals and mentor/admin verification.',
  'all',
  TRUE
);
