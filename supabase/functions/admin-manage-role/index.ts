// ============================================================================
// Edge Function: admin-manage-role
// Only existing authorized admins can change user roles (student/mentor/admin).
// ============================================================================

import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { requireAdminUser } from '../_shared/supabase.ts';

const ALLOWED_ROLES = new Set(['student', 'mentor', 'admin']);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const auth = await requireAdminUser(req);
    if (auth.error || !auth.supabase || !auth.user) {
      return jsonResponse({ error: auth.error }, auth.status);
    }

    const { target_user_id, new_role } = await req.json();
    if (!target_user_id || !ALLOWED_ROLES.has(new_role)) {
      return jsonResponse({ error: 'Valid target_user_id and new_role (student|mentor|admin) required' }, 400);
    }

    if (target_user_id === auth.user.id && new_role !== 'admin') {
      return jsonResponse({ error: 'Administrators cannot demote their own account.' }, 400);
    }

    const { data: updated, error } = await auth.supabase
      .from('profiles')
      .update({ role: new_role })
      .eq('id', target_user_id)
      .select('id, email, full_name, role')
      .single();

    if (error || !updated) {
      return jsonResponse({ error: error?.message || 'User not found' }, 404);
    }

    if (new_role === 'mentor') {
      await auth.supabase
        .from('mentors')
        .upsert({ profile_id: target_user_id, headline: 'Program Mentor' }, { onConflict: 'profile_id' });
    }

    await auth.supabase.from('audit_logs').insert({
      actor_id: auth.user.id,
      actor_role: 'admin',
      action: 'user.role_updated',
      entity_type: 'profile',
      entity_id: target_user_id,
      metadata: { new_role },
    });

    return jsonResponse({ profile: updated }, 200);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Internal server error' }, 500);
  }
});
