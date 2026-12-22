# JN-81 chat attachment previews: production setup and PR #82 checks

**Status: NOT RUN.** Every step below still has to be done by an authorized
person. Nothing in this folder has been run against production. Each script
was reviewed against the merged JN-81 code on `main` and tested on local
throwaway databases only. Production verification is postponed until the end
of the TurkLink project.

**Superseded for the table and the bucket:** products migration
`0001_individual_importers_and_unread_counts` creates the
`conversation_attachment_previews` table (owned by the uploader user) and
the private `chat-attachments` bucket during the Render deploy. See
`deploy/individual-importers/README.md`. Do not run
`02-create-table.sql` by hand as well. The checks in
`prod_attachment_checks.py` still apply after that deploy.

Points to keep in mind:

- PR #81 (backend) and PR #86 (chat page) are already merged and live, so
  this setup comes *after* deployment.
- The backend reaches the table as the `postgres` database role, through the
  database password. The Supabase secret key is used only for Storage.
- `02-create-table.sql` enables RLS and also revokes the default table
  grants from `anon` and `authenticated`.
- The bucket size limit must be at least 5,242,880 bytes.

## What is live now, and why setup is needed

- Render deploys `main` automatically, and its build runs `migrate`. The
  preview model is `managed = False` and has **no migration**, so **no deploy
  creates the `conversation_attachment_previews` table**.
- The upload endpoint stores the file **first** and saves the row second.
  What an upload does on production right now depends on what exists, and
  this has **not been checked**:

  | Bucket | Table | Upload result |
  |---|---|---|
  | missing | either | 500 "The file could not be saved. Please try again." (nothing kept) |
  | exists | missing | 503 "Attachment previews are not available right now." (the file is removed again) |
  | exists | exists | 201 |

- Messaging keeps working in every case.
- The chat page from PR #86 shows the error under the selected file ("Not
  saved: …").

## Files

| File | Kind | Changes production? |
|---|---|---|
| `01-readonly-inspection.sql` | One SELECT, returns JSON | No |
| `02-create-table.sql` | CREATE TABLE, index, RLS, REVOKE, all in one transaction | **Yes**: schema |
| `03-post-setup-verification.sql` | One SELECT, returns JSON (PROD-02, PROD-07) | No |
| `prod_attachment_checks.py` | HTTP checks (PROD-01, 03 to 06, 08) | **Yes**: a sign-in session in every phase except `expiry`; test uploads in `pre` and `main`; with `--product`, possibly a new conversation |

None of these files contains a credential. The project ref and the Render
host they mention are already public in `config/settings.py` and
`render.yaml`.

## Checklist

Each step says who has to approve it. Paste back only the JSON or text
output the steps ask for. Never paste a password, key or full signed URL.

### Step 0. Confirm configuration (names only, no values)

- [ ] In the Render dashboard, for `turklink-backend`, these variables are
  **set**:
  - `SUPABASE_URL`
  - `SUPABASE_SECRET_KEY`
  - `SUPABASE_DB_PASSWORD`

  They are the same ones product images use. Do not copy their values
  anywhere.
- [ ] A Supabase account with access to project `ffyliheuhehnhzwihsuz` can
  open the SQL Editor and Storage.

### Step 1. Read-only inspection

*No approval needed: it only reads.*

- [ ] In the SQL Editor, run `01-readonly-inspection.sql` and copy the single
  JSON result back.
- What to look for:
  - `q1_preview_table` should be `null`. If not, the table already exists:
    **stop**, and do not run step 3.
  - `q3_key_types` should show `bigint` for `companies.id` and
    `conversations.id`.
  - `q8_roles`: `postgres` will own the table. With RLS enabled but not
    forced, the owner keeps full access.
  - `q9_buckets` shows whether a `chat-attachments` bucket already exists,
    and whether it is public.
  - `q11_storage_policies`: any policy on `storage.objects` that does not
    filter on `bucket_id` would also apply to the new bucket. It must be
    reviewed before the bucket is created.

### Step 2. Test accounts and data

*Explicit approval needed: this adds data to production.*

- [ ] One **test importer** account with a company.
- [ ] One **test exporter** account with a company and **one test product**.
- [ ] Put `test` in both account e-mails (for example
  `turklink.test.importer@…`). The check script refuses an e-mail without it.
- [ ] Use clearly named test data. Real users' accounts must never be used
  for these checks.
- [ ] Start the test conversation once, either in the app (test importer,
  test product, Chat with Exporter) or with the script's `--product … --allow-start-conversation`.
  Note its ID, and use `--conversation <id>` from then on.

### Step 2b. Optional: PROD-08 before setup

*Explicit approval needed.*

- [ ] `python3 prod_attachment_checks.py pre --conversation <test conversation id> --email <test importer email>`
- It asks you to confirm before its one upload. If the bucket and the table
  both exist already, that upload leaves one test file and one row behind.
- Expected: 500 or 503, as in the table above.

### Step 3. Create the table

*Explicit approval needed: production schema change.*

- [ ] Review `02-create-table.sql` against the step 1 result. Adjust it only
  if step 1 shows something unexpected.
- [ ] Run it in the SQL Editor. It is one transaction: if any statement
  fails, nothing is kept.
  - It creates `public.conversation_attachment_previews`, exactly as in
    `database/erd/turklink_erd.dbml` (11), with the composite index.
  - It enables RLS with **no policies**, and revokes all table privileges
    from `anon` and `authenticated`.
- Rollback, only with separate approval: `DROP TABLE public.conversation_attachment_previews;`

### Step 4. Create the bucket

*Explicit approval needed: production storage change.*

Supabase dashboard: Storage, then New bucket.

- [ ] Name: `chat-attachments`, exactly as spelled here, because the code
  uses that name.
- [ ] Public bucket: **OFF**.
- [ ] Restrict file size: **5242880 bytes**. If only MB is offered, use
  **6 MB**: a limit below 5,242,880 bytes would make valid files fail with
  500, and the backend enforces the exact 5 MB itself.
- [ ] Allowed MIME types: `application/pdf, image/jpeg, image/png`.
- [ ] **Do not add any storage policy.** The backend uses the secret key,
  and users only get signed URLs.

### Step 5. Verify the setup (PROD-02, PROD-07)

*No approval needed: it only reads.*

- [ ] Run `03-post-setup-verification.sql` and copy the JSON back. Expected:
  - `table` is not null.
  - `rls.enabled` is `true`.
  - `policies` is `[]`.
  - `client_grants` is `[]`.
  - Three indexes, and the `created_at` default `now()`.
  - `bucket.public` is `false`.
  - `file_size_limit` is 5242880 (or 6291456).
  - The three MIME types.
  - No storage policy that could match `chat-attachments`.

### Step 6. Production checks

*Covered by the step 2 approval: test accounts only.*

Run these on your own computer, with Python 3 (standard library only), from
an empty folder, **directly in a terminal**. For a production host, `pre` and
`main` refuse to start when their input is piped or redirected, and every
confirmation is read from the terminal itself (`/dev/tty`), not from
standard input. Only a local backend (`127.0.0.1` or `localhost`) accepts
answers from piped input, for testing.

What the script writes in production:

- **Signing in** (every phase except `expiry`) creates a server-side session
  for the test account, and Django records the account's last login time.
  This happens before any confirmation. The script signs out at the end of
  every run, which deletes that session; the sign-out is listed too.
- **Test data**, only after a typed confirmation: the uploads in `pre` (1
  file) and `main` (2 files), and with `--product` the start of a
  conversation if none exists yet. No message is ever created or sent.
- `messages` and `expiry` write no test data.
- Every write attempt and the server's answer is printed as a `WRITE` line
  as soon as the answer arrives, and listed under `"writes"` in the JSON block,
  also when the run stops part-way. For example: a conversation that was
  created before an upload was declined, or a first upload that was saved
  before the second one failed. A write whose answer never arrived is
  listed as "not known whether this was written".
- **Ctrl-C or an unexpected error** stops the run the same way: the
  original error is shown first, then the script signs out (if it had
  signed in), and lists the write attempts so far and the cases not
  reached, and exits with 2. A write that was in progress at that moment
  is listed as "not known whether this was written". If Ctrl-C comes during
  sign-in itself, the script never received the session cookie and cannot
  sign out: that session expires on its own.

- [ ] Optional, for the public-key checks of PROD-02 and PROD-04: set the
  environment variable `PROD82_PUBLISHABLE_KEY` to the project's publishable
  (anon) key.
  - Supabase designs this key to be public, but still type it only into your
    own terminal, never into a chat.
  - Without it, those checks are reported as NOT TESTED.
- [ ] `python3 prod_attachment_checks.py main --conversation <test conversation id> --email <test importer email>`
  - Covers PROD-01, PROD-03 (API), PROD-04 and PROD-05.
  - Before uploading, it shows the target host, the account, the
    conversation (with its message count and the companies that sent its
    messages) and the 2 tiny test files (one PDF, one PNG). It goes ahead
    only if you type the conversation ID shown there; the prompt does not
    repeat it.
  - With `--conversation`, the API does not say which company is on the
    other side of the conversation: the script can only show the senders of
    existing messages. A new conversation has none. Check the ID against
    the test conversation you noted in step 2.
  - If you do not have the conversation ID yet, use
    `--product <test product id> --allow-start-conversation` instead of
    `--conversation`. The script first reads the product (read-only) and
    shows its exporter's company and e-mail. It refuses a product whose
    exporter e-mail has no `test` in it, unless `--allow-non-test-exporter`
    is given. You then type the product ID before it starts or reuses the
    conversation.
- [ ] `python3 prod_attachment_checks.py messages --conversation <id> --email <test exporter email> --role exporter`
  - Covers PROD-03 from the other participant's side.
  - It writes no test data (only the sign-in session, ended at the end).
    Run it in the same folder, after a successful `main` for the same
    conversation; otherwise it reports NOT TESTED and exits with 2.
- [ ] Manual check, for PROD-03 on the deployed site:
  - Sign in as the test importer on the Vercel site.
  - Open the test product, then Chat with Exporter.
  - Attach a small PDF. Expected: "Saved privately (not sent)", and the
    "Open saved copy" link works.
  - Reload the page. Expected: no attachment in the message history.
- [ ] **More than 61 minutes after `main`**, in the same folder:
  `python3 prod_attachment_checks.py expiry` (PROD-06).
- [ ] Copy back the JSON block that each phase prints.
- [ ] Then delete `prod82-urls.json`: it holds bearer links.

How to read the outcomes:

- **PASS**: the case was run and the evidence matched.
- **FAIL**: the case was run and the evidence did not match.
- **CHECK**: an unexpected answer, such as a 5xx, a 408 (timeout), a 429
  (rate limit) or a network error. Also a 401 or 403 on the uploader's own
  follow-up requests (the session or access changed, which is not a privacy
  failure), and for PROD-06 any refusal that does not clearly say the link
  expired. It is not counted as a pass.
- **NOT TESTED**: the case was not run. The reason is given, for example
  that the run stopped, the write was not confirmed, the uploads failed, or
  the optional publishable key was not set.
- **OBSERVED**: PROD-08 only. The result is recorded, not judged.

Exit code: 1 if any case is FAIL or CHECK; otherwise 2 if the run stopped
or a required case is NOT TESTED; otherwise 0. The three public-key cases
are optional: NOT TESTED there does not change the exit code.

Safeguards in the script. The e-mail, exporter and message-count rules are
**heuristics**: they catch mistakes such as a wrong ID or a personal
account, but they cannot prove that an account or a conversation is a test
one. They do not replace using the dedicated test accounts from step 2.

| Safeguard | Flag to lift it |
|---|---|
| A typed confirmation before each test-data write (not before signing in) | none |
| For a production host: confirmations come from the terminal; `pre` and `main` refuse piped or redirected input | none (only a local backend reads piped answers) |
| `--product` may start a conversation | `--allow-start-conversation` (and the product ID is still asked) |
| The account e-mail must contain `test` (heuristic) | `--allow-non-test-email` |
| With `--product`, the exporter's e-mail must contain `test` (heuristic) | `--allow-non-test-exporter` |
| The host must be the TurkLink backend or Vercel site | `--allow-other-host` |
| A conversation with more than 20 messages is refused (heuristic) | `--allow-busy-conversation` |
| The signed-in session must match the e-mail and role given | none |
| The password is only sent over https (plain http only to localhost) | none |

### Step 7. Record the results

- [ ] Update section 9 and the summary of `Test-Chat-Attachments.md`
  (PR #82) with the outcomes and evidence that were actually observed.
- [ ] Update the PR #82 description.
- [ ] A case that was not run stays **BLOCKED** or **NOT TESTED**.

## What the test run leaves in production

- 2 files and 2 rows from `main`, plus 1 of each from `pre` if it is run and
  the setup already exists. A first upload that succeeded stays even if the
  second one fails.
- The test accounts, company, product and conversation (also a conversation
  started with `--product` when the run then stopped).
- Each test account's last login time. The script's sign-out deletes the
  session it created. If the sign-out gets no answer, that session stays
  valid until it expires (Django's default: two weeks), and its row stays in `django_session` until Django's
  `clearsessions` removes expired rows.
- There is no delete endpoint, and the retention policy is still an open
  Product Owner decision. Removing test data later is a **separate,
  explicitly approved** step.

## Expected results, by case

| Case | Expected |
|---|---|
| PROD-01 | 201 for both uploads with exactly `id, conversation_id, file_name, file_type, file_size, created_at, url`; the signed URL returns the identical bytes with the right type |
| PROD-02 | The table exists, with RLS on, no policies and no `anon`/`authenticated` grants (step 5). With the publishable key: the Data API returns an error or no rows |
| PROD-03 | No new message and no file names for either participant; `GET …/attachments/` returns 405; the deployed chat page behaves as in report section 6 |
| PROD-04 | The public URL, the URL without a token and the plain object path are refused (4xx other than 408 or 429). With the publishable key: listing and downloading are refused or empty |
| PROD-05 | Another file's token, and a changed token, are refused (4xx other than 408 or 429) |
| PROD-06 | The signed URL is refused after more than 61 minutes, with an error that says it expired (Supabase: `InvalidJWT`, `"exp" claim timestamp check failed`). Any other refusal is CHECK |
| PROD-07 | Bucket private; limit at least 5,242,880 bytes; the 3 MIME types (step 5) |
| PROD-08 | 500 (bucket missing) or 503 (table missing); messages unchanged |
