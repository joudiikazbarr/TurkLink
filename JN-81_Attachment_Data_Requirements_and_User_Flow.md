# JN-81 Attachment Data Requirements and User Flow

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

The requirements confirm that **images and files** can be shared through chat. The exact supported file types are **not yet confirmed**. `JN-22` lists "Confirm attachment types/size limits" as an open verification item.

**Proposal (not an existing requirement):** the following file types were proposed in the first draft of this document and still need to be agreed with the team:

| File Type | Extensions |
|---|---|
| PDF | .pdf |
| Images | .jpg, .jpeg, .png, .webp |
| Excel | .xlsx, .xls |
| Word | .docx |

Maximum file size: to be confirmed with the Backend team.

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

Proposals (not existing requirements):

- Only the agreed file types can be selected.
- Files above the agreed maximum size are rejected.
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
