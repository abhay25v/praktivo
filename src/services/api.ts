import { supabase, RESUME_ALLOWED_TYPES, RESUME_MAX_BYTES, SUBMISSION_ALLOWED_TYPES, SUBMISSION_MAX_BYTES, validateUploadFile } from '@/lib/supabase';
import { ENV } from '@/config/brand';
import type {
  Announcement,
  ApplicationStatus,
  AuditLog,
  Certificate,
  CertificateConfig,
  Enrollment,
  FreemiumConfig,
  Internship,
  InternshipApplication,
  InternshipCategory,
  InternshipModule,
  InternshipTask,
  Mentor,
  MentorAssignment,
  MentorInquiry,
  Notification,
  Profile,
  PublicCertificateVerification,
  ReviewDecision,
  RubricScoreEntry,
  Skill,
  TaskSubmission,
  Testimonial,
  UserRole,
} from '@/types/database';

const DEFAULT_FREEMIUM_CONFIG: FreemiumConfig = {
  payments_enabled: false,
  payment_provider: 'razorpay',
  currency: 'INR',
  premium_monthly_price: null,
  premium_cohort_price: null,
  pricing_note:
    'Premium cohorts are currently managed via administrator invitations while payment gateway integration is being finalized. Certificates for completed eligible internships never require an additional purchase.',
  free_features: [
    'Student account & portfolio profile',
    'Browse all public internship programs',
    'Apply to & enroll in free internship tracks',
    'Structured weekly modules & practical tasks',
    'Mentor submission reviews & rubric feedback',
    'Verifiable PDF + QR completion certificate upon approval',
  ],
  premium_features: [
    'Everything included in the Free plan',
    'Access to advanced premium internship cohorts',
    'Deep-dive architecture & capstone tracks',
    'Additional mentor review cycles & office hours',
    'Portfolio & GitHub repository review',
    'Career readiness & interview preparation resources',
  ],
};

function ensureConfigured() {
  if (!ENV.isSupabaseConfigured) {
    throw new Error('Supabase environment variables are not configured.');
  }
}

// ============================================================================
// PUBLIC & CATALOG APIs
// ============================================================================

export async function fetchCategories(): Promise<InternshipCategory[]> {
  if (!ENV.isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('internship_categories')
    .select('*')
    .order('sort_order', { ascending: true });
  if (error) throw new Error(error.message);
  return (data as InternshipCategory[]) || [];
}

export async function fetchSkills(): Promise<Skill[]> {
  if (!ENV.isSupabaseConfigured) return [];
  const { data, error } = await supabase.from('skills').select('*').order('name', { ascending: true });
  if (error) throw new Error(error.message);
  return (data as Skill[]) || [];
}

export async function fetchPublishedInternships(filters?: {
  search?: string;
  categoryId?: string;
  level?: string;
  tier?: string;
  skill?: string;
  maxWeeks?: number;
  featuredOnly?: boolean;
}): Promise<Internship[]> {
  if (!ENV.isSupabaseConfigured) return [];
  let query = supabase
    .from('internships')
    .select('*, category:internship_categories(*)')
    .eq('status', 'published')
    .order('is_featured', { ascending: false })
    .order('created_at', { ascending: false });

  if (filters?.categoryId && filters.categoryId !== 'all') {
    query = query.eq('category_id', filters.categoryId);
  }
  if (filters?.level && filters.level !== 'all') {
    query = query.eq('level', filters.level);
  }
  if (filters?.tier && filters.tier !== 'all') {
    query = query.eq('access_tier', filters.tier);
  }
  if (filters?.featuredOnly) {
    query = query.eq('is_featured', true);
  }
  if (filters?.maxWeeks) {
    query = query.lte('duration_weeks', filters.maxWeeks);
  }
  if (filters?.skill && filters.skill !== 'all') {
    query = query.contains('required_skills', [filters.skill]);
  }
  if (filters?.search?.trim()) {
    const q = filters.search.trim();
    query = query.or(`title.ilike.%${q}%,short_description.ilike.%${q}%`);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data as Internship[]) || [];
}

export async function fetchInternshipBySlug(slug: string): Promise<{
  internship: Internship;
  modules: InternshipModule[];
  tasks: InternshipTask[];
} | null> {
  if (!ENV.isSupabaseConfigured) return null;
  const { data: internship, error } = await supabase
    .from('internships')
    .select('*, category:internship_categories(*)')
    .eq('slug', slug)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!internship) return null;

  const [{ data: modules }, { data: tasks }] = await Promise.all([
    supabase
      .from('internship_modules')
      .select('*')
      .eq('internship_id', internship.id)
      .order('week_number', { ascending: true })
      .order('sort_order', { ascending: true }),
    supabase
      .from('internship_tasks')
      .select('*')
      .eq('internship_id', internship.id)
      .order('sort_order', { ascending: true }),
  ]);

  return {
    internship: internship as Internship,
    modules: (modules as InternshipModule[]) || [],
    tasks: (tasks as InternshipTask[]) || [],
  };
}

export async function fetchFreemiumConfig(): Promise<FreemiumConfig> {
  if (!ENV.isSupabaseConfigured) return DEFAULT_FREEMIUM_CONFIG;
  const { data } = await supabase
    .from('platform_settings')
    .select('value')
    .eq('key', 'freemium_config')
    .maybeSingle();

  return (data?.value as FreemiumConfig) || DEFAULT_FREEMIUM_CONFIG;
}

export async function fetchPublishedTestimonials(): Promise<Testimonial[]> {
  if (!ENV.isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('testimonials')
    .select('*')
    .eq('is_published', true)
    .order('created_at', { ascending: false });
  if (error) return [];
  return (data as Testimonial[]) || [];
}

export async function fetchAnnouncements(audience?: 'students' | 'mentors'): Promise<Announcement[]> {
  if (!ENV.isSupabaseConfigured) return [];
  let query = supabase
    .from('announcements')
    .select('*')
    .eq('is_published', true)
    .order('published_at', { ascending: false })
    .limit(5);

  if (audience) {
    query = query.in('audience', ['all', audience]);
  }
  const { data } = await query;
  return (data as Announcement[]) || [];
}

export async function verifyCertificatePublic(
  verificationId: string
): Promise<PublicCertificateVerification | null> {
  ensureConfigured();
  const { data, error } = await supabase.rpc('verify_certificate_public', {
    p_verification_id: verificationId.trim(),
  });
  if (error) throw new Error(error.message);
  const rows = (data as PublicCertificateVerification[]) || [];
  return rows[0] || null;
}

export async function fetchMyMentorApplications(email: string): Promise<MentorInquiry[]> {
  if (!ENV.isSupabaseConfigured || !email) return [];
  const { data, error } = await supabase
    .from('inquiries')
    .select('*')
    .eq('inquiry_type', 'mentor_application')
    .ilike('email', email.trim())
    .order('created_at', { ascending: false });
  if (error) return [];
  return (data as MentorInquiry[]) || [];
}

export async function submitPublicInquiry(payload: {
  inquiry_type: 'contact' | 'mentor_application';
  full_name: string;
  email: string;
  subject?: string;
  expertise?: string;
  linkedin_url?: string;
  message: string;
}) {
  ensureConfigured();
  const { error } = await supabase.from('inquiries').insert({
    inquiry_type: payload.inquiry_type,
    full_name: payload.full_name,
    email: payload.email,
    subject: payload.subject || null,
    expertise: payload.expertise || null,
    linkedin_url: payload.linkedin_url || null,
    message: payload.message,
  });
  if (error) throw new Error(error.message);
}

// ============================================================================
// STUDENT APIs
// ============================================================================

export async function updateStudentProfile(
  userId: string,
  updates: Partial<
    Pick<
      Profile,
      | 'full_name'
      | 'college'
      | 'degree'
      | 'branch'
      | 'graduation_year'
      | 'bio'
      | 'linkedin_url'
      | 'github_url'
      | 'skills'
      | 'interests'
    >
  >
) {
  ensureConfigured();
  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Profile;
}

export async function uploadStudentResume(userId: string, file: File) {
  ensureConfigured();
  const check = validateUploadFile(file, RESUME_ALLOWED_TYPES, RESUME_MAX_BYTES);
  if (!check.valid) throw new Error(check.error);

  const path = `${userId}/resume_${Date.now()}.pdf`;
  const { error: uploadErr } = await supabase.storage.from('resumes').upload(path, file, {
    contentType: 'application/pdf',
    upsert: true,
  });
  if (uploadErr) throw new Error(uploadErr.message);

  const { error: updateErr } = await supabase
    .from('profiles')
    .update({ resume_path: path, resume_file_name: file.name })
    .eq('id', userId);
  if (updateErr) throw new Error(updateErr.message);

  return { path, fileName: file.name };
}

export async function applyToInternship(payload: {
  internship_id: string;
  student_id: string;
  motivation: string;
  portfolio_url?: string;
}) {
  ensureConfigured();
  const { data, error } = await supabase
    .from('internship_applications')
    .insert({
      internship_id: payload.internship_id,
      student_id: payload.student_id,
      motivation: payload.motivation,
      portfolio_url: payload.portfolio_url || null,
      status: 'submitted',
    })
    .select()
    .single();
  if (error) {
    if (error.code === '23505') {
      throw new Error('You have already applied to this internship.');
    }
    throw new Error(error.message);
  }
  return data as InternshipApplication;
}

export async function withdrawApplication(applicationId: string) {
  ensureConfigured();
  const { error } = await supabase
    .from('internship_applications')
    .update({ status: 'withdrawn' })
    .eq('id', applicationId);
  if (error) throw new Error(error.message);
}

export async function fetchStudentApplications(studentId: string): Promise<InternshipApplication[]> {
  if (!ENV.isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('internship_applications')
    .select('*, internship:internships(*, category:internship_categories(*))')
    .eq('student_id', studentId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data as InternshipApplication[]) || [];
}

export async function fetchStudentEnrollments(studentId: string): Promise<Enrollment[]> {
  if (!ENV.isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('enrollments')
    .select('*, internship:internships(*, category:internship_categories(*))')
    .eq('student_id', studentId)
    .order('started_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data as Enrollment[]) || [];
}

export async function fetchStudentWorkspace(enrollmentId: string) {
  ensureConfigured();
  const { data: enrollment, error } = await supabase
    .from('enrollments')
    .select('*, internship:internships(*, category:internship_categories(*))')
    .eq('id', enrollmentId)
    .single();

  if (error || !enrollment) throw new Error(error?.message || 'Enrollment not found');

  const [{ data: modules }, { data: tasks }, { data: submissions }, { data: certificate }] =
    await Promise.all([
      supabase
        .from('internship_modules')
        .select('*')
        .eq('internship_id', enrollment.internship_id)
        .order('week_number', { ascending: true })
        .order('sort_order', { ascending: true }),
      supabase
        .from('internship_tasks')
        .select('*')
        .eq('internship_id', enrollment.internship_id)
        .order('sort_order', { ascending: true }),
      supabase
        .from('task_submissions')
        .select('*, reviews:submission_reviews(*, reviewer:profiles(id, full_name, email))')
        .eq('enrollment_id', enrollmentId)
        .order('version', { ascending: false }),
      supabase
        .from('certificates')
        .select('*')
        .eq('enrollment_id', enrollmentId)
        .maybeSingle(),
    ]);

  return {
    enrollment: enrollment as Enrollment,
    modules: (modules as InternshipModule[]) || [],
    tasks: (tasks as InternshipTask[]) || [],
    submissions: (submissions as TaskSubmission[]) || [],
    certificate: (certificate as Certificate) || null,
  };
}

export async function submitTaskAssignment(payload: {
  task_id: string;
  enrollment_id: string;
  student_id: string;
  submission_url?: string;
  repository_url?: string;
  notes?: string;
  file?: File | null;
  existingSubmissionId?: string;
  existingVersion?: number;
}) {
  ensureConfigured();

  let filePath: string | null = null;
  let fileName: string | null = null;
  let fileSize: number | null = null;

  if (payload.file) {
    const check = validateUploadFile(payload.file, SUBMISSION_ALLOWED_TYPES, SUBMISSION_MAX_BYTES);
    if (!check.valid) throw new Error(check.error);

    const safeFileName = payload.file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    filePath = `${payload.student_id}/${payload.enrollment_id}/${Date.now()}_${safeFileName}`;
    fileName = payload.file.name;
    fileSize = payload.file.size;

    const { error: uploadErr } = await supabase.storage
      .from('submissions')
      .upload(filePath, payload.file);
    if (uploadErr) throw new Error(uploadErr.message);
  }

  // If resubmitting after changes_requested, update the existing submission or create next version
  if (payload.existingSubmissionId) {
    const { data, error } = await supabase
      .from('task_submissions')
      .update({
        submission_url: payload.submission_url || null,
        repository_url: payload.repository_url || null,
        notes: payload.notes || null,
        ...(filePath ? { file_path: filePath, file_name: fileName, file_size_bytes: fileSize } : {}),
        status: 'submitted',
        version: (payload.existingVersion || 1) + 1,
        submitted_at: new Date().toISOString(),
      })
      .eq('id', payload.existingSubmissionId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as TaskSubmission;
  }

  const { data, error } = await supabase
    .from('task_submissions')
    .insert({
      task_id: payload.task_id,
      enrollment_id: payload.enrollment_id,
      student_id: payload.student_id,
      submission_url: payload.submission_url || null,
      repository_url: payload.repository_url || null,
      notes: payload.notes || null,
      file_path: filePath,
      file_name: fileName,
      file_size_bytes: fileSize,
      status: 'submitted',
      version: 1,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as TaskSubmission;
}

export async function fetchStudentCertificates(studentId: string): Promise<Certificate[]> {
  if (!ENV.isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('certificates')
    .select('*')
    .eq('student_id', studentId)
    .order('issued_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data as Certificate[]) || [];
}

export async function fetchStudentRecentFeedback(studentId: string): Promise<TaskSubmission[]> {
  if (!ENV.isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('task_submissions')
    .select(
      '*, task:internship_tasks(id, title), reviews:submission_reviews(*, reviewer:profiles(id, full_name, email))'
    )
    .eq('student_id', studentId)
    .order('updated_at', { ascending: false })
    .limit(6);
  if (error) return [];
  return ((data as TaskSubmission[]) || []).filter((s) => (s.reviews?.length || 0) > 0);
}

export async function fetchNotifications(userId: string): Promise<Notification[]> {
  if (!ENV.isSupabaseConfigured) return [];
  const { data } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(20);
  return (data as Notification[]) || [];
}

export async function markNotificationRead(id: string) {
  if (!ENV.isSupabaseConfigured) return;
  await supabase.from('notifications').update({ is_read: true }).eq('id', id);
}

// ============================================================================
// MENTOR APIs (Strictly scoped by RLS to assigned enrollments & internships)
// ============================================================================

export async function fetchMentorDashboardData(profileId: string) {
  ensureConfigured();
  const { data: mentor } = await supabase
    .from('mentors')
    .select('*')
    .eq('profile_id', profileId)
    .maybeSingle();

  const [{ data: assignments }, { data: enrollments }, { data: submissions }] = await Promise.all([
    mentor
      ? supabase
          .from('mentor_assignments')
          .select('*, internship:internships(*)')
          .eq('mentor_id', mentor.id)
          .eq('active', true)
      : Promise.resolve({ data: [] }),
    supabase
      .from('enrollments')
      .select('*, student:profiles!enrollments_student_id_fkey(*), internship:internships(*)')
      .order('updated_at', { ascending: false }),
    supabase
      .from('task_submissions')
      .select(
        '*, task:internship_tasks(*), student:profiles!task_submissions_student_id_fkey(id, full_name, email, college), enrollment:enrollments(id, internship_id, internship:internships(id, title)), reviews:submission_reviews(*)'
      )
      .order('submitted_at', { ascending: false }),
  ]);

  return {
    mentor: (mentor as Mentor) || null,
    assignments: (assignments as MentorAssignment[]) || [],
    enrollments: (enrollments as Enrollment[]) || [],
    submissions: (submissions as TaskSubmission[]) || [],
  };
}

export async function reviewSubmission(payload: {
  submission: TaskSubmission;
  reviewerId: string;
  decision: ReviewDecision;
  rubricScores: RubricScoreEntry[];
  feedback: string;
}) {
  ensureConfigured();
  const totalScore = payload.rubricScores.reduce((acc, r) => acc + Number(r.score || 0), 0);
  const maxScore = payload.rubricScores.reduce((acc, r) => acc + Number(r.max_points || 0), 0) || 100;

  const { error: reviewErr } = await supabase.from('submission_reviews').insert({
    submission_id: payload.submission.id,
    reviewer_id: payload.reviewerId,
    decision: payload.decision,
    rubric_scores: payload.rubricScores,
    total_score: totalScore,
    max_score: maxScore,
    feedback: payload.feedback,
  });
  if (reviewErr) throw new Error(reviewErr.message);

  const nextStatus =
    payload.decision === 'approved' ? 'approved' : 'changes_requested';

  const { error: subErr } = await supabase
    .from('task_submissions')
    .update({ status: nextStatus })
    .eq('id', payload.submission.id);
  if (subErr) throw new Error(subErr.message);

  await supabase.from('notifications').insert({
    user_id: payload.submission.student_id,
    title:
      payload.decision === 'approved'
        ? 'Assignment Approved'
        : 'Changes Requested on Assignment',
    message: `Your submission for "${payload.submission.task?.title || 'Task'}" was reviewed (${totalScore}/${maxScore}).`,
    type: payload.decision === 'approved' ? 'success' : 'warning',
    link: `/student/workspace/${payload.submission.enrollment_id}`,
  });

  await supabase.from('audit_logs').insert({
    actor_id: payload.reviewerId,
    actor_role: 'mentor',
    action: `submission.${payload.decision}`,
    entity_type: 'task_submission',
    entity_id: payload.submission.id,
    metadata: { total_score: totalScore, max_score: maxScore },
  });
}

export async function recommendEnrollmentCompletion(
  enrollmentId: string,
  mentorProfileId: string,
  notes: string
) {
  ensureConfigured();
  const { error } = await supabase
    .from('enrollments')
    .update({
      mentor_recommended_completion: true,
      mentor_recommended_at: new Date().toISOString(),
      mentor_recommended_by: mentorProfileId,
      mentor_recommendation_notes: notes.trim() || 'Student met all technical & project milestones.',
    })
    .eq('id', enrollmentId);
  if (error) throw new Error(error.message);

  await supabase.from('audit_logs').insert({
    actor_id: mentorProfileId,
    actor_role: 'mentor',
    action: 'enrollment.mentor_recommended',
    entity_type: 'enrollment',
    entity_id: enrollmentId,
    metadata: { notes },
  });
}

// ============================================================================
// ADMIN APIs
// ============================================================================

export async function fetchAdminAnalytics() {
  ensureConfigured();
  const [
    { count: totalStudents },
    { count: activeInternships },
    { count: totalApplications },
    { count: acceptedApplications },
    { count: enrolledStudents },
    { count: completedInternships },
    { count: certificatesIssued },
    { count: pendingEvaluations },
  ] = await Promise.all([
    supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'student'),
    supabase.from('internships').select('*', { count: 'exact', head: true }).eq('status', 'published'),
    supabase.from('internship_applications').select('*', { count: 'exact', head: true }),
    supabase
      .from('internship_applications')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'accepted'),
    supabase.from('enrollments').select('*', { count: 'exact', head: true }).eq('status', 'active'),
    supabase.from('enrollments').select('*', { count: 'exact', head: true }).eq('status', 'completed'),
    supabase.from('certificates').select('*', { count: 'exact', head: true }).eq('status', 'valid'),
    supabase
      .from('task_submissions')
      .select('*', { count: 'exact', head: true })
      .in('status', ['submitted', 'under_review']),
  ]);

  const conversionRate =
    totalApplications && totalApplications > 0
      ? Math.round(((acceptedApplications || 0) / totalApplications) * 100)
      : 0;

  return {
    totalStudents: totalStudents || 0,
    activeInternships: activeInternships || 0,
    totalApplications: totalApplications || 0,
    acceptedApplications: acceptedApplications || 0,
    enrolledStudents: enrolledStudents || 0,
    completedInternships: completedInternships || 0,
    certificatesIssued: certificatesIssued || 0,
    pendingEvaluations: pendingEvaluations || 0,
    conversionRate,
  };
}

export async function fetchAllInternshipsAdmin(): Promise<Internship[]> {
  ensureConfigured();
  const { data, error } = await supabase
    .from('internships')
    .select('*, category:internship_categories(*)')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data as Internship[]) || [];
}

export async function upsertInternshipAdmin(
  payload: Partial<Internship> & { id?: string },
  actorId: string
) {
  ensureConfigured();
  if (payload.id) {
    const { id, category: _c, ...rest } = payload;
    const { data, error } = await supabase
      .from('internships')
      .update(rest)
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    await supabase.from('audit_logs').insert({
      actor_id: actorId,
      actor_role: 'admin',
      action: 'internship.updated',
      entity_type: 'internship',
      entity_id: id,
      metadata: { title: data.title, status: data.status },
    });
    return data as Internship;
  } else {
    const { category: _c, ...rest } = payload;
    const { data, error } = await supabase
      .from('internships')
      .insert({ ...rest, created_by: actorId })
      .select()
      .single();
    if (error) throw new Error(error.message);
    await supabase.from('audit_logs').insert({
      actor_id: actorId,
      actor_role: 'admin',
      action: 'internship.created',
      entity_type: 'internship',
      entity_id: data.id,
      metadata: { title: data.title },
    });
    return data as Internship;
  }
}

export async function deleteInternshipAdmin(id: string, actorId: string) {
  ensureConfigured();
  const { error } = await supabase.from('internships').delete().eq('id', id);
  if (error) throw new Error(error.message);
  await supabase.from('audit_logs').insert({
    actor_id: actorId,
    actor_role: 'admin',
    action: 'internship.deleted',
    entity_type: 'internship',
    entity_id: id,
  });
}

export async function createModuleAdmin(payload: Omit<InternshipModule, 'id'>) {
  ensureConfigured();
  const { data, error } = await supabase
    .from('internship_modules')
    .insert(payload)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as InternshipModule;
}

export async function createTaskAdmin(payload: Omit<InternshipTask, 'id'>) {
  ensureConfigured();
  const { data, error } = await supabase
    .from('internship_tasks')
    .insert(payload)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as InternshipTask;
}

export async function createCategoryAdmin(name: string, slug: string, description: string) {
  ensureConfigured();
  const { data, error } = await supabase
    .from('internship_categories')
    .insert({ name, slug, description })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as InternshipCategory;
}

export async function fetchAllApplicationsAdmin(): Promise<InternshipApplication[]> {
  ensureConfigured();
  const { data, error } = await supabase
    .from('internship_applications')
    .select(
      '*, internship:internships(id, title, slug, access_tier), student:profiles!internship_applications_student_id_fkey(id, full_name, email, college, skills)'
    )
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data as InternshipApplication[]) || [];
}

export async function updateApplicationDecisionAdmin(payload: {
  application: InternshipApplication;
  status: ApplicationStatus;
  adminId: string;
  adminNotes?: string;
}) {
  ensureConfigured();
  const { error } = await supabase
    .from('internship_applications')
    .update({
      status: payload.status,
      reviewed_by: payload.adminId,
      reviewed_at: new Date().toISOString(),
      admin_notes: payload.adminNotes || null,
    })
    .eq('id', payload.application.id);
  if (error) throw new Error(error.message);

  if (payload.status === 'accepted') {
    await supabase.from('enrollments').upsert(
      {
        internship_id: payload.application.internship_id,
        student_id: payload.application.student_id,
        application_id: payload.application.id,
        status: 'active',
      },
      { onConflict: 'internship_id,student_id' }
    );
  }

  await supabase.from('notifications').insert({
    user_id: payload.application.student_id,
    title: `Application ${payload.status.replace('_', ' ')}`,
    message: `Your application for "${payload.application.internship?.title || 'Internship'}" is now ${payload.status}.`,
    type: payload.status === 'accepted' ? 'success' : 'info',
    link: payload.status === 'accepted' ? '/student/internships' : '/student/applications',
  });

  await supabase.from('audit_logs').insert({
    actor_id: payload.adminId,
    actor_role: 'admin',
    action: `application.${payload.status}`,
    entity_type: 'internship_application',
    entity_id: payload.application.id,
    metadata: { student_id: payload.application.student_id },
  });
}

export async function fetchAllUsersAdmin(): Promise<Profile[]> {
  ensureConfigured();
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data as Profile[]) || [];
}

export async function updateUserRoleAdmin(targetUserId: string, newRole: UserRole) {
  ensureConfigured();
  const { data, error } = await supabase.functions.invoke('admin-manage-role', {
    body: { target_user_id: targetUserId, new_role: newRole },
  });
  if (error) {
    // Fallback to direct admin RLS update if Edge Function is not deployed yet
    const { error: dbErr } = await supabase
      .from('profiles')
      .update({ role: newRole })
      .eq('id', targetUserId);
    if (dbErr) throw new Error(dbErr.message);
    if (newRole === 'mentor') {
      await supabase
        .from('mentors')
        .upsert({ profile_id: targetUserId, headline: 'Program Mentor' }, { onConflict: 'profile_id' });
    }
    return;
  }
  if (data?.error) throw new Error(data.error);
}

export async function grantUserEntitlementAdmin(
  targetUserId: string,
  planTier: 'free' | 'premium',
  adminId: string
) {
  ensureConfigured();
  await supabase
    .from('user_entitlements')
    .update({ status: 'expired' })
    .eq('user_id', targetUserId)
    .eq('status', 'active');

  const { error } = await supabase.from('user_entitlements').insert({
    user_id: targetUserId,
    plan_tier: planTier,
    status: 'active',
    source: 'admin_grant',
    granted_by: adminId,
  });
  if (error) throw new Error(error.message);

  await supabase.from('audit_logs').insert({
    actor_id: adminId,
    actor_role: 'admin',
    action: 'entitlement.updated',
    entity_type: 'user_entitlement',
    entity_id: targetUserId,
    metadata: { plan_tier: planTier },
  });
}

export async function fetchMentorsAndAssignmentsAdmin() {
  ensureConfigured();
  const [{ data: mentors }, { data: assignments }, { data: enrollments }, { data: mentorApplications }] =
    await Promise.all([
      supabase
        .from('mentors')
        .select('*, profile:profiles(id, full_name, email, role)')
        .order('created_at', { ascending: false }),
      supabase
        .from('mentor_assignments')
        .select(
          '*, mentor:mentors(*, profile:profiles(id, full_name, email)), internship:internships(id, title), enrollment:enrollments(id, student:profiles!enrollments_student_id_fkey(id, full_name, email))'
        )
        .order('created_at', { ascending: false }),
      supabase
        .from('enrollments')
        .select(
          '*, student:profiles!enrollments_student_id_fkey(id, full_name, email), internship:internships(id, title)'
        )
        .eq('status', 'active')
        .order('started_at', { ascending: false }),
      supabase
        .from('inquiries')
        .select('*')
        .eq('inquiry_type', 'mentor_application')
        .order('created_at', { ascending: false }),
    ]);

  return {
    mentors: (mentors as Mentor[]) || [],
    assignments: (assignments as MentorAssignment[]) || [],
    enrollments: (enrollments as Enrollment[]) || [],
    mentorApplications: (mentorApplications as MentorInquiry[]) || [],
  };
}

export async function approveMentorApplicationAdmin(inquiry: MentorInquiry, adminId: string) {
  ensureConfigured();
  const normalizedEmail = inquiry.email.trim().toLowerCase();

  // Find registered user with matching email
  const { data: matchedProfile, error: lookupErr } = await supabase
    .from('profiles')
    .select('id, email, full_name, role')
    .ilike('email', normalizedEmail)
    .maybeSingle();

  if (lookupErr) throw new Error(lookupErr.message);

  if (!matchedProfile) {
    throw new Error(
      `No registered account found for ${inquiry.email}. Ask the applicant to sign up first, then click Approve again.`
    );
  }

  // Promote role to mentor (if not already admin)
  if (matchedProfile.role !== 'admin') {
    await updateUserRoleAdmin(matchedProfile.id, 'mentor');
  }

  // Create or update mentor record with expertise & bio
  const expertiseList = (inquiry.expertise || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  await supabase.from('mentors').upsert(
    {
      profile_id: matchedProfile.id,
      headline: expertiseList[0] ? `${expertiseList[0]} Mentor` : 'Program Mentor',
      expertise: expertiseList,
      bio: inquiry.message,
      is_accepting_students: true,
    },
    { onConflict: 'profile_id' }
  );

  // Mark inquiry reviewed
  const { error: updErr } = await supabase
    .from('inquiries')
    .update({ status: 'reviewed' })
    .eq('id', inquiry.id);
  if (updErr) throw new Error(updErr.message);

  await supabase.from('notifications').insert({
    user_id: matchedProfile.id,
    title: 'Mentor Application Approved',
    message: 'Your mentor application has been approved. You now have access to the Mentor Dashboard.',
    type: 'success',
    link: '/mentor',
  });

  await supabase.from('audit_logs').insert({
    actor_id: adminId,
    actor_role: 'admin',
    action: 'mentor_application.approved',
    entity_type: 'inquiry',
    entity_id: inquiry.id,
    metadata: { email: inquiry.email, profile_id: matchedProfile.id },
  });
}

export async function updateInquiryStatusAdmin(
  inquiryId: string,
  status: 'new' | 'reviewed' | 'archived'
) {
  ensureConfigured();
  const { error } = await supabase.from('inquiries').update({ status }).eq('id', inquiryId);
  if (error) throw new Error(error.message);
}

export async function fetchCertificateConfig(): Promise<CertificateConfig> {
  const fallback: CertificateConfig = {
    issuer_name: 'InternBridge',
    issuer_subtitle: 'Virtual Internship & Project Evaluation Platform',
    id_prefix: 'IB-CERT',
    signatory_name: 'Authorized Signatory',
    signatory_title: 'Program Evaluation Director',
    signature_data_url: null,
  };
  if (!ENV.isSupabaseConfigured) return fallback;
  const { data } = await supabase
    .from('platform_settings')
    .select('value')
    .eq('key', 'certificate_config')
    .maybeSingle();
  return { ...fallback, ...((data?.value as Partial<CertificateConfig>) || {}) };
}

export async function saveCertificateConfigAdmin(config: CertificateConfig, adminId: string) {
  ensureConfigured();
  const { error } = await supabase.from('platform_settings').upsert({
    key: 'certificate_config',
    value: config,
    description: 'Centralized certificate issuer branding and authorized signature.',
    updated_by: adminId,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);

  await supabase.from('audit_logs').insert({
    actor_id: adminId,
    actor_role: 'admin',
    action: 'settings.certificate_signature_updated',
    entity_type: 'platform_settings',
    entity_id: 'certificate_config',
  });
}

export async function assignMentorAdmin(payload: {
  mentor_id: string;
  internship_id: string;
  enrollment_id?: string | null;
  admin_id: string;
}) {
  ensureConfigured();
  const { error } = await supabase.from('mentor_assignments').insert({
    mentor_id: payload.mentor_id,
    internship_id: payload.internship_id,
    enrollment_id: payload.enrollment_id || null,
    assigned_by: payload.admin_id,
    active: true,
  });
  if (error) throw new Error(error.message);

  await supabase.from('audit_logs').insert({
    actor_id: payload.admin_id,
    actor_role: 'admin',
    action: 'mentor.assigned',
    entity_type: 'mentor_assignment',
    entity_id: payload.enrollment_id || payload.internship_id,
    metadata: { mentor_id: payload.mentor_id, internship_id: payload.internship_id },
  });
}

export async function fetchCompletionQueueAdmin() {
  ensureConfigured();
  const [{ data: enrollments }, { data: certificates }] = await Promise.all([
    supabase
      .from('enrollments')
      .select(
        '*, student:profiles!enrollments_student_id_fkey(id, full_name, email), internship:internships(id, title, completion_criteria)'
      )
      .order('mentor_recommended_completion', { ascending: false })
      .order('progress_percentage', { ascending: false }),
    supabase.from('certificates').select('*').order('issued_at', { ascending: false }),
  ]);

  return {
    enrollments: (enrollments as Enrollment[]) || [],
    certificates: (certificates as Certificate[]) || [],
  };
}

export async function issueCertificateAdmin(enrollmentId: string) {
  ensureConfigured();
  const { data, error } = await supabase.functions.invoke('issue-certificate', {
    body: { enrollment_id: enrollmentId },
  });
  if (error) {
    throw new Error(
      data?.error ||
        error.message ||
        'Failed to invoke issue-certificate Edge Function. Ensure Supabase Edge Functions are deployed.'
    );
  }
  if (data?.error) {
    const detail = data.unmet_criteria ? ` (${data.unmet_criteria.join(' ')})` : '';
    throw new Error(`${data.error}${detail}`);
  }
  return data.certificate as Certificate;
}

export async function revokeCertificateAdmin(certificateId: string, reason: string) {
  ensureConfigured();
  const { data, error } = await supabase.functions.invoke('revoke-certificate', {
    body: { certificate_id: certificateId, reason },
  });
  if (error) {
    throw new Error(
      data?.error ||
        error.message ||
        'Failed to invoke revoke-certificate Edge Function.'
    );
  }
  if (data?.error) throw new Error(data.error);
  return data.certificate as Certificate;
}

export async function fetchAuditLogsAdmin(limit = 100): Promise<AuditLog[]> {
  ensureConfigured();
  const { data, error } = await supabase
    .from('audit_logs')
    .select('*, actor:profiles(full_name, email)')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data as AuditLog[]) || [];
}

export async function fetchAllContentAdmin() {
  ensureConfigured();
  const [{ data: announcements }, { data: testimonials }, freemiumConfig] = await Promise.all([
    supabase.from('announcements').select('*').order('created_at', { ascending: false }),
    supabase.from('testimonials').select('*').order('created_at', { ascending: false }),
    fetchFreemiumConfig(),
  ]);
  return {
    announcements: (announcements as Announcement[]) || [],
    testimonials: (testimonials as Testimonial[]) || [],
    freemiumConfig,
  };
}

export async function saveFreemiumConfigAdmin(config: FreemiumConfig, adminId: string) {
  ensureConfigured();
  const { error } = await supabase.from('platform_settings').upsert({
    key: 'freemium_config',
    value: config,
    updated_by: adminId,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);

  await supabase.from('audit_logs').insert({
    actor_id: adminId,
    actor_role: 'admin',
    action: 'settings.freemium_updated',
    entity_type: 'platform_settings',
    entity_id: 'freemium_config',
  });
}

export async function createAnnouncementAdmin(
  payload: { title: string; body: string; audience: 'all' | 'students' | 'mentors' },
  adminId: string
) {
  ensureConfigured();
  const { error } = await supabase.from('announcements').insert({
    ...payload,
    is_published: true,
    created_by: adminId,
  });
  if (error) throw new Error(error.message);
}

export async function createTestimonialAdmin(
  payload: {
    author_name: string;
    author_role: string;
    internship_title?: string;
    quote: string;
    is_published: boolean;
  },
  adminId: string
) {
  ensureConfigured();
  const { error } = await supabase.from('testimonials').insert({
    ...payload,
    internship_title: payload.internship_title || null,
    created_by: adminId,
  });
  if (error) throw new Error(error.message);
}
