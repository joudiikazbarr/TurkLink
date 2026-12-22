# TurkLink --- Initial API Contracts

**Task:** Define Initial API Contracts\
**Project:** Importer & Exporter Marketplace Platform\
**Version:** 0.1 --- Initial Draft\
**Backend:** Django + Django REST Framework\
**Database:** PostgreSQL (Supabase)\
**API Style:** REST\
**Data Format:** JSON\
**Base URL:** `/api/v1/`

------------------------------------------------------------------------

## 1. Purpose

This document defines the initial REST API structure for TurkLink, based
on:

-   JN-19 --- Initial System Architecture Documentation.
-   JN-22 --- UI Feature Data Requirements.

It identifies the API endpoints, HTTP methods, authentication
requirements, access permissions, and the operations needed to support
the documented platform features.

**Scope principle:** This document does not introduce fields, statuses,
validation rules, or business requirements that are not established in
the provided project documents.

## 2. General API Conventions

### 2.1. Base URL

All endpoints use the following prefix:

`/api/v1/`

### 2.2. Data Format

-   JSON is used for standard API communication.
-   Multipart/form-data is used for file uploads.
-   Dates and timestamps should use a consistent format.

### 2.3. Authentication

The platform includes registration, login, and sign-out functionality.

Protected endpoints require an authenticated user.

The specific authentication mechanism is not defined in the provided
documents and is therefore not specified in this contract.

### 2.4. User Roles

The platform supports two roles:

-   `importer`
-   `exporter`

The backend must enforce role-based permissions.

### 2.5. Error Handling

The API should return appropriate HTTP status codes for unsuccessful
requests, including:

  HTTP Status   General meaning
  ------------- ------------------------------------------------
  400           Invalid request or input
  401           Authentication required or invalid credentials
  403           Permission denied
  404           Requested resource not found
  409           Conflicting request
  413           File exceeds the permitted size
  415           Unsupported media type
  429           Too many requests
  500           Internal server error
  503           Service temporarily unavailable

Error responses should follow a consistent structure across the API.

## 3. Authentication APIs

### 3.1. Register

**Endpoint:** `POST /api/v1/auth/register/`

**Authentication:** Not required.

**Purpose:** Create an Importer or Exporter account.

The registration process must support the two platform roles defined in
JN-22.

**Request body (JSON):**

-   `full_name` (required): 1 to 100 characters after surrounding
    whitespace is removed.
-   `email` (required): a valid email address that no existing account
    uses (compared ignoring case).
-   `password` (required): the account password.
-   `role` (required): `importer` or `exporter`.
-   `company_name` (required for Exporters): 1 to 150 characters after
    surrounding whitespace is removed. Ignored for Importers.

**Exporter registration:** the backend creates the user, a profile linked
to the user (with the full name and role), and a company linked to the
profile (with `company_name` and `verification_status` set to
`pending`). All three are saved in one transaction: if any of them
cannot be saved, none is saved.

**Importer registration:** the backend creates only the user.
`company_name` is not required; if it is sent, it is ignored and no
profile or company is created.

**Responses:**

-   `201 Created` with the new account's `email` and `role`.
-   `400 Bad Request` when a field is invalid. Errors are returned per
    field, for example
    `{"company_name": ["Company name is required for exporters."]}`.

### 3.2. Login

**Endpoint:** `POST /api/v1/auth/login/`

**Authentication:** Not required.

**Purpose:** Authenticate an existing user and establish an
authenticated session.

### 3.3. Logout

**Endpoint:** `POST /api/v1/auth/logout/`

**Authentication:** Required.

**Purpose:** Allow an authenticated user to sign out.

### 3.4. Authentication Requirements

-   Registration and login must be available to users who are not
    authenticated.
-   Protected resources must not be accessible to signed-out users.
-   Authentication failures must be handled appropriately.

## 4. Product APIs

### 4.1. Browse Products

**Endpoint:** `GET /api/v1/products/`

**Purpose:** Retrieve products available on the platform.

**Access:** Importer.

### 4.2. Product Details

**Endpoint:** `GET /api/v1/products/{product_id}/`

**Purpose:** Retrieve the details of a selected product.

**Access:** Importer.

### 4.3. Add Product

**Endpoint:** `POST /api/v1/products/`

**Authentication:** Required.

**Role:** Exporter only.

**Purpose:** Allow an Exporter to add a product.

### 4.4. Manage Own Products

**List own products**

`GET /api/v1/products/my-products/`

**Update a product**

`PATCH /api/v1/products/{product_id}/`

**Delete a product**

`DELETE /api/v1/products/{product_id}/`

**Authentication:** Required.\
**Role:** Exporter only.

**Ownership rule:** An Exporter can manage only their own products.

## 5. Exporter APIs

### 5.1. View Exporter Profile

**Endpoint:** `GET /api/v1/exporters/{exporter_id}/`

**Purpose:** Retrieve an Exporter's profile.

This supports the Exporter Profile feature and allows Importers to
access the Exporter's profile.

## 6. Search and Comparison APIs

### 6.1. Search and Filter Products

**Endpoint:** `GET /api/v1/products/`

**Purpose:** Search and filter available products.

Search and filtering are supported through the same product-listing
endpoint.

### 6.2. Compare Products

**Endpoint:** `POST /api/v1/products/compare/`

**Purpose:** Retrieve selected products for comparison.

**Important requirements:**

-   Products from different Exporters must be supported.
-   Products from different categories must be supported.
-   Comparison must not be restricted to products from the same Exporter
    or category.

**Authentication:** Required.

**Role:** Importer only.

**Request body (JSON):**

```json
{
  "product_ids": [12, 37]
}
```

**Request rules:**

-   `product_ids` is required: a list of product IDs (positive whole
    numbers).
-   At least two different products must be selected, since a comparison
    needs "multiple products" (JN-74). No maximum is set, because JN-72
    does not specify one.
-   A repeated ID is counted once.
-   The products may belong to different Exporters and different
    categories.

**Success response:** `200 OK`, the selected products ordered by `id`:

```json
[
  {
    "id": 12,
    "image": "https://<project>.supabase.co/storage/v1/object/sign/product-images/...",
    "name": "Kraft Boxes",
    "category": "Packaging",
    "price": "0.75",
    "currency": "USD",
    "availableQuantity": 5000,
    "measurementUnit": "pcs",
    "availability": "Available",
    "exporterName": "Bosphorus Packaging"
  }
]
```

The fields are the MVP comparison fields approved by the Product Owner
(JN-74, section 3.2.1). `id` links each column to the selected product.

-   `image` is a signed URL for the product image (`products.image_path`)
    that works for one hour, created in the same way as in the product
    list. It is `null` when the product has no image or the link cannot
    be created.
-   `exporterName` is the Exporter's company name, or `null` when the
    Exporter has no company.
-   The Exporter's country and the product description are not
    included, by Product Owner decision.

**Availability rule:** Only available products can be compared, as in
the product list and Product Details. An unavailable product (for
example, one deleted while linked to Price Requests) is treated as not
found.

**Error responses:**

-   `400 Bad Request`: `product_ids` is missing, is not a list, contains
    a value that is not a positive whole number, or has fewer than two
    different products. Field errors are returned under `product_ids`.
-   `403 Forbidden`: the user is not signed in, or is not an Importer:
    `{"detail": "Only importers can compare products."}`.
-   `404 Not Found`: one or more selected products do not exist or are
    unavailable: `{"detail": "One or more selected products were not
    found."}`.

## 7. Price Request APIs

### 7.1. Submit Price Request

**Endpoint:** `POST /api/v1/price-requests/`

**Authentication:** Required.

**Role:** Importer only.

**Purpose:** Submit a Price Request for a selected product.

**Important requirements:**

-   Each Price Request must be associated with exactly one product.
-   The associated Exporter is determined by the selected product.
-   The Importer is the authenticated user. Importers are individuals
    (Product Owner decision N1, Option A): no company is needed. The
    Price Request is saved for the user (`rfqs.buyer_user_id`); any
    buyer or company sent by the client is ignored.
-   One Price Request concerns one product only; combined or collective
    Price Requests are not supported.

### 7.2. View My Price Requests

**Endpoint:** `GET /api/v1/price-requests/my-requests/`

**Authentication:** Required.

**Role:** Importer only.

**Purpose:** Retrieve Price Requests submitted by the authenticated
Importer.

### 7.3. View Received Price Requests

**Endpoint:** `GET /api/v1/price-requests/received/`

**Authentication:** Required.

**Role:** Exporter only.

**Purpose:** Retrieve Price Requests associated with the Exporter's
products.

`importer_name` is the Importer's registered Full Name, or `"Importer"`
when there is none; never the e-mail address (PO decisions E10, R3).

### 7.4. Price Request Details

**Endpoint:** `GET /api/v1/price-requests/{request_id}/`

**Authentication:** Required.

**Access:** The associated Importer and Exporter only.

**Scope restriction:** Price Requests must not be treated as Orders.
Orders Management is outside the documented MVP scope.

## 8. Shopping Cart APIs --- Removed (Out of MVP Scope)

**Product Owner decision:** The Shopping Cart is out of scope for the
MVP. No cart endpoints are part of this contract. Section numbering is
kept so that references to later sections remain valid.

## 9. Messaging APIs

### 9.1. List Conversations

**Endpoint:** `GET /api/v1/conversations/`

**Authentication:** Required.

**Role:** Importer or Exporter (PO decision E1).

**Purpose:** Retrieve the authenticated user's conversations: for an
Importer, the conversations they started; for an Exporter, those of the
Exporter's company. An Exporter without a company gets an empty list.

**Success response:** `200 OK`, newest activity first:

```json
[
  {
    "id": 3,
    "counterpart_name": "Anatolia Textiles",
    "counterpart_role": "exporter",
    "product_id": 12,
    "product_name": "Cotton Fabric",
    "last_activity_at": "2026-12-20T09:30:00Z",
    "unread_count": 2
  }
]
```

-   `counterpart_name` is the Exporter's company name for an Importer,
    and the Importer's Full Name (or `"Importer"`) for an Exporter.
-   `product_id` and `product_name` are `null` for a conversation
    started from an Exporter Profile.
-   There is no message preview (PO decision E3). The list changes only
    when it is loaded again (manual Refresh, no polling: E4).
-   `unread_count`: see 9.5.

### 9.2. Start a Conversation

**Endpoint:** `POST /api/v1/conversations/`

**Authentication:** Required.

**Purpose:** Start a conversation between an Importer and an Exporter.

A conversation can be initiated from:

-   A Product Details page.
-   An Exporter Profile.

**Important requirements:**

-   An Importer can start a conversation without submitting a Price
    Request.
-   Starting a conversation from an Exporter Profile does not require a
    product reference.
-   Chat must remain independent of the Price Request workflow.
-   Importer only (`403` for others): Exporters reply but cannot start
    conversations (PO decision E2). The Importer needs no company
    (Option A).
-   One conversation per Importer and Exporter company (E9): `201
    Created` for a new conversation, `200 OK` with the existing one.

**Success response:** `{"id", "importer_id", "exporter_company_id",
"product_id", "created_at", "updated_at"}`. `importer_id` is the
Importer's user id.

### 9.3. View Conversation Messages

**Endpoint:** `GET /api/v1/conversations/{conversation_id}/messages/`

**Authentication:** Required.

**Access:** Conversation participants only.

**Purpose:** Retrieve the messages belonging to a conversation.

Each message: `{"id", "conversation_id", "message_text", "sender_id",
"sender_name", "sender_role", "sent_at"}`. `sender_id` is the sender's
user id. `sender_name` is the Importer's Full Name (or `"Importer"`), or
the Exporter's company name. Anyone who is not a participant gets `404`.

### 9.4. Send Message

**Endpoint:** `POST /api/v1/conversations/{conversation_id}/messages/`

**Authentication:** Required.

**Access:** Conversation participants only.

**Purpose:** Send a text message within a conversation.

**Request body:** `message_text` (required).

**Message length (Product Owner decision):** `message_text` is trimmed of
surrounding whitespace first and must then contain 1 to 1024 characters.
An empty message, or one longer than 1024 characters, returns
`400 Bad Request` and no message is saved.

The messaging functionality must support text messages, images, and
files as described in the project requirements.

### 9.5. Unread Message Count

**Endpoint:** `GET /api/v1/conversations/unread-count/`

**Authentication:** Required.

**Purpose:** The total of unread messages over the user's conversations
(PO decision N10): `{"unread_count": 3}`.

A message is unread for a user when the other participant sent it and its
id is newer than the user's own read marker (9.6). The user's own messages
and attachment previews never count. Messages that existed when unread
counts were introduced are counted as read. Counts are correct as of the
request; they are not pushed.

### 9.6. Mark Messages as Read

**Endpoint:** `POST /api/v1/conversations/{conversation_id}/read/`

**Authentication:** Required (session and CSRF token).

**Access:** Conversation participants only (`404` for anyone else).

**Request body:** `{"last_read_message_id": 41}`: the newest message the
user has seen. It must be a message of this conversation (`400`
otherwise).

**Success response:** `200 OK`:
`{"conversation_id": 3, "unread_count": 0}`.

-   The marker only moves forward; an older id changes nothing.
-   Each side has its own marker. It is never shown to the other
    participant (read receipts are not part of the MVP).

## 10. File Upload APIs

**Product Owner decision (JN-81):** chat attachments are **preview-only**,
and saving them in Supabase is allowed. A saved file is a preview that
belongs to its uploader: it is not sent as a message and is not shown to
the other participant. Sending attachments to the recipient is not part
of the MVP.

### 10.1. Upload Attachment Preview

**Endpoint:**
`POST /api/v1/conversations/{conversation_id}/attachments/`

**Authentication:** Required (session and CSRF token).

**Access:** Conversation participants only (the conversation's Importer
or a member of its Exporter company). Anyone else gets `404`, as for a
conversation that does not exist.

**Content-Type:** `multipart/form-data`

**Request:** exactly one file, in the field `file`.

**File rules (Product Owner decision):**

-   Allowed types: PDF (`.pdf`), JPG/JPEG (`.jpg`, `.jpeg`) and PNG
    (`.png`). All other types are refused.
-   Maximum size: 5 MB per file. Empty files are refused.
-   The file's content must match its extension; the type sent by the
    client is not trusted.
-   One file per request. A request with more than one file is refused.

**What the upload does:**

-   Stores the file in the private Supabase Storage bucket
    `chat-attachments`, under a random name.
-   Saves its metadata in the `conversation_attachment_previews` table,
    owned by the uploader (`uploader_user_id`).
-   Does **not** create a message, does **not** change the
    conversation's last activity, and is **never** returned by the
    messages endpoints (9.3, 9.4) or to the other participant.

**Success response:** `201 Created`

```json
{
  "id": 12,
  "conversation_id": 3,
  "file_name": "Offer.pdf",
  "file_type": "application/pdf",
  "file_size": 48213,
  "created_at": "2026-12-20T09:30:00Z",
  "url": "https://<project>.supabase.co/storage/v1/object/sign/chat-attachments/..."
}
```

-   `url` is a signed URL for the file that works for up to one hour
    (3600 seconds). It is `null` when the link cannot be created.
-   **Storage path:** the file's storage path is not returned as a
    separate field. It is, however, visible inside the signed URL, as in
    every Supabase signed URL
    (`.../storage/v1/object/sign/chat-attachments/conversations/{conversation_id}/{uploader_user_id}/{random name}.{ext}?token=...`).
    The path contains only the conversation id, the uploader's own user
    id and a random file name. It does not open the file: the bucket is
    private and a valid token is needed.
-   **A signed URL is a bearer link:** anyone who has it can open the
    file until it expires, up to one hour. It is returned only in the
    uploader's own upload response, but it is not technically limited to
    the uploader, so it should not be shared, stored or logged.
-   The response never contains the Supabase Secret Key, also when an
    error occurs.
-   There is no endpoint that lists or returns saved previews later.

**Error responses:**

-   `400 Bad Request`: no file, more than one file, an unsupported type,
    an empty file, a file over 5 MB, or content that does not match the
    extension. Errors are returned under `file`.
-   `403 Forbidden`: not signed in, or missing CSRF token.
-   `404 Not Found`: the conversation does not exist or the user is not
    a participant: `{"detail": "Conversation not found."}`.
-   `415 Unsupported Media Type`: the body is not `multipart/form-data`.
-   `503 Service Unavailable`: attachment previews are not available
    because the `conversation_attachment_previews` table has not been
    created yet: `{"detail": "Attachment previews are not available right
    now. Please try again later."}`. The uploaded file is removed again.
    The messages endpoints are not affected.
-   `500 Internal Server Error`: the file could not be saved:
    `{"detail": "The file could not be saved. Please try again."}`.
    Nothing is kept: an uploaded file is removed from storage when its
    record cannot be saved (if the removal itself fails, it is logged).

**Retention and deletion:** not defined yet. Saved previews are kept
until the Product Owner decides on a retention or deletion policy; there
is no endpoint to delete them.

### 10.2. Attach File to Message --- Out of MVP Scope

Sending a message that contains an attachment is **not** part of the MVP
(Product Owner decision: preview-only). The messages endpoints (9.3, 9.4)
handle text only: `message_text` is required and messages have no
attachment fields.

## 11. Profile APIs --- Should Have

### 11.1. View Own Profile

**Endpoint:** `GET /api/v1/profile/`

**Authentication:** Required.

**Purpose:** Retrieve the authenticated user's profile.

### 11.2. Update Own Profile

**Endpoint:** `PATCH /api/v1/profile/`

**Authentication:** Required.

**Purpose:** Update the authenticated user's profile.

**Ownership rule:** Users can update only their own profiles.

## 12. Notifications APIs --- Should Have

### 12.1. List Notifications

**Endpoint:** `GET /api/v1/notifications/`

**Authentication:** Required.

**Purpose:** Retrieve notifications belonging to the authenticated user.

### 12.2. Mark Notification as Read

**Endpoint:** `PATCH /api/v1/notifications/{notification_id}/read/`

**Authentication:** Required.

**Purpose:** Update the read state of a notification belonging to the
authenticated user.

## 13. Settings APIs --- Should Have

### 13.1. View Settings

**Endpoint:** `GET /api/v1/settings/`

**Authentication:** Required.

**Purpose:** Retrieve the authenticated user's account settings.

### 13.2. Update Settings

**Endpoint:** `PATCH /api/v1/settings/`

**Authentication:** Required.

**Purpose:** Update the authenticated user's account settings.

## 14. Dashboard APIs

### 14.1. Retrieve Dashboard Information

**Endpoint:** `GET /api/v1/dashboard/summary/`

**Authentication:** Required.

**Purpose:** Retrieve dashboard information according to the
authenticated user's role.

The response must support the appropriate Importer or Exporter
dashboard.

Dashboard information must not introduce Orders Management
functionality.

## 15. Security and Authorization Rules

The backend must enforce the following rules:

1.  Protected resources require authentication.
2.  Importers and Exporters must have role-appropriate permissions.
3.  Exporters can manage only their own products.
4.  Exporters can access only Price Requests associated with their
    products.
5.  Importers can access only their own Price Requests.
6.  Only conversation participants can access conversation messages and
    upload attachment previews. A saved preview is returned only to its
    uploader and never to the other participant.
7.  Users can update only their own profiles and settings.
8.  Users can access only their own notifications.
9.  File access must be authorized.
10. Unauthorized access attempts must be handled appropriately.

## 16. MVP Scope Restrictions

The API design must preserve the documented MVP scope.

The following features are outside the current MVP scope:

-   Orders Management.
-   Multi-language Support.
-   AI Product Recommendations.
-   AI Translation.
-   Shopping Cart (Product Owner decision).
-   Collective or combined Price Requests.
-   Mandatory Price Request before starting a conversation.
-   Restricting product comparison to the same Exporter or category.

## 17. Document Status

This document represents the initial API contract proposal for TurkLink.

It translates the documented UI features and system architecture into a
proposed REST API structure.

Only requirements supported by JN-19 and JN-22 are included. Details
that are not specified in those documents have intentionally not been
invented or added as requirements.

**Document Status:** Initial Draft --- Based on JN-19 and JN-22.
