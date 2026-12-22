"""Individual importers (Option A), read markers for unread counts, and the
chat attachment previews table (JN-81).

The product tables are managed=False: they live in Supabase and Django never
creates them. This migration changes them with hand-written SQL instead. It
only runs where those tables exist (production, or a local copy of it); on a
database without them (the test database, CI) it changes nothing, and the
tests build the tables from the models.

Render runs "migrate" in its build, before the new code is live. Every change
is additive or relaxes a NOT NULL constraint, so the code that is still
serving during the build keeps working. The migration is one transaction: if
any statement fails, nothing is kept and the build stops, so the old version
stays live.

What it does, and only this:

1. rfqs: new buyer_user_id (the importer user); buyer_company_id optional.
2. conversations: new importer_user_id; importer_company_id optional; new
   importer_last_read_message_id and exporter_last_read_message_id.
3. messages: new sender_user_id; sender_company_id optional.
4. The new user columns are filled from company -> profile -> user for
   existing rows. Nothing is deleted or overwritten.
5. Read markers start at each conversation's newest message, so messages sent
   before this change are not counted as unread (PO default Q-3).
6. conversation_attachment_previews: created if missing (owned by the
   uploader user, RLS on, no public API grants); if it already exists, the
   new uploader_user_id is added and filled.
7. The private Supabase Storage bucket "chat-attachments" (5 MB, PDF, JPEG,
   PNG) is created if missing. If storage.objects has a policy that does not
   filter on bucket_id, the bucket is not created (it could make the files
   readable), and a warning is logged instead.

Rollback: there is no automatic reverse. See
deploy/individual-importers/README.md for the manual rollback SQL, which
needs separate approval.
"""
import django.contrib.postgres.fields
import django.db.models.functions.datetime
from django.db import migrations, models

FORWARD_SQL = r"""
SET LOCAL lock_timeout = '15s';
SET LOCAL statement_timeout = '120s';

DO $turklink$
DECLARE
    found_tables integer;
BEGIN
    SELECT count(*) INTO found_tables
    FROM unnest(ARRAY['public.profiles', 'public.companies', 'public.rfqs',
                      'public.conversations', 'public.messages']) AS t(name)
    WHERE to_regclass(t.name) IS NOT NULL;

    IF found_tables = 0 THEN
        RAISE NOTICE 'TurkLink: the Supabase tables are not here; nothing to change.';
        RETURN;
    END IF;

    IF found_tables < 5 THEN
        RAISE EXCEPTION 'TurkLink: only % of the 5 expected tables exist; nothing was changed.', found_tables;
    END IF;

    -- 1. Price requests belong to the importer user.
    ALTER TABLE public.rfqs
        ADD COLUMN IF NOT EXISTS buyer_user_id bigint
        REFERENCES public.accounts_user (id);
    ALTER TABLE public.rfqs ALTER COLUMN buyer_company_id DROP NOT NULL;
    CREATE INDEX IF NOT EXISTS rfqs_buyer_user_id_idx
        ON public.rfqs (buyer_user_id);

    -- 2. Conversations: importer user and read markers.
    ALTER TABLE public.conversations
        ADD COLUMN IF NOT EXISTS importer_user_id bigint
        REFERENCES public.accounts_user (id);
    ALTER TABLE public.conversations
        ADD COLUMN IF NOT EXISTS importer_last_read_message_id bigint;
    ALTER TABLE public.conversations
        ADD COLUMN IF NOT EXISTS exporter_last_read_message_id bigint;
    ALTER TABLE public.conversations
        ALTER COLUMN importer_company_id DROP NOT NULL;
    CREATE INDEX IF NOT EXISTS conversations_importer_user_exporter_idx
        ON public.conversations (importer_user_id, exporter_company_id);
    CREATE INDEX IF NOT EXISTS conversations_exporter_company_idx
        ON public.conversations (exporter_company_id);

    -- 3. Messages: sender user.
    ALTER TABLE public.messages
        ADD COLUMN IF NOT EXISTS sender_user_id bigint
        REFERENCES public.accounts_user (id);
    ALTER TABLE public.messages ALTER COLUMN sender_company_id DROP NOT NULL;
    CREATE INDEX IF NOT EXISTS messages_conversation_id_id_idx
        ON public.messages (conversation_id, id);

    -- 4. Fill the user columns of existing rows (company -> profile -> user).
    UPDATE public.rfqs AS r
    SET buyer_user_id = p.user_id
    FROM public.companies AS c
    JOIN public.profiles AS p ON p.id = c.profile_id
    WHERE r.buyer_user_id IS NULL AND c.id = r.buyer_company_id;

    UPDATE public.conversations AS v
    SET importer_user_id = p.user_id
    FROM public.companies AS c
    JOIN public.profiles AS p ON p.id = c.profile_id
    WHERE v.importer_user_id IS NULL AND c.id = v.importer_company_id;

    UPDATE public.messages AS m
    SET sender_user_id = p.user_id
    FROM public.companies AS c
    JOIN public.profiles AS p ON p.id = c.profile_id
    WHERE m.sender_user_id IS NULL AND c.id = m.sender_company_id;

    -- 5. History counts as read: markers start at the newest message.
    UPDATE public.conversations AS v
    SET importer_last_read_message_id = latest.id,
        exporter_last_read_message_id = latest.id
    FROM (
        SELECT conversation_id, max(id) AS id
        FROM public.messages
        GROUP BY conversation_id
    ) AS latest
    WHERE latest.conversation_id = v.id
      AND v.importer_last_read_message_id IS NULL
      AND v.exporter_last_read_message_id IS NULL;

    -- 6. Attachment previews (JN-81), owned by the uploader user.
    IF to_regclass('public.conversation_attachment_previews') IS NULL THEN
        CREATE TABLE public.conversation_attachment_previews (
            id                  bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
            conversation_id     bigint NOT NULL
                                REFERENCES public.conversations (id) ON DELETE CASCADE,
            uploader_user_id    bigint NOT NULL
                                REFERENCES public.accounts_user (id) ON DELETE CASCADE,
            uploader_company_id bigint
                                REFERENCES public.companies (id) ON DELETE CASCADE,
            file_name           varchar(255) NOT NULL,
            storage_path        text NOT NULL UNIQUE,
            file_type           varchar(100) NOT NULL
                                CHECK (file_type IN ('application/pdf', 'image/jpeg', 'image/png')),
            file_size           integer NOT NULL
                                CHECK (file_size > 0 AND file_size <= 5242880),
            created_at          timestamptz NOT NULL DEFAULT now()
        );

        -- Reached only through the backend (the table owner). RLS with no
        -- policies blocks the public Data API.
        ALTER TABLE public.conversation_attachment_previews
            ENABLE ROW LEVEL SECURITY;

        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
            REVOKE ALL ON TABLE public.conversation_attachment_previews FROM anon;
        END IF;

        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
            REVOKE ALL ON TABLE public.conversation_attachment_previews FROM authenticated;
        END IF;
    ELSE
        ALTER TABLE public.conversation_attachment_previews
            ADD COLUMN IF NOT EXISTS uploader_user_id bigint
            REFERENCES public.accounts_user (id) ON DELETE CASCADE;
        ALTER TABLE public.conversation_attachment_previews
            ALTER COLUMN uploader_company_id DROP NOT NULL;

        UPDATE public.conversation_attachment_previews AS a
        SET uploader_user_id = p.user_id
        FROM public.companies AS c
        JOIN public.profiles AS p ON p.id = c.profile_id
        WHERE a.uploader_user_id IS NULL AND c.id = a.uploader_company_id;
    END IF;

    CREATE INDEX IF NOT EXISTS conversation_attachment_previews_conversation_user_idx
        ON public.conversation_attachment_previews (conversation_id, uploader_user_id);
END
$turklink$;

DO $turklink_storage$
DECLARE
    open_policies integer;
BEGIN
    -- Supabase only: elsewhere there is no storage schema.
    IF to_regclass('storage.buckets') IS NULL THEN
        RETURN;
    END IF;

    IF EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'chat-attachments') THEN
        IF EXISTS (SELECT 1 FROM storage.buckets
                   WHERE id = 'chat-attachments' AND public) THEN
            RAISE WARNING 'TurkLink: the chat-attachments bucket is PUBLIC; it must be private. It was not changed.';
        END IF;
        RETURN;
    END IF;

    SELECT count(*) INTO open_policies
    FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND coalesce(qual, '') NOT LIKE '%bucket_id%'
      AND coalesce(with_check, '') NOT LIKE '%bucket_id%';

    IF open_policies > 0 THEN
        RAISE WARNING 'TurkLink: % storage.objects policies do not filter on bucket_id; the chat-attachments bucket was not created.', open_policies;
        RETURN;
    END IF;

    BEGIN
        INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
        VALUES ('chat-attachments', 'chat-attachments', false, 5242880,
                ARRAY['application/pdf', 'image/jpeg', 'image/png']);
    EXCEPTION WHEN others THEN
        RAISE WARNING 'TurkLink: the chat-attachments bucket was not created: %', SQLERRM;
    END;
END
$turklink_storage$;
"""


class Migration(migrations.Migration):

    dependencies = [
        ("accounts", "0001_initial"),
    ]

    initial = True

    operations = [
        # Django's record of the product models. They are managed=False, so
        # these operations create no tables; only the SQL below changes the
        # database.
        migrations.CreateModel(
            name='Category',
            fields=[
                ('id', models.BigAutoField(primary_key=True, serialize=False)),
                ('name', models.CharField(max_length=100, unique=True)),
                ('description', models.TextField(blank=True, null=True)),
                ('created_at', models.DateTimeField(db_default=django.db.models.functions.datetime.Now())),
            ],
            options={
                'db_table': 'categories',
                'managed': False,
            },
        ),
        migrations.CreateModel(
            name='Company',
            fields=[
                ('id', models.BigAutoField(primary_key=True, serialize=False)),
                ('company_name', models.CharField(max_length=150)),
                ('country', models.CharField(blank=True, max_length=100, null=True)),
                ('address', models.TextField(blank=True, null=True)),
                ('verification_status', models.CharField(blank=True, max_length=20, null=True)),
                ('logo_path', models.TextField(blank=True, null=True)),
                ('description', models.TextField(blank=True, null=True)),
                ('business_type', models.CharField(blank=True, max_length=100, null=True)),
                ('industry', models.CharField(blank=True, max_length=100, null=True)),
                ('year_established', models.IntegerField(blank=True, null=True)),
                ('website', models.CharField(blank=True, max_length=255, null=True)),
                ('tax_id', models.CharField(blank=True, max_length=100, null=True)),
                ('export_countries', django.contrib.postgres.fields.ArrayField(base_field=models.TextField(), blank=True, null=True)),
                ('created_at', models.DateTimeField(db_default=django.db.models.functions.datetime.Now())),
            ],
            options={
                'db_table': 'companies',
                'managed': False,
            },
        ),
        migrations.CreateModel(
            name='Conversation',
            fields=[
                ('id', models.BigAutoField(primary_key=True, serialize=False)),
                ('importer_last_read_message_id', models.BigIntegerField(blank=True, null=True)),
                ('exporter_last_read_message_id', models.BigIntegerField(blank=True, null=True)),
                ('created_at', models.DateTimeField(db_default=django.db.models.functions.datetime.Now())),
                ('updated_at', models.DateTimeField(db_default=django.db.models.functions.datetime.Now())),
            ],
            options={
                'db_table': 'conversations',
                'managed': False,
            },
        ),
        migrations.CreateModel(
            name='ConversationAttachmentPreview',
            fields=[
                ('id', models.BigAutoField(primary_key=True, serialize=False)),
                ('file_name', models.CharField(max_length=255)),
                ('storage_path', models.TextField(unique=True)),
                ('file_type', models.CharField(max_length=100)),
                ('file_size', models.IntegerField()),
                ('created_at', models.DateTimeField(db_default=django.db.models.functions.datetime.Now())),
            ],
            options={
                'db_table': 'conversation_attachment_previews',
                'managed': False,
            },
        ),
        migrations.CreateModel(
            name='Message',
            fields=[
                ('id', models.BigAutoField(primary_key=True, serialize=False)),
                ('message_text', models.TextField(blank=True, null=True)),
                ('created_at', models.DateTimeField(db_default=django.db.models.functions.datetime.Now())),
            ],
            options={
                'db_table': 'messages',
                'managed': False,
            },
        ),
        migrations.CreateModel(
            name='Product',
            fields=[
                ('id', models.BigAutoField(primary_key=True, serialize=False)),
                ('name', models.CharField(max_length=150)),
                ('description', models.TextField()),
                ('price', models.DecimalField(decimal_places=2, max_digits=12)),
                ('currency', models.CharField(max_length=10)),
                ('available_quantity', models.DecimalField(decimal_places=0, max_digits=20)),
                ('measurement_unit', models.TextField()),
                ('is_available', models.BooleanField()),
                ('image_path', models.TextField(blank=True, null=True)),
                ('created_at', models.DateTimeField(db_default=django.db.models.functions.datetime.Now())),
                ('updated_at', models.DateTimeField(db_default=django.db.models.functions.datetime.Now())),
            ],
            options={
                'db_table': 'products',
                'managed': False,
            },
        ),
        migrations.CreateModel(
            name='Profile',
            fields=[
                ('id', models.BigAutoField(primary_key=True, serialize=False)),
                ('full_name', models.CharField(blank=True, max_length=100, null=True)),
                ('role', models.CharField(max_length=20)),
                ('phone_number', models.CharField(blank=True, max_length=30, null=True)),
                ('preferred_language', models.CharField(blank=True, max_length=10, null=True)),
                ('created_at', models.DateTimeField(db_default=django.db.models.functions.datetime.Now())),
                ('updated_at', models.DateTimeField(db_default=django.db.models.functions.datetime.Now())),
            ],
            options={
                'db_table': 'profiles',
                'managed': False,
            },
        ),
        migrations.CreateModel(
            name='RFQ',
            fields=[
                ('id', models.BigAutoField(primary_key=True, serialize=False)),
                ('description', models.TextField(blank=True, null=True)),
                ('status', models.CharField(max_length=20)),
                ('quantity', models.IntegerField()),
                ('target_price', models.DecimalField(blank=True, decimal_places=2, max_digits=12, null=True)),
                ('created_at', models.DateTimeField(db_default=django.db.models.functions.datetime.Now())),
                ('updated_at', models.DateTimeField(db_default=django.db.models.functions.datetime.Now())),
            ],
            options={
                'db_table': 'rfqs',
                'managed': False,
            },
        ),
        migrations.RunSQL(FORWARD_SQL, reverse_sql=migrations.RunSQL.noop),
    ]
