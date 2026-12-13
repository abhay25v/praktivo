// ============================================================================
// Edge Function: verify-turnstile
// Optional Cloudflare Turnstile bot protection verification endpoint.
// ============================================================================

import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const secret = Deno.env.get('TURNSTILE_SECRET_KEY');
    if (!secret) {
      return jsonResponse({ success: true, skipped: true, reason: 'Turnstile not configured' }, 200);
    }

    const { token } = await req.json();
    if (!token) {
      return jsonResponse({ success: false, error: 'Missing Turnstile token' }, 400);
    }

    const formData = new FormData();
    formData.append('secret', secret);
    formData.append('response', token);

    const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData,
    });
    const outcome = await verifyRes.json();

    return jsonResponse({ success: Boolean(outcome.success), error_codes: outcome['error-codes'] || [] }, outcome.success ? 200 : 400);
  } catch (err) {
    return jsonResponse({ success: false, error: err instanceof Error ? err.message : 'Verification failed' }, 500);
  }
});
