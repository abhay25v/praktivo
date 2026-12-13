-- ============================================================================
-- InternBridge — Initial Database Schema
-- Migration: 20261213000100_initial_schema.sql
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------------
CREATE TYPE public.user_role AS ENUM ('student', 'mentor', 'admin');
CREATE TYPE public.access_tier AS ENUM ('free', 'premium');
CREATE TYPE public.difficulty_level AS ENUM ('beginner', 'intermediate', 'advanced');
CREATE TYPE public.internship_status AS ENUM ('draft', 'published', 'archived');
CREATE TYPE public.application_status AS ENUM (
  'submitted',
  'under_review',
  'accepted',
  'waitlisted',
  'rejected',
  'withdrawn'
);
CREATE TYPE public.enrollment_status AS ENUM ('active', 'completed', 'dropped', 'suspended');
CREATE TYPE public.submission_status AS ENUM (
  'assigned',
  'submitted',
  'under_review',
  'changes_requested',
  'approved'
);
CREATE TYPE public.review_decision AS ENUM ('approved', 'changes_requested', 'rejected');
CREATE TYPE public.certificate_status AS ENUM ('valid', 'revoked');
CREATE TYPE public.entitlement_status AS ENUM ('active', 'expired', 'cancelled');

-- ----------------------------------------------------------------------------
-- Updated-at trigger helper
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ----------------------------------------------------------------------------
-- 1. Profiles (extends auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL DEFAULT '',
  role public.user_role NOT NULL DEFAULT 'student',
  avatar_url TEXT,
  college TEXT,
  degree TEXT,
  branch TEXT,
  graduation_year INTEGER CHECK (graduation_year IS NULL OR (graduation_year >= 1980 AND graduation_year <= 2040)),
  skills TEXT[] NOT NULL DEFAULT '{}',
  interests TEXT[] NOT NULL DEFAULT '{}',
  bio TEXT,
  linkedin_url TEXT,
  github_url TEXT,
  resume_path TEXT,
  resume_file_name TEXT,
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_profiles_role ON public.profiles(role);
CREATE INDEX idx_profiles_skills ON public.profiles USING GIN(skills);
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Internship Categories & Skills
-- ----------------------------------------------------------------------------
CREATE TABLE public.internship_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_categories_updated_at BEFORE UPDATE ON public.internship_categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  category TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. Internships
-- ----------------------------------------------------------------------------
CREATE TABLE public.internships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  short_description TEXT NOT NULL,
  description TEXT NOT NULL,
  category_id UUID REFERENCES public.internship_categories(id) ON DELETE SET NULL,
  level public.difficulty_level NOT NULL DEFAULT 'beginner',
  duration_weeks INTEGER NOT NULL CHECK (duration_weeks >= 1 AND duration_weeks <= 52),
  access_tier public.access_tier NOT NULL DEFAULT 'free',
  status public.internship_status NOT NULL DEFAULT 'draft',
  capacity INTEGER CHECK (capacity IS NULL OR capacity > 0),
  enrolled_count INTEGER NOT NULL DEFAULT 0 CHECK (enrolled_count >= 0),
  application_deadline TIMESTAMPTZ,
  learning_objectives JSONB NOT NULL DEFAULT '[]'::jsonb,
  required_skills TEXT[] NOT NULL DEFAULT '{}',
  eligibility TEXT NOT NULL DEFAULT 'Open to university students and early-career learners.',
  evaluation_criteria JSONB NOT NULL DEFAULT '[]'::jsonb,
  completion_criteria JSONB NOT NULL DEFAULT '{
    "require_all_mandatory_tasks": true,
    "require_final_project": true,
    "min_average_score_pct": 70,
    "require_mentor_recommendation": true,
    "require_admin_approval": true
  }'::jsonb,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_sample_data BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_internships_status ON public.internships(status);
CREATE INDEX idx_internships_category ON public.internships(category_id);
CREATE INDEX idx_internships_tier ON public.internships(access_tier);
CREATE INDEX idx_internships_skills ON public.internships USING GIN(required_skills);
CREATE TRIGGER trg_internships_updated_at BEFORE UPDATE ON public.internships
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Internship Modules & Tasks
-- ----------------------------------------------------------------------------
CREATE TABLE public.internship_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  internship_id UUID NOT NULL REFERENCES public.internships(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  week_number INTEGER NOT NULL CHECK (week_number >= 1),
  sort_order INTEGER NOT NULL DEFAULT 0,
  content_markdown TEXT NOT NULL DEFAULT '',
  resource_links JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_modules_internship ON public.internship_modules(internship_id, week_number, sort_order);
CREATE TRIGGER trg_modules_updated_at BEFORE UPDATE ON public.internship_modules
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.internship_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  internship_id UUID NOT NULL REFERENCES public.internships(id) ON DELETE CASCADE,
  module_id UUID REFERENCES public.internship_modules(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  instructions TEXT NOT NULL DEFAULT '',
  deliverables JSONB NOT NULL DEFAULT '[]'::jsonb,
  rubric JSONB NOT NULL DEFAULT '[
    {"criterion": "Correctness & Functionality", "max_points": 40},
    {"criterion": "Code / Work Quality & Structure", "max_points": 30},
    {"criterion": "Documentation & Clarity", "max_points": 30}
  ]'::jsonb,
  is_mandatory BOOLEAN NOT NULL DEFAULT TRUE,
  is_final_project BOOLEAN NOT NULL DEFAULT FALSE,
  max_score INTEGER NOT NULL DEFAULT 100 CHECK (max_score > 0),
  due_offset_days INTEGER NOT NULL DEFAULT 7 CHECK (due_offset_days >= 1),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_tasks_internship ON public.internship_tasks(internship_id, sort_order);
CREATE TRIGGER trg_tasks_updated_at BEFORE UPDATE ON public.internship_tasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Applications & Enrollments
-- ----------------------------------------------------------------------------
CREATE TABLE public.internship_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  internship_id UUID NOT NULL REFERENCES public.internships(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status public.application_status NOT NULL DEFAULT 'submitted',
  motivation TEXT NOT NULL,
  portfolio_url TEXT,
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_application_student_internship UNIQUE (internship_id, student_id)
);

CREATE INDEX idx_applications_student ON public.internship_applications(student_id);
CREATE INDEX idx_applications_internship_status ON public.internship_applications(internship_id, status);
CREATE TRIGGER trg_applications_updated_at BEFORE UPDATE ON public.internship_applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  internship_id UUID NOT NULL REFERENCES public.internships(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  application_id UUID REFERENCES public.internship_applications(id) ON DELETE SET NULL,
  status public.enrollment_status NOT NULL DEFAULT 'active',
  progress_percentage INTEGER NOT NULL DEFAULT 0 CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  mentor_recommended_completion BOOLEAN NOT NULL DEFAULT FALSE,
  mentor_recommended_at TIMESTAMPTZ,
  mentor_recommended_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  mentor_recommendation_notes TEXT,
  admin_approved_completion BOOLEAN NOT NULL DEFAULT FALSE,
  admin_approved_at TIMESTAMPTZ,
  admin_approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_enrollment_student_internship UNIQUE (internship_id, student_id)
);

CREATE INDEX idx_enrollments_student ON public.enrollments(student_id);
CREATE INDEX idx_enrollments_internship ON public.enrollments(internship_id, status);
CREATE TRIGGER trg_enrollments_updated_at BEFORE UPDATE ON public.enrollments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. Mentors & Mentor Assignments
-- ----------------------------------------------------------------------------
CREATE TABLE public.mentors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  headline TEXT NOT NULL DEFAULT 'Industry Mentor',
  expertise TEXT[] NOT NULL DEFAULT '{}',
  bio TEXT,
  max_students INTEGER NOT NULL DEFAULT 25 CHECK (max_students > 0),
  is_accepting_students BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_mentors_updated_at BEFORE UPDATE ON public.mentors
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.mentor_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mentor_id UUID NOT NULL REFERENCES public.mentors(id) ON DELETE CASCADE,
  internship_id UUID NOT NULL REFERENCES public.internships(id) ON DELETE CASCADE,
  enrollment_id UUID REFERENCES public.enrollments(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_mentor_assignments_mentor ON public.mentor_assignments(mentor_id, active);
CREATE INDEX idx_mentor_assignments_enrollment ON public.mentor_assignments(enrollment_id, active);
CREATE INDEX idx_mentor_assignments_internship ON public.mentor_assignments(internship_id, active);
CREATE TRIGGER trg_mentor_assignments_updated_at BEFORE UPDATE ON public.mentor_assignments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 7. Task Submissions & Reviews
-- ----------------------------------------------------------------------------
CREATE TABLE public.task_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES public.internship_tasks(id) ON DELETE CASCADE,
  enrollment_id UUID NOT NULL REFERENCES public.enrollments(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  submission_url TEXT,
  repository_url TEXT,
  notes TEXT,
  file_path TEXT,
  file_name TEXT,
  file_size_bytes INTEGER CHECK (file_size_bytes IS NULL OR (file_size_bytes > 0 AND file_size_bytes <= 10485760)),
  status public.submission_status NOT NULL DEFAULT 'submitted',
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_submissions_enrollment ON public.task_submissions(enrollment_id, task_id);
CREATE INDEX idx_submissions_student ON public.task_submissions(student_id);
CREATE INDEX idx_submissions_status ON public.task_submissions(status);
CREATE TRIGGER trg_submissions_updated_at BEFORE UPDATE ON public.task_submissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.submission_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.task_submissions(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  decision public.review_decision NOT NULL,
  rubric_scores JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_score NUMERIC(6,2) NOT NULL DEFAULT 0 CHECK (total_score >= 0),
  max_score NUMERIC(6,2) NOT NULL DEFAULT 100 CHECK (max_score > 0),
  feedback TEXT NOT NULL,
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_reviews_submission ON public.submission_reviews(submission_id);
CREATE INDEX idx_reviews_reviewer ON public.submission_reviews(reviewer_id);

-- ----------------------------------------------------------------------------
-- 8. Certificates
-- ----------------------------------------------------------------------------
CREATE TABLE public.certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  verification_id TEXT NOT NULL UNIQUE,
  certificate_number TEXT NOT NULL UNIQUE,
  enrollment_id UUID NOT NULL UNIQUE REFERENCES public.enrollments(id) ON DELETE RESTRICT,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  internship_id UUID NOT NULL REFERENCES public.internships(id) ON DELETE RESTRICT,
  holder_name TEXT NOT NULL,
  internship_title TEXT NOT NULL,
  issuer_name TEXT NOT NULL DEFAULT 'InternBridge',
  completion_period TEXT NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ NOT NULL,
  status public.certificate_status NOT NULL DEFAULT 'valid',
  issued_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  revoked_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  revoked_at TIMESTAMPTZ,
  revocation_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_certificates_verification ON public.certificates(verification_id);
CREATE INDEX idx_certificates_student ON public.certificates(student_id);
CREATE TRIGGER trg_certificates_updated_at BEFORE UPDATE ON public.certificates
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 9. Notifications, Announcements, Testimonials
-- ----------------------------------------------------------------------------
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info',
  link TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON public.notifications(user_id, is_read, created_at DESC);

CREATE TABLE public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  audience TEXT NOT NULL DEFAULT 'all' CHECK (audience IN ('all', 'students', 'mentors')),
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_announcements_updated_at BEFORE UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Only genuine testimonials entered by an admin are displayed on the public site.
CREATE TABLE public.testimonials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_name TEXT NOT NULL,
  author_role TEXT NOT NULL,
  internship_title TEXT,
  quote TEXT NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_testimonials_updated_at BEFORE UPDATE ON public.testimonials
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 10. Freemium Entitlements, Platform Settings & Audit Logs
-- ----------------------------------------------------------------------------
CREATE TABLE public.platform_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  description TEXT,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.user_entitlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_tier public.access_tier NOT NULL DEFAULT 'free',
  status public.entitlement_status NOT NULL DEFAULT 'active',
  source TEXT NOT NULL DEFAULT 'default' CHECK (source IN ('default', 'admin_grant', 'razorpay')),
  valid_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  valid_until TIMESTAMPTZ,
  granted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_entitlements_user ON public.user_entitlements(user_id, status);
CREATE TRIGGER trg_entitlements_updated_at BEFORE UPDATE ON public.user_entitlements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_created ON public.audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_entity ON public.audit_logs(entity_type, entity_id);

-- ----------------------------------------------------------------------------
-- 11. Contact & Mentor Inquiries (public lead forms)
-- ----------------------------------------------------------------------------
CREATE TABLE public.inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inquiry_type TEXT NOT NULL CHECK (inquiry_type IN ('contact', 'mentor_application')),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT,
  message TEXT NOT NULL,
  expertise TEXT,
  linkedin_url TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 12. Automatic Profile Creation on Auth Signup
-- SECURITY: Always assigns 'student' role. Public signup can NEVER grant admin/mentor.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role, email_verified)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    'student',
    NEW.email_confirmed_at IS NOT NULL
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_entitlements (user_id, plan_tier, status, source)
  VALUES (NEW.id, 'free', 'active', 'default')
  ON CONFLICT DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Sync email verification status when user confirms email
CREATE OR REPLACE FUNCTION public.handle_user_email_verified()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.email_confirmed_at IS NOT NULL AND OLD.email_confirmed_at IS NULL THEN
    UPDATE public.profiles SET email_verified = TRUE WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_verified ON auth.users;
CREATE TRIGGER on_auth_user_verified
  AFTER UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_user_email_verified();
