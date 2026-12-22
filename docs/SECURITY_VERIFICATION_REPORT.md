# JN-122 -- Security and Access Control Verification Report

**Project:** TurkLink  
**Task:** JN-122 Verify Security and Access Control  
**Responsible:** Development Team  
**Verification date:** 22 December 2026  
**Version tested:** `main` at commit `1cdf303`  
**Status:** All applicable rules in `API_CONTRACTS.md` section 15 were checked locally, with evidence (section 5). The JN-122 Acceptance Criteria and Definition of Done have not yet been confirmed from Jira, so the task is **not yet confirmed complete**. Remaining limits are listed in section 6. No application code was changed.

## 1. Overview

This report checks authentication, authorization, role-based access and data access restrictions against the backend security rules in `API_CONTRACTS.md` section 15 ("Security and Authorization Rules"). Each rule is given one of these results:

- **Verified:** checked, with the evidence listed.
- **Not in the MVP:** the feature is outside the MVP by Product Owner decision, and the application has no endpoint for it.
- **Not currently testable:** the application has no feature yet that the rule could be tested on, or the check needs the deployed environment.

Usability, performance and reliability are not part of this report.

## 2. Test Environment

| Part | Environment |
|---|---|
| Version | `main` at commit `1cdf303` |
| Backend tests | Django 6.1.4, Django REST Framework 3.18.3, Python 3.13; local PostgreSQL 16 test database (`python manage.py test`) |
| Frontend tests | Node.js 22; `npm ci`, then `npm test`, `npm run lint` and `npm run build` |
| Runtime checks | Local backend under gunicorn with 2 workers, as on Render; local PostgreSQL database with local test accounts (2 Exporters and 2 Importers with a company, 1 Exporter without a company); requests sent by a test script |
| File storage | A local stand-in for Supabase Storage. Real Supabase Storage was not used |
| CI | GitHub Actions: backend tests against PostgreSQL 17, frontend tests, lint and build |

- Django's DEBUG setting was on locally; on Render it is off. The effect of this difference was not measured.
- A local secret key and a local test database were used. No production data, Supabase project or deployed site was accessed.

## 3. Automated Test Results

| Suite | Result |
|---|---|
| Backend (`python manage.py test`) | PASS: 234 tests, 0 failed |
| Frontend (`npm test`) | PASS: 122 tests, 0 failed |
| Frontend lint and production build | PASS |

## 4. How Access Is Enforced

- **Backend:** every protected endpoint requires a signed-in session (Django REST Framework `SessionAuthentication` with `IsAuthenticated`), and changes need a valid CSRF token. Each view also checks the user's role and, where relevant, that the user owns the product or takes part in the conversation.
- **Frontend:** the application has no URL routes. The dashboard is shown only after the session check (`GET /api/v1/auth/session/`) succeeds, and the navigation shows the pages for the user's role. The frontend is not a security boundary: every rule below is enforced by the backend.

## 5. Results by Rule (`API_CONTRACTS.md` section 15)

| Rule | Result | Evidence |
|---|---|---|
| 1. Protected resources require authentication | **Verified** | Runtime: all 16 protected endpoints refuse a signed-out request (403; `session/` returns 401). A session cookie reused after logout is refused (403). A signed-in change without a CSRF token is refused (403). Tests: `accounts.tests` (`test_protected_views_refuse_after_logout`, `test_old_session_cookie_cannot_be_reused`, `test_logout_without_csrf_token_is_rejected_and_keeps_session`) and the signed-out and CSRF tests in each `products` test file |
| 2. Importers and Exporters have role-appropriate permissions | **Verified** | Runtime: an Exporter is refused (403) for browsing, product details, comparison, price requests, starting a conversation and exporter profiles; an Importer is refused (403) for adding, listing, editing and deleting products and for received price requests. Tests: the `test_exporter_cannot_…` and `test_importer_cannot_…` tests in `products` |
| 3. Exporters can manage only their own products | **Verified** | Runtime: editing or deleting another Exporter's product returns 404 and the product is unchanged in the database; My Products lists only the Exporter's own products; editing its own product works (200). An Exporter without a company cannot add products (`ExporterWithoutCompanyTests`, Product Owner decision). **Test gap:** no automated test covers editing or deleting another Exporter's product, or My Products ownership; these were checked at runtime only |
| 4. Exporters can access only Price Requests for their products | **Verified** | Runtime: each Exporter sees the requests for its own products from every Importer, and none for other Exporters' products. Tests: `test_exporter_sees_only_requests_for_own_products`, `test_submitted_request_is_visible_only_to_the_product_owner`, `test_importer_company_details_are_not_returned` |
| 5. Importers can access only their own Price Requests | **Not currently testable** | The endpoints this rule applies to are **not implemented**: `API_CONTRACTS.md` defines `GET /api/v1/price-requests/my-requests/` and `GET /api/v1/price-requests/{request_id}/`, but `products/price_request_urls.py` registers neither, and the Importer's "My RFQs" page is a placeholder. Runtime: both addresses return 404, `GET /api/v1/price-requests/` returns 405 (it accepts only POST), and received requests return 403 to an Importer. Until the endpoints exist, the rule cannot be tested |
| 6. Only conversation participants can access messages and upload previews; a preview is returned only to its uploader | **Verified** | Runtime: another Importer and another Exporter get 404 when reading, sending to or uploading to the conversation, and nothing is saved. A saved preview appears in neither participant's messages. Tests: `test_non_participants_cannot_read_the_conversation`, `test_non_participants_cannot_send`, `test_non_participants_cannot_upload`, `test_other_participant_sees_no_trace_in_the_messages`, `test_uploader_sees_no_trace_in_the_messages_either` |
| 7. Users can update only their own profiles and settings | **Not in the MVP** | Profile and Settings are outside the MVP by Product Owner decision (MVP baseline). `API_CONTRACTS.md` sections 11 and 13 and `JN-22_UI_Feature_Data_Requirements.md` still mark them "Should Have" and have not been updated. Runtime: the profile and settings endpoints are not implemented (404) |
| 8. Users can access only their own notifications | **Not in the MVP** | Notifications are outside the MVP by Product Owner decision (MVP baseline). `API_CONTRACTS.md` section 12 and `JN-22_UI_Feature_Data_Requirements.md` still mark them "Should Have" and have not been updated. Runtime: the notifications endpoint is not implemented (404) |
| 9. File access must be authorized | **Verified in the application; storage settings and link expiry not tested** | Only conversation participants can upload, and the upload response is the only place a chat file's link is returned (rule 6). Chat files are saved in the private chat bucket, the storage path is never returned, and the backend requests a signed link with a 1-hour expiry. Product images are returned as signed links. Tests: `test_allowed_types_are_stored_unchanged_in_the_private_chat_bucket`, `test_signed_url_is_created_for_one_hour` (checks that the 1-hour expiry is requested), `test_storage_path_is_never_returned`, `test_image_is_signed_url_of_first_image`. A signed link works for anyone who has it until it expires, as recorded in `Test-Chat-Attachments.md`. **Not tested:** that the links actually expire, and that the Supabase buckets themselves are private; both need the deployed Supabase project (the local stand-in has no expiry or bucket settings) |
| 10. Unauthorized access attempts are handled appropriately | **Verified** | Every refused attempt above returned a clear status (401, 403, 404 or 405), never a server error: 56 runtime checks, 0 server errors. The JN-125 reliability report found no server error in 135 invalid requests |

## 6. Not Tested and Remaining Limits

- **JN-122 requirements:** the Acceptance Criteria and Definition of Done have not been confirmed from Jira. This report checks the rules in `API_CONTRACTS.md` section 15.
- **Deployed environment:** nothing was tested on Vercel, Render or Supabase. This includes the Supabase bucket settings and signed-link expiry (rule 9), and the production session and CSRF cookie settings.
- **Rule 5:** cannot be tested until the Importer Price Request endpoints in `API_CONTRACTS.md` (`my-requests/` and `{request_id}/`) are implemented.
- **Rules 7 and 8:** the repository documents still mark Profile, Settings and Notifications "Should Have"; they do not yet record the Product Owner decision that places them outside the MVP.
- **Rule 3 test gap:** editing or deleting another Exporter's product, and My Products ownership, are checked at runtime only.
- This report does not include penetration testing or a dependency vulnerability scan.

## 7. Conclusion

- **Verified:** rules 1, 2, 3, 4, 6 and 10, and the application side of rule 9, locally on `main` at `1cdf303`. No access-control failure was found.
- **Not in the MVP:** rules 7 and 8.
- **Not currently testable:** rule 5 (endpoints not implemented), and the Supabase bucket settings and signed-link expiry for rule 9.
- **Not yet confirmed:** the JN-122 Acceptance Criteria and Definition of Done.
