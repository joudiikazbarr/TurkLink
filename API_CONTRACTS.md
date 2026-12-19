TurkLink — Initial API Contracts

Task: Define Initial API Contracts
Project: Importer & Exporter Marketplace Platform
Version: 0.1 — Initial Draft
Backend: Django + Django REST Framework
Database: PostgreSQL (Supabase)
API Style: REST
Data Format: JSON
Base URL: "/api/v1/"

---

1. Purpose

This document defines the initial REST API structure for TurkLink, based on:

- JN-19 — Initial System Architecture Documentation.
- JN-22 — UI Feature Data Requirements.

It identifies the API endpoints, HTTP methods, authentication requirements, access permissions, and the operations needed to support the documented platform features.

Scope principle: This document does not introduce fields, statuses, validation rules, or business requirements that are not established in the provided project documents or confirmed implementation requirements.

2. General API Conventions

2.1. Base URL

All endpoints use the following prefix:

"/api/v1/"

2.2. Data Format

- JSON is used for standard API communication.
- Multipart/form-data is used for file uploads.
- Dates and timestamps should use a consistent format.

2.3. Authentication

The platform includes registration, login, and sign-out functionality.

Protected endpoints require an authenticated user.

The specific authentication mechanism is not defined in the provided documents and is therefore not specified in this contract.

2.4. User Roles

The platform supports two roles:

- "importer"
- "exporter"

The backend must enforce role-based permissions.

2.5. Error Handling

The API should return appropriate HTTP status codes for unsuccessful requests, including:

HTTP Status| General meaning
400| Invalid request or input
401| Authentication required or invalid credentials
403| Permission denied
404| Requested resource not found
409| Conflicting request
413| File exceeds the permitted size
415| Unsupported media type
429| Too many requests
500| Internal server error
503| Service temporarily unavailable

Error responses should follow a consistent structure across the API. Validation errors should identify the relevant input field.

3. Authentication APIs

3.1. Register

Endpoint: "POST /api/v1/auth/register/"

Authentication: Not required.

Purpose: Create an Importer or Exporter account.

Request format: JSON.

Common request fields:

Field| Type| Requirement| Description
"full_name"| String| Required| User's full name. Maximum 100 characters.
"email"| String| Required| User's email address.
"password"| String| Required| Account password.
"role"| String| Required| Either "importer" or "exporter".

Exporter-specific field:

Field| Type| Requirement| Description
"company_name"| String| Required for Exporters| Exporter's company name. Maximum 150 characters.

"company_name" is optional for Importer registration and required for Exporter registration.

Example Exporter registration request:

{
  "full_name": "Test User",
  "email": "exporter@example.com",
  "password": "password",
  "role": "exporter",
  "company_name": "ABC Trading Company"
}

Example Importer registration request:

{
  "full_name": "Test User",
  "email": "importer@example.com",
  "password": "password",
  "role": "importer"
}

Registration requirements:

- Registration must support both platform roles.
- An Exporter must provide a non-empty "company_name".
- Whitespace-only company names must be rejected.
- "company_name" must not exceed 150 characters.
- "full_name" must not exceed 100 characters.
- Validation errors must be associated with the relevant field, such as "company_name" or "full_name".
- During Exporter registration, the backend creates the User, Profile, and Company records.
- The Profile must be linked to the newly created User.
- The Company must be linked to the newly created Profile.
- The Company's initial "verification_status" must be "pending".
- User, Profile, and Company creation must be handled as one atomic operation to prevent incomplete registration records.
- Importer registration must continue to work without "company_name".

3.2. Login

Endpoint: "POST /api/v1/auth/login/"

Authentication: Not required.

Purpose: Authenticate an existing user and establish an authenticated session.

3.3. Logout

Endpoint: "POST /api/v1/auth/logout/"

Authentication: Required.

Purpose: Allow an authenticated user to sign out.

3.4. Authentication Requirements

- Registration and login must be available to users who are not authenticated.
- Protected resources must not be accessible to signed-out users.
- Authentication failures must be handled appropriately.

4. Product APIs

4.1. Browse Products

Endpoint: "GET /api/v1/products/"

Purpose: Retrieve products available on the platform.

Access: Importer.

4.2. Product Details

Endpoint: "GET /api/v1/products/{product_id}/"

Purpose: Retrieve the details of a selected product.

Access: Importer.

4.3. Add Product

Endpoint: "POST /api/v1/products/"

Authentication: Required.

Role: Exporter only.

Purpose: Allow an Exporter to add a product.

4.4. Manage Own Products

List own products

"GET /api/v1/products/my-products/"

Update a product

"PATCH /api/v1/products/{product_id}/"

Delete a product

"DELETE /api/v1/products/{product_id}/"

Authentication: Required.
Role: Exporter only.

Ownership rule: An Exporter can manage only their own products.

5. Exporter APIs

5.1. View Exporter Profile

Endpoint: "GET /api/v1/exporters/{exporter_id}/"

Purpose: Retrieve an Exporter's profile.

This supports the Exporter Profile feature and allows Importers to access the Exporter's profile.

6. Search and Comparison APIs

6.1. Search and Filter Products

Endpoint: "GET /api/v1/products/"

Purpose: Search and filter available products.

Search and filtering are supported through the same product-listing endpoint.

6.2. Compare Products

Endpoint: "POST /api/v1/products/compare/"

Purpose: Retrieve selected products for comparison.

Important requirements:

- Products from different Exporters must be supported.
- Products from different categories must be supported.
- Comparison must not be restricted to products from the same Exporter or category.

7. Price Request APIs

7.1. Submit Price Request

Endpoint: "POST /api/v1/price-requests/"

Authentication: Required.

Role: Importer only.

Purpose: Submit a Price Request for a selected product.

Important requirements:

- Each Price Request must be associated with exactly one product.
- The associated Exporter is determined by the selected product.
- The Importer is the authenticated user.
- A Shopping Cart must not create a combined or collective Price Request.

7.2. View My Price Requests

Endpoint: "GET /api/v1/price-requests/my-requests/"

Authentication: Required.

Role: Importer only.

Purpose: Retrieve Price Requests submitted by the authenticated Importer.

7.3. View Received Price Requests

Endpoint: "GET /api/v1/price-requests/received/"

Authentication: Required.

Role: Exporter only.

Purpose: Retrieve Price Requests associated with the Exporter's products.

7.4. Price Request Details

Endpoint: "GET /api/v1/price-requests/{request_id}/"

Authentication: Required.

Access: The associated Importer and Exporter only.

Scope restriction: Price Requests must not be treated as Orders. Orders Management is outside the documented MVP scope.

8. Shopping Cart APIs — Should Have

8.1. View Cart

Endpoint: "GET /api/v1/cart/"

Authentication: Required.

Role: Importer only.

8.2. Add Product to Cart

Endpoint: "POST /api/v1/cart/items/"

Authentication: Required.

Role: Importer only.

8.3. Remove Product from Cart

Endpoint: "DELETE /api/v1/cart/items/{item_id}/"

Authentication: Required.

Role: Importer only.

Important: The Shopping Cart must not provide a combined Price Request operation.

9. Messaging APIs

9.1. List Conversations

Endpoint: "GET /api/v1/conversations/"

Authentication: Required.

Purpose: Retrieve the authenticated user's conversations.

9.2. Start a Conversation

Endpoint: "POST /api/v1/conversations/"

Authentication: Required.

Purpose: Start a conversation between an Importer and an Exporter.

A conversation can be initiated from:

- A Product Details page.
- An Exporter Profile.

Important requirements:

- An Importer can start a conversation without submitting a Price Request.
- Starting a conversation from an Exporter Profile does not require a product reference.
- Chat must remain independent of the Price Request workflow.

9.3. View Conversation Messages

Endpoint: "GET /api/v1/conversations/{conversation_id}/messages/"

Authentication: Required.

Access: Conversation participants only.

Purpose: Retrieve the messages belonging to a conversation.

9.4. Send Message

Endpoint: "POST /api/v1/conversations/{conversation_id}/messages/"

Authentication: Required.

Access: Conversation participants only.

Purpose: Send a text message within a conversation.

The messaging functionality must support text messages, images, and files as described in the project requirements.

10. File Upload APIs

10.1. Upload Chat Attachment

Endpoint: "POST /api/v1/conversations/{conversation_id}/attachments/"

Authentication: Required.

Content-Type: "multipart/form-data"

Purpose: Upload an image or file associated with a conversation.

Storage architecture:

- The actual file is stored in Supabase Storage.
- File references and associated metadata are stored in PostgreSQL.
- File access must be restricted to authorized users.

10.2. Attach File to Message

Endpoint: "POST /api/v1/conversations/{conversation_id}/messages/"

Purpose: Send a message containing an attachment.

The attachment must be associated with the relevant conversation and message.

11. Profile APIs — Should Have

11.1. View Own Profile

Endpoint: "GET /api/v1/profile/"

Authentication: Required.

Purpose: Retrieve the authenticated user's profile.

11.2. Update Own Profile

Endpoint: "PATCH /api/v1/profile/"

Authentication: Required.

Purpose: Update the authenticated user's profile.

Ownership rule: Users can update only their own profiles.

12. Notifications APIs — Should Have

12.1. List Notifications

Endpoint: "GET /api/v1/notifications/"

Authentication: Required.

Purpose: Retrieve notifications belonging to the authenticated user.

12.2. Mark Notification as Read

Endpoint: "PATCH /api/v1/notifications/{notification_id}/read/"

Authentication: Required.

Purpose: Update the read state of a notification belonging to the authenticated user.

13. Settings APIs — Should Have

13.1. View Settings

Endpoint: "GET /api/v1/settings/"

Authentication: Required.

Purpose: Retrieve the authenticated user's account settings.

13.2. Update Settings

Endpoint: "PATCH /api/v1/settings/"

Authentication: Required.

Purpose: Update the authenticated user's account settings.

14. Dashboard APIs

14.1. Retrieve Dashboard Information

Endpoint: "GET /api/v1/dashboard/summary/"

Authentication: Required.

Purpose: Retrieve dashboard information according to the authenticated user's role.

The response must support the appropriate Importer or Exporter dashboard.

Dashboard information must not introduce Orders Management functionality.

15. Security and Authorization Rules

The backend must enforce the following rules:

1. Protected resources require authentication.
2. Importers and Exporters must have role-appropriate permissions.
3. Exporters can manage only their own products.
4. Exporters can access only Price Requests associated with their products.
5. Importers can access only their own Price Requests.
6. Only conversation participants can access conversation messages and attachments.
7. Users can update only their own profiles and settings.
8. Users can access only their own notifications and Shopping Cart.
9. File access must be authorized.
10. Unauthorized access attempts must be handled appropriately.

16. MVP Scope Restrictions

The API design must preserve the documented MVP scope.

The following features are outside the current MVP scope:

- Orders Management.
- Multi-language Support.
- AI Product Recommendations.
- AI Translation.
- Collective Price Requests from the Shopping Cart.
- Mandatory Price Request before starting a conversation.
- Restricting product comparison to the same Exporter or category.

17. Document Status

This document represents the initial API contract proposal for TurkLink.

It translates the documented UI features and system architecture into a proposed REST API structure.

Only requirements supported by JN-19, JN-22, and confirmed implementation requirements are included. Details that are not specified in those documents have intentionally not been invented or added as requirements.

Document Status: Initial Draft — Based on JN-19 and JN-22, with confirmed Exporter Registration requirements.