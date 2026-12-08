-- PREPARED ONLY / NOT_RUN. Requires separate owner approval for read-only SQL.
-- Run only in the verified test-project Dashboard SQL Editor. Never as public/client RPC.
-- No credentials, Auth user rows, function bodies or learner records are selected.
begin read only;
set local statement_timeout = '10s';
set local lock_timeout = '2s';

-- Distinguish Dashboard service-version label from actual runtime and executor.
select current_user as executor_role, session_user as session_role,
       current_setting('server_version') as server_version,
       current_setting('transaction_read_only') as transaction_read_only;

-- Metadata-only inventory: system schemas are preserved; no DDL or row access.
select n.nspname as schema_name, pg_get_userbyid(n.nspowner) as owner_role,
       n.nspacl::text as schema_acl
from pg_namespace n
where n.nspname not like 'pg_%' and n.nspname <> 'information_schema'
order by n.nspname;

select n.nspname as schema_name, c.relname as relation_name, c.relkind,
       pg_get_userbyid(c.relowner) as owner_role, c.relrowsecurity,
       c.relforcerowsecurity, c.relacl::text as relation_acl
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname in ('identity','academic','content','delivery','private','api','public')
  and c.relkind in ('r','p','v','m','f','S')
order by n.nspname,c.relname;

select n.nspname as schema_name,p.proname as function_name,
       pg_get_function_identity_arguments(p.oid) as identity_arguments,
       pg_get_userbyid(p.proowner) as owner_role,p.prosecdef,p.proconfig,
       p.proacl::text as function_acl
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname in ('identity','academic','content','delivery','private','api','public')
order by n.nspname,p.proname,p.oid;

select rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,rolbypassrls
from pg_roles
where rolname in ('postgres','anon','authenticated','authenticator','service_role','supabase_admin')
order by rolname;

select pg_get_userbyid(d.defaclrole) as creator_role,
       coalesce(n.nspname,'<all schemas>') as schema_name,
       d.defaclobjtype,d.defaclacl::text as default_acl
from pg_default_acl d left join pg_namespace n on n.oid=d.defaclnamespace
order by creator_role,schema_name,d.defaclobjtype;

select e.evtname,e.evtevent,e.evtenabled,e.evttags,
       pg_get_userbyid(e.evtowner) as owner_role,
       n.nspname as function_schema,p.proname as function_name
from pg_event_trigger e join pg_proc p on p.oid=e.evtfoid
join pg_namespace n on n.oid=p.pronamespace
order by e.evtname;

select e.extname,e.extversion,n.nspname as extension_schema
from pg_extension e join pg_namespace n on n.oid=e.extnamespace
order by e.extname;
rollback;
