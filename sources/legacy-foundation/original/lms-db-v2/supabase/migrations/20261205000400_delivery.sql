begin;
create table delivery.course_runs (
 id uuid primary key default gen_random_uuid(), group_id uuid not null references academic.groups(id), course_version_id uuid not null references content.course_versions(id), title text not null, position integer not null check(position>=0), status text not null default 'planned' check(status in ('planned','active','completed','cancelled')), access_mode text not null default 'open' check(access_mode in ('open','sequential','scheduled')), start_at timestamptz, end_at timestamptz, unique(id,group_id), unique(id,course_version_id), unique(group_id,position), check(end_at>=start_at)
);
create table delivery.enrollment_courses (
 id uuid primary key default gen_random_uuid(), enrollment_id uuid not null, course_run_id uuid not null, group_id uuid not null, status text not null default 'pending' check(status in ('pending','active','suspended','completed','withdrawn')), access_from timestamptz, access_until timestamptz, started_at timestamptz, completed_at timestamptz, foreign key(enrollment_id,group_id) references academic.enrollments(id,group_id), foreign key(course_run_id,group_id) references delivery.course_runs(id,group_id), unique(enrollment_id,course_run_id), unique(id,course_run_id), check(access_until>=access_from), check(status<>'completed' or completed_at is not null)
);
create index enrollment_courses_run_idx on delivery.enrollment_courses(course_run_id,status);
create table delivery.run_modules (
 id uuid primary key default gen_random_uuid(), course_run_id uuid not null, course_version_id uuid not null, module_id uuid not null, available_from timestamptz, available_until timestamptz, is_visible boolean not null default true, foreign key(course_run_id,course_version_id) references delivery.course_runs(id,course_version_id), foreign key(module_id,course_version_id) references content.modules(id,course_version_id), unique(course_run_id,module_id), check(available_until>=available_from)
);
create function private.guard_run() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='UPDATE' and (old.group_id<>new.group_id or old.course_version_id<>new.course_version_id) then raise exception 'Run context is immutable'; end if;
 if not exists(select 1 from content.course_versions v where v.id=new.course_version_id and v.status='published') then raise exception 'Run requires published course'; end if;
 if not exists(select 1 from academic.groups g join academic.program_courses pc on pc.program_id=g.program_id join content.course_versions v on v.course_id=pc.course_id where g.id=new.group_id and v.id=new.course_version_id) then raise exception 'Course not in program'; end if;
 return new;
end $$;
create trigger run_guard before insert or update on delivery.course_runs for each row execute function private.guard_run();
commit;
