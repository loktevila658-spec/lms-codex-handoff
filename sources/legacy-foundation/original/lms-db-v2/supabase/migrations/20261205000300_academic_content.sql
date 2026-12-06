begin;
create table academic.organizations (
 id uuid primary key default gen_random_uuid(), singleton boolean not null default true unique check(singleton), name text not null, timezone text not null default 'UTC', default_locale text not null default 'ru'
);
create table academic.branches (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references academic.organizations(id), code text not null unique, name text not null, address text, timezone text not null default 'UTC', is_active boolean not null default true
);
create table academic.students (
 id uuid primary key default gen_random_uuid(), profile_id uuid unique references identity.profiles(id), student_number text not null unique, first_name text not null, last_name text not null, contact_email text, contact_phone text, status text not null default 'active' check(status in ('active','inactive','archived')), created_at timestamptz not null default now()
);
create table academic.teachers (
 id uuid primary key default gen_random_uuid(), profile_id uuid not null unique references identity.profiles(id), employee_number text not null unique, specialization text, status text not null default 'active' check(status in ('active','inactive','archived'))
);
create table academic.programs (
 id uuid primary key default gen_random_uuid(), code text not null unique, title text not null, description text, status text not null default 'draft' check(status in ('draft','active','archived'))
);
create table academic.groups (
 id uuid primary key default gen_random_uuid(), program_id uuid not null references academic.programs(id), branch_id uuid references academic.branches(id), code text not null unique, name text not null, start_date date not null, end_date date, capacity integer check(capacity>0), learning_mode text not null check(learning_mode in ('classroom','online','self_paced','blended')), status text not null default 'planned' check(status in ('planned','recruiting','active','completed','cancelled','archived')), check(end_date>=start_date)
);
create table academic.enrollments (
 id uuid primary key default gen_random_uuid(), student_id uuid not null references academic.students(id), group_id uuid not null references academic.groups(id), status text not null default 'pending' check(status in ('pending','active','suspended','completed','withdrawn','cancelled')), enrolled_at timestamptz not null default now(), enrolled_by uuid not null references identity.profiles(id), started_at timestamptz, completed_at timestamptz, withdrawn_at timestamptz, status_reason text, unique(student_id,group_id), unique(id,group_id), check(status<>'completed' or completed_at is not null)
);
create index enrollments_group_status_idx on academic.enrollments(group_id,status);
create table content.courses (
 id uuid primary key default gen_random_uuid(), code text not null unique, title text not null, description text, created_by uuid not null references identity.profiles(id), archived_at timestamptz
);
create table academic.program_courses (
 program_id uuid references academic.programs(id), course_id uuid references content.courses(id), position integer not null check(position>=0), is_required boolean not null default true, primary key(program_id,course_id), unique(program_id,position)
);
create table identity.group_roles (
 user_id uuid references identity.profiles(id), role_code text not null, scope text generated always as ('group'::text) stored, group_id uuid references academic.groups(id), assigned_by uuid references identity.profiles(id), expires_at timestamptz, primary key(user_id,role_code,group_id), foreign key(role_code,scope) references identity.roles(code,scope)
);
create table identity.course_roles (
 user_id uuid references identity.profiles(id), role_code text not null, scope text generated always as ('course'::text) stored, course_id uuid references content.courses(id), assigned_by uuid references identity.profiles(id), expires_at timestamptz, primary key(user_id,role_code,course_id), foreign key(role_code,scope) references identity.roles(code,scope)
);
create table content.course_versions (
 id uuid primary key default gen_random_uuid(), course_id uuid not null references content.courses(id), version_number integer not null check(version_number>0), title text not null, description text, status text not null default 'draft' check(status in ('draft','published')), created_by uuid not null references identity.profiles(id), published_at timestamptz, published_by uuid references identity.profiles(id), unique(course_id,version_number), check((status='published')=(published_at is not null and published_by is not null))
);
create table content.modules (
 id uuid primary key default gen_random_uuid(), course_version_id uuid not null references content.course_versions(id), title text not null, position integer not null check(position>=0), is_required boolean not null default true, unique(course_version_id,position), unique(id,course_version_id)
);
create table content.lessons (
 id uuid primary key default gen_random_uuid(), code text not null unique, title text not null, created_by uuid not null references identity.profiles(id), archived_at timestamptz
);
create table content.lesson_versions (
 id uuid primary key default gen_random_uuid(), lesson_id uuid not null references content.lessons(id), version_number integer not null check(version_number>0), title text not null, summary text, status text not null default 'draft' check(status in ('draft','published')), created_by uuid not null references identity.profiles(id), published_at timestamptz, published_by uuid references identity.profiles(id), unique(lesson_id,version_number), check((status='published')=(published_at is not null and published_by is not null))
);
create table content.module_lessons (
 id uuid primary key default gen_random_uuid(), module_id uuid not null, course_version_id uuid not null, lesson_version_id uuid not null references content.lesson_versions(id), position integer not null check(position>=0), is_required boolean not null default true, foreign key(module_id,course_version_id) references content.modules(id,course_version_id), unique(module_id,position), unique(id,course_version_id)
);
create table content.lesson_blocks (
 id uuid primary key default gen_random_uuid(), lesson_version_id uuid not null references content.lesson_versions(id), block_type text not null check(block_type in ('rich_text','image','video','audio','document','presentation','link','callout','code','assessment','table','divider')), content jsonb not null check(jsonb_typeof(content)='object'), position integer not null check(position>=0), is_required boolean not null default true, unique(lesson_version_id,position)
);
-- Published rows and all their children are immutable; parent row locks serialize editing and publishing.
create function private.guard_version() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='INSERT' then if new.status<>'draft' then raise exception 'Create draft first'; end if; return new; end if;
 if old.status='published' then raise exception 'Published version is immutable'; end if;
 if tg_op='DELETE' then return old; end if;
 if new.id<>old.id then raise exception 'Version identity is immutable'; end if;
 if tg_table_name='course_versions' and new.status='published' then
   if not exists(select 1 from content.modules m where m.course_version_id=old.id) then raise exception 'Course has no modules'; end if;
   if exists(select 1 from content.module_lessons ml join content.lesson_versions lv on lv.id=ml.lesson_version_id where ml.course_version_id=old.id and lv.status<>'published') then raise exception 'Publish lessons first'; end if;
 end if;
 return new;
end $$;
create trigger course_version_guard before insert or update or delete on content.course_versions for each row execute function private.guard_version();
create trigger lesson_version_guard before insert or update or delete on content.lesson_versions for each row execute function private.guard_version();
create function private.guard_content_child() returns trigger language plpgsql set search_path='' as $$
declare parent_id uuid; parent_status text;
begin
 if tg_table_name='lesson_blocks' then
   if tg_op='DELETE' then parent_id:=old.lesson_version_id; else parent_id:=new.lesson_version_id; end if;
   if tg_op='UPDATE' and old.lesson_version_id<>new.lesson_version_id then raise exception 'Cannot move child across versions'; end if;
   select status into parent_status from content.lesson_versions where id=parent_id for update;
 else
   if tg_op='DELETE' then parent_id:=old.course_version_id; else parent_id:=new.course_version_id; end if;
   if tg_op='UPDATE' and old.course_version_id<>new.course_version_id then raise exception 'Cannot move child across versions'; end if;
   select status into parent_status from content.course_versions where id=parent_id for update;
 end if;
 if parent_status is distinct from 'draft' then raise exception 'Parent version must be draft'; end if;
 if tg_op='DELETE' then return old; end if; return new;
end $$;
create trigger modules_guard before insert or update or delete on content.modules for each row execute function private.guard_content_child();
create trigger module_lessons_guard before insert or update or delete on content.module_lessons for each row execute function private.guard_content_child();
create trigger blocks_guard before insert or update or delete on content.lesson_blocks for each row execute function private.guard_content_child();
commit;
