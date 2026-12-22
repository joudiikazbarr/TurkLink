# JN-81 Attachment Data Requirements and User Flow

> **Product Owner decision (final): "Preview-only, and saving them in Supabase is allowed."**
>
> - Attachments are for preview only, from the user's point of view.
> - Saving the files in Supabase is allowed.
> - Attachments are **not** sent to the recipient as part of a message and are **not** shown to the other participant.
>
> This decision supersedes the sending and receiving parts of this document (sections 1, 4.2, 6 and 7 below were written before it). See section 10 for what the MVP implements.

## 1. Feature Overview

The attachment feature allows users to share images and files through chat.

Both Importers and Exporters can send and receive attachments inside a conversation they participate in. Each attachment belongs to a message, and each message belongs to a conversation.

Chat, including attachments, is independent of the Price Request workflow. A Price Request is not required to send or receive an attachment.

**Sources (confirmed requirements):**

- `JN-22_UI_Feature_Data_Requirements.md`: "Users can exchange text messages, images, and files through chat"; IMP-10 (Importer); EXP-07 (Exporter); Chat Details Page.
- `JN-19_Initial_System_Architecture_Documentation_Updated.md`: "Image & File Sharing" (Must Have): "Send and receive images and files through chat."
- `API_CONTRACTS.md`: §9.3, §9.4, §10.1, §10.2 and the backend authorization rules.
- `database/erd/turklink_erd.dbml`: tables `conversations`, `messages`, `message_attachments`.

## 2. Supported File Types

The requirements confirm that **images and files** can be shared through chat.

**Product Owner decision (confirmed):** only the following file types are allowed:

| File Type | Extensions |
|---|---|
| PDF | .pdf |
| Images | .jpg, .jpeg, .png |

**Maximum file size:** 5 MB per file.

All other formats are not allowed, including TXT, DOC, DOCX, XLS, XLSX and WebP. This answers the "Confirm attachment types/size limits" item in `JN-22`. The backend upload endpoint, when it is built, must enforce the same types and limit.

## 3. Attachment Metadata

### 3.1 Existing structure (`message_attachments` in the ERD)

| Field | Type | Description |
|---|---|---|
| id | bigint, primary key | Unique attachment identifier |
| message_id | bigint, not null | The message the attachment belongs to (`messages.id`, deleted with the message) |
| file_name | varchar(255), not null | Original file name |
| storage_path | text, not null | Location of the file in Supabase Storage |
| file_type | varchar(100) | File type, e.g. the MIME type |
| created_at | timestamptz, not null, default now() | Upload timestamp |

Related information that already exists elsewhere in the ERD:

| Information | Where it comes from |
|---|---|
| Sender | `messages.sender_company_id`, the company (Importer or Exporter) that sent the message |
| Conversation | `messages.conversation_id` |
| Conversation participants | `conversations.importer_company_id` and `conversations.exporter_company_id` |

### 3.2 Proposed additional metadata (not an existing requirement)

| Field | Description | Note |
|---|---|---|
| file_size | File size in bytes | Not in the ERD. Would be needed to display sizes and to check a size limit on the backend. |
| file access URL | A secure URL or download link returned by the API | Not stored in the ERD. It would be generated from `storage_path` at request time. |

## 4. User Flow

The same flow applies to Importers and Exporters. "Sender" and "Recipient" can be either role.

### 4.1 Sending an attachment

1. The sender logs into the platform.
2. Opens an existing conversation, or an Importer starts one from Product Details or an Exporter Profile.
3. Selects an image or file to attach.
4. Frontend validates the selected file (see Section 5).
5. Sender sends the message with the attachment.
6. Backend stores the file in Supabase Storage and saves its metadata in `message_attachments`, linked to the message.
7. The message and its attachment appear in the conversation history.

> **Not part of the MVP (Product Owner decision: preview-only).** Steps 5 to 7 of 4.1 and all of 4.2 describe sending and receiving, which the MVP does not include. The MVP flow is in section 10.2.

### 4.2 Receiving an attachment

1. The recipient logs into the platform.
2. Opens the conversation.
3. Views the message and its attached image or file.
4. Opens or downloads the attachment if needed.
5. The attachment remains available when the conversation is reopened.

## 5. Frontend Validation

Confirmed by the requirements:

- The user can select an image or file and send it (`JN-22`, Chat Details Page).
- Show sending/upload feedback (`JN-22`, Chat Details Page).

Confirmed by the Product Owner decision in Section 2:

- Only PDF, JPG, JPEG and PNG files can be selected.
- Files above 5 MB are rejected.

Proposals (not existing requirements):

- Display the selected file names and sizes before sending.
- Allow the sender to remove a selected file before sending.
- Display clear upload error and success messages.

## 6. Backend API Requirements

Existing contract endpoints (`API_CONTRACTS.md`):

| Endpoint | Purpose |
|---|---|
| `POST /api/v1/conversations/{conversation_id}/attachments/` | Upload an image or file associated with a conversation (`multipart/form-data`, authentication required) |
| `POST /api/v1/conversations/{conversation_id}/messages/` | Send a message, including a message that contains an attachment |
| `GET /api/v1/conversations/{conversation_id}/messages/` | Retrieve a conversation's messages (conversation participants only) |

Confirmed backend rules:

- The actual file is stored in Supabase Storage.
- File references and metadata are stored in PostgreSQL (`message_attachments`).
- The attachment must be associated with the relevant conversation and message.
- Only conversation participants can access conversation messages and attachments.
- File access must be restricted to authorized users.

To be agreed with the Backend team:

- How attachment metadata is returned in the messages response.
- How a secure file URL or download is provided.

## 7. MVP Scope

> **Superseded by the Product Owner decision (preview-only).** The MVP scope is in section 10.1. The list below is the original proposal.

- Importers and Exporters can send images and files in a conversation.
- Importers and Exporters can view and download attachments they receive.
- Attachments are linked to messages through `message_attachments`.
- Attachments remain available in the conversation history.
- Only conversation participants can access attachments.
- Attachments do not depend on the Price Request workflow.
- File type and size validation, once the types and limit are agreed.

## 8. Definition of Done

- Supported file types are documented (currently proposed, pending confirmation).
- Attachment metadata fields are documented and aligned with `message_attachments`.
- The shared send/receive attachment flow for Importers and Exporters is documented.
- Frontend and Backend requirements are identified, with open items listed.
- Open questions are agreed with the Backend team.

## 9. Open Questions

- Which file types are supported?
- What is the maximum file size?
- Is `file_size` stored as a new column, or only validated?
- Is a file uploaded first through `/attachments/` and then linked to a message, or sent together with the message?
- How is a secure file URL or download provided to participants?

## 10. Product Owner Decision: Preview-only (MVP)

### 10.1 MVP scope

- An Importer or Exporter can select a PDF, JPG, JPEG or PNG file (up to 5 MB) in a conversation they participate in, and preview it.
- The file may be saved in Supabase: the file in the private Storage bucket `chat-attachments`, and its metadata in the `conversation_attachment_previews` table.
- A saved file belongs to its uploader's company. It is **not** a message and is **not** linked to one, it does not change the conversation's last activity, and it is **never** shown to the other participant.
- The messages endpoints stay text-only (`API_CONTRACTS.md` §9.3 and §9.4).
- Sending attachments to the recipient (§10.2 of `API_CONTRACTS.md`, section 4.2 here) is out of the MVP.
- The `message_attachments` table is not used in the MVP.

### 10.2 MVP flow

1. The user opens a conversation they participate in.
2. They select a PDF, JPG, JPEG or PNG file. The frontend validates the type and size, and shows a preview.
3. When the file is saved, the frontend sends it to `POST /api/v1/conversations/{conversation_id}/attachments/` (one file per request).
4. The backend checks that the user is a participant, validates the type, size and content, stores the file under a random name in the private bucket, and saves its record owned by the uploader's company.
5. The response returns the file's details and a signed URL that works for one hour.
6. No message is created. The other participant sees nothing.

### 10.3 Access and signed URLs

- Only conversation participants can upload; anyone else gets 404.
- A saved preview is returned only in its uploader's upload response. There is no endpoint that lists saved previews or returns them later.
- The bucket is private. The storage path is not returned as a field (it is visible inside the signed URL; see API_CONTRACTS.md 10.1), and no public URL is created.
- **A signed URL is a bearer link:** anyone who has it can open the file until it expires (one hour). It is given only to the uploader, but it is not technically limited to the uploader.

### 10.4 Answers to the open questions (section 9)

| Question | Answer |
|---|---|
| Which file types are supported? | PDF, JPG, JPEG and PNG (Product Owner decision, section 2). |
| What is the maximum file size? | 5 MB per file (Product Owner decision, section 2). |
| Is `file_size` stored as a new column, or only validated? | Stored in `conversation_attachment_previews.file_size`, and validated. |
| Is a file uploaded first and then linked to a message, or sent with the message? | Neither: attachments are preview-only. A file is uploaded through `/attachments/` and is never linked to a message. |
| How is a secure file URL provided to participants? | A signed URL (one hour) is returned only to the uploader, in the upload response. |

### 10.5 Open decisions (not decided yet)

- **Retention and deletion of saved previews.** No retention period or deletion is defined. Until the Product Owner decides, saved previews are kept indefinitely and users cannot delete them. Consequences: storage keeps growing, including files the user removed from the composer; business documents are kept with no way to delete them; and if a conversation or company row is deleted, its preview rows are deleted but the files stay in Storage. Each record keeps `storage_path` and `created_at`, so a later cleanup or deletion can be added without changing the table.
- **Frontend wording.** The chat composer on `main` said attachments "are previews only and will not be sent or saved". Once files are saved, "or saved" is no longer accurate. This is handled in the frontend task JN-84 (PR #86): the composer uploads each selected file in its own request, shows the result as a private preview in the composer only, never adds it to the message history, and says that files are saved privately and never sent to or shown to the other participant.
- **Frontend upload.** Connecting the composer's preview to the upload endpoint is a separate frontend task.
