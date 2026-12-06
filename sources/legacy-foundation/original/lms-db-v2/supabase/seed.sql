-- Optional local development seed. No real personal information.
insert into academic.organizations(name,timezone,default_locale) values('Demo Training Center','UTC','ru') on conflict(singleton) do nothing;
insert into academic.programs(code,title,status) values('DEMO','Demo program','active') on conflict(code) do nothing;
-- Create test identities through Supabase Auth Admin API, then add profiles using trusted provisioning.
