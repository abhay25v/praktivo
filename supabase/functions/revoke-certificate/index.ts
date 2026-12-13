// ============================================================================
// Edge Function: revoke-certificate
// Admin-only endpoint to revoke an issued certificate with an audit trail.
// ============================================================================

import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { requireAdminUser } from '../_shared/supabase.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const auth = await requireAdminUser(req);
    if (auth.error || !auth.supabase || !auth.user) {
      return jsonResponse({ error: auth.error }, auth.status);
    }

    const { certificate_id, reason } = await req.json();
    if (!certificate_id || !reason || String(reason).trim().length < 5) {
      return jsonResponse({ error: 'certificate_id and a revocation reason (min 5 chars) are required' }, 400);
    }

    const now = new Date().toISOString();
    const { data: cert, error } = await auth.supabase
      .from('certificates')
      .update({
        status: 'revoked',
        revoked_by: auth.user.id,
        revoked_at: now,
        revocation_reason: String(reason).trim(),
      })
      .eq('id', certificate_id)
      .select()
      .single();

    if (error || !cert) {
      return jsonResponse({ error: error?.message || 'Certificate not found' }, 404);
    }

    await auth.supabase.from('audit_logs').insert({
      actor_id: auth.user.id,
      actor_role: 'admin',
      action: 'certificate.revoked',
      entity_type: 'certificate',
      entity_id: cert.id,
      metadata: {
        verification_id: cert.verification_id,
        reason: String(reason).trim(),
      },
    });

    await auth.supabase.from('notifications').insert({
      user_id: cert.student_id,
      title: 'Certificate Revoked',
      message: `Certificate ${cert.certificate_number} has been revoked by an administrator. Reason: ${String(reason).trim()}`,
      type: 'warning',
      link: '/student/certificates',
    });

    return jsonResponse({ certificate: cert }, 200);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Internal server error' }, 500);
  }
});
