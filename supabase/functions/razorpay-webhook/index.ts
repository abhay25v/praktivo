// ============================================================================
// Edge Function: razorpay-webhook (Phase 2 Integration Point — Disabled in v1)
//
// IMPORTANT PRODUCT RULES:
// 1. Payment processing is disabled in v1.
// 2. When enabled later, this webhook verifies the Razorpay HMAC-SHA256
//    signature before granting `premium` plan access in `user_entitlements`.
// 3. Payment NEVER issues or unlocks internship completion certificates.
// ============================================================================

import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { createServiceClient } from '../_shared/supabase.ts';

async function verifySignature(payload: string, signature: string, secret: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const mac = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
  const computed = Array.from(new Uint8Array(mac))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return computed === signature;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET');
  if (!webhookSecret) {
    return jsonResponse(
      {
        error: 'Payment processing is disabled in this release. Configure RAZORPAY_WEBHOOK_SECRET to enable.',
      },
      503
    );
  }

  const rawBody = await req.text();
  const signature = req.headers.get('x-razorpay-signature') || '';
  const valid = await verifySignature(rawBody, signature, webhookSecret);

  if (!valid) {
    return jsonResponse({ error: 'Invalid webhook signature' }, 401);
  }

  const event = JSON.parse(rawBody);
  const supabase = createServiceClient();

  if (event.event === 'payment.captured' || event.event === 'subscription.activated') {
    const userId = event?.payload?.payment?.entity?.notes?.user_id;
    if (userId) {
      await supabase.from('user_entitlements').insert({
        user_id: userId,
        plan_tier: 'premium',
        status: 'active',
        source: 'razorpay',
        metadata: { event: event.event, payment_id: event?.payload?.payment?.entity?.id },
      });

      await supabase.from('audit_logs').insert({
        actor_id: null,
        actor_role: 'system',
        action: 'entitlement.granted_via_razorpay',
        entity_type: 'user_entitlement',
        entity_id: userId,
        metadata: { event: event.event },
      });
    }
  }

  return jsonResponse({ received: true }, 200);
});
