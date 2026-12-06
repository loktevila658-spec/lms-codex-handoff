-- Run as migration owner on disposable local Supabase, not production.
begin;
do $$ begin
 if exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('identity','academic','content','delivery') and c.relkind='r' and not c.relrowsecurity) then raise exception 'RLS missing'; end if;
 if has_table_privilege('authenticated','academic.enrollments','SELECT') then raise exception 'Direct access leaked'; end if;
 if has_function_privilege('anon','api.enroll_student(uuid,uuid)','EXECUTE') then raise exception 'Anonymous mutation leaked'; end if;
 if not has_function_privilege('authenticated','api.enroll_student(uuid,uuid)','EXECUTE') then raise exception 'API grant missing'; end if;
 if has_function_privilege('authenticated','private.global_permission(text)','EXECUTE') then raise exception 'Private helper leaked'; end if;
end $$;
set local role authenticated;
do $$ begin
 if exists(select 1 from api.my_profile()) then raise exception 'Unauthenticated profile leak'; end if;
 begin perform api.enroll_student(gen_random_uuid(),gen_random_uuid()); raise exception 'Unexpected authorization'; exception when insufficient_privilege then null; end;
end $$;
rollback;
