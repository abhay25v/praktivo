// ============================================================================
// Edge Function: issue-certificate
// Privileged admin-only workflow that verifies ALL configured completion
// criteria before issuing a verifiable InternBridge certificate.
// Payment or registration alone can NEVER trigger certificate issuance.
// ============================================================================

import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { requireAdminUser } from '../_shared/supabase.ts';

function generateVerificationId(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return `IB-${new Date().getFullYear()}-${hex}`;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const auth = await requireAdminUser(req);
    if (auth.error || !auth.supabase || !auth.user) {
      return jsonResponse({ error: auth.error }, auth.status);
    }

    const { enrollment_id } = await req.json();
    if (!enrollment_id || typeof enrollment_id !== 'string') {
      return jsonResponse({ error: 'enrollment_id is required' }, 400);
    }

    const supabase = auth.supabase;

    // 1. Load enrollment, student profile, and internship with completion criteria
    const { data: enrollment, error: enrollErr } = await supabase
      .from('enrollments')
      .select(
        `
        *,
        student:profiles!enrollments_student_id_fkey(id, full_name, email),
        internship:internships(id, title, duration_weeks, completion_criteria)
      `
      )
      .eq('id', enrollment_id)
      .single();

    if (enrollErr || !enrollment) {
      return jsonResponse({ error: 'Enrollment not found' }, 404);
    }

    // Check if certificate already exists
    const { data: existingCert } = await supabase
      .from('certificates')
      .select('*')
      .eq('enrollment_id', enrollment_id)
      .maybeSingle();

    if (existingCert) {
      return jsonResponse({ error: 'Certificate already issued for this enrollment', certificate: existingCert }, 409);
    }

    // 2. Validate configured completion criteria
    const criteria = enrollment.internship.completion_criteria || {
      require_all_mandatory_tasks: true,
      require_final_project: true,
      min_average_score_pct: 70,
      require_mentor_recommendation: true,
      require_admin_approval: true,
    };

    const { data: tasks } = await supabase
      .from('internship_tasks')
      .select('id, is_mandatory, is_final_project, max_score')
      .eq('internship_id', enrollment.internship_id);

    const { data: submissions } = await supabase
      .from('task_submissions')
      .select('id, task_id, status, reviews:submission_reviews(total_score, max_score)')
      .eq('enrollment_id', enrollment_id);

    const approvedTaskIds = new Set(
      (submissions || []).filter((s: { status: string }) => s.status === 'approved').map((s: { task_id: string }) => s.task_id)
    );

    const unmet: string[] = [];

    if (criteria.require_all_mandatory_tasks) {
      const mandatoryTasks = (tasks || []).filter((t: { is_mandatory: boolean }) => t.is_mandatory);
      const missingMandatory = mandatoryTasks.filter((t: { id: string }) => !approvedTaskIds.has(t.id));
      if (missingMandatory.length > 0) {
        unmet.push(`${missingMandatory.length} mandatory task(s) are not yet approved.`);
      }
    }

    if (criteria.require_final_project) {
      const finalTasks = (tasks || []).filter((t: { is_final_project: boolean }) => t.is_final_project);
      const missingFinal = finalTasks.filter((t: { id: string }) => !approvedTaskIds.has(t.id));
      if (missingFinal.length > 0) {
        unmet.push('Final project is not yet approved.');
      }
    }

    if (criteria.require_mentor_recommendation && !enrollment.mentor_recommended_completion) {
      unmet.push('Mentor completion recommendation is required.');
    }

    if (criteria.min_average_score_pct && criteria.min_average_score_pct > 0) {
      const approvedSubs = (submissions || []).filter((s: { status: string }) => s.status === 'approved');
      const pcts: number[] = [];
      for (const s of approvedSubs) {
        const latestReview = s.reviews?.[s.reviews.length - 1];
        if (latestReview && latestReview.max_score > 0) {
          pcts.push((Number(latestReview.total_score) / Number(latestReview.max_score)) * 100);
        }
      }
      if (pcts.length > 0) {
        const avg = pcts.reduce((a, b) => a + b, 0) / pcts.length;
        if (avg < criteria.min_average_score_pct) {
          unmet.push(`Average evaluation score (${avg.toFixed(1)}%) is below required ${criteria.min_average_score_pct}%.`);
        }
      }
    }

    if (unmet.length > 0) {
      return jsonResponse({ error: 'Completion criteria not satisfied', unmet_criteria: unmet }, 422);
    }

    // 3. Create certificate record
    const now = new Date().toISOString();
    const verificationId = generateVerificationId();
    const startLabel = new Date(enrollment.started_at).toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric',
    });
    const endLabel = new Date(now).toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric',
    });
    const completionPeriod = startLabel === endLabel ? startLabel : `${startLabel} – ${endLabel}`;

    const { data: cert, error: certErr } = await supabase
      .from('certificates')
      .insert({
        verification_id: verificationId,
        certificate_number: verificationId,
        enrollment_id: enrollment.id,
        student_id: enrollment.student_id,
        internship_id: enrollment.internship_id,
        holder_name: enrollment.student.full_name || enrollment.student.email,
        internship_title: enrollment.internship.title,
        issuer_name: 'InternBridge',
        completion_period: completionPeriod,
        issued_at: now,
        completed_at: now,
        status: 'valid',
        issued_by: auth.user.id,
      })
      .select()
      .single();

    if (certErr) {
      return jsonResponse({ error: certErr.message }, 500);
    }

    // 4. Mark enrollment completed & admin-approved
    await supabase
      .from('enrollments')
      .update({
        status: 'completed',
        progress_percentage: 100,
        completed_at: now,
        admin_approved_completion: true,
        admin_approved_at: now,
        admin_approved_by: auth.user.id,
      })
      .eq('id', enrollment.id);

    // 5. Audit log & student notification
    await supabase.from('audit_logs').insert({
      actor_id: auth.user.id,
      actor_role: 'admin',
      action: 'certificate.issued',
      entity_type: 'certificate',
      entity_id: cert.id,
      metadata: {
        verification_id: verificationId,
        enrollment_id: enrollment.id,
        student_id: enrollment.student_id,
        internship_title: enrollment.internship.title,
      },
    });

    await supabase.from('notifications').insert({
      user_id: enrollment.student_id,
      title: 'Certificate Issued',
      message: `Your completion certificate for ${enrollment.internship.title} is now ready to download and verify.`,
      type: 'success',
      link: '/student/certificates',
    });

    // 6. Optional transactional email via Resend (only if configured)
    const resendKey = Deno.env.get('RESEND_API_KEY');
    const resendFrom = Deno.env.get('RESEND_FROM_EMAIL');
    if (resendKey && resendFrom && enrollment.student?.email) {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [enrollment.student.email],
          subject: `Your InternBridge Completion Certificate — ${enrollment.internship.title}`,
          html: `<p>Congratulations ${enrollment.student.full_name},</p><p>Your completion certificate for <strong>${enrollment.internship.title}</strong> has been approved and issued by InternBridge.</p><p>Certificate ID: <strong>${verificationId}</strong></p><p>Log in to your InternBridge student dashboard to download your PDF certificate.</p>`,
        }),
      }).catch(() => {
        // Non-blocking email failure
      });
    }

    return jsonResponse({ certificate: cert }, 201);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Internal server error' }, 500);
  }
});
