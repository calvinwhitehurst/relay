-- Close two gaps found by inspecting the live database rather than the file.
--
-- 0001 revoked UPDATE and DELETE on the append-only tables and stopped there.
-- Postgres grants TRUNCATE separately, and it survived — so the application
-- role could not amend the audit trail one row at a time but could remove all
-- of it in a single statement. An append-only log with a live TRUNCATE grant is
-- append-only by courtesy.

revoke truncate on audit_log from anon, authenticated;
revoke truncate on needs_record_versions from anon, authenticated;

-- Belt and braces: re-revoke the pair 0001 already handled, so this migration
-- is sufficient on its own if it is ever replayed against a fresh database.
revoke update, delete on audit_log from anon, authenticated;
revoke update, delete on needs_record_versions from anon, authenticated;

-- The migration ledger is infrastructure, not session-scoped data, so it has no
-- demo_session_id and 0001's loop skipped it. Left as it was, any anon caller
-- could read the schema history. RLS on with no policy denies everyone except
-- the service role, which is what applies migrations in the first place.
alter table schema_migrations enable row level security;
alter table schema_migrations force row level security;

revoke all on schema_migrations from anon, authenticated;

comment on table schema_migrations is
  'Migration ledger. No policy exists deliberately: RLS on with no policy denies all non-service-role access.';
