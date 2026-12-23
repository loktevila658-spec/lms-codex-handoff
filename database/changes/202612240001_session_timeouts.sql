begin;
-- Owner approved 2026-12-24: staff 12h/30min; learner 30d/24h.
create table private.session_activity (
 session_id uuid primary key, user_id uuid not null references identity.profiles(id),
 last_seen_at timestamptz not null
);
alter table private.session_activity enable row level security;
revoke all on private.session_activity from public,anon,authenticated;
create function private.session_time_allowed(p_created timestamptz,p_seen timestamptz,p_staff boolean,p_now timestamptz)
 returns boolean language sql immutable set search_path='' as $$
 select coalesce(p_staff is not null and p_created<=p_now and p_seen<=p_now and
  p_created+(case when p_staff then interval '12 hours' else interval '30 days' end)>p_now and
  p_seen+(case when p_staff then interval '30 minutes' else interval '24 hours' end)>p_now,false)
$$;
revoke all on function private.session_time_allowed(timestamptz,timestamptz,boolean,timestamptz) from public,anon,authenticated;

create or replace function private.live_session() returns boolean language sql stable security definer set search_path='' as $$
 select exists (
  select 1 from auth.sessions s left join private.session_activity a on a.session_id=s.id and a.user_id=s.user_id
  where s.user_id=auth.uid() and s.id::text=auth.jwt()->>'session_id'
   and (s.not_after is null or s.not_after>clock_timestamp())
   and private.session_time_allowed(s.created_at,coalesce(a.last_seen_at,s.created_at),private.staff_user(),clock_timestamp())
   and not exists(select 1 from private.session_revocations r where r.session_id=s.id)
   and not exists(select 1 from private.user_security_state u where u.user_id=s.user_id and s.created_at<=u.revoke_before)
 )
$$;
create or replace function api.security_context(p_bootstrap boolean default false) returns jsonb language plpgsql security definer set search_path='' as $$
declare v_session uuid; v_seen timestamptz;
begin
 select s.id into v_session from auth.sessions s where s.user_id=auth.uid() and s.id::text=auth.jwt()->>'session_id';
 if v_session is not null then
  -- Seed from the provider's trusted start, NEVER from client timestamps or first visit time.
  insert into private.session_activity(session_id,user_id,last_seen_at)
   select s.id,s.user_id,s.created_at from auth.sessions s join identity.profiles p on p.id=s.user_id
    where s.id=v_session and p.status='active' on conflict do nothing;
  select last_seen_at into v_seen from private.session_activity where session_id=v_session for update;
 end if;
 -- Recheck after the lock: concurrent requests cannot revive an expired session.
 if not (case when p_bootstrap then private.bootstrap_user() else private.active_user() end) then
  if exists(select 1 from identity.profiles where id=auth.uid()) then
   insert into system.audit_logs(actor_id,action,entity_type) values(auth.uid(),'security.access_denied','access');
  end if;
  return jsonb_build_object('allowed',false);
 end if;
 if v_seen<=clock_timestamp()-interval '1 minute' then
  update private.session_activity set last_seen_at=clock_timestamp() where session_id=v_session;
 end if;
 return jsonb_build_object('allowed',true,'id',auth.uid(),'aal',auth.jwt()->>'aal','staff',private.staff_user());
end $$;
revoke all on function private.live_session() from public,anon,authenticated;
revoke all on function api.security_context(boolean) from public,anon;
grant execute on function api.security_context(boolean) to authenticated;
commit;
