-- CANDIDATE for F09. Per-current-owner default ACL; not a universal role fix.
-- No current function grant is changed; new legitimate API functions require explicit grants.
begin;
do $$begin
 if current_user in ('postgres','supabase_admin') or exists(select 1 from pg_roles where rolname=current_user and (rolsuper or rolbypassrls)) then
  raise exception 'Candidate requires a dedicated non-superuser migration owner; review global default ACL impact first';
 end if;
end$$;
alter default privileges in schema api revoke execute on functions from public;
alter default privileges in schema private revoke execute on functions from public;
-- PostgreSQL global default PUBLIC EXECUTE cannot be subtracted only per schema.
alter default privileges revoke execute on functions from public;
commit;
