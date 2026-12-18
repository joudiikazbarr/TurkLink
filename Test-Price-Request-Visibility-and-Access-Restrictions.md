# Test Price Request Visibility and Access Restrictions

**Project:** TurkLink — B2B Trade Platform  
**Task:** Test Price Request Visibility and Access Restrictions  
**Related story:** JN-51 — View Received Price Requests  
**Code under test:** `main` after PR #50 ("Implement individual price requests (submit and received list API)") was merged  
**Test type:** Automated backend tests (Django REST Framework)  
**Status:** All tests pass. The cases from the first version of this task that were not already covered on `main` have been added to `products/test_price_requests.py`.

---

## 1. Objective

To verify that:

- An Exporter can see only the price requests sent for their own products.
- Only Importers can submit price requests, and only for their own company.
- Signed-out users, users with the wrong role, and requests without a CSRF token are refused.

## 2. Scope

Endpoints under test (API_CONTRACTS.md §7.1 and §7.3):

| Method | Endpoint | Who may use it | Purpose |
|---|---|---|---|
| `POST` | `/api/v1/price-requests/` | Importer | Submit a price request for an available product |
| `GET` | `/api/v1/price-requests/received/` | Exporter | List the price requests received for the Exporter's own products |

No application code was changed. The first version of this task tested the earlier `/api/v1/products/rfqs/` route, which PR #50 replaced. Its test cases were compared with the tests that PR #50 added to `products/test_price_requests.py`. Cases already covered there were not duplicated, and the remaining ones were added to that file.

## 3. Test Environment

| Item | Details |
|---|---|
| Framework | Django 6.1.4, Django REST Framework 3.18.3 |
| Database | Local PostgreSQL test database only |
| Tables | `profiles`, `companies`, `categories`, `products` and `rfqs` are created from the models. The `quantity > 0` and status checks from `database/erd/turklink_erd.dbml` are added to `rfqs` |
| Authentication | Session authentication, as in the application |
| Command | `python manage.py test products.test_price_requests` |

## 4. Test Cases and Results

Each test case from the first version of this task, and where it is now covered in `products/test_price_requests.py`:

### 4.1 Visibility of received price requests

| ID | Test case | Covered by | Result |
|---|---|---|---|
| TC-01 | An Exporter lists requests for all of their own products | `test_exporter_sees_requests_for_all_own_products_from_every_importer` (added) | PASS |
| TC-02 | Two Exporters do not see each other's requests | `test_exporter_sees_only_requests_for_own_products` (already on `main`) | PASS |
| TC-03 | A product has requests from two importers | `test_exporter_sees_requests_for_all_own_products_from_every_importer` (added) | PASS |
| TC-04 | An Exporter with no requests | `test_exporter_with_no_requests_gets_an_empty_list` (already on `main`) | PASS |
| TC-05 | The newest request is first | `test_requests_are_ordered_by_request_date_not_by_id` (added: request dates differ from the creation order) | PASS |
| TC-06 | A newly submitted request is visible only to the product owner | `test_submitted_request_is_visible_only_to_the_product_owner` (added) | PASS |

### 4.2 Access restrictions

| ID | Test case | Covered by | Result |
|---|---|---|---|
| TC-07 | An Importer opens the received requests list (403) | `test_importer_cannot_view_received_requests` (already on `main`) | PASS |
| TC-08 | A signed-out user opens the list (403) | `test_anonymous_user_cannot_view_received_requests` (already on `main`) | PASS |
| TC-09 | A signed-out user submits a request (403, nothing saved) | `test_anonymous_user_cannot_submit_a_price_request` (already on `main`) | PASS |
| TC-10 | An Exporter submits a request (403, nothing saved) | `test_exporter_cannot_submit_a_price_request` (already on `main`) | PASS |
| TC-11 | An Importer's request is saved for their own company with status `pending` | `test_importer_can_submit_a_price_request` (already on `main`) | PASS |
| TC-12 | Another company's ID and status `accepted` sent in the payload are ignored | `test_buyer_company_sent_by_the_client_is_ignored` (now also sends `buyer_company_id`) and `test_status_sent_by_the_client_is_ignored` (already on `main`) | PASS |
| TC-13 | An Importer with a profile but no company (400, nothing saved) | `test_importer_with_profile_but_no_company_is_rejected` (added) | PASS |
| TC-14 | A user with no profile (400, nothing saved) | `test_importer_without_company_is_rejected` (already on `main`; this user has no profile) | PASS |
| TC-15 | An unavailable product (400 on `product_id`) | `test_product_is_required_and_must_exist_and_be_available` (already on `main`) | PASS |
| TC-16 | A product that does not exist (400 on `product_id`) | `test_product_is_required_and_must_exist_and_be_available` (already on `main`) | PASS |
| TC-17 | A request without a CSRF token (403, nothing saved) | `test_session_request_without_csrf_token_is_rejected` (already on `main`) | PASS |

## 5. Test Results

- **Result:** 32 of 32 tests in `products/test_price_requests.py` pass: the 28 tests from PR #50 and the 4 added by this task.
- **The tests detect faults:** each check in the views was disabled in turn and the tests were run again. The views were then restored unchanged.

| Disabled check | Tests that failed |
|---|---|
| Filtering requests by the Exporter's own products | 6 |
| The Exporter role check on `GET` | 1 (TC-07) |
| The Importer role check on `POST` | 1 (TC-10) |
| Ordering by request date (ordered by id only) | 1 (TC-05). The earlier ordering test on `main` did not detect this |

## 6. Review Items

1. **Resolved since the first version:** the endpoint paths, the received-list fields (`id`, `status` and the product and Importer details) and the merge conflicts were all addressed by PR #50 on `main`.
2. **The live Supabase table was not tested.** The tests use a local PostgreSQL database with the `rfqs` columns and checks from `database/erd/turklink_erd.dbml`, which match the verified Supabase schema.
3. **Product Owner decision (resolved):** received price requests show the Importer's name. They do not show the importing company details, the Importer's email, or the request message (JN-53 §3.3).
   - The backend stopped returning `importer_company` in PR #73.
   - The received-requests page (JN-56) does not display company, email or message.
   - The `GET /api/v1/price-requests/received/` response still includes `message`. Removing it from the API would be a separate backend change.
   - The access tests in this report do not depend on these fields.
