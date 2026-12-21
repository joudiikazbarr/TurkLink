-- TurkLink production: READ-ONLY inspection for preview-only chat attachments (JN-81).
-- One SELECT statement only: it cannot change data, schema, buckets or files.
-- Run in the Supabase dashboard: SQL Editor, then copy the single JSON result.
-- The result contains only schema metadata, settings and a file count: no secrets, no user data.

SELECT jsonb_pretty(jsonb_build_object(
  -- Q1. Preview table already exists? (expected: null)
  'q1_preview_table', to_regclass('public.conversation_attachment_previews')::text,

  -- Q2. Similar names / clash with planned index name (expected: [])
  'q2_similar_names', (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'schema', n.nspname, 'name', c.relname, 'kind', c.relkind)), '[]')
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE c.relname ILIKE '%attachment%'
        AND n.nspname NOT IN ('pg_catalog', 'information_schema')),

  -- Q3. Exact key types (expected: bigint)
  'q3_key_types', (SELECT jsonb_agg(jsonb_build_object(
        'table', table_name, 'column', column_name, 'data_type', data_type,
        'nullable', is_nullable, 'identity', is_identity,
        'identity_generation', identity_generation, 'default', column_default))
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND ((table_name = 'conversations' AND column_name = 'id')
          OR (table_name = 'companies' AND column_name = 'id'))),

  -- Q4. PRIMARY KEY / UNIQUE constraints on the referenced tables
  'q4_key_constraints', (SELECT jsonb_agg(jsonb_build_object(
        'table', rel.relname, 'name', con.conname, 'type', con.contype,
        'definition', pg_get_constraintdef(con.oid)))
      FROM pg_constraint con JOIN pg_class rel ON rel.oid = con.conrelid
      JOIN pg_namespace n ON n.oid = rel.relnamespace
      WHERE n.nspname = 'public' AND rel.relname IN ('conversations', 'companies')
        AND con.contype IN ('p', 'u')),

  -- Q5. RLS flags and owners of related tables
  'q5_rls', (SELECT jsonb_agg(jsonb_build_object(
        'table', c.relname, 'rls_enabled', c.relrowsecurity,
        'rls_forced', c.relforcerowsecurity, 'owner', pg_get_userbyid(c.relowner))
        ORDER BY c.relname)
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'r'
        AND c.relname IN ('conversations', 'messages', 'message_attachments',
                          'companies', 'profiles', 'products')),

  -- Q6. RLS policies on related tables
  'q6_policies', (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'table', tablename, 'policy', policyname, 'permissive', permissive,
        'roles', roles, 'cmd', cmd, 'using', qual, 'with_check', with_check)
        ORDER BY tablename, policyname), '[]')
      FROM pg_policies
      WHERE schemaname = 'public'
        AND tablename IN ('conversations', 'messages', 'message_attachments',
                          'companies', 'profiles', 'products')),

  -- Q7. anon/authenticated table privileges (Supabase grants these by default)
  'q7_client_grants', (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'table', table_name, 'grantee', grantee, 'privilege', privilege_type)
        ORDER BY table_name, grantee, privilege_type), '[]')
      FROM information_schema.role_table_grants
      WHERE table_schema = 'public' AND grantee IN ('anon', 'authenticated')
        AND table_name IN ('conversations', 'messages', 'message_attachments', 'companies')),

  -- Q8. Does the backend role ("postgres", via the pooler) bypass RLS?
  'q8_roles', (SELECT jsonb_agg(jsonb_build_object(
        'role', r.rolname, 'bypassrls', r.rolbypassrls, 'superuser', r.rolsuper))
      FROM pg_roles r WHERE r.rolname IN ('postgres', current_user)),
  'q8_sql_editor_role', current_user,

  -- Q9. Storage buckets: settings only
  'q9_buckets', (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'id', id, 'name', name, 'public', public,
        'file_size_limit', file_size_limit, 'allowed_mime_types', allowed_mime_types,
        'created_at', created_at) ORDER BY name), '[]')
      FROM storage.buckets),

  -- Q10. Files already in "chat-attachments" (count only; expected 0)
  'q10_chat_attachment_objects', (SELECT count(*) FROM storage.objects
      WHERE bucket_id = 'chat-attachments'),

  -- Q11. Storage RLS and every storage policy (must not expose the new bucket)
  'q11_storage_rls', (SELECT jsonb_agg(jsonb_build_object(
        'table', c.relname, 'rls_enabled', c.relrowsecurity))
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'storage' AND c.relname IN ('objects', 'buckets')),
  'q11_storage_policies', (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'table', tablename, 'policy', policyname, 'roles', roles, 'cmd', cmd,
        'using', qual, 'with_check', with_check) ORDER BY tablename, policyname), '[]')
      FROM pg_policies WHERE schemaname = 'storage')
)) AS turklink_attachment_inspection;
