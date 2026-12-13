import { describe, expect, it } from 'vitest';
import {
  calculateProfileCompletion,
  canTransitionApplicationStatus,
  canTransitionSubmissionStatus,
  evaluateCompletionEligibility,
} from '@/lib/workflow-rules';
import { getRecommendedInternships } from '@/lib/recommendations';
import {
  RESUME_ALLOWED_TYPES,
  RESUME_MAX_BYTES,
  validateUploadFile,
} from '@/lib/supabase';
import { buildVerificationUrl } from '@/lib/certificate-pdf';
import type { Internship, InternshipTask, Profile, TaskSubmission } from '@/types/database';

const sampleTasks: InternshipTask[] = [
  {
    id: 'task-1',
    internship_id: 'int-1',
    module_id: null,
    title: 'Core Module Task',
    description: 'Build core module',
    instructions: '',
    deliverables: [],
    rubric: [],
    is_mandatory: true,
    is_final_project: false,
    max_score: 100,
    due_offset_days: 7,
    sort_order: 1,
  },
  {
    id: 'task-2',
    internship_id: 'int-1',
    module_id: null,
    title: 'Capstone Project',
    description: 'Ship final app',
    instructions: '',
    deliverables: [],
    rubric: [],
    is_mandatory: true,
    is_final_project: true,
    max_score: 100,
    due_offset_days: 28,
    sort_order: 2,
  },
];

const defaultCriteria = {
  require_all_mandatory_tasks: true,
  require_final_project: true,
  min_average_score_pct: 70,
  require_mentor_recommendation: true,
  require_admin_approval: true,
};

describe('Status Transition Security Rules', () => {
  it('prevents students from accepting their own applications', () => {
    expect(canTransitionApplicationStatus('submitted', 'accepted', 'student')).toBe(false);
    expect(canTransitionApplicationStatus('submitted', 'waitlisted', 'student')).toBe(false);
    expect(canTransitionApplicationStatus('submitted', 'withdrawn', 'student')).toBe(true);
    expect(canTransitionApplicationStatus('accepted', 'withdrawn', 'student')).toBe(false);
  });

  it('allows admins to review and decide applications', () => {
    expect(canTransitionApplicationStatus('submitted', 'accepted', 'admin')).toBe(true);
    expect(canTransitionApplicationStatus('submitted', 'waitlisted', 'admin')).toBe(true);
    expect(canTransitionApplicationStatus('waitlisted', 'accepted', 'admin')).toBe(true);
    expect(canTransitionApplicationStatus('rejected', 'accepted', 'admin')).toBe(false);
  });

  it('prevents students from approving their own submissions', () => {
    expect(canTransitionSubmissionStatus('submitted', 'approved', 'student')).toBe(false);
    expect(canTransitionSubmissionStatus('assigned', 'approved', 'student')).toBe(false);
    expect(canTransitionSubmissionStatus('changes_requested', 'submitted', 'student')).toBe(true);
    expect(canTransitionSubmissionStatus('submitted', 'approved', 'mentor')).toBe(true);
    expect(canTransitionSubmissionStatus('submitted', 'changes_requested', 'mentor')).toBe(true);
  });
});

describe('Certificate Completion Eligibility', () => {
  const makeSub = (taskId: string, status: TaskSubmission['status'], score: number): TaskSubmission => ({
    id: `sub-${taskId}`,
    task_id: taskId,
    enrollment_id: 'enr-1',
    student_id: 'stu-1',
    submission_url: 'https://example.com',
    repository_url: null,
    notes: null,
    file_path: null,
    file_name: null,
    file_size_bytes: null,
    status,
    version: 1,
    submitted_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    reviews: [
      {
        id: `rev-${taskId}`,
        submission_id: `sub-${taskId}`,
        reviewer_id: 'men-1',
        decision: status === 'approved' ? 'approved' : 'changes_requested',
        rubric_scores: [],
        total_score: score,
        max_score: 100,
        feedback: 'Evaluated',
        reviewed_at: new Date().toISOString(),
      },
    ],
  });

  it('blocks eligibility when mandatory tasks or mentor recommendation are missing', () => {
    const res = evaluateCompletionEligibility({
      tasks: sampleTasks,
      submissions: [makeSub('task-1', 'approved', 85)],
      criteria: defaultCriteria,
      mentorRecommended: false,
    });
    expect(res.eligible).toBe(false);
    expect(res.unmetReasons.length).toBeGreaterThanOrEqual(2);
  });

  it('blocks eligibility when average score is below configured threshold', () => {
    const res = evaluateCompletionEligibility({
      tasks: sampleTasks,
      submissions: [makeSub('task-1', 'approved', 55), makeSub('task-2', 'approved', 60)],
      criteria: defaultCriteria,
      mentorRecommended: true,
    });
    expect(res.eligible).toBe(false);
    expect(res.averageScorePct).toBe(57.5);
  });

  it('approves eligibility only when all criteria and mentor recommendation are satisfied', () => {
    const res = evaluateCompletionEligibility({
      tasks: sampleTasks,
      submissions: [makeSub('task-1', 'approved', 88), makeSub('task-2', 'approved', 92)],
      criteria: defaultCriteria,
      mentorRecommended: true,
    });
    expect(res.eligible).toBe(true);
    expect(res.mandatoryApproved).toBe(2);
    expect(res.finalProjectApproved).toBe(true);
    expect(res.averageScorePct).toBe(90);
  });
});

describe('Rule-Based Recommendations & Utilities', () => {
  const mockProfile: Profile = {
    id: 'u1',
    email: 'student@example.com',
    full_name: 'Aarav Sharma',
    role: 'student',
    avatar_url: null,
    college: 'IIT Demo',
    degree: 'B.Tech',
    branch: 'CSE',
    graduation_year: 2027,
    skills: ['React', 'TypeScript'],
    interests: ['Frontend'],
    bio: 'Building web apps',
    linkedin_url: 'https://linkedin.com/in/aarav',
    github_url: null,
    resume_path: 'u1/resume.pdf',
    resume_file_name: 'resume.pdf',
    email_verified: true,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  it('ranks skill-matched internships higher and excludes enrolled IDs', () => {
    const internships: Internship[] = [
      {
        id: 'i-sql',
        title: 'SQL Analytics',
        slug: 'sql-analytics',
        short_description: 'SQL',
        description: 'SQL',
        category_id: null,
        level: 'beginner',
        duration_weeks: 4,
        access_tier: 'free',
        status: 'published',
        capacity: 50,
        enrolled_count: 0,
        application_deadline: null,
        learning_objectives: [],
        required_skills: ['SQL', 'Python'],
        eligibility: '',
        evaluation_criteria: [],
        completion_criteria: defaultCriteria,
        is_featured: false,
        is_sample_data: true,
        created_by: null,
        created_at: '',
        updated_at: '',
      },
      {
        id: 'i-fe',
        title: 'Frontend Engineering',
        slug: 'frontend-eng',
        short_description: 'React',
        description: 'React',
        category_id: null,
        level: 'beginner',
        duration_weeks: 4,
        access_tier: 'free',
        status: 'published',
        capacity: 50,
        enrolled_count: 0,
        application_deadline: null,
        learning_objectives: [],
        required_skills: ['React', 'TypeScript'],
        eligibility: '',
        evaluation_criteria: [],
        completion_criteria: defaultCriteria,
        is_featured: true,
        is_sample_data: true,
        created_by: null,
        created_at: '',
        updated_at: '',
      },
    ];

    const recs = getRecommendedInternships(mockProfile, internships, new Set(), 2);
    expect(recs[0].internship.id).toBe('i-fe');
    expect(recs[0].matchedSkills).toEqual(['React', 'TypeScript']);

    const filtered = getRecommendedInternships(mockProfile, internships, new Set(['i-fe']), 2);
    expect(filtered.map((r) => r.internship.id)).toEqual(['i-sql']);
  });

  it('calculates 100% profile completion when all fields are filled', () => {
    const result = calculateProfileCompletion(mockProfile);
    expect(result.percentage).toBe(100);
    expect(result.missingFields).toEqual([]);
  });

  it('enforces upload MIME type and size restrictions', () => {
    const badFile = new File(['hello'], 'malware.exe', { type: 'application/x-msdownload' });
    expect(validateUploadFile(badFile, RESUME_ALLOWED_TYPES, RESUME_MAX_BYTES).valid).toBe(false);

    const validPdf = new File(['%PDF-1.4'], 'resume.pdf', { type: 'application/pdf' });
    expect(validateUploadFile(validPdf, RESUME_ALLOWED_TYPES, RESUME_MAX_BYTES).valid).toBe(true);
  });

  it('builds a clean public certificate verification URL', () => {
    const url = buildVerificationUrl('IB-2026-ABCDEF123456');
    expect(url).toContain('/verify/IB-2026-ABCDEF123456');
  });
});
