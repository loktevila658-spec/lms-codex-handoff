-- Prepared metadata-only recovery check. NOT_RUN due Dashboard access denial.
-- Restore ordinary owner access and verify exact test project before execution.
-- Does not replay any CREATE or change a role/grant/setting.
begin read only;
set local statement_timeout = '10s';
set local lock_timeout = '2s';
select current_user as executor_role,
       current_setting('server_version') as server_version,
       current_setting('transaction_read_only') as transaction_read_only;
select n.nspname as schema_name,pg_get_userbyid(n.nspowner) as owner_role,
       n.nspacl::text as schema_acl
from pg_namespace n
where n.nspname in ('identity','academic','content','delivery','private','api')
order by n.nspname;
select n.nspname as schema_name,c.relname as table_name,
       pg_get_userbyid(c.relowner) as owner_role,c.relrowsecurity,c.relforcerowsecurity,
       c.relacl::text as relation_acl
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname in ('identity','academic','content','delivery') and c.relkind in ('r','p')
order by n.nspname,c.relname;
select n.nspname as schema_name,p.proname as function_name,
       pg_get_function_identity_arguments(p.oid) as identity_arguments,
       pg_get_userbyid(p.proowner) as owner_role,p.proacl::text as function_acl
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname in ('private','api') order by n.nspname,p.proname;
select n.nspname as schema_name,c.relname as table_name,t.tgname
from pg_trigger t join pg_class c on c.oid=t.tgrelid
join pg_namespace n on n.oid=c.relnamespace
where not t.tgisinternal and n.nspname in ('identity','academic','content','delivery')
order by n.nspname,c.relname,t.tgname;
rollback;
