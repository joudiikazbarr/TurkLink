# Individual importers, conversation list and unread counts: deployment

**Status: NOT RUN in production.** The schema change runs only when this
branch is merged into `main` and Render deploys it, which needs the
Scrum Master's explicit approval.

## What changes in the database

`products/migrations/0001_individual_importers_and_unread_counts.py`
changes the Supabase tables, with SQL, in one transaction. Render runs it
in the build step (`python manage.py migrate --noinput`), before the new
code goes live.

| Table | Change |
|---|---|
| `rfqs` | new `buyer_user_id` (FK `accounts_user`, index); `buyer_company_id` becomes optional |
| `conversations` | new `importer_user_id` (FK `accounts_user`), `importer_last_read_message_id`, `exporter_last_read_message_id`; `importer_company_id` becomes optional; indexes `(importer_user_id, exporter_company_id)` and `(exporter_company_id)` |
| `messages` | new `sender_user_id` (FK `accounts_user`); `sender_company_id` becomes optional; index `(conversation_id, id)` |
| `conversation_attachment_previews` | created if missing (RLS on, no `anon`/`authenticated` grants); if it exists, new `uploader_user_id`, filled from the company |
| `storage.buckets` | private bucket `chat-attachments` (5 MB; PDF, JPEG, PNG) created if missing, unless a `storage.objects` policy does not filter on `bucket_id` (then only a warning) |

Data: the new user columns are filled from company, profile and user, for
existing rows only. Read markers start at each conversation's newest
message, so older messages are not counted as unread. Nothing is deleted,
and no existing value is overwritten.

Safety:

- `lock_timeout` 15 s and `statement_timeout` 120 s: the build fails
  rather than waiting on locks, and the old version stays live.
- If only some of the five tables exist, it stops and changes nothing.
- Every change is additive or drops a NOT NULL constraint. The code that
  is live during the build (main before the merge) keeps working on the
  changed schema; this was rehearsed (below).
- Running it again changes nothing (`IF NOT EXISTS`, backfill only where
  the new column is empty).

## Local rehearsal (done; never on production)

On a local PostgreSQL 16 copy of the schema in
`database/erd/turklink_erd.dbml` before this change, with NOT NULL
company columns, the conversation CHECK, RLS, `anon` and `authenticated`
roles, a stand-in `storage` schema and company-based legacy data:

1. An empty database (as in CI): the migration changes nothing.
2. The production-like database: columns, nullability, indexes, backfill,
   markers, the previews table and the private bucket are as above.
3. A second run: the data is unchanged.
4. A JN-81 previews table that already holds a row: `uploader_user_id`
   is added and filled.
5. A `storage.objects` policy without `bucket_id`: no bucket is created.
   An existing public `chat-attachments` bucket is left as it is, with a
   warning.
6. Only 4 of the 5 tables: the migration fails and nothing is changed.
7. The old code (main `211b8b1`) on the migrated schema: price requests,
   reopening and starting conversations, sending, replying and reading
   messages all work (the build window).
8. The new code on the same database: rows from before the migration and
   from the old code's window are listed with the right names and unread
   counts; a newly registered individual importer can submit a price
   request, start a conversation and send a message.

## After the deploy

1. Render: the build log shows
   `Applying products.0001_individual_importers_and_unread_counts... OK`.
2. `GET /api/v1/conversations/` returns `200` for a signed-in user
   (before the deploy it is `405`).
3. Repeat the production workflows with the dedicated test accounts.

## Rollback

**Code:** revert the merge on `main`. The old code works on the changed
schema (rehearsal step 7), so the database does not need to change.

**Schema:** not needed for a code rollback, and destructive, so it needs
separate explicit approval. Restoring the NOT NULL constraints is only
possible while no row has an empty company column, that is, before any
individual importer has used the platform. Review the counts first:

```sql
SELECT count(*) FROM rfqs WHERE buyer_company_id IS NULL;
SELECT count(*) FROM conversations WHERE importer_company_id IS NULL;
SELECT count(*) FROM messages WHERE sender_company_id IS NULL;
```

Only if all three are 0, and with approval:

```sql
BEGIN;
ALTER TABLE rfqs ALTER COLUMN buyer_company_id SET NOT NULL;
ALTER TABLE conversations ALTER COLUMN importer_company_id SET NOT NULL;
ALTER TABLE messages ALTER COLUMN sender_company_id SET NOT NULL;
DROP INDEX IF EXISTS rfqs_buyer_user_id_idx;
DROP INDEX IF EXISTS conversations_importer_user_exporter_idx;
DROP INDEX IF EXISTS conversations_exporter_company_idx;
DROP INDEX IF EXISTS messages_conversation_id_id_idx;
ALTER TABLE rfqs DROP COLUMN IF EXISTS buyer_user_id;
ALTER TABLE conversations
    DROP COLUMN IF EXISTS importer_user_id,
    DROP COLUMN IF EXISTS importer_last_read_message_id,
    DROP COLUMN IF EXISTS exporter_last_read_message_id;
ALTER TABLE messages DROP COLUMN IF EXISTS sender_user_id;
DELETE FROM django_migrations
 WHERE app = 'products'
   AND name = '0001_individual_importers_and_unread_counts';
COMMIT;
```

The previews table and the bucket are left in place: they were the
unapplied JN-81 step (`deploy/jn81-chat-attachments/`), and dropping them
would delete saved previews.
