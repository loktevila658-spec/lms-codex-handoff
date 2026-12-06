-- CANDIDATE for F05. Not promoted to supabase/migrations.
-- Tightens future publication only; existing published data is not rewritten.
-- Must be applied by the same controlled owner as the original guard function.
begin;
create or replace function private.guard_version() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='INSERT' then if new.status<>'draft' then raise exception 'Create draft first'; end if; return new; end if;
 if old.status='published' then raise exception 'Published version is immutable'; end if;
 if tg_op='DELETE' then return old; end if;
 if new.id<>old.id then raise exception 'Version identity is immutable'; end if;
 if new.status='published' then
  if tg_table_name='course_versions' then
   if not exists(select 1 from content.modules m where m.course_version_id=old.id) then raise exception 'Course has no modules'; end if;
   if exists(select 1 from content.modules m where m.course_version_id=old.id and not exists(select 1 from content.module_lessons ml where ml.module_id=m.id and ml.course_version_id=m.course_version_id)) then raise exception 'Course contains empty module'; end if;
   if exists(select 1 from content.module_lessons ml join content.lesson_versions lv on lv.id=ml.lesson_version_id where ml.course_version_id=old.id and lv.status<>'published') then raise exception 'Publish lessons first'; end if;
  elsif tg_table_name='lesson_versions' then
   if not exists(select 1 from content.lesson_blocks b where b.lesson_version_id=old.id) then raise exception 'Lesson has no blocks'; end if;
  end if;
 end if;
 return new;
end $$;
revoke all on function private.guard_version() from public,anon,authenticated;
commit;
