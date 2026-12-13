-- ============================================================================
-- InternBridge — Row Level Security, Triggers & Public Verification RPC
-- Migration: 20261213000200_rls_and_functions.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Security Helper Functions
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE((SELECT role = 'admin' FROM public.profiles WHERE id = auth.uid()), FALSE);
$$;

CREATE OR REPLACE FUNCTION public.is_mentor_for_enrollment(p_enrollment_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.mentor_assignments ma
    JOIN public.mentors m ON m.id = ma.mentor_id
    JOIN public.enrollments e ON e.id = p_enrollment_id
    WHERE m.profile_id = auth.uid()
      AND ma.active = TRUE
      AND (
        ma.enrollment_id = p_enrollment_id
        OR (ma.enrollment_id IS NULL AND ma.internship_id = e.internship_id)
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.is_mentor_for_student(p_student_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.enrollments e
    WHERE e.student_id = p_student_id
      AND public.is_mentor_for_enrollment(e.id)
  );
$$;

-- ----------------------------------------------------------------------------
-- Integrity & Privilege-Escalation Prevention Triggers
-- ----------------------------------------------------------------------------

-- 1. Prevent non-admins from changing their role or active status
CREATE OR REPLACE FUNCTION public.guard_profile_updates()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Forbidden: Only administrators can change user roles.';
    END IF;
    IF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
      RAISE EXCEPTION 'Forbidden: Only administrators can change account status.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_profile_updates
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_updates();

-- 2. Enforce valid application status transitions
CREATE OR REPLACE FUNCTION public.guard_application_transitions()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Students can only withdraw their own non-accepted applications
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.student_id <> auth.uid() THEN
      RAISE EXCEPTION 'Forbidden: Cannot modify another student application.';
    END IF;
    IF OLD.status IN ('accepted', 'rejected') THEN
      RAISE EXCEPTION 'Cannot modify a finalized application.';
    END IF;
    IF NEW.status <> 'withdrawn' THEN
      RAISE EXCEPTION 'Forbidden: Students may only withdraw applications.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_application_transitions
  BEFORE UPDATE ON public.internship_applications
  FOR EACH ROW EXECUTE FUNCTION public.guard_application_transitions();

-- 3. Enforce valid submission status transitions & block student self-approval
CREATE OR REPLACE FUNCTION public.guard_submission_transitions()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
      IF NEW.student_id <> auth.uid() THEN
        RAISE EXCEPTION 'Forbidden: Cannot submit on behalf of another student.';
      END IF;
      IF NEW.status <> 'submitted' THEN
        RAISE EXCEPTION 'Forbidden: New submissions must start in submitted status.';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
      IF NEW.student_id = auth.uid() AND NOT public.is_mentor_for_enrollment(NEW.enrollment_id) THEN
        -- Student resubmission: only allowed from changes_requested -> submitted
        IF NOT (OLD.status = 'changes_requested' AND NEW.status = 'submitted') THEN
          RAISE EXCEPTION 'Forbidden: Students cannot approve or arbitrarily change submission status.';
        END IF;
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_submission_transitions
  BEFORE INSERT OR UPDATE ON public.task_submissions
  FOR EACH ROW EXECUTE FUNCTION public.guard_submission_transitions();

-- 4. Automatically update enrollment progress when a submission is approved
CREATE OR REPLACE FUNCTION public.recalculate_enrollment_progress(p_enrollment_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_internship_id UUID;
  v_total_mandatory INTEGER;
  v_approved_mandatory INTEGER;
  v_pct INTEGER;
BEGIN
  SELECT internship_id INTO v_internship_id
  FROM public.enrollments
  WHERE id = p_enrollment_id;

  SELECT COUNT(*) INTO v_total_mandatory
  FROM public.internship_tasks
  WHERE internship_id = v_internship_id AND is_mandatory = TRUE;

  IF v_total_mandatory = 0 THEN
    v_pct := 0;
  ELSE
    SELECT COUNT(DISTINCT ts.task_id) INTO v_approved_mandatory
    FROM public.task_submissions ts
    JOIN public.internship_tasks it ON it.id = ts.task_id
    WHERE ts.enrollment_id = p_enrollment_id
      AND it.is_mandatory = TRUE
      AND ts.status = 'approved';

    v_pct := LEAST(100, ROUND((v_approved_mandatory::NUMERIC / v_total_mandatory::NUMERIC) * 100)::INTEGER);
  END IF;

  UPDATE public.enrollments
  SET progress_percentage = v_pct
  WHERE id = p_enrollment_id;

  RETURN v_pct;
END;
$$;

CREATE OR REPLACE FUNCTION public.on_submission_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    PERFORM public.recalculate_enrollment_progress(NEW.enrollment_id);
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_recalc_progress_on_submission
  AFTER UPDATE OF status ON public.task_submissions
  FOR EACH ROW EXECUTE FUNCTION public.on_submission_status_change();

-- 5. Keep internships.enrolled_count in sync
CREATE OR REPLACE FUNCTION public.sync_internship_enrolled_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.internships
    SET enrolled_count = (
      SELECT COUNT(*) FROM public.enrollments
      WHERE internship_id = NEW.internship_id AND status IN ('active', 'completed')
    )
    WHERE id = NEW.internship_id;
  ELSIF TG_OP = 'UPDATE' OR TG_OP = 'DELETE' THEN
    UPDATE public.internships
    SET enrolled_count = (
      SELECT COUNT(*) FROM public.enrollments
      WHERE internship_id = COALESCE(NEW.internship_id, OLD.internship_id)
        AND status IN ('active', 'completed')
    )
    WHERE id = COALESCE(NEW.internship_id, OLD.internship_id);
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER trg_sync_enrolled_count
  AFTER INSERT OR UPDATE OF status OR DELETE ON public.enrollments
  FOR EACH ROW EXECUTE FUNCTION public.sync_internship_enrolled_count();

-- ----------------------------------------------------------------------------
-- Public Certificate Verification RPC (Minimal Public Data — Zero PII)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.verify_certificate_public(p_verification_id TEXT)
RETURNS TABLE (
  verification_id TEXT,
  certificate_number TEXT,
  holder_name TEXT,
  internship_title TEXT,
  issuer_name TEXT,
  completion_period TEXT,
  issued_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  status public.certificate_status,
  revoked_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    c.verification_id,
    c.certificate_number,
    c.holder_name,
    c.internship_title,
    c.issuer_name,
    c.completion_period,
    c.issued_at,
    c.completed_at,
    c.status,
    c.revoked_at
  FROM public.certificates c
  WHERE UPPER(TRIM(c.verification_id)) = UPPER(TRIM(p_verification_id))
     OR UPPER(TRIM(c.certificate_number)) = UPPER(TRIM(p_verification_id))
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.verify_certificate_public(TEXT) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- Enable RLS on ALL Tables
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.internship_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.internships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.internship_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.internship_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.internship_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentor_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submission_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- RLS Policies
-- ----------------------------------------------------------------------------

-- PROFILES
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (id = auth.uid());

CREATE POLICY "Mentors can view assigned students profiles"
  ON public.profiles FOR SELECT
  USING (public.is_mentor_for_student(id));

CREATE POLICY "Admins can view all profiles"
  ON public.profiles FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY "Admins can update all profiles"
  ON public.profiles FOR UPDATE
  USING (public.is_admin());

-- INTERNSHIP CATEGORIES & SKILLS (Public read, Admin write)
CREATE POLICY "Public can read categories"
  ON public.internship_categories FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage categories"
  ON public.internship_categories FOR ALL USING (public.is_admin());

CREATE POLICY "Public can read skills"
  ON public.skills FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage skills"
  ON public.skills FOR ALL USING (public.is_admin());

-- INTERNSHIPS (Public reads published; Admins read/write all)
CREATE POLICY "Public reads published internships"
  ON public.internships FOR SELECT
  USING (status = 'published' OR public.is_admin());

CREATE POLICY "Admins manage internships"
  ON public.internships FOR ALL
  USING (public.is_admin());

-- INTERNSHIP MODULES & TASKS
CREATE POLICY "Public reads modules of published internships"
  ON public.internship_modules FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.internships i
      WHERE i.id = internship_id AND i.status = 'published'
    )
  );
CREATE POLICY "Admins manage modules"
  ON public.internship_modules FOR ALL USING (public.is_admin());

CREATE POLICY "Public reads tasks of published internships"
  ON public.internship_tasks FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.internships i
      WHERE i.id = internship_id AND i.status = 'published'
    )
  );
CREATE POLICY "Admins manage tasks"
  ON public.internship_tasks FOR ALL USING (public.is_admin());

-- APPLICATIONS
CREATE POLICY "Students view own applications"
  ON public.internship_applications FOR SELECT
  USING (student_id = auth.uid() OR public.is_admin());

CREATE POLICY "Students create own applications"
  ON public.internship_applications FOR INSERT
  WITH CHECK (student_id = auth.uid() AND status = 'submitted');

CREATE POLICY "Students can withdraw own applications"
  ON public.internship_applications FOR UPDATE
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

CREATE POLICY "Admins manage all applications"
  ON public.internship_applications FOR ALL
  USING (public.is_admin());

-- ENROLLMENTS
CREATE POLICY "Students view own enrollments"
  ON public.enrollments FOR SELECT
  USING (student_id = auth.uid());

CREATE POLICY "Mentors view assigned enrollments"
  ON public.enrollments FOR SELECT
  USING (public.is_mentor_for_enrollment(id));

CREATE POLICY "Mentors can recommend completion on assigned enrollments"
  ON public.enrollments FOR UPDATE
  USING (public.is_mentor_for_enrollment(id))
  WITH CHECK (public.is_mentor_for_enrollment(id));

CREATE POLICY "Admins manage all enrollments"
  ON public.enrollments FOR ALL
  USING (public.is_admin());

-- MENTORS & MENTOR ASSIGNMENTS
CREATE POLICY "Authenticated read mentors"
  ON public.mentors FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Mentors update own mentor profile"
  ON public.mentors FOR UPDATE
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

CREATE POLICY "Admins manage mentors"
  ON public.mentors FOR ALL USING (public.is_admin());

CREATE POLICY "Mentors view own assignments"
  ON public.mentor_assignments FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.mentors m
      WHERE m.id = mentor_id AND m.profile_id = auth.uid()
    )
  );

CREATE POLICY "Admins manage mentor assignments"
  ON public.mentor_assignments FOR ALL USING (public.is_admin());

-- TASK SUBMISSIONS
CREATE POLICY "Students view own submissions"
  ON public.task_submissions FOR SELECT
  USING (student_id = auth.uid());

CREATE POLICY "Mentors view assigned enrollment submissions"
  ON public.task_submissions FOR SELECT
  USING (public.is_mentor_for_enrollment(enrollment_id));

CREATE POLICY "Admins view all submissions"
  ON public.task_submissions FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Students insert own submissions for active enrollment"
  ON public.task_submissions FOR INSERT
  WITH CHECK (
    student_id = auth.uid()
    AND status = 'submitted'
    AND EXISTS (
      SELECT 1 FROM public.enrollments e
      WHERE e.id = enrollment_id AND e.student_id = auth.uid() AND e.status = 'active'
    )
  );

CREATE POLICY "Students update own submissions when changes requested"
  ON public.task_submissions FOR UPDATE
  USING (student_id = auth.uid() AND status = 'changes_requested')
  WITH CHECK (student_id = auth.uid() AND status = 'submitted');

CREATE POLICY "Mentors update assigned submissions during review"
  ON public.task_submissions FOR UPDATE
  USING (public.is_mentor_for_enrollment(enrollment_id))
  WITH CHECK (public.is_mentor_for_enrollment(enrollment_id));

CREATE POLICY "Admins manage all submissions"
  ON public.task_submissions FOR ALL USING (public.is_admin());

-- SUBMISSION REVIEWS
CREATE POLICY "Students read reviews of own submissions"
  ON public.submission_reviews FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.task_submissions ts
      WHERE ts.id = submission_id AND ts.student_id = auth.uid()
    )
  );

CREATE POLICY "Mentors read and create reviews for assigned submissions"
  ON public.submission_reviews FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.task_submissions ts
      WHERE ts.id = submission_id AND public.is_mentor_for_enrollment(ts.enrollment_id)
    )
  );

CREATE POLICY "Mentors insert reviews for assigned submissions"
  ON public.submission_reviews FOR INSERT
  WITH CHECK (
    reviewer_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.task_submissions ts
      WHERE ts.id = submission_id AND public.is_mentor_for_enrollment(ts.enrollment_id)
    )
  );

CREATE POLICY "Admins manage all reviews"
  ON public.submission_reviews FOR ALL USING (public.is_admin());

-- CERTIFICATES (Students read own; Public verifies via RPC only; Admins manage)
CREATE POLICY "Students view own certificates"
  ON public.certificates FOR SELECT
  USING (student_id = auth.uid());

CREATE POLICY "Admins manage all certificates"
  ON public.certificates FOR ALL USING (public.is_admin());

-- NOTIFICATIONS
CREATE POLICY "Users read and update own notifications"
  ON public.notifications FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users mark own notifications read"
  ON public.notifications FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins and mentors can insert notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (public.is_admin() OR public.current_user_role() = 'mentor');

-- ANNOUNCEMENTS & TESTIMONIALS
CREATE POLICY "Read published announcements"
  ON public.announcements FOR SELECT
  USING (is_published = TRUE OR public.is_admin());

CREATE POLICY "Admins manage announcements"
  ON public.announcements FOR ALL USING (public.is_admin());

CREATE POLICY "Public reads published testimonials"
  ON public.testimonials FOR SELECT
  USING (is_published = TRUE OR public.is_admin());

CREATE POLICY "Admins manage testimonials"
  ON public.testimonials FOR ALL USING (public.is_admin());

-- PLATFORM SETTINGS
CREATE POLICY "Public reads platform settings"
  ON public.platform_settings FOR SELECT USING (TRUE);

CREATE POLICY "Admins manage platform settings"
  ON public.platform_settings FOR ALL USING (public.is_admin());

-- USER ENTITLEMENTS (Students read own; NEVER self-modify)
CREATE POLICY "Users read own entitlements"
  ON public.user_entitlements FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "Admins manage entitlements"
  ON public.user_entitlements FOR ALL USING (public.is_admin());

-- AUDIT LOGS (Admin read; Admins/Mentors insert)
CREATE POLICY "Admins read audit logs"
  ON public.audit_logs FOR SELECT USING (public.is_admin());

CREATE POLICY "Admins and mentors insert audit logs"
  ON public.audit_logs FOR INSERT
  WITH CHECK (public.is_admin() OR public.current_user_role() = 'mentor');

-- INQUIRIES (Public can insert contact/mentor inquiries; Admins manage)
CREATE POLICY "Anyone can submit an inquiry"
  ON public.inquiries FOR INSERT
  WITH CHECK (TRUE);

CREATE POLICY "Admins manage inquiries"
  ON public.inquiries FOR ALL USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- Private Storage Buckets (resumes & submissions)
-- Never publicly accessible; accessed via signed URLs.
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'resumes',
    'resumes',
    FALSE,
    5242880, -- 5 MB
    ARRAY['application/pdf']
  ),
  (
    'submissions',
    'submissions',
    FALSE,
    10485760, -- 10 MB
    ARRAY[
      'application/pdf',
      'application/zip',
      'application/x-zip-compressed',
      'text/plain',
      'text/markdown',
      'image/png',
      'image/jpeg'
    ]
  )
ON CONFLICT (id) DO NOTHING;

-- Storage RLS: Resumes stored under "{user_id}/resume.pdf"
CREATE POLICY "Students upload own resume"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'resumes'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Students update own resume"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'resumes'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Students, assigned mentors, and admins read resumes"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'resumes'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
      OR public.is_mentor_for_student(((storage.foldername(name))[1])::uuid)
    )
  );

-- Storage RLS: Submissions stored under "{student_id}/{enrollment_id}/{filename}"
CREATE POLICY "Students upload own submissions"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'submissions'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Students, assigned mentors, and admins read submissions"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'submissions'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
      OR public.is_mentor_for_student(((storage.foldername(name))[1])::uuid)
    )
  );
