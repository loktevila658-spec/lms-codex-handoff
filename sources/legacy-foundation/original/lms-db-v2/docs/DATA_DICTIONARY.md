# Data dictionary — Foundation

SQL definitions extracted from migration files. All cross-table references and defaults are represented in SQL.

## identity.profiles
```sql
create table identity.profiles (
 id uuid primary key references auth.users(id) on delete restrict,
 first_name text not null, last_name text not null,
 locale text not null default 'ru', timezone text not null default 'UTC',
 status text not null default 'invited' check(status in ('invited','active','suspended','archived')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
```

## identity.roles
```sql
create table identity.roles (
 code text primary key, name text not null, scope text not null check(scope in ('global','group','course')),
 unique(code,scope)
);
```

## identity.permissions
```sql
create table identity.permissions (code text primary key, description text not null);
```

## identity.role_permissions
```sql
create table identity.role_permissions (
 role_code text references identity.roles(code) on delete restrict,
 permission_code text references identity.permissions(code) on delete restrict,
 primary key(role_code,permission_code)
);
```

## identity.global_roles
```sql
create table identity.global_roles (
 user_id uuid references identity.profiles(id), role_code text not null,
 scope text generated always as ('global'::text) stored,
 assigned_by uuid references identity.profiles(id), assigned_at timestamptz not null default now(), expires_at timestamptz,
 primary key(user_id,role_code), foreign key(role_code,scope) references identity.roles(code,scope)
);
```

## identity.user_preferences
```sql
create table identity.user_preferences (
 user_id uuid primary key references identity.profiles(id), theme text not null default 'system' check(theme in ('light','dark','system')),
 notifications jsonb not null default '{}' check(jsonb_typeof(notifications)='object')
);
```

## academic.organizations
```sql
create table academic.organizations (
 id uuid primary key default gen_random_uuid(), singleton boolean not null default true unique check(singleton), name text not null, timezone text not null default 'UTC', default_locale text not null default 'ru'
);
```

## academic.branches
```sql
create table academic.branches (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references academic.organizations(id), code text not null unique, name text not null, address text, timezone text not null default 'UTC', is_active boolean not null default true
);
```

## academic.students
```sql
create table academic.students (
 id uuid primary key default gen_random_uuid(), profile_id uuid unique references identity.profiles(id), student_number text not null unique, first_name text not null, last_name text not null, contact_email text, contact_phone text, status text not null default 'active' check(status in ('active','inactive','archived')), created_at timestamptz not null default now()
);
```

## academic.teachers
```sql
create table academic.teachers (
 id uuid primary key default gen_random_uuid(), profile_id uuid not null unique references identity.profiles(id), employee_number text not null unique, specialization text, status text not null default 'active' check(status in ('active','inactive','archived'))
);
```

## academic.programs
```sql
create table academic.programs (
 id uuid primary key default gen_random_uuid(), code text not null unique, title text not null, description text, status text not null default 'draft' check(status in ('draft','active','archived'))
);
```

## academic.groups
```sql
create table academic.groups (
 id uuid primary key default gen_random_uuid(), program_id uuid not null references academic.programs(id), branch_id uuid references academic.branches(id), code text not null unique, name text not null, start_date date not null, end_date date, capacity integer check(capacity>0), learning_mode text not null check(learning_mode in ('classroom','online','self_paced','blended')), status text not null default 'planned' check(status in ('planned','recruiting','active','completed','cancelled','archived')), check(end_date>=start_date)
);
```

## academic.enrollments
```sql
create table academic.enrollments (
 id uuid primary key default gen_random_uuid(), student_id uuid not null references academic.students(id), group_id uuid not null references academic.groups(id), status text not null default 'pending' check(status in ('pending','active','suspended','completed','withdrawn','cancelled')), enrolled_at timestamptz not null default now(), enrolled_by uuid not null references identity.profiles(id), started_at timestamptz, completed_at timestamptz, withdrawn_at timestamptz, status_reason text, unique(student_id,group_id), unique(id,group_id), check(status<>'completed' or completed_at is not null)
);
```

## content.courses
```sql
create table content.courses (
 id uuid primary key default gen_random_uuid(), code text not null unique, title text not null, description text, created_by uuid not null references identity.profiles(id), archived_at timestamptz
);
```

## academic.program_courses
```sql
create table academic.program_courses (
 program_id uuid references academic.programs(id), course_id uuid references content.courses(id), position integer not null check(position>=0), is_required boolean not null default true, primary key(program_id,course_id), unique(program_id,position)
);
```

## identity.group_roles
```sql
create table identity.group_roles (
 user_id uuid references identity.profiles(id), role_code text not null, scope text generated always as ('group'::text) stored, group_id uuid references academic.groups(id), assigned_by uuid references identity.profiles(id), expires_at timestamptz, primary key(user_id,role_code,group_id), foreign key(role_code,scope) references identity.roles(code,scope)
);
```

## identity.course_roles
```sql
create table identity.course_roles (
 user_id uuid references identity.profiles(id), role_code text not null, scope text generated always as ('course'::text) stored, course_id uuid references content.courses(id), assigned_by uuid references identity.profiles(id), expires_at timestamptz, primary key(user_id,role_code,course_id), foreign key(role_code,scope) references identity.roles(code,scope)
);
```

## content.course_versions
```sql
create table content.course_versions (
 id uuid primary key default gen_random_uuid(), course_id uuid not null references content.courses(id), version_number integer not null check(version_number>0), title text not null, description text, status text not null default 'draft' check(status in ('draft','published')), created_by uuid not null references identity.profiles(id), published_at timestamptz, published_by uuid references identity.profiles(id), unique(course_id,version_number), check((status='published')=(published_at is not null and published_by is not null))
);
```

## content.modules
```sql
create table content.modules (
 id uuid primary key default gen_random_uuid(), course_version_id uuid not null references content.course_versions(id), title text not null, position integer not null check(position>=0), is_required boolean not null default true, unique(course_version_id,position), unique(id,course_version_id)
);
```

## content.lessons
```sql
create table content.lessons (
 id uuid primary key default gen_random_uuid(), code text not null unique, title text not null, created_by uuid not null references identity.profiles(id), archived_at timestamptz
);
```

## content.lesson_versions
```sql
create table content.lesson_versions (
 id uuid primary key default gen_random_uuid(), lesson_id uuid not null references content.lessons(id), version_number integer not null check(version_number>0), title text not null, summary text, status text not null default 'draft' check(status in ('draft','published')), created_by uuid not null references identity.profiles(id), published_at timestamptz, published_by uuid references identity.profiles(id), unique(lesson_id,version_number), check((status='published')=(published_at is not null and published_by is not null))
);
```

## content.module_lessons
```sql
create table content.module_lessons (
 id uuid primary key default gen_random_uuid(), module_id uuid not null, course_version_id uuid not null, lesson_version_id uuid not null references content.lesson_versions(id), position integer not null check(position>=0), is_required boolean not null default true, foreign key(module_id,course_version_id) references content.modules(id,course_version_id), unique(module_id,position), unique(id,course_version_id)
);
```

## content.lesson_blocks
```sql
create table content.lesson_blocks (
 id uuid primary key default gen_random_uuid(), lesson_version_id uuid not null references content.lesson_versions(id), block_type text not null check(block_type in ('rich_text','image','video','audio','document','presentation','link','callout','code','assessment','table','divider')), content jsonb not null check(jsonb_typeof(content)='object'), position integer not null check(position>=0), is_required boolean not null default true, unique(lesson_version_id,position)
);
```

## delivery.course_runs
```sql
create table delivery.course_runs (
 id uuid primary key default gen_random_uuid(), group_id uuid not null references academic.groups(id), course_version_id uuid not null references content.course_versions(id), title text not null, position integer not null check(position>=0), status text not null default 'planned' check(status in ('planned','active','completed','cancelled')), access_mode text not null default 'open' check(access_mode in ('open','sequential','scheduled')), start_at timestamptz, end_at timestamptz, unique(id,group_id), unique(id,course_version_id), unique(group_id,position), check(end_at>=start_at)
);
```

## delivery.enrollment_courses
```sql
create table delivery.enrollment_courses (
 id uuid primary key default gen_random_uuid(), enrollment_id uuid not null, course_run_id uuid not null, group_id uuid not null, status text not null default 'pending' check(status in ('pending','active','suspended','completed','withdrawn')), access_from timestamptz, access_until timestamptz, started_at timestamptz, completed_at timestamptz, foreign key(enrollment_id,group_id) references academic.enrollments(id,group_id), foreign key(course_run_id,group_id) references delivery.course_runs(id,group_id), unique(enrollment_id,course_run_id), unique(id,course_run_id), check(access_until>=access_from), check(status<>'completed' or completed_at is not null)
);
```

## delivery.run_modules
```sql
create table delivery.run_modules (
 id uuid primary key default gen_random_uuid(), course_run_id uuid not null, course_version_id uuid not null, module_id uuid not null, available_from timestamptz, available_until timestamptz, is_visible boolean not null default true, foreign key(course_run_id,course_version_id) references delivery.course_runs(id,course_version_id), foreign key(module_id,course_version_id) references content.modules(id,course_version_id), unique(course_run_id,module_id), check(available_until>=available_from)
);
```
