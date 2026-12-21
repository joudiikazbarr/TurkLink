# Test Chat Attachments

**Project:** TurkLink — B2B Trade Platform
**Task:** Test Chat Attachments
**Requirements:** JN-81 (Attachment Data Requirements) with the final Product Owner decision **"Preview-only"** (saving in Supabase is allowed); `API_CONTRACTS.md` 10.1
**Version tested:** `main` at commit `badd9ea`. This includes the preview-only backend from PR #81 and the chat page from PR #86.
**Retest date:** 21 December 2026
**Status:** All local tests passed. **Production Supabase checks are BLOCKED**: the preview table and the private bucket have not been set up or verified in production yet.

> **History.** Rama first tested this task on 20 December 2026, against the earlier send-with-message design (commits `305e3ea` and `cf4ad79`). That design was replaced by the Product Owner's preview-only decision. This revision re-tests every case against the merged implementation and keeps the mapping from the original 21 test cases (Appendix).

---

## 1. Scope: what "preview-only" means

- The user uploads **one file per request** to `POST /api/v1/conversations/{id}/attachments/`.
  - Only **PDF, JPG, JPEG and PNG** are accepted.
  - The maximum size is **5 MB** (5,242,880 bytes).
- The file is saved privately.
  - The response is an **attachment preview, not a message**.
  - **No message is created**, and the file **never appears in the message history** of either participant.
- The preview link (`url`) is returned **only to the uploader, in the upload response**.
  - There is no endpoint that lists previews (`GET` returns 405).
- **The signed URL is a bearer link.**
  - The API gives it only to the uploader.
  - **Anyone who has the link can open the file until it expires** (the backend asks Supabase for 1 hour).
- Failures:
  - If the preview table is missing, the upload returns **503**.
  - If saving fails in any other way, including a missing bucket, it returns **500**.
  - Messaging keeps working in both cases.

**Out of scope:** sending or receiving attachments, showing attachments to the other participant, and the retention or deletion policy for saved previews (still an open Product Owner decision; see section 10).

## 2. How to read the results

- **Expected result:** what should happen according to the Product Owner decision, the API contract and the merged code.
- **Tested result:** what was actually observed in this retest. A case is **PASS** only if it was run and the evidence matched.
  - **NOT TESTED** means the case was not run.
  - **BLOCKED** means it cannot be run yet.
- **Automated coverage:** backend unit tests on `main` that check the same behaviour. These are code checks. They support the result but do not replace the test.
- **Stand-in:** local runs used a stand-in for Supabase Storage (section 3). **A stand-in result does not prove how real Supabase behaves.** Real Supabase checks are in section 9 and remain BLOCKED.

## 3. Test environment

| Item | Setup |
|---|---|
| Backend | Django server running the code at `badd9ea`, at `127.0.0.1:8000`, against a **local PostgreSQL** database. No production data was used. |
| Storage | **Local stand-in** for Supabase Storage. Files are kept in memory and served only with the token issued for that file. It does **not** imitate expiry, bucket privacy settings or bucket limits. |
| Failure cases | The same server started in special modes: preview table missing (the model points to a table that does not exist), storage upload fails, row save fails, signed link not created. |
| API tests | Real HTTP requests with real sign-in sessions and CSRF tokens. |
| Interface | The chat page (`badd9ea`) in Chromium through the Vite dev server, connected to the local backend. |
| Accounts | **Importer A** (company 2) and **Exporter B** (company 1), the two participants of conversation 1. **Outsider C**: an Exporter of company 3, not in conversation 1. Access depends on taking part in the conversation, not on role. A user with **no company**, and a **signed-out** visitor. |
| Automated tests on the same code | `products.test_attachments` (35), `test_messages` (29) and `test_conversations` (24): **88/88 passed**. Frontend: **101/101 passed**. |

## 4. Summary

| Section | PASS | FAIL | NOT TESTED | BLOCKED |
|---|---|---|---|---|
| A. Attachment preview API (AP-01 to AP-21) | 21 | 0 | 0 | 0 |
| B. Attachment preview in the chat page (UI-01 to UI-10) | 10 | 0 | 0 | 0 |
| C. Messaging regression (MSG-01 to MSG-06) | 6 | 0 | 0 | 0 |
| D. Authorization and access (AUTH-01 to AUTH-05) | 5 | 0 | 0 | 0 |
| E. Production Supabase (PROD-01 to PROD-08) | 0 | 0 | 0 | **8** |

AP-04 passed on the stand-in only. Link expiry is **not tested** there and is covered by PROD-06.

## 5. Section A: Attachment preview API

Endpoint: `POST /api/v1/conversations/{id}/attachments/`, `multipart/form-data`, field `file`.

| ID | Case | Expected result | Tested result | Automated coverage |
|---|---|---|---|---|
| AP-01 | Importer A uploads one PDF, JPG, JPEG and PNG (one request each) | **201**. The response has exactly `id, conversation_id, file_name, file_type, file_size, created_at, url`. `file_type` is `application/pdf`, `image/jpeg`, `image/jpeg` or `image/png`. | **PASS**: 4 × 201, exact fields and types. | `test_both_participants_can_save_a_preview`, `test_allowed_types_are_stored_unchanged_in_the_private_chat_bucket` |
| AP-02 | Exporter B uploads `عرض_سعر_تجريبي.pdf` | 201, and `file_name` is returned exactly as sent. | **PASS**: 201, name unchanged. | partly: `test_both_participants_can_save_a_preview` |
| AP-03 | Response fields | No `storage_path`. No message fields (`message_text`, `sender_id`, `sender_name`, `sender_role`, `sent_at`). | **PASS**: checked in 5 responses. | `test_storage_path_is_never_returned`, `test_upload_response_is_not_a_message` |
| AP-04 | Open the returned `url` | The uploaded file, byte-identical with the right type. The link expires after about 1 hour. | **PASS (stand-in only)**: 200, `application/pdf`, identical bytes. A changed token was refused. **Expiry NOT TESTED** (the stand-in has no expiry; see PROD-06). | `test_signed_url_is_created_for_one_hour` (checks that the 1-hour expiry is requested) |
| AP-05 | **Upload creates no message** | Message count unchanged. No new entry and no attachment fields in `GET …/messages/` for **both** A and B. The conversation's last activity time is unchanged. | **PASS**: 40 → 40 messages for A and for B, no file names, last activity unchanged after 5 uploads. | `test_upload_does_not_create_a_message`, `test_upload_does_not_change_the_conversation_activity`, `test_other_participant_sees_no_trace_in_the_messages`, `test_uploader_sees_no_trace_in_the_messages_either` |
| AP-06 | No way to read previews | `GET …/attachments/` returns **405**. B cannot get A's preview, and A cannot get it again. | **PASS**: 405 for Importer and Exporter. | `test_there_is_no_endpoint_to_read_previews` |
| AP-07 | TXT, DOC, DOCX, XLS, XLSX, WebP, SVG | **400** `{"file": ["Unsupported file type. Only PDF, JPG, JPEG and PNG are allowed."]}` | **PASS**: all 7 refused with this exact body. | `test_other_file_types_are_refused` |
| AP-08 | Content does not match the extension: HTML named `.pdf`, PNG named `.jpg`, a cut-off PNG | **400** `{"file": ["The file is damaged or its content does not match its type."]}` | **PASS**: all 3 refused. | `test_content_must_match_the_extension` |
| AP-09 | Double extension: only the last one counts | `a.php.png` with PNG content: **201**, stored with a random name ending in `.png`. `x.pdf.png` with PDF content: **400**, the "damaged" message. | **PASS**: both as expected. | `test_double_extension_uses_the_last_one` (the `a.php.png` case only) |
| AP-10 | Size limits | Empty file: 400 "File is empty." Exactly 5,242,880 bytes: **201**. 5,242,881 bytes: 400 "File exceeds the 5 MB limit." | **PASS**: all three. | `test_empty_file_is_refused`, `test_size_limit_is_5_mb` |
| AP-11 | No file sent | **400** with an error under `file`. | **PASS**: 400 `{"file": ["No file was submitted."]}`. | `test_a_file_is_required` |
| AP-12 | **Two files in one request** | **400** `{"file": ["Upload exactly one file per request."]}`. Nothing stored or saved. | **PASS**: exact body, no file stored, no row saved. | `test_exactly_one_file_per_request` |
| AP-13 | `message_text` sent together with a file | It is ignored: 201 and no message is created. | **PASS**: 201, message count unchanged, the text was not saved anywhere. | none (manual only) |
| AP-14 | JSON body instead of multipart | **415** | **PASS**: 415 `Unsupported media type "application/json" in request.` | `test_json_body_is_refused` |
| AP-15 | Stored name | `conversations/{conversation}/{company}/{random ID}.{extension}`. It never contains the original file name. | **PASS (local database)**: e.g. `conversations/1/2/f28d17a4-….pdf` for `offer.pdf`. | `test_allowed_types_are_stored_unchanged_in_the_private_chat_bucket` |
| AP-16 | Upload to a different conversation (2) | The preview belongs only to conversation 2. | **PASS**: `conversation_id` 2, stored under `conversations/2/`. | `test_preview_belongs_to_the_conversation_it_was_uploaded_to` |
| AP-17 | **Preview table missing** (storage works) | **503** `{"detail": "Attachment previews are not available right now. Please try again later."}`. The uploaded file is removed again. | **PASS (stand-in)**: exact body; the stand-in file was stored and then deleted. | `test_missing_preview_table_returns_503_and_keeps_no_file` |
| AP-18 | Storage upload fails (same path as a missing bucket) | **500** `{"detail": "The file could not be saved. Please try again."}`. No row saved. | **PASS (stand-in)**: exact body, no row. | `test_failed_upload_keeps_nothing` |
| AP-19 | The row cannot be saved after the file was stored | **500**, same body. The stored file is removed. | **PASS (stand-in)**: exact body; the stored file was deleted. | `test_failed_save_removes_the_uploaded_file`, `test_other_database_errors_still_return_500` |
| AP-20 | The signed link cannot be created | **201** with `url: null`. The preview is still saved. | **PASS (stand-in)**: 201, `url` null, row saved. | `test_preview_is_saved_when_the_url_cannot_be_created` |
| AP-21 | Messaging during any upload failure | `GET …/messages/` still works. | **PASS**: 200 in the storage failure and save failure modes. The missing-table mode is MSG-05. | `test_messages_work_without_the_preview_table` |

## 6. Section B: Attachment preview in the chat page

| ID | Case | Expected result | Tested result |
|---|---|---|---|
| UI-01 | Note under the attach buttons | Says attachments are previews only, saved privately, and never sent to or shown to the other participant. Also says they are not listed again after leaving the page, and that removing one does not delete the saved copy. The old "will not be sent or saved" text is gone. | **PASS**: exact text present, old text absent. |
| UI-02 | Select an image and a PDF | Each shows its name, type and size, then "Saving preview privately...", then "Saved privately (not sent)" with "Open saved copy". | **PASS**: `photo.png · PNG · 77 B` and `offer.pdf · PDF · 45 B`, both "Saved privately (not sent) · Open saved copy". |
| UI-03 | **One request per file** | Two files give **two** requests. Each carries exactly one `file` part and **no `message_text`** or any other field. | **PASS**: 2 multipart requests. The server recorded no form fields and one file each time. |
| UI-04 | Files refused in the browser: DOCX, over 5 MB, empty | Shown as "name: reason". **No request is sent.** | **PASS**: "notes.docx: Unsupported file type. Files must be PDF.", "big.pdf: File exceeds the 5 MB limit.", "empty.pdf: File is empty."; no upload request. |
| UI-05 | Server refuses or fails | The item shows "Not saved: <server message>". | **PASS** for 400 (HTML named `.pdf`: "…damaged or its content does not match its type."), 503 (preview table missing) and 500 (storage failure). The message list was unchanged each time. |
| UI-06 | **Previews never in the message history** | The message list is the same before and after upload and after Refresh Messages, with no file names. | **PASS**: 45 → 45 → 45, no file names in the thread. |
| UI-07 | Remove | Remove is disabled while the file is uploading. Removing hides the item from the page; the saved copy is **not** deleted (expected, as no delete endpoint exists). | **PASS**: disabled while uploading. Removed from the page. No delete request and no stored-file removal. |
| UI-08 | Send while previews are shown | Send sends **only the text**, as one JSON message, and the previews stay. With an empty draft, Send stays disabled even with previews. | **PASS**: Send disabled on an empty draft. One JSON `POST …/messages/`. Message list +1, previews still shown. |
| UI-09 | Reload the page | Previews are not shown again (no list endpoint). | **PASS**: 0 previews after reload. |
| UI-10 | Link safety | "Open saved copy" opens in a new tab with `rel="noopener noreferrer"`. No link when `url` is null. | **PASS**: `target="_blank"` and `rel="noopener noreferrer"` on both links. With `url: null`, "Saved privately (not sent)" is shown with no link. |

No browser errors and no requests to any host other than the local servers were recorded in any interface run.

## 7. Section C: Messaging regression (kept separate from attachment previews)

| ID | Case | Expected result | Tested result | Automated coverage |
|---|---|---|---|---|
| MSG-01 | Text message from the Importer and from the Exporter | 201, and the other participant receives it. | **PASS**: both 201, each seen by the other side. | `test_text_messages_are_sent_and_received_as_before` |
| MSG-02 | Message fields | `id, conversation_id, message_text, sender_id, sender_name, sender_role, sent_at` only. No attachment fields. | **PASS**: all 42 messages had exactly these fields. | `test_messages_have_no_attachment_fields` |
| MSG-03 | Text limits | Blank text: 400. 1,025 characters: 400. 1,024 characters: 201. | **PASS**: blank gives 400 `{"message_text": ["This field may not be blank."]}`, 1,025 gives 400, 1,024 gives 201. | `test_empty_message_is_refused`, `test_message_of_1025_characters_is_refused`, `test_message_of_exactly_1024_characters_is_accepted` |
| MSG-04 | A file sent to `POST …/messages/` | Text with a file: 201, the file is ignored and nothing is stored. File only: 400 under `message_text`. | **PASS**: 201 without an `attachments` field and nothing stored; file only gives 400 `{"message_text": ["This field is required."]}`. | `test_messages_endpoint_does_not_store_files`, `test_message_with_only_a_file_is_still_refused` |
| MSG-05 | Messages when the preview table is missing | Reading and sending still work. | **PASS**: GET 200, POST 201. | `test_messages_work_without_the_preview_table` |
| MSG-06 | Refresh and message times in the chat page | Refresh Messages works. Each message shows its date and time. | **PASS**: refresh worked (UI-06); 46/46 messages showed a time with a valid date attribute. | none for times |

## 8. Section D: Authorization and access (both endpoints)

| ID | Case | Expected result | Tested result | Automated coverage |
|---|---|---|---|---|
| AUTH-01 | Outsider C uploads, reads or sends in conversation 1 | **404** `{"detail": "Conversation not found."}` | **PASS**: 404 with this body for all three. | `test_non_participants_cannot_upload` |
| AUTH-02 | A conversation that does not exist | **404** | **PASS**: upload and read both 404. | `test_unknown_conversation_returns_404` |
| AUTH-03 | Signed-out visitor | **403** | **PASS**: upload, read and send all 403 `Authentication credentials were not provided.` | `test_signed_out_user_cannot_upload` |
| AUTH-04 | Signed in, but no CSRF token | **403**, nothing saved | **PASS**: upload and send 403 `CSRF Failed: CSRF token missing.`; no preview saved. | `test_upload_without_csrf_token_is_rejected` |
| AUTH-05 | Signed in, but the user has no company | **404** | **PASS**: upload and read both 404. | none |

## 9. Section E: Production Supabase (BLOCKED)

The `conversation_attachment_previews` table and the private `chat-attachments` bucket **have not been set up or verified in production yet**. The backend has no migration that creates the table, and no production inspection has been run. The stand-in results above **do not count** here.

| ID | Case | Expected result once set up | Status |
|---|---|---|---|
| PROD-01 | Real upload to the private `chat-attachments` bucket | 201, and the file is in the bucket. | **BLOCKED** |
| PROD-02 | The preview table exists, with RLS on and no public API access | As described. | **BLOCKED** |
| PROD-03 | End to end on the deployed site (Vercel → Render → Supabase) | Same results as sections A and B. | **BLOCKED** (also needs approval for a smoke test with a test account) |
| PROD-04 | The file cannot be opened through a public URL or without a signed URL | Access refused. | **BLOCKED** |
| PROD-05 | Signed URL of another file, or a changed token | Access refused. | **BLOCKED** |
| PROD-06 | Signed URL after expiry (about 1 hour) | Access refused. | **BLOCKED** |
| PROD-07 | The bucket's own size and type limits match the app (5,242,880 bytes; PDF, JPEG, PNG) | They match. | **BLOCKED** |
| PROD-08 | Production behaviour before setup | Depends on what is missing, because the file is stored before the row is saved. Bucket missing: **500** "The file could not be saved". Bucket present but table missing: **503** "Attachment previews are not available right now". Both responses were reproduced locally (AP-17, AP-18). | **BLOCKED** (not to be tested on production without approval) |

## 10. Known limitations, observations and open decisions

These are not counted as failures.

- **LIM-01** (was TC-21): **the Exporter cannot open a conversation in the app.** Re-checked on `badd9ea`.
  - "Messages" opens a placeholder page.
  - `GET /api/v1/conversations/` returns **405** "Method "GET" not allowed."
  - This is a messaging gap that existed before the attachment work; it is not an attachment failure. The Exporter can still upload a preview through the API (AP-02).
- **LIM-02: the signed URL is a bearer link.** The API returns it only to the uploader, but anyone who has the link can open the file until it expires.
- **LIM-03: a saved preview cannot be listed again or deleted** (Product Owner decisions D1 and D2). Removing it in the chat page only hides it. **How long saved previews are kept, and whether they are ever deleted, is still an open Product Owner decision.**
- **LIM-04: no retry button.** To retry a failed upload, the user removes the file and selects it again.
- **OBS-01: the PDF content check only looks at the first 5 bytes** (`%PDF-`). Any file that starts with them is accepted as a PDF, as in the 5,242,880-byte case in AP-10. Images are fully checked with Pillow. This is recorded for the team; it was not part of the requirements.

## 11. Definition of Done (JN-81, preview-only)

| Requirement | Result |
|---|---|
| Only PDF, JPG, JPEG and PNG up to 5 MB, one file per request | Done (AP-01, AP-07 to AP-12, UI-03, UI-04) |
| The file is saved privately and returned only to its uploader, as a signed URL that expires (a bearer link) | Done locally (AP-01, AP-03, AP-04, AP-06, AP-15). Real Supabase privacy and expiry are **BLOCKED** (PROD-04 to PROD-06). |
| No message is created; nothing appears in the message history for either participant | Done (AP-05, AP-13, UI-06, UI-08) |
| Text messaging behaves as before | Done (MSG-01 to MSG-06) |
| Only participants can upload | Done (AUTH-01 to AUTH-05) |
| A failure keeps nothing; a missing preview table returns 503 | Done locally with the stand-in (AP-17 to AP-21) |
| Works in production | **BLOCKED** (section 9) |

**Overall:** the preview-only behaviour is verified locally. The task should not be marked complete until the section 9 production checks have been run after the Supabase table and bucket are created.

## Appendix: original test cases → new test cases

| Old | What it tested | Action | New |
|---|---|---|---|
| TC-01 | Importer sends a JPG; Exporter sends a PDF with a non-English name | **Rewritten**: uploading a private preview, not sending | AP-01, AP-02 |
| TC-02 | Text with two files in one message | **Removed**: there are no multi-file messages | replaced by AP-12, MSG-04 |
| TC-03 | Both participants download every file | **Rewritten**: only the uploader receives the URL | AP-04, AP-05, AP-06 |
| TC-04 | Attachments are still there after signing in again | **Removed**: no list endpoint (D1) | UI-09 (expected behaviour) |
| TC-05 | A text message without files still works | **Moved** to messaging | MSG-01 |
| TC-06 | Outsider cannot read or send (404) | **Kept** | AUTH-01, AUTH-02 |
| TC-07 | Signed-out user, or no CSRF token (403) | **Kept** | AUTH-03, AUTH-04 |
| TC-08 | No signed URL, another file's token, or an expired URL | **Kept**: needs real Supabase | PROD-04, PROD-05, PROD-06 |
| TC-09 | Reloading the messages gives a new working URL | **Removed**: messages never carry URLs | LIM-03 |
| TC-10 | TXT, DOC, DOCX, XLS, XLSX, WebP and SVG refused | **Kept** | AP-07 |
| TC-11 | Content does not match the extension | **Kept** | AP-08 |
| TC-12 | Empty file; exactly 5 MB; 5 MB + 1 byte | **Kept** | AP-10 |
| TC-13 | One invalid file refuses the whole message | **Removed**: there are no multi-file messages | AP-12 |
| TC-14 | Storage unavailable | **Rewritten**: separate 500, 503, cleanup and `url: null` cases | AP-17 to AP-21, MSG-05 |
| TC-15 | Select an image and a PDF; name, type and size shown | **Kept and extended** with the upload status | UI-01, UI-02 |
| TC-16 | DOCX, over 5 MB and empty file refused in the browser | **Kept**, and checked that no request is sent | UI-04 |
| TC-17 | Remove a selected file | **Rewritten**: hidden from the page only; the saved copy stays | UI-07 |
| TC-18 | Send text with an image (was FAIL) | **Rewritten**: sending text only is now correct | UI-03, UI-08 |
| TC-19 | Send a file without text (was FAIL) | **Rewritten**: Send disabled on an empty draft is correct | UI-08 |
| TC-20 | Display a received attachment (was FAIL) | **Removed**: the other participant must never see it | AP-05, UI-06 |
| TC-21 | Exporter opens the conversation from Messages (was FAIL) | **Moved** to limitations | LIM-01 |
