# Test Chat Attachments

**Project:** TurkLink — B2B Trade Platform  
**Task:** Test Chat Attachments  
**Requirements:** JN-81 (Attachment Data Requirements), `API_CONTRACTS.md` 9.3, 10.1 and 10.2  
**Test date:** 20 December 2026  
**Status:** Backend API passed locally. **Users cannot yet send or see attachments in the interface**, and the real Supabase Storage has not been tested.

---

## 1. What Was Tested

| Part | Version |
|---|---|
| Backend API | `task/attachment-upload-retrieval` (commit `305e3ea`), not merged into `main` |
| Chat interface | `feature/JN-70-chat-backend-integration` (commit `cf4ad79`), not merged into `main` |

No application code was changed.

## 2. Test Environment

- A running Django server, a local PostgreSQL database and test accounts: one Importer and one Exporter in the conversation, and one Importer outside it.
- **Storage:** a local server that imitates the Supabase Storage API (private bucket, signed URLs that expire). The application's real Supabase client was used, so files were really uploaded and downloaded over HTTP, but not to Supabase itself.
- **Interface:** the chat page in a browser, connected to the local backend.

## 3. Summary

| Test | Result |
|---|---|
| End-to-end API checks | 36 of 36 passed |
| Automated backend chat tests (attachments 24, messages 29, conversations 24) | 77 of 77 passed |
| Frontend file validation unit tests | 7 of 7 passed |
| Interface: selecting, previewing, validating and removing files | Passed |
| Interface: sending and displaying attachments | **Failed: not implemented** |

## 4. API Results

| ID | Test case | Result |
|---|---|---|
| TC-01 | Importer sends a JPG; Exporter sends a PDF with a non-English file name | PASS |
| TC-02 | Text with two files in one message | PASS |
| TC-03 | Both participants download every file; content is identical to the original and has the right type | PASS |
| TC-04 | Attachments are still there after signing in again | PASS |
| TC-05 | A text message without files still works | PASS |
| TC-06 | Someone outside the conversation cannot read or send (404) | PASS |
| TC-07 | A signed-out user cannot read or send; a request without a CSRF token is refused (403) | PASS |
| TC-08 | A file cannot be opened without a signed URL, with another file's token, or with an expired URL | PASS |
| TC-09 | Reloading the messages gives a new working URL | PASS |
| TC-10 | TXT, DOC, DOCX, XLS, XLSX, WebP and SVG are refused (400) | PASS |
| TC-11 | A file whose content does not match its extension is refused (HTML as PDF, PNG as JPG) | PASS |
| TC-12 | Empty file refused; exactly 5 MB accepted; 5 MB + 1 byte refused | PASS |
| TC-13 | One invalid file refuses the whole message; nothing is saved | PASS |
| TC-14 | Storage unavailable: sending returns an error and saves nothing; messages still load, with `url` null | PASS |

## 5. Interface Results

| ID | Test case | Result |
|---|---|---|
| TC-15 | Select an image and a PDF: name, type and size are shown | PASS |
| TC-16 | DOCX, a file above 5 MB and an empty file are refused with a clear message | PASS |
| TC-17 | Remove a selected file | PASS |
| TC-18 | Send text with a selected image | **FAIL** |
| TC-19 | Send a file without text | **FAIL** |
| TC-20 | Display a received attachment | **FAIL** |
| TC-21 | Exporter opens the conversation from Messages | **FAIL** |

## 6. Issues Found

1. **Selected files are not sent (TC-18).** Only the text is sent; the image stays in the composer. The page does say "Attachments are previews only and will not be sent or saved."
2. **A file cannot be sent without text (TC-19).** The Send button stays disabled, although the API allows it.
3. **Received attachments are not shown (TC-20).** A message that only has files appears as an **empty bubble**, and a message with text shows only the text.
4. **The Exporter cannot open a conversation (TC-21).** Messages opens a placeholder page, and the conversation list API (`GET /api/v1/conversations/`, contract 9.1) does not exist (405). The Exporter therefore cannot receive attachments through the interface, even after issues 1 to 3 are fixed.

## 7. Not Tested

- **The real Supabase Storage.** Before release: create a private `chat-attachments` bucket, confirm that the `message_attachments` table exists, then send and open a JPG and a PDF from both accounts.
- The deployed site, because neither branch is merged.

## 8. Definition of Done

| Requirement (JN-81 section 7) | Backend API | Interface |
|---|---|---|
| Send images and files | Done | Not done |
| View and download received attachments | Done | Not done |
| Attachments remain in the history | Done | Not done |
| Participants only | Done | Enforced by the API |
| File type and size validation | Done | Done |
