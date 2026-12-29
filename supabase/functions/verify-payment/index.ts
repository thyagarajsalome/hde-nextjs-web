import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const KEY_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomSecureBlock(len = 4): string {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let res = '';
  for (let i = 0; i < len; i++) {
    res += KEY_CHARS[bytes[i] % KEY_CHARS.length];
  }
  return res;
}

function generateSecureLicenseKey(edition: 'INDIA' | 'USA' | 'GLOBAL_PRO'): string {
  const year = new Date().getUTCFullYear();
  const b1 = randomSecureBlock(4);
  const b2 = randomSecureBlock(4);
  if (edition === 'GLOBAL_PRO') return `HDE-PRO-${year}-${b1}-${b2}`;
  if (edition === 'USA') return `HDE-USA-${year}-${b1}-${b2}`;
  return `HDE-IND-${year}-${b1}-${b2}`;
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function generateHmacSha256(secret: string, data: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const msgData = encoder.encode(data);

  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign('HMAC', cryptoKey, msgData);

  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function resolveCadLicensePlan(planId: string): {
  edition: 'INDIA' | 'USA' | 'GLOBAL_PRO';
  planName: string;
  isLifetime: boolean;
} | null {
  const id = String(planId || '').trim().toLowerCase();
  if (id === 'india_lifetime_pro') {
    return { edition: 'INDIA', planName: 'HDE Studio CAD Pro (India Lifetime)', isLifetime: true };
  }
  if (id === 'india_monthly_pro') {
    return { edition: 'INDIA', planName: 'HDE Studio CAD Pro (India Monthly)', isLifetime: false };
  }
  if (id === 'usa_lifetime_pro') {
    return { edition: 'USA', planName: 'HDE Studio CAD Pro (USA Lifetime)', isLifetime: true };
  }
  if (id === 'usa_monthly_pro') {
    return { edition: 'USA', planName: 'HDE Studio CAD Pro (USA Monthly)', isLifetime: false };
  }
  if (id.includes('cad') || id === 'pro_monthly' || id === 'pro' || id === 'usa_pro' || id.endsWith('_pro')) {
    return {
      edition: 'GLOBAL_PRO',
      planName: id.includes('lifetime')
        ? 'All-Access Global Pro Edition (Lifetime)'
        : 'All-Access Global Pro Edition',
      isLifetime: id.includes('lifetime') || id === 'pro' || id === 'usa_pro',
    };
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('Missing Authorization header');

    const token = authHeader.replace('Bearer ', '');

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: authError } = await supabaseClient.auth.getUser(token);
    if (authError || !user) throw new Error('Unauthorized');

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, planId } = await req.json();

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return new Response(
        JSON.stringify({ status: "failure", message: "Missing payment verification fields." }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    const secret = Deno.env.get('RAZORPAY_KEY_SECRET') || '';
    if (!secret) throw new Error('RAZORPAY_KEY_SECRET is missing in Supabase Secrets.');

    const body = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = await generateHmacSha256(secret, body);

    if (!timingSafeEqualHex(expectedSignature, String(razorpay_signature))) {
      return new Response(JSON.stringify({ status: "failure", message: "Invalid signature." }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // --- CREDIT & TIER LOGIC ---
    let creditsToAdd = 0;
    let plan_tier = 'free';

    if (
      planId === '5_credits' ||
      planId === 'basic' ||
      planId === 'usa_basic' ||
      planId === 'india_monthly_starter' ||
      planId === 'india_lifetime_starter' ||
      planId === 'usa_monthly_starter' ||
      planId === 'usa_lifetime_starter'
    ) {
      creditsToAdd = 5;
      plan_tier = 'basic';
    } else if (
      planId === '10_credits' ||
      planId === 'standard' ||
      planId === 'india_monthly_builder' ||
      planId === 'india_lifetime_builder'
    ) {
      creditsToAdd = 10;
      plan_tier = 'standard';
    } else if (
      planId === 'usa_standard' ||
      planId === 'usa_monthly_builder' ||
      planId === 'usa_lifetime_builder'
    ) {
      creditsToAdd = 15;
      plan_tier = 'standard';
    } else if (
      planId === 'pro_monthly' ||
      planId === 'pro' ||
      planId === 'usa_pro' ||
      planId === 'india_monthly_pro' ||
      planId === 'india_lifetime_pro' ||
      planId === 'usa_monthly_pro' ||
      planId === 'usa_lifetime_pro' ||
      String(planId || '').includes('cad') ||
      String(planId || '').endsWith('_pro')
    ) {
      creditsToAdd = 100;
      plan_tier = 'pro';
    }

    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('credits, plan_tier, has_paid')
      .eq('id', user.id)
      .single();

    const currentCredits = profile?.credits || 0;
    const currentTier = profile?.plan_tier || (profile?.has_paid ? 'pro' : 'free');

    // Preserve existing customer tier so a Pro customer buying a small top-up is never downgraded
    const tierRank: Record<string, number> = { 'free': 0, 'basic': 1, 'standard': 2, 'pro': 3 };
    const resolvedTier = (tierRank[currentTier] || 0) >= (tierRank[plan_tier] || 0) ? currentTier : plan_tier;

    const { error: dbError } = await supabaseAdmin
      .from('profiles')
      .update({
        has_paid: true,
        plan_tier: resolvedTier,
        credits: currentCredits + creditsToAdd,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id);

    if (dbError) throw dbError;

    // --- SERVER-SIDE DESKTOP LICENSE PROVISIONING (Service Role Only) ---
    let licenseRecord = null;
    const cadPlan = resolveCadLicensePlan(planId);
    if (cadPlan && user.email) {
      const normalizedEmail = user.email.trim().toLowerCase();
      const { data: existingLicense } = await supabaseAdmin
        .from('licenses')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      const nowMs = Date.now();
      const THIRTY_ONE_DAYS_MS = 31 * 24 * 60 * 60 * 1000;

      if (existingLicense) {
        const currentExpiresMs = existingLicense.expires_at
          ? new Date(existingLicense.expires_at).getTime()
          : null;
        const alreadyLifetime = currentExpiresMs === null;
        const nextExpiresAt = (cadPlan.isLifetime || alreadyLifetime)
          ? null
          : new Date(Math.max(nowMs, currentExpiresMs) + THIRTY_ONE_DAYS_MS).toISOString();
        const nextEdition =
          existingLicense.edition && existingLicense.edition !== cadPlan.edition
            ? 'GLOBAL_PRO'
            : cadPlan.edition;

        const { data: updatedLicense, error: updateLicErr } = await supabaseAdmin
          .from('licenses')
          .update({
            edition: nextEdition,
            plan_name: cadPlan.planName,
            expires_at: nextExpiresAt,
          })
          .eq('id', existingLicense.id)
          .select()
          .single();

        if (updateLicErr) throw updateLicErr;
        licenseRecord = updatedLicense;
      } else {
        const newKey = generateSecureLicenseKey(cadPlan.edition);
        const expiresAt = cadPlan.isLifetime
          ? null
          : new Date(nowMs + THIRTY_ONE_DAYS_MS).toISOString();

        const { data: insertedLicense, error: insertLicErr } = await supabaseAdmin
          .from('licenses')
          .insert({
            user_id: user.id,
            customer_email: normalizedEmail,
            license_key: newKey,
            edition: cadPlan.edition,
            plan_name: cadPlan.planName,
            status: 'active',
            max_devices: 1,
            expires_at: expiresAt,
          })
          .select()
          .single();

        if (insertLicErr) throw insertLicErr;
        licenseRecord = insertedLicense;
      }
    }

    return new Response(
      JSON.stringify({
        status: "success",
        message: "Payment verified and credits added.",
        ...(licenseRecord ? { license: licenseRecord } : {}),
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error: any) {
    console.error("Error in verify-payment:", error);
    return new Response(JSON.stringify({ error: String(error.message) }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
