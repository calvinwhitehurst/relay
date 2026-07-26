-- Demo session controls: fault injection and reset history.
--
-- 0001 gave demo_sessions a clock offset and a persona, which covers two of the
-- four controls. Faults had nowhere to live, and a fault held in memory does
-- not survive the request it was set in — which makes it useless, since the
-- point of injecting one is to see what the *next* action does.

alter table demo_sessions
  add column if not exists faults text[] not null default '{}',
  add column if not exists last_reset_at timestamptz;

-- The five a sceptic would try. Constrained rather than free text, because an
-- unrecognised fault would silently never fire and look like the system
-- shrugging off an attack it never received.
alter table demo_sessions
  add constraint demo_sessions_known_faults check (
    faults <@ array[
      'gate_block',
      'delivery_bounce',
      'low_asr_confidence',
      'interpreter_unavailable',
      'language_mismatch'
    ]::text[]
  );

comment on column demo_sessions.faults is
  'Active fault injections. Every one is labelled on screen — an injected failure must never be mistaken for real behaviour.';

comment on column demo_sessions.last_reset_at is
  'When the session was last reset. Kept so the reset is visible; a reset nobody can see happened is indistinguishable from one that failed.';
