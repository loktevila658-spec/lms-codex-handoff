begin;
-- Internal tables: no client grants, no direct policies. Deny by default.
do $$ declare r record; begin
 for r in select schemaname,tablename from pg_tables where schemaname in ('identity','academic','content','delivery') loop
  execute format('alter table %I.%I enable row level security',r.schemaname,r.tablename);
  execute format('revoke all on table %I.%I from public, anon, authenticated',r.schemaname,r.tablename);
 end loop;
end $$;
create function private.active_user() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from identity.profiles p where p.id=auth.uid() and p.status='active')
$$;
create function private.global_permission(p_permission text) returns boolean language sql stable security definer set search_path='' as $$
 select private.active_user() and exists(select 1 from identity.global_roles r join identity.role_permissions rp using(role_code) where r.user_id=auth.uid() and rp.permission_code=p_permission and (r.expires_at is null or r.expires_at>now()))
$$;
create function private.group_permission(p_permission text,p_group uuid) returns boolean language sql stable security definer set search_path='' as $$
 select private.active_user() and exists(select 1 from identity.group_roles r join identity.role_permissions rp using(role_code) where r.user_id=auth.uid() and r.group_id=p_group and rp.permission_code=p_permission and (r.expires_at is null or r.expires_at>now()))
$$;
create function private.course_permission(p_permission text,p_course uuid) returns boolean language sql stable security definer set search_path='' as $$
 select private.active_user() and exists(select 1 from identity.course_roles r join identity.role_permissions rp using(role_code) where r.user_id=auth.uid() and r.course_id=p_course and rp.permission_code=p_permission and (r.expires_at is null or r.expires_at>now()))
$$;
create function api.my_profile() returns table(id uuid,first_name text,last_name text,locale text,timezone text) language sql stable security definer set search_path='' as $$
 select p.id,p.first_name,p.last_name,p.locale,p.timezone from identity.profiles p where p.id=auth.uid() and private.active_user()
$$;
create function api.list_enrollments(p_group uuid) returns table(id uuid,student_id uuid,first_name text,last_name text,status text) language sql stable security definer set search_path='' as $$
 select e.id,s.id,s.first_name,s.last_name,e.status from academic.enrollments e join academic.students s on s.id=e.student_id where e.group_id=p_group and private.active_user() and (private.global_permission('academic.read') or private.group_permission('academic.read',p_group) or s.profile_id=auth.uid()) order by s.last_name,s.first_name,s.id
$$;
create function api.my_course_runs() returns table(enrollment_course_id uuid,course_run_id uuid,title text,course_version_id uuid) language sql stable security definer set search_path='' as $$
 select ec.id,cr.id,cr.title,cr.course_version_id from delivery.enrollment_courses ec join academic.enrollments e on e.id=ec.enrollment_id join academic.students s on s.id=e.student_id join delivery.course_runs cr on cr.id=ec.course_run_id where private.active_user() and s.profile_id=auth.uid() and s.status='active' and e.status='active' and ec.status='active' and cr.status='active' and (ec.access_from is null or ec.access_from<=now()) and (ec.access_until is null or ec.access_until>now())
$$;
create function api.enroll_student(p_student uuid,p_group uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare v_group academic.groups%rowtype; v_id uuid;
begin
 if not private.global_permission('academic.manage') then raise exception 'Forbidden' using errcode='42501'; end if;
 select * into v_group from academic.groups where id=p_group for update;
 if not found or v_group.status not in ('recruiting','active') then raise exception 'Group unavailable'; end if;
 if not exists(select 1 from academic.students where id=p_student and status='active') then raise exception 'Student unavailable'; end if;
 if v_group.capacity is not null and (select count(*) from academic.enrollments where group_id=p_group and status in ('pending','active','suspended'))>=v_group.capacity then raise exception 'Group full'; end if;
 insert into academic.enrollments(student_id,group_id,status,enrolled_by) values(p_student,p_group,'active',auth.uid()) returning id into v_id;
 return v_id;
end $$;
create function api.publish_course(p_version uuid) returns void language plpgsql security definer set search_path='' as $$
declare v_course uuid;
begin
 select course_id into v_course from content.course_versions where id=p_version for update;
 if not found or not (private.global_permission('content.publish') or private.course_permission('content.publish',v_course)) then raise exception 'Forbidden' using errcode='42501'; end if;
 update content.course_versions set status='published',published_at=now(),published_by=auth.uid() where id=p_version and status='draft';
 if not found then raise exception 'Version not draft'; end if;
end $$;
revoke all on all functions in schema private,api from public,anon,authenticated;
grant execute on function api.my_profile(),api.list_enrollments(uuid),api.my_course_runs(),api.enroll_student(uuid,uuid),api.publish_course(uuid) to authenticated;
-- These functions deliberately execute as the trusted migration owner and enforce authorization themselves.
commit;
