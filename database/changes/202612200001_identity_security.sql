begin;
-- Additive security change. Original 001–005 and candidates 006/007 stay immutable.
create schema if not exists system;
revoke all on schema system from public, anon, authenticated;
create table private.session_revocations (
 session_id uuid primary key, user_id uuid not null references identity.profiles(id),
 revoked_at timestamptz not null default clock_timestamp()
);
create table private.user_security_state (
 user_id uuid primary key references identity.profiles(id), revoke_before timestamptz not null
);
create table system.audit_logs (
 id uuid primary key default gen_random_uuid(), actor_id uuid references identity.profiles(id),
 action text not null check(action in ('user.suspended','security.session_revoked','security.access_denied')),
 entity_type text not null check(entity_type in ('profile','session','access')), entity_id uuid,
 request_id uuid, created_at timestamptz not null default clock_timestamp()
);
alter table private.session_revocations enable row level security;
alter table private.user_security_state enable row level security;
alter table system.audit_logs enable row level security;
revoke all on private.session_revocations,private.user_security_state,system.audit_logs from public,anon,authenticated;

create function private.live_session() returns boolean language sql stable security definer set search_path='' as $$
 select exists (
  select 1 from auth.sessions s where s.user_id=auth.uid()
   and s.id::text=auth.jwt()->>'session_id'
   and (s.not_after is null or s.not_after>now())
   and not exists(select 1 from private.session_revocations r where r.session_id=s.id)
   and not exists(select 1 from private.user_security_state u where u.user_id=s.user_id and s.created_at<=u.revoke_before)
 )
$$;
create function private.staff_user() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from identity.global_roles where user_id=auth.uid() and (expires_at is null or expires_at>now()))
 or exists(select 1 from identity.group_roles where user_id=auth.uid() and (expires_at is null or expires_at>now()))
 or exists(select 1 from identity.course_roles where user_id=auth.uid() and (expires_at is null or expires_at>now()))
$$;
create function private.bootstrap_user() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from identity.profiles where id=auth.uid() and status='active') and private.live_session()
$$;
-- Existing read/write predicates all call active_user, including direct authenticated RPC.
create or replace function private.active_user() returns boolean language sql stable security definer set search_path='' as $$
 select private.bootstrap_user() and (not private.staff_user() or auth.jwt()->>'aal'='aal2')
$$;
create function api.security_context(p_bootstrap boolean default false) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not (case when p_bootstrap then private.bootstrap_user() else private.active_user() end) then
  if exists(select 1 from identity.profiles where id=auth.uid()) then
   insert into system.audit_logs(actor_id,action,entity_type) values(auth.uid(),'security.access_denied','access');
  end if;
  return jsonb_build_object('allowed',false);
 end if;
 return jsonb_build_object('allowed',true,'id',auth.uid(),'aal',auth.jwt()->>'aal','staff',private.staff_user());
end $$;

create function api.revoke_session(p_session uuid) returns void language plpgsql security definer set search_path='' as $$
declare v_user uuid;
begin
 -- AAL1 may log out only its own current live session.
 if not private.bootstrap_user() then raise exception 'Forbidden' using errcode='42501'; end if;
 select user_id into v_user from auth.sessions where id=p_session;
 if v_user is null or (p_session::text<>auth.jwt()->>'session_id' and not private.global_permission('identity.manage')) then
  raise exception 'Forbidden' using errcode='42501';
 end if;
 insert into private.session_revocations(session_id,user_id) values(p_session,v_user) on conflict do nothing;
 insert into system.audit_logs(actor_id,action,entity_type,entity_id) values(auth.uid(),'security.session_revoked','session',p_session);
end $$;
create function api.revoke_all_sessions() returns void language plpgsql security definer set search_path='' as $$
begin
 if not private.bootstrap_user() then raise exception 'Forbidden' using errcode='42501'; end if;
 insert into private.user_security_state values(auth.uid(),clock_timestamp())
 on conflict(user_id) do update set revoke_before=excluded.revoke_before;
 insert into system.audit_logs(actor_id,action,entity_type,entity_id) values(auth.uid(),'security.session_revoked','profile',auth.uid());
end $$;
create function api.suspend_user(p_user uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not private.global_permission('identity.manage') or p_user=auth.uid() then raise exception 'Forbidden' using errcode='42501'; end if;
 -- Q07 last-admin/recovery policy remains OPEN: never suspend any active privileged administrator here.
 if exists(select 1 from identity.global_roles where user_id=p_user and role_code in ('super_admin','admin') and (expires_at is null or expires_at>now())) then
  raise exception 'Protected administrator' using errcode='42501';
 end if;
 update identity.profiles set status='suspended' where id=p_user and status='active';
 if not found then raise exception 'Unavailable' using errcode='42501'; end if;
 insert into private.user_security_state values(p_user,clock_timestamp()) on conflict(user_id) do update set revoke_before=excluded.revoke_before;
 insert into system.audit_logs(actor_id,action,entity_type,entity_id) values(auth.uid(),'user.suspended','profile',p_user);
end $$;
-- New functions never inherit PUBLIC execute. Explicit grants only; no permission aliases.
revoke all on function private.live_session(),private.staff_user(),private.bootstrap_user() from public,anon,authenticated;
revoke all on function api.security_context(boolean),api.revoke_session(uuid),api.revoke_all_sessions(),api.suspend_user(uuid) from public,anon,authenticated;
grant execute on function api.security_context(boolean),api.revoke_session(uuid),api.revoke_all_sessions(),api.suspend_user(uuid) to authenticated;
alter default privileges in schema private,api revoke execute on functions from public;
commit;
