-- Quick Play derives its client-facing contentType from metadata.scope.
-- The original Flags import predated that contract, so every active flag
-- returned a null contentType and was rejected by the release client.
set statement_timeout = '30s';

update private.quiz_content
set metadata = jsonb_set(metadata, '{scope}', to_jsonb('country-flag'::text), true)
where category_id = 'flags'
  and nullif(metadata->>'scope', '') is null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'private.quiz_content'::regclass
      and conname = 'quiz_content_scope_required'
  ) then
    alter table private.quiz_content
      add constraint quiz_content_scope_required
      check (nullif(metadata->>'scope', '') is not null)
      not valid;
  end if;
end
$$;

alter table private.quiz_content
  validate constraint quiz_content_scope_required;
