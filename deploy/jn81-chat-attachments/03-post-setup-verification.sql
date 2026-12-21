-- TurkLink production: READ-ONLY verification after creating the preview table and bucket
-- (PROD-02 and PROD-07). One SELECT statement: it cannot change anything.
-- Run in the Supabase SQL Editor and copy the single JSON result. It contains no secrets or user data.

SELECT jsonb_pretty(jsonb_build_object(
  -- PROD-02: table exists, with the expected columns, keys, RLS and no public grants
  'table', to_regclass('public.conversation_attachment_previews')::text,
  'columns', (SELECT jsonb_agg(jsonb_build_object('column', column_name, 'type', data_type,
        'nullable', is_nullable, 'identity', is_identity, 'default', column_default) ORDER BY ordinal_position)
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'conversation_attachment_previews'),
  'constraints', (SELECT jsonb_agg(jsonb_build_object('name', conname, 'type', contype,
        'definition', pg_get_constraintdef(oid)) ORDER BY conname)
      FROM pg_constraint WHERE conrelid = to_regclass('public.conversation_attachment_previews')),
  'indexes', (SELECT jsonb_agg(indexname ORDER BY indexname) FROM pg_indexes
      WHERE schemaname = 'public' AND tablename = 'conversation_attachment_previews'),
  'rls', (SELECT jsonb_build_object('enabled', relrowsecurity, 'forced', relforcerowsecurity,
        'owner', pg_get_userbyid(relowner))
      FROM pg_class WHERE oid = to_regclass('public.conversation_attachment_previews')),
  'policies', (SELECT coalesce(jsonb_agg(policyname), '[]') FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'conversation_attachment_previews'),
  'client_grants', (SELECT coalesce(jsonb_agg(jsonb_build_object('grantee', grantee, 'privilege', privilege_type)), '[]')
      FROM information_schema.role_table_grants
      WHERE table_schema = 'public' AND table_name = 'conversation_attachment_previews'
        AND grantee IN ('anon', 'authenticated', 'PUBLIC')),
  -- Count only, and only if the table exists (so the query still runs before setup).
  'row_count', CASE WHEN to_regclass('public.conversation_attachment_previews') IS NOT NULL
      THEN (xpath('/row/n/text()', query_to_xml(
        'SELECT count(*) AS n FROM public.conversation_attachment_previews', false, true, '')))[1]::text::bigint
      END,

  -- PROD-07: the bucket exists, is private and has the agreed limits
  'bucket', (SELECT jsonb_build_object('id', id, 'public', public, 'file_size_limit', file_size_limit,
        'allowed_mime_types', allowed_mime_types)
      FROM storage.buckets WHERE id = 'chat-attachments'),
  'bucket_object_count', (SELECT count(*) FROM storage.objects WHERE bucket_id = 'chat-attachments'),
  -- Any storage policy that does not name a bucket could also apply to chat-attachments
  'storage_policies', (SELECT coalesce(jsonb_agg(jsonb_build_object('policy', policyname, 'roles', roles,
        'cmd', cmd, 'using', qual, 'with_check', with_check) ORDER BY policyname), '[]')
      FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects')
)) AS turklink_post_setup_verification;
