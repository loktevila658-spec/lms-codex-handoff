-- PROPOSED / NOT_RUN; only as part of a separately approved baseline install task.
-- Reads one existing event-hook definition and effective migration prerequisites.
-- No credentials, account rows, schema changes or grants.
begin read only;
set local statement_timeout = '10s';
set local lock_timeout = '2s';
select current_user as executor_role,
       current_setting('transaction_read_only') as transaction_read_only,
       pg_get_functiondef('public.rls_auto_enable()'::regprocedure) as helper_definition,
       has_database_privilege(current_user,current_database(),'CREATE') as can_create_schema,
       has_schema_privilege(current_user,'auth','USAGE') as auth_usage,
       has_table_privilege(current_user,'auth.users','REFERENCES') as auth_users_references,
       has_function_privilege(current_user,'auth.uid()','EXECUTE') as auth_uid_execute;
rollback;
