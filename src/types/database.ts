export type UserRole = 'student' | 'mentor' | 'admin';
export type AccessTier = 'free' | 'premium';
export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';
export type InternshipStatus = 'draft' | 'published' | 'archived';
export type ApplicationStatus =
  | 'submitted'
  | 'under_review'
  | 'accepted'
  | 'waitlisted'
  | 'rejected'
  | 'withdrawn';
export type EnrollmentStatus = 'active' | 'completed' | 'dropped' | 'suspended';
export type SubmissionStatus =
  | 'assigned'
  | 'submitted'
  | 'under_review'
  | 'changes_requested'
  | 'approved';
export type ReviewDecision = 'approved' | 'changes_requested' | 'rejected';
export type CertificateStatus = 'valid' | 'revoked';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  avatar_url: string | null;
  college: string | null;
  degree: string | null;
  branch: string | null;
  graduation_year: number | null;
  skills: string[];
  interests: string[];
  bio: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  resume_path: string | null;
  resume_file_name: string | null;
  email_verified: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface InternshipCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
}

export interface Skill {
  id: string;
  name: string;
  slug: string;
  category: string | null;
}

export interface CompletionCriteria {
  require_all_mandatory_tasks: boolean;
  require_final_project: boolean;
  min_average_score_pct: number;
  require_mentor_recommendation: boolean;
  require_admin_approval: boolean;
}

export interface Internship {
  id: string;
  title: string;
  slug: string;
  short_description: string;
  description: string;
  category_id: string | null;
  category?: InternshipCategory | null;
  level: DifficultyLevel;
  duration_weeks: number;
  access_tier: AccessTier;
  status: InternshipStatus;
  capacity: number | null;
  enrolled_count: number;
  application_deadline: string | null;
  learning_objectives: string[];
  required_skills: string[];
  eligibility: string;
  evaluation_criteria: string[];
  completion_criteria: CompletionCriteria;
  is_featured: boolean;
  is_sample_data: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ResourceLink {
  label: string;
  url: string;
}

export interface InternshipModule {
  id: string;
  internship_id: string;
  title: string;
  description: string | null;
  week_number: number;
  sort_order: number;
  content_markdown: string;
  resource_links: ResourceLink[];
}

export interface RubricCriterion {
  criterion: string;
  max_points: number;
}

export interface InternshipTask {
  id: string;
  internship_id: string;
  module_id: string | null;
  title: string;
  description: string;
  instructions: string;
  deliverables: string[];
  rubric: RubricCriterion[];
  is_mandatory: boolean;
  is_final_project: boolean;
  max_score: number;
  due_offset_days: number;
  sort_order: number;
}

export interface InternshipApplication {
  id: string;
  internship_id: string;
  student_id: string;
  status: ApplicationStatus;
  motivation: string;
  portfolio_url: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
  internship?: Internship;
  student?: Profile;
}

export interface Enrollment {
  id: string;
  internship_id: string;
  student_id: string;
  application_id: string | null;
  status: EnrollmentStatus;
  progress_percentage: number;
  started_at: string;
  completed_at: string | null;
  mentor_recommended_completion: boolean;
  mentor_recommended_at: string | null;
  mentor_recommended_by: string | null;
  mentor_recommendation_notes: string | null;
  admin_approved_completion: boolean;
  admin_approved_at: string | null;
  admin_approved_by: string | null;
  created_at: string;
  updated_at: string;
  internship?: Internship;
  student?: Profile;
}

export interface Mentor {
  id: string;
  profile_id: string;
  headline: string;
  expertise: string[];
  bio: string | null;
  max_students: number;
  is_accepting_students: boolean;
  profile?: Profile;
}

export interface MentorAssignment {
  id: string;
  mentor_id: string;
  internship_id: string;
  enrollment_id: string | null;
  active: boolean;
  created_at: string;
  mentor?: Mentor;
  internship?: Internship;
  enrollment?: Enrollment;
}

export interface RubricScoreEntry {
  criterion: string;
  score: number;
  max_points: number;
}

export interface SubmissionReview {
  id: string;
  submission_id: string;
  reviewer_id: string;
  decision: ReviewDecision;
  rubric_scores: RubricScoreEntry[];
  total_score: number;
  max_score: number;
  feedback: string;
  reviewed_at: string;
  reviewer?: Pick<Profile, 'id' | 'full_name' | 'email'>;
}

export interface TaskSubmission {
  id: string;
  task_id: string;
  enrollment_id: string;
  student_id: string;
  submission_url: string | null;
  repository_url: string | null;
  notes: string | null;
  file_path: string | null;
  file_name: string | null;
  file_size_bytes: number | null;
  status: SubmissionStatus;
  version: number;
  submitted_at: string;
  updated_at: string;
  task?: InternshipTask;
  student?: Profile;
  enrollment?: Enrollment;
  reviews?: SubmissionReview[];
}

export interface Certificate {
  id: string;
  verification_id: string;
  certificate_number: string;
  enrollment_id: string;
  student_id: string;
  internship_id: string;
  holder_name: string;
  internship_title: string;
  issuer_name: string;
  completion_period: string;
  issued_at: string;
  completed_at: string;
  status: CertificateStatus;
  issued_by: string;
  revoked_by: string | null;
  revoked_at: string | null;
  revocation_reason: string | null;
}

export interface PublicCertificateVerification {
  verification_id: string;
  certificate_number: string;
  holder_name: string;
  internship_title: string;
  issuer_name: string;
  completion_period: string;
  issued_at: string;
  completed_at: string;
  status: CertificateStatus;
  revoked_at: string | null;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  audience: 'all' | 'students' | 'mentors';
  is_published: boolean;
  published_at: string;
}

export interface Testimonial {
  id: string;
  author_name: string;
  author_role: string;
  internship_title: string | null;
  quote: string;
  is_published: boolean;
  created_at: string;
}

export interface FreemiumConfig {
  payments_enabled: boolean;
  payment_provider: string;
  currency: string;
  premium_monthly_price: number | null;
  premium_cohort_price: number | null;
  pricing_note: string;
  free_features: string[];
  premium_features: string[];
}

export interface UserEntitlement {
  id: string;
  user_id: string;
  plan_tier: AccessTier;
  status: 'active' | 'expired' | 'cancelled';
  source: 'default' | 'admin_grant' | 'razorpay';
  valid_from: string;
  valid_until: string | null;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  actor_role: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  actor?: Pick<Profile, 'full_name' | 'email'> | null;
}

export interface MentorInquiry {
  id: string;
  inquiry_type: 'contact' | 'mentor_application';
  full_name: string;
  email: string;
  subject: string | null;
  message: string;
  expertise: string | null;
  linkedin_url: string | null;
  status: 'new' | 'reviewed' | 'archived';
  created_at: string;
}

export interface CertificateConfig {
  issuer_name: string;
  issuer_subtitle: string;
  id_prefix: string;
  signatory_name?: string;
  signatory_title?: string;
  signature_data_url?: string | null;
}
