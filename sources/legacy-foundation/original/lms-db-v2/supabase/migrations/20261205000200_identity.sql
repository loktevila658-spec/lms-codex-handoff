begin;
create table identity.profiles (
 id uuid primary key references auth.users(id) on delete restrict,
 first_name text not null, last_name text not null,
 locale text not null default 'ru', timezone text not null default 'UTC',
 status text not null default 'invited' check(status in ('invited','active','suspended','archived')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table identity.roles (
 code text primary key, name text not null, scope text not null check(scope in ('global','group','course')),
 unique(code,scope)
);
create table identity.permissions (code text primary key, description text not null);
create table identity.role_permissions (
 role_code text references identity.roles(code) on delete restrict,
 permission_code text references identity.permissions(code) on delete restrict,
 primary key(role_code,permission_code)
);
create table identity.global_roles (
 user_id uuid references identity.profiles(id), role_code text not null,
 scope text generated always as ('global'::text) stored,
 assigned_by uuid references identity.profiles(id), assigned_at timestamptz not null default now(), expires_at timestamptz,
 primary key(user_id,role_code), foreign key(role_code,scope) references identity.roles(code,scope)
);
create table identity.user_preferences (
 user_id uuid primary key references identity.profiles(id), theme text not null default 'system' check(theme in ('light','dark','system')),
 notifications jsonb not null default '{}' check(jsonb_typeof(notifications)='object')
);
create trigger profiles_touch before update on identity.profiles for each row execute function private.touch();
insert into identity.roles(code,name,scope) values
 ('super_admin','System administrator','global'),('admin','Administrator','global'),('director','Director','global'),
 ('teacher','Teacher','group'),('methodologist','Methodologist','course');
insert into identity.permissions values ('academic.read','Read academic records'),('academic.manage','Manage academic records'),('content.read','Read content'),('content.manage','Manage drafts'),('content.publish','Publish versions'),('delivery.read','Read course runs'),('delivery.manage','Manage course runs'),('identity.manage','Manage identities');
insert into identity.role_permissions select 'super_admin',code from identity.permissions;
insert into identity.role_permissions select 'admin',code from identity.permissions where code <> 'identity.manage';
insert into identity.role_permissions values ('director','academic.read'),('director','delivery.read'),('teacher','academic.read'),('teacher','delivery.read'),('teacher','content.read'),('methodologist','content.read'),('methodologist','content.manage'),('methodologist','content.publish');
-- Student access is derived from enrollment ownership, not a global role.
commit;
