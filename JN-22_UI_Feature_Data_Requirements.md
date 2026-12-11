# TurkLink — JN-22 UI Feature Data Requirements

**Jira Task:** JN-22 — Prepare Data Requirements for Each UI Feature  
**Project:** Importer & Exporter Marketplace Platform  
**Document Format:** Markdown (`.md`)  
**Scope:** UI data requirements for the 19 pages/features specified for JN-22, within the approved MVP.

---

## 1. Purpose

This document defines the data requirements for each page/feature listed in the JN-22 requirements supplied by the team. Each page uses the exact five-column structure requested:

1. Page / Feature Name
2. Required Data
3. User Input
4. Displayed Data
5. Required Operations

The requirements are based on:
- the approved Project Requirements Brief supplied for TurkLink;
- the detailed 19-page/feature checklist supplied by Zainab for JN-22;
- the actual frontend source files in the supplied TurkLink project ZIP.

### How to read implementation notes

Where useful, the **Required Operations** column includes a short implementation note:
- **Current prototype:** behavior found in the supplied source code.
- **Not implemented in supplied source:** required behavior was not found in the supplied source snapshot.
- **Needs clarification:** the brief/checklist does not specify the exact field, rule, or behavior. It is not invented here.

A requirement can be approved for the MVP even when it is not implemented in the current prototype.

## 2. Scope rules to preserve

- The platform has two roles: **Importer** and **Exporter**.
- Importers browse products, search/filter, view details, compare products, submit individual Price Requests, and communicate with Exporters.
- Exporters add/manage their own products, receive Price Requests, and communicate with Importers.
- A Price Request is associated with one specific product. Each product has an independent Price Request.
- The Shopping Cart must not create a collective or combined Price Request.
- Importers can start a conversation from Product Details or an Exporter Profile without submitting a Price Request first.
- Chat is independent of the Price Request workflow.
- Conversations must be saved and accessible when users return.
- Users can exchange text messages, images, and files through chat.
- Product comparison must allow products from different Exporters and different categories.
- Exporters must be able to view incoming Price Requests.

### Explicit exclusions

Do not add the following as MVP features:
- Orders Management.
- Multi-language Support.
- AI Product Recommendations.
- AI Translation.
- Collective/combined Price Request from the Shopping Cart.
- Requiring a Price Request before starting a chat.
- Restricting product comparison to the same category or the same Exporter.

**Important:** Price Requests are included in the MVP. Orders Management is excluded. A Price Request must not be described as an Order.

---


---

## 3. User Stories

The following user stories express the user goals covered by the approved project brief and Zainab's 19-page checklist. They describe the expected user-facing outcomes only; they do not define API endpoints, database schemas, or backend contracts.

### 3.1 Importer User Stories

| ID | User Story | Expected Outcome |
|---|---|---|
| IMP-01 | As an Importer, I want to register with an Importer account so that I can access the marketplace as an Importer. | The account is created with the Importer role and clear validation feedback is shown. |
| IMP-02 | As an Importer, I want to sign in and sign out so that I can access my account and end my session safely. | Valid credentials open the Importer experience; invalid credentials show an error; signing out ends the session and protected pages are no longer accessible. |
| IMP-03 | As an Importer, I want to browse available products so that I can discover products offered by Exporters. | Available products are shown with the agreed basic information and can be opened. |
| IMP-04 | As an Importer, I want to search for products by name and apply the agreed filters so that I can find relevant products. | Matching products are displayed and a clear no-results state appears when nothing matches. |
| IMP-05 | As an Importer, I want to view a product's details and its associated Exporter so that I can evaluate the product and its source. | Product information and associated Exporter information are displayed, with entry points to Price Request and Chat. |
| IMP-06 | As an Importer, I want to compare selected products from different Exporters and categories so that I can evaluate alternatives side by side. | Selected products can be compared without restricting the comparison to one Exporter or one category. |
| IMP-07 | As an Importer, I want to submit a Price Request for one specific product so that I can request pricing for that product. | Each submitted request is linked to exactly one product and the UI confirms success or explains failure. |
| IMP-08 | As an Importer, I want to add and remove products in my Shopping Cart so that I can keep track of products I am considering. | Cart contents are shown; each product remains eligible for its own separate Price Request; no combined request is created. |
| IMP-09 | As an Importer, I want to start a conversation from Product Details or an Exporter Profile without first submitting a Price Request so that I can ask questions directly. | Chat can be opened independently of the Price Request workflow. |
| IMP-10 | As an Importer, I want to send and receive text messages, images, and files so that I can communicate product-related information. | Messages and supported attachments can be exchanged and remain available when the conversation is reopened. |
| IMP-11 | As an Importer, I want to view my conversations, notifications, profile, and settings so that I can manage my marketplace activity and account. | Existing conversations remain accessible; relevant notifications are distinguishable as new or viewed; profile and agreed settings can be viewed/updated. |

### 3.2 Exporter User Stories

| ID | User Story | Expected Outcome |
|---|---|---|
| EXP-01 | As an Exporter, I want to register with an Exporter account so that I can use the marketplace as an Exporter. | The account is created with the Exporter role and clear validation feedback is shown. |
| EXP-02 | As an Exporter, I want to sign in and sign out so that I can access my account and end my session safely. | Valid credentials open the Exporter experience; invalid credentials show an error; signing out ends the session and protected pages are no longer accessible. |
| EXP-03 | As an Exporter, I want to add a product so that Importers can discover what I offer. | Valid product information can be saved and the UI confirms success or explains validation/save failure. |
| EXP-04 | As an Exporter, I want to view, edit, and delete my own products so that I can keep my product information up to date. | The Exporter can manage only products they own and cannot edit or delete another Exporter's products. |
| EXP-05 | As an Exporter, I want to view incoming Price Requests and identify the associated product and Importer so that I can respond to requests. | Each incoming request is associated with one product and the relevant Importer is identifiable under the approved access rules. |
| EXP-06 | As an Exporter, I want to view and continue conversations with Importers so that I can communicate about products. | Existing conversations can be reopened and chat remains independent of Price Requests. |
| EXP-07 | As an Exporter, I want to exchange text messages, images, and files so that I can share information with Importers. | Supported messages and attachments can be sent/received and remain available in conversation history. |
| EXP-08 | As an Exporter, I want to view my notifications, profile, and settings so that I can manage my account and marketplace activity. | Relevant notifications are shown; the Exporter can view/update permitted profile information and agreed settings. |

### 3.3 Shared User Stories

| ID | User Story | Expected Outcome |
|---|---|---|
| SH-01 | As a registered user, I want the system to recognize whether I am an Importer or Exporter so that I see the features and information appropriate to my role. | Role-appropriate access is provided and unauthorized role-specific data/actions are restricted. |
| SH-02 | As a signed-in user, I want my conversations to be saved so that I can reopen them and access previous messages. | Conversation history remains available to its participants when they return. |
| SH-03 | As a signed-in user, I want clear feedback when an action succeeds or fails so that I understand the result of my action. | Success, validation, empty, loading, and service-error states are communicated clearly and truthfully. |
| SH-04 | As a user, I want my account and session to be protected so that signing out prevents further access to protected pages. | Session handling and role-based access are enforced; unauthorized access is denied. |

### 3.4 User-story scope notes

- These stories cover only the approved MVP features in the project brief and Zainab's checklist.
- Shopping Cart is a **Should Have** item in Zainab's checklist; Notifications and Settings are also marked **Should Have**.
- Chat can begin from Product Details or an Exporter Profile and does not depend on a Price Request.
- Each Price Request concerns one product only. Cart contents must not be submitted as one combined request.
- Orders Management, Multi-language Support, AI Product Recommendations, and AI Translation are excluded.
- No story here specifies an API contract, database design, or implementation technology; those are outside Samar's JN-22 task.

## 4. Page-by-page data requirements

### 1. Registration Page

| Page / Feature Name | Required Data | User Input | Displayed Data | Required Operations |
|---|---|---|---|---|
| Registration Page | Account information required to create a user; account type (Importer or Exporter); required-field rules and validation rules. Exact registration fields beyond those shown in the prototype need confirmation. | Full name, email address, password, and selected account type (Importer or Exporter). | Registration form; account-type choices; validation messages; clear error messages for invalid inputs; registration result/confirmation. | Allow the user to create an account and select Importer or Exporter. Validate required fields and show clear errors. On successful registration, confirm account creation. **Current prototype:** Sign Up collects full name, email, password and role selection, but stores only the name in browser `localStorage`; it does not create a server-side account or persist the role in the saved account record. Real registration is **not implemented** in the supplied source. |

### 2. Login Page

| Page / Feature Name | Required Data | User Input | Displayed Data | Required Operations |
|---|---|---|---|---|
| Login Page | Account credentials; account role associated with the authenticated user; authentication result and validation/error state. | Email address and password. The role selection is visible in the current prototype; the approved login behavior should use the user's registered role. | Login form; validation/error messages; successful sign-in result; appropriate Importer or Exporter dashboard after sign-in. | Authenticate the user's credentials, show an appropriate error for invalid credentials, and redirect to the dashboard appropriate to the user's role. **Current prototype:** Login reads a display name from `localStorage` or derives one from the email and opens the dashboard; it does not verify the password with a backend. The selected role is React state, not retrieved from an authenticated account. Real authentication and role-based redirect are **not implemented** in the supplied source. |

### 3. Sign-out

| Page / Feature Name | Required Data | User Input | Displayed Data | Required Operations |
|---|---|---|---|---|
| Sign-out | Current authenticated session and user identity; session state after sign-out. | User selects the Sign out / Log out action. | Sign-out result; Login page after successful sign-out. | Sign the user out successfully, clear the session, and prevent access to protected pages after sign-out. **Current prototype:** Log out switches the React app back to the authentication screen and clears the displayed user name, but no real authentication session is present or cleared. Protected-route/session enforcement is **not implemented** in the supplied source. |

### 4. Importer Dashboard

| Page / Feature Name | Required Data | User Input | Displayed Data | Required Operations |
|---|---|---|---|---|
| Importer Dashboard | Importer identity/role; relevant product and account information; dashboard summary data; links to Importer features. In the current prototype, statistics and supplier/RFQ content come from local demo data. | Importer selects dashboard navigation items or dashboard actions. | Main Importer dashboard; relevant product/account information; dashboard statistics and available feature navigation. **Current prototype examples:** Active RFQs, Offers Received, Saved Suppliers, Unread Messages; supplier cards; Recent RFQs. | Allow the Importer to access the main dashboard and navigate to the main Importer features. **Current prototype:** Dashboard layout and role-specific labels/statistics are displayed using demo data. Non-Dashboard sidebar destinations generally open a generic placeholder rather than a completed feature page. |

### 5. Browse Products Page

| Page / Feature Name | Required Data | User Input | Displayed Data | Required Operations |
|---|---|---|---|---|
| Browse Products Page | Available product records and the agreed basic product information; associated Exporter information where required by the UI. Exact product-card fields need confirmation. | User opens the product browsing page and selects a product. | Available product list; each product's agreed basic information; empty/loading/error state where applicable. | Allow the Importer to browse available products and open a selected Product Details page. **Current prototype:** The supplied source has demo supplier cards, not a completed product catalogue or Browse Products page. This feature is **not implemented** in the supplied source. |

### 6. Search & Filter Page

| Page / Feature Name | Required Data | User Input | Displayed Data | Required Operations |
|---|---|---|---|---|
| Search & Filter Page | Product names and product attributes needed by the agreed filters; matching product records. The exact filter fields require confirmation. | Search text (including product name) and selected filter values. | Matching product results; active search/filter selections; clear no-results message. | Search by product name, apply the agreed filters, display matching results, and show a clear message when no results are found. **Current prototype:** Global search filters local demo supplier/RFQ arrays; RFQ search/status filtering is local. Product-name search and the approved product filters for a real catalogue are **not implemented** in the supplied source. |

### 7. Product Details Page

| Page / Feature Name | Required Data | User Input | Displayed Data | Required Operations |
|---|---|---|---|---|
| Product Details Page | Selected product information; associated Exporter information; identifiers needed to start a Price Request or conversation for the correct product/Exporter. Exact product and profile fields need confirmation. | Importer opens/selects a product; selects the Price Request or Chat action. | Product information; associated Exporter information; Price Request and Chat entry points. | Display product details and associated Exporter information. Provide access to the Price Request and Chat flows. Chat must be available without a prior Price Request. **Current prototype:** A completed Product Details page is **not implemented** in the supplied source. |

### 8. Compare Products Page

| Page / Feature Name | Required Data | User Input | Displayed Data | Required Operations |
|---|---|---|---|---|
| Compare Products Page | Records for the products selected for comparison; relevant product attributes; product and Exporter identity. Exact comparison attributes and selection limit need confirmation. | Importer selects products to compare and may remove selected products if that control is included. | Relevant product information displayed side by side; product/Exporter identity so each column can be distinguished. | Allow product selection and side-by-side comparison. Allow comparison across different Exporters and different categories. Do not restrict comparison by category or Exporter. **Current prototype:** No completed product comparison page/function is present. The RFQ detail modal's “Compare Offers” button only closes the modal; it is not product comparison. Product comparison is **not implemented** in the supplied source. |

### 9. Submit Price Request Page

| Page / Feature Name | Required Data | User Input | Displayed Data | Required Operations |
|---|---|---|---|---|
| Submit Price Request Page | The specific selected product; required Price Request fields; validation result; submission result. Exact request fields and lifecycle/status values need confirmation. | Importer enters the required Price Request information for one selected product and submits it. | Selected product identity; Price Request form; required-field validation; confirmation message after successful submission; error feedback if submission fails. | Submit a Price Request for one specific product, validate required fields, associate the request with that product only, and show confirmation after successful submission. Exporter must be able to view the incoming request. A cart must not create a combined request. **Current prototype:** Create RFQ modal contains Product name and Quantity inputs, but Submit only closes the modal; it does not validate, save, or send a request. The approved Price Request workflow is **not implemented** in the supplied source. |

### 10. Shopping Cart Page — Should Have

| Page / Feature Name | Required Data | User Input | Displayed Data | Required Operations |
|---|---|---|---|---|
| Shopping Cart Page — Should Have | Selected product records; product identifiers and agreed summary information; separate Price Request association/action for each product. Cart persistence and quantity behavior need confirmation. | Importer adds products, removes products, and selects an individual product for its Price Request. | Products selected in the cart; agreed product summary information; separate Price Request action for each product; empty-cart state. | Allow the Importer to add and remove products. Display selected products. Keep each product's Price Request independent. Never create a collective/combined request from the cart. **Current prototype:** A Shopping Cart page or cart behavior is **not implemented** in the supplied source. |

### 11. Exporter Dashboard

| Page / Feature Name | Required Data | User Input | Displayed Data | Required Operations |
|---|---|---|---|---|
| Exporter Dashboard | Exporter identity/role; relevant account information; own product summary; incoming Price Request summary; messaging access/summary. Exact dashboard metrics need confirmation. | Exporter selects dashboard navigation items or dashboard actions. | Main Exporter dashboard; access to product management, Price Requests, and messaging; relevant account information. **Current prototype examples:** Active Offers, Orders Received, Saved Buyers, Unread Messages are hardcoded demo statistics. | Allow the Exporter to access the main dashboard and navigate to product management, Price Requests, and messaging. **Current prototype:** Dashboard layout changes labels based on the role prop and displays hardcoded demo statistics, but does not provide completed Exporter product-management or incoming Price Request pages. The `Orders Received` demo label must not be interpreted as approval for Orders Management, which is excluded from the MVP. |

### 12. Add Product Page

| Page / Feature Name | Required Data | User Input | Displayed Data | Required Operations |
|---|---|---|---|---|
| Add Product Page | Product fields required by the approved product form; field validation rules; save result. Exact product fields need confirmation. | Exporter enters product information and submits the form. Product image/file input is required only if confirmed in the approved form. | Product-entry form; required-field indicators; validation messages; confirmation after successful submission; failure feedback. | Allow the Exporter to enter product information, validate required fields, save valid products, and display a confirmation after successful submission. **Current prototype:** A completed Add Product page and product-saving operation are **not implemented** in the supplied source. |

### 13. Manage Products Page

| Page / Feature Name | Required Data | User Input | Displayed Data | Required Operations |
|---|---|---|---|---|
| Manage Products Page | Signed-in Exporter identity; products owned by that Exporter; product details; update/delete result. | Exporter selects one of their products, edits product information, or selects Delete. | Only the Exporter's own products; product information; edit form; delete confirmation/result; error feedback. | Allow the Exporter to view, edit, and delete their own products. Prevent the Exporter from editing or deleting another Exporter's products. **Current prototype:** A completed Manage Products page and product ownership/edit/delete operations are **not implemented** in the supplied source. |

### 14. Received Price Requests Page

| Page / Feature Name | Required Data | User Input | Displayed Data | Required Operations |
|---|---|---|---|---|
| Received Price Requests Page | Incoming Price Request records; associated product; Importer identity/details permitted for the Exporter; request information and status if defined. | Exporter opens the received requests list and selects a request. | Incoming Price Requests; associated product for each request; Importer associated with each request; request details available under the approved access rules. | Allow the Exporter to view incoming Price Requests and identify the product and Importer associated with each request. Restrict the list to requests relevant to that Exporter. **Current prototype:** The dashboard contains local demo RFQ rows, but a completed Exporter-specific incoming Price Requests page is **not implemented**. |

### 15. Conversations List Page

| Page / Feature Name | Required Data | User Input | Displayed Data | Required Operations |
|---|---|---|---|---|
| Conversations List Page | Conversations belonging to the signed-in user; conversation participants; conversation history reference and latest information needed for the list. Exact preview/unread fields need confirmation. | User opens the conversations list and selects a conversation. | Existing conversations; participant information; available conversation preview/details as agreed. | Allow users to view existing conversations and open a conversation. Keep previous conversations saved and accessible when users return. **Current prototype:** The dashboard shows a fixed messages count, but no conversation list or persistent chat data is implemented in the supplied source. |

### 16. Chat Details Page

| Page / Feature Name | Required Data | User Input | Displayed Data | Required Operations |
|---|---|---|---|---|
| Chat Details Page | Conversation identity and participants; saved messages; sender identity; message content; image/file attachments; attachment metadata needed to display/access them. | User enters text, sends a message, selects an image/file, and sends the attachment. | Conversation history; sent and received text messages; images and files; previous messages when the conversation is reopened; sending/upload feedback. | Send and receive text messages, images, and files. Save messages and make them accessible when the conversation is reopened. Allow Importers to start conversations from Product Details or Exporter Profile without submitting a Price Request. Chat must remain independent of the Price Request workflow. **Current prototype:** No chat details page, message sending, attachment sharing, or persistent conversation implementation is present in the supplied source. |

### 17. User Profile Page

| Page / Feature Name | Required Data | User Input | Displayed Data | Required Operations |
|---|---|---|---|---|
| User Profile Page | Signed-in user's profile information; role; allowed editable profile fields; save result. Exact profile fields need confirmation. | User edits the profile fields permitted for their role and saves changes. | Current profile information; editable fields; validation feedback; save confirmation or error. | Allow users to view and edit their own profile information and save changes successfully. **Current prototype:** The profile menu contains a Profile item without an action; a User Profile page and profile-editing operation are **not implemented** in the supplied source. |

### 18. Notifications Page — Should Have

| Page / Feature Name | Required Data | User Input | Displayed Data | Required Operations |
|---|---|---|---|---|
| Notifications Page — Should Have | Notifications relevant to the signed-in user; related feature/reference; viewed/unviewed state. Exact notification events and fields need confirmation. | User opens the notifications page and selects a notification. Any mark-as-viewed action depends on the agreed design. | Relevant notifications; related information; distinction between new and previously viewed notifications. | Allow users to view relevant notifications and identify new and previously viewed notifications. **Current prototype:** The dashboard displays a fixed notification count, but no notification list, notification records, or viewed/unviewed behavior is implemented in the supplied source. |

### 19. Settings Page — Should Have

| Page / Feature Name | Required Data | User Input | Displayed Data | Required Operations |
|---|---|---|---|---|
| Settings Page — Should Have | Account settings approved for the MVP; current setting values; validation/save result. The exact settings are not specified in the brief and need confirmation. | User changes the agreed settings and saves them. | Available account settings; current values; save confirmation or error feedback. | Allow users to view account settings, update the agreed settings, and save changes successfully. Do not add Multi-language Support because it is explicitly excluded from the MVP. **Current prototype:** Settings navigation leads to a generic placeholder; a completed Settings page and save operation are **not implemented** in the supplied source. |

---

## 5. Cross-page validation and exceptional cases

The following should be considered when reviewing acceptance criteria for the pages above:

- Required input is missing or invalid.
- Registration uses an email address that is already registered.
- Login credentials are invalid.
- A signed-out user attempts to access a protected page.
- A product is unavailable or cannot be loaded.
- Search/filter returns no matching products.
- Product information is missing in comparison.
- A Price Request submission fails or is repeated.
- A Price Request is associated with the wrong product (must be prevented).
- A cart action attempts to create one combined request (must not be allowed).
- A user attempts to start a chat only after a Price Request; the UI must not impose this restriction.
- A message or attachment fails to send.
- An unsupported or oversized attachment is selected; exact limits need confirmation.
- A conversation cannot be loaded or previous messages are unavailable.
- An Exporter attempts to edit/delete another Exporter's product.
- An Exporter attempts to view another Exporter's Price Request.
- A profile/settings update fails.
- Notifications cannot be loaded.
- Network/service errors occur during data loading or saving.

The UI should show a clear and accurate result for success, validation failure, empty state, loading state, and service failure. It must not display an operation as successful when it has failed.

---

## 6. Source-code review notes

The following observations are based on the supplied TurkLink frontend ZIP, not assumptions about future backend work.

### 6.1 Files reviewed

- `frontend/src/App.jsx`
- `frontend/src/components/Dashboard.jsx`
- `frontend/src/data/dashboardDemoData.js`
- `frontend/src/components/BrandLogo.jsx`
- `frontend/src/components/Icon.jsx`
- `frontend/src/main.jsx`
- Related supplied CSS files.

### 6.2 Current implementation findings

**Authentication (`App.jsx`)**
- The current UI provides Login and Sign Up modes.
- Sign Up collects Full Name, Email Address, Password, and a role selection (Importer/Exporter).
- The code stores only the submitted name in browser `localStorage` under an email-derived key. It does not create a server-side account.
- The selected role is component state and is not saved with the account name.
- Login does not verify the password with a backend/authentication service. It retrieves a saved display name or derives one from the email, then opens the dashboard.
- Remember me only changes React state; it does not implement persistent login.
- Forgot password links to `#forgot-password`; no password-reset flow is implemented.
- Sign-out returns the app to the authentication screen and clears the displayed user name, but there is no real server session in the supplied source.
- No protected-route/session enforcement is implemented in the supplied source.

**Dashboard (`Dashboard.jsx`)**
- Dashboard content and labels change based on the `role` prop.
- Importer and Exporter statistics are displayed using local demo data.
- The sidebar includes Dashboard, Find Suppliers/Find Buyers, Products, My RFQs, Messages, Saved Suppliers, Orders & Logistics, Analytics, and Settings.
- Non-Dashboard navigation destinations render a generic placeholder page in the supplied source.
- The profile menu's Profile item has no action; Log out does.
- Notification and message counts are fixed display values; no notification or conversation list is implemented.
- Dashboard global search operates on local supplier and RFQ demo arrays. RFQ search/status filtering also uses local data.
- The language selector and EN/AR/TR dashboard buttons do not implement actual translation/RTL behavior.

**Demo data (`dashboardDemoData.js`)**
- The file explicitly says the data is demo fixtures to be replaced with API-backed data when a backend is available.
- Supplier cards contain demo name, city, rating, review count, category, lead time, and image information.
- RFQ demo rows contain ID, product, category, quantity, status, offer count, date, and icon.
- Importer/Exporter statistics are hardcoded demo values. The Exporter demo label `Orders Received` must not be treated as approval for Orders Management, which is excluded from the MVP.

**Other observed prototype controls**
- Supplier View Profile and View All controls do not have completed actions.
- The Create RFQ / Create Offer modal has Product name and Quantity inputs, but Submit only closes the modal; it does not validate or save/send a request.
- The RFQ details modal shows demo details. Its Compare Offers button only closes the modal; it does not implement product comparison.
- The AI recommendations panel contains static demo content and does not implement an AI recommendation workflow. AI Product Recommendations are excluded from the MVP.

### 6.3 Features not implemented in the supplied source snapshot

The supplied source does not contain completed implementations for:
- Browse Products and Product Details pages.
- Product-name search/filter against a real product catalogue.
- Product comparison.
- Individual Price Request submission and Exporter received Price Requests view.
- Shopping Cart.
- Conversations List and Chat Details.
- Image/file sharing in chat.
- User Profile editing.
- Notifications page/data.
- Settings page/save behavior.
- Real authentication, server-side registration, session clearing, and protected-page enforcement.

These are requirements from the supplied JN-22 checklist and Project Requirements Brief. This implementation note refers only to the supplied source snapshot; it does not rule out separate work not included in that ZIP.

---

## 7. Clarifications needed before final acceptance criteria

The following details are not fully specified in the supplied brief/checklist and should be confirmed rather than invented:

1. Exact registration fields for Importer and Exporter.
2. Exact product fields required for Add Product, Browse Products, and Product Details.
3. Exact filters supported by Search & Filter.
4. Minimum/maximum number of products allowed in Compare Products and the attributes shown.
5. Exact Price Request form fields and request statuses.
6. Exact profile fields each role can view/edit.
7. Exact settings included in the MVP.
8. Which events create notifications and how viewed/unviewed status works.
9. Allowed image/file types and maximum attachment size.
10. Whether cart contents persist between sessions and whether quantity can be edited.
11. Product deletion behavior and any confirmation step.
12. Whether any additional message controls (such as edit/delete/read receipts) are in scope; do not assume these are included.

All proposed requirements must remain within the approved MVP scope. Any new feature or scope change must be discussed with the Product Owner before being added.

---


---

## 8. Acceptance Criteria Review and Feedback

This section provides JN-22 review feedback so the team can turn the documented requirements into testable acceptance criteria. The criteria below are grounded in the approved brief and Zainab's checklist. Where the brief does not define an exact field, threshold, or policy, that item is marked for Product Owner/team confirmation instead of being invented.

| Feature / Page | Acceptance-criteria feedback / testable checks |
|---|---|
| Registration | Verify required fields; verify Importer and Exporter role choices; verify invalid/missing values produce clear errors; verify successful registration confirms the result. Confirm the exact required fields and duplicate-email behavior. |
| Login | Verify valid credentials sign in; invalid credentials show a clear error; successful sign-in opens the correct role experience. Confirm whether role is selected at registration only or can be changed later (do not assume it can). |
| Sign-out | Verify sign-out ends the session; verify a signed-out user cannot reopen protected pages using browser navigation. |
| Importer Dashboard | Verify an Importer can reach the dashboard and the relevant Importer feature navigation. Confirm which dashboard summary metrics are approved; do not treat demo numbers as live requirements. |
| Browse Products | Verify available products are listed; each card shows the agreed basic information; selecting a product opens its details. Confirm the exact card fields and empty/loading/error states. |
| Search & Filter | Verify search by product name; verify each approved filter can be applied; verify matching results update; verify a clear no-results state. Confirm the filter list and combination behavior. |
| Product Details | Verify the selected product and associated Exporter information are displayed; verify both Price Request and Chat entry points are available; verify Chat does not require a Price Request. Confirm the exact detail fields. |
| Compare Products | Verify selected products appear side by side; verify products from different Exporters and categories can be compared. Confirm the comparison attributes and selection limit. |
| Submit Price Request | Verify a request is linked to exactly one selected product; verify required form inputs; verify validation and success/failure feedback; verify one product's request is not combined with another. Confirm form fields and request statuses. |
| Shopping Cart — Should Have | Verify products can be added and removed; verify selected products are displayed; verify each product has an independent Price Request path; verify no collective request action exists. Confirm quantity handling and whether cart contents persist. |
| Exporter Dashboard | Verify an Exporter can reach the dashboard and access product management, received Price Requests, and messaging. Confirm which dashboard metrics are approved. |
| Add Product | Verify required product information is validated; valid product information can be saved; success/failure feedback is shown. Confirm exact product fields and validation rules. |
| Manage Products | Verify an Exporter sees their own products; can edit/delete their own products; cannot edit/delete another Exporter's products. Confirm delete confirmation/soft-delete behavior if applicable. |
| Received Price Requests | Verify the Exporter sees only requests relevant to them; each request identifies its product and the associated Importer under approved access rules. Confirm status values and available response actions. |
| Conversations List | Verify the signed-in user sees their existing conversations; selecting one opens the correct conversation; previous conversations remain accessible. Confirm list preview and unread indicators if required. |
| Chat Details | Verify text messages, images, and files can be sent/received; verify message history is saved and available after reopening; verify an Importer can start chat from Product Details or Exporter Profile without a Price Request. Confirm attachment types/size limits. |
| User Profile | Verify a user can view and edit permitted profile information; valid changes save; invalid changes show errors. Confirm exact editable fields for each role. |
| Notifications — Should Have | Verify relevant notifications are listed; verify new and previously viewed notifications are distinguishable. Confirm which events generate notifications and how a notification becomes viewed. |
| Settings — Should Have | Verify approved settings are displayed; verify permitted changes can be saved and failures are reported. Confirm the exact settings in scope; do not add multi-language support. |

### 8.1 Cross-feature acceptance criteria

The team should also verify the following end-to-end rules:

1. **Role access:** Importer-only and Exporter-only pages/actions are available only to the appropriate role.
2. **Product ownership:** An Exporter cannot modify or delete another Exporter's product.
3. **Price Request integrity:** Every Price Request is tied to one and only one product; the associated Exporter can identify the product and Importer.
4. **Cart separation:** The Shopping Cart does not create a combined or collective Price Request.
5. **Chat independence:** Chat can be started from Product Details or an Exporter Profile without a Price Request.
6. **Conversation persistence:** Participants can reopen saved conversations and access prior messages.
7. **Truthful feedback:** The interface must not report success if saving, sending, uploading, or loading has failed.
8. **Security and privacy:** Users can access only the data/actions permitted for their role and account; session protection is enforced.
9. **Out-of-scope protection:** No acceptance criterion should introduce Orders Management, Multi-language Support, AI Product Recommendations, or AI Translation into this MVP.

### 8.2 Review feedback to the team

- The checklist identifies the required pages and basic actions, but several field-level details remain undefined. The Product Owner/team should confirm the items listed in Section 7 before treating the corresponding acceptance criteria as final.
- The current frontend ZIP is a prototype with demo/local behavior in several places. Acceptance criteria should describe the required product behavior, not mistake demo data or placeholder controls for completed functionality.
- The term **Price Request** should be used consistently. It must not be replaced with **Order**, because Orders Management is excluded.
- The cart, individual Price Request, and chat workflows should be tested separately to prevent accidental coupling.
- The scope labels **Should Have** for Shopping Cart, Notifications, and Settings should be preserved unless the Product Owner changes their priority.
- API endpoints, request/response payloads, database tables, and schema decisions are not included here; they belong to the separate API/backend workstream, not this JN-22 deliverable.

---

## 9. JN-22 deliverables checklist

| JN-22 expected deliverable | Included |
|---|---|
| User Stories for Importers | Section 3.1 |
| User Stories for Exporters | Section 3.2 |
| User Stories for shared features | Section 3.3 |
| User requirements for each feature | Sections 4.1–4.19 |
| Expected user actions and system responses | Required Operations column for every page |
| Edge cases and exceptional scenarios | Section 5 and feature-specific notes |
| Feedback and clarification for Acceptance Criteria | Section 8 |
| Approved MVP scope preserved | Section 2 and page-specific restrictions |

---

## 10. Source basis

1. **Project Requirements Brief — Importer & Exporter Marketplace Platform**, supplied in the conversation.
2. **JN-22 page/feature requirements supplied by Zainab**, containing the 19 named pages/features and their expected behavior.
3. **TurkLink frontend source ZIP**, including the React/Vite files listed in Section 5.1.

The Zainab-provided 19-page checklist is followed as the page/feature structure for this document. The Project Requirements Brief governs the approved MVP scope. The supplied frontend source is used only to describe current prototype implementation; it does not override the approved requirements.
