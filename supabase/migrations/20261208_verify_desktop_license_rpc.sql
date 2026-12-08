-- ==============================================================================
-- HDE STUDIO DESKTOP CAD: SECURE LICENSE VERIFICATION RPC
-- Allows Next.js /api/license to verify desktop keys safely without exposing
-- customer emails or bypassing RLS for table scans.
-- ==============================================================================

create or replace function public.verify_desktop_license(
  p_license_key text,
  p_email text
)
returns table (
  found boolean,
  email_matches boolean,
  masked_email text,
  edition text,
  plan_name text,
  expires_at timestamp with time zone
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_clean_key text := upper(trim(coalesce(p_license_key, '')));
  v_clean_email text := lower(trim(coalesce(p_email, '')));
  v_rec record;
begin
  if v_clean_key = '' or v_clean_email = '' then
    return query select false, false, null::text, null::text, null::text, null::timestamptz;
    return;
  end if;

  select
    l.customer_email,
    l.edition,
    l.plan_name,
    l.expires_at
  into v_rec
  from public.licenses as l
  where l.license_key = v_clean_key
    and l.status = 'active'
  limit 1;

  if not found then
    return query select false, false, null::text, null::text, null::text, null::timestamptz;
    return;
  end if;

  return query select
    true,
    lower(trim(coalesce(v_rec.customer_email, ''))) = v_clean_email,
    case
      when length(coalesce(v_rec.customer_email, '')) >= 3
        then left(v_rec.customer_email, 3) || '***'
      else '***'
    end,
    v_rec.edition,
    v_rec.plan_name,
    v_rec.expires_at;
end;
$$;

revoke all on function public.verify_desktop_license(text, text) from PUBLIC;
grant execute on function public.verify_desktop_license(text, text) to anon, authenticated, service_role;
