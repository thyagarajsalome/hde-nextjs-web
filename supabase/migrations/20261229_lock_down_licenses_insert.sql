-- ==============================================================================
-- LOCK DOWN public.licenses INSERT POLICY
-- Only server-side service_role (Edge Function verify-payment / Admin API)
-- may create, update, or revoke desktop licenses after verified payment.
-- Users retain read-only SELECT access to their own license row.
-- ==============================================================================

drop policy if exists "Users can claim own license" on public.licenses;

-- Explicitly ensure RLS stays enabled
alter table public.licenses enable row level security;

-- Keep user read access to their own licenses (idempotent)
drop policy if exists "Users can view own licenses" on public.licenses;
create policy "Users can view own licenses"
    on public.licenses
    for select
    using (auth.uid() = user_id);
