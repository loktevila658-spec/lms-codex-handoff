begin;
create schema identity;
create schema academic;
create schema content;
create schema delivery;
create schema private;
create schema api;
revoke all on schema identity, academic, content, delivery, private, api from public, anon, authenticated;
-- Only api is intended for PostgREST exposure. Internal schemas stay unexposed.
grant usage on schema api to authenticated;
create function private.touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
revoke all on function private.touch() from public, anon, authenticated;
commit;
