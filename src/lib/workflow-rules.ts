import type {
  ApplicationStatus,
  CompletionCriteria,
  InternshipTask,
  Profile,
  SubmissionStatus,
  TaskSubmission,
  UserRole,
} from '@/types/database';

/**
 * Valid status transitions for student applications.
 */
const APPLICATION_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  submitted: ['under_review', 'accepted', 'waitlisted', 'rejected', 'withdrawn'],
  under_review: ['accepted', 'waitlisted', 'rejected', 'withdrawn'],
  waitlisted: ['accepted', 'rejected', 'withdrawn'],
  accepted: [],
  rejected: [],
  withdrawn: [],
};

export function canTransitionApplicationStatus(
  from: ApplicationStatus,
  to: ApplicationStatus,
  actorRole: UserRole
): boolean {
  if (!APPLICATION_TRANSITIONS[from]?.includes(to)) return false;
  if (actorRole === 'student') {
    return to === 'withdrawn' && from !== 'accepted' && from !== 'rejected';
  }
  return actorRole === 'admin';
}

/**
 * Valid status transitions for task submissions.
 * Students can NEVER approve submissions or transition directly to approved.
 */
const SUBMISSION_TRANSITIONS: Record<SubmissionStatus, SubmissionStatus[]> = {
  assigned: ['submitted'],
  submitted: ['under_review', 'changes_requested', 'approved'],
  under_review: ['changes_requested', 'approved'],
  changes_requested: ['submitted'],
  approved: [],
};

export function canTransitionSubmissionStatus(
  from: SubmissionStatus,
  to: SubmissionStatus,
  actorRole: UserRole
): boolean {
  if (!SUBMISSION_TRANSITIONS[from]?.includes(to)) return false;
  if (actorRole === 'student') {
    return (from === 'assigned' || from === 'changes_requested') && to === 'submitted';
  }
  return actorRole === 'mentor' || actorRole === 'admin';
}

export interface CompletionEvaluationResult {
  eligible: boolean;
  mandatoryApproved: number;
  mandatoryTotal: number;
  finalProjectApproved: boolean;
  averageScorePct: number | null;
  mentorRecommended: boolean;
  unmetReasons: string[];
}

/**
 * Evaluates whether an enrollment satisfies all configured internship completion criteria.
 * Payment or registration alone NEVER satisfies these criteria.
 */
export function evaluateCompletionEligibility(params: {
  tasks: InternshipTask[];
  submissions: TaskSubmission[];
  criteria: CompletionCriteria;
  mentorRecommended: boolean;
}): CompletionEvaluationResult {
  const { tasks, submissions, criteria, mentorRecommended } = params;
  const approvedTaskIds = new Set(
    submissions.filter((s) => s.status === 'approved').map((s) => s.task_id)
  );

  const mandatoryTasks = tasks.filter((t) => t.is_mandatory);
  const mandatoryApproved = mandatoryTasks.filter((t) => approvedTaskIds.has(t.id)).length;

  const finalTasks = tasks.filter((t) => t.is_final_project);
  const finalProjectApproved =
    finalTasks.length === 0 || finalTasks.every((t) => approvedTaskIds.has(t.id));

  // Compute average score across approved submissions with reviews
  const scorePcts: number[] = [];
  for (const sub of submissions) {
    if (sub.status === 'approved' && sub.reviews && sub.reviews.length > 0) {
      const latest = sub.reviews[sub.reviews.length - 1];
      if (latest.max_score > 0) {
        scorePcts.push((Number(latest.total_score) / Number(latest.max_score)) * 100);
      }
    }
  }
  const averageScorePct =
    scorePcts.length > 0
      ? Math.round((scorePcts.reduce((a, b) => a + b, 0) / scorePcts.length) * 10) / 10
      : null;

  const unmetReasons: string[] = [];

  if (criteria.require_all_mandatory_tasks && mandatoryApproved < mandatoryTasks.length) {
    unmetReasons.push(
      `Complete and get approval for all mandatory tasks (${mandatoryApproved}/${mandatoryTasks.length} approved).`
    );
  }

  if (criteria.require_final_project && !finalProjectApproved) {
    unmetReasons.push('Final capstone project must be submitted and approved.');
  }

  if (criteria.min_average_score_pct > 0) {
    if (averageScorePct === null) {
      unmetReasons.push(
        `At least one scored evaluation is required (minimum average ${criteria.min_average_score_pct}%).`
      );
    } else if (averageScorePct < criteria.min_average_score_pct) {
      unmetReasons.push(
        `Average score (${averageScorePct}%) is below the required ${criteria.min_average_score_pct}%.`
      );
    }
  }

  if (criteria.require_mentor_recommendation && !mentorRecommended) {
    unmetReasons.push('Assigned mentor recommendation is required.');
  }

  return {
    eligible: unmetReasons.length === 0,
    mandatoryApproved,
    mandatoryTotal: mandatoryTasks.length,
    finalProjectApproved,
    averageScorePct,
    mentorRecommended,
    unmetReasons,
  };
}

/**
 * Calculates student profile completion percentage (0-100).
 */
export function calculateProfileCompletion(profile: Profile | null): {
  percentage: number;
  missingFields: string[];
} {
  if (!profile) return { percentage: 0, missingFields: ['Profile'] };

  const checks: Array<{ label: string; done: boolean }> = [
    { label: 'Full name', done: Boolean(profile.full_name?.trim()) },
    { label: 'College / Institution', done: Boolean(profile.college?.trim()) },
    { label: 'Degree & Branch', done: Boolean(profile.degree?.trim() && profile.branch?.trim()) },
    { label: 'Graduation year', done: Boolean(profile.graduation_year) },
    { label: 'Skills (at least 2)', done: (profile.skills?.length || 0) >= 2 },
    { label: 'Short bio', done: Boolean(profile.bio?.trim()) },
    { label: 'LinkedIn or GitHub link', done: Boolean(profile.linkedin_url || profile.github_url) },
    { label: 'Resume uploaded', done: Boolean(profile.resume_path) },
  ];

  const doneCount = checks.filter((c) => c.done).length;
  return {
    percentage: Math.round((doneCount / checks.length) * 100),
    missingFields: checks.filter((c) => !c.done).map((c) => c.label),
  };
}
