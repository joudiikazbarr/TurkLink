# Test Price Request Visibility and Access Restrictions

**Project:** TurkLink — B2B Trade Platform  
**Task:** Test Price Request Visibility and Access Restrictions  
**Related story:** JN-51 — View Received Price Requests  
**Code under test:** branch `feature/individual-price-request` (commit `8584ab3`, "Implement individual price requests")  
**Test type:** Automated backend tests (Django REST Framework)  
**Status:** All 17 tests pass. Review items are listed in section 6.

---

## 1. Objective

To verify that:

- An Exporter can see only the price requests sent for their own products.
- Only Importers can submit price requests, and only for their own company.
- Signed-out users, users with the wrong role, and requests without a CSRF token are refused.

## 2. Scope

Endpoint under test: `/api/v1/products/rfqs/`

| Method | Who may use it | Purpose |
|---|---|---|
| `GET` | Exporter | List the price requests received for the Exporter's own products |
| `POST` | Importer | Submit a price request for an available product |

No application code was changed. The tests are in a new file, `products/test_price_requests.py`. A separate file keeps them from conflicting with `products/tests.py` on `main` when the branch is merged.

## 3. Test Environment

| Item | Details |
|---|---|
| Framework | Django 6.1.4, Django REST Framework 3.18.3 |
| Database | Local PostgreSQL test database |
| Tables | `profiles`, `companies`, `categories`, `products` and `rfqs` are created from the models. The `quantity > 0` and status checks from `database/erd/turklink_erd.dbml` are added to `rfqs` |
| Authentication | Session authentication, as in the application |
| Command | `python manage.py test products.test_price_requests` |

**Test data:**

| Item | Data |
|---|---|
| Exporters | Exporter A owns Cotton Fabric and Linen Fabric. Exporter B owns Denim Fabric and Old Silk (unavailable). Exporter C has no products |
| Importers | Importer 1 (Marmara Home Imports) and Importer 2 (Northstar Trading) |
| Price requests | Cotton from Importer 1 and from Importer 2, Linen from Importer 2, Denim from Importer 1 |

## 4. Test Cases and Results

### 4.1 Visibility of received price requests

| ID | Test case | Expected result | Result |
|---|---|---|---|
| TC-01 | Exporter A lists received requests | The three requests for Cotton and Linen are returned | PASS |
| TC-02 | Exporter A and Exporter B list received requests | Neither sees the other's requests. Exporter B sees only the Denim request | PASS |
| TC-03 | A product has requests from two importers | The owner sees both requests | PASS |
| TC-04 | An Exporter with no products lists requests | An empty list is returned | PASS |
| TC-05 | Order of the list | The newest request is first | PASS |
| TC-06 | An Importer submits a request for Denim | The request appears for Exporter B only, not for Exporter A | PASS |

### 4.2 Access restrictions

| ID | Test case | Expected result | Result |
|---|---|---|---|
| TC-07 | An Importer opens the received requests list | 403 "Only exporters can view received price requests." | PASS |
| TC-08 | A signed-out user opens the list | 403 | PASS |
| TC-09 | A signed-out user submits a request | 403, nothing saved | PASS |
| TC-10 | An Exporter submits a request | 403 "Only importers can submit price requests.", nothing saved | PASS |
| TC-11 | An Importer submits a request | 201. The request is saved for the Importer's own company with status `pending` | PASS |
| TC-12 | An Importer sends another company's ID and status `accepted` | Both are ignored: the request is saved for the Importer's own company with status `pending` | PASS |
| TC-13 | An Importer with no company submits a request | 400 "Importer company was not found.", nothing saved | PASS |
| TC-14 | A user with no profile submits a request | 400, nothing saved | PASS |
| TC-15 | An Importer requests an unavailable product | 400 on `product_id`, nothing saved | PASS |
| TC-16 | An Importer requests a product that does not exist | 400 on `product_id`, nothing saved | PASS |
| TC-17 | A request is submitted without a CSRF token | 403, nothing saved | PASS |

## 5. Test Results

- **Result:** 17 of 17 tests pass. The 11 existing `accounts` tests on the branch also pass.
- **The tests detect faults:** to confirm this, each check in the view was disabled in turn and the tests were run again. The view was then restored unchanged.

| Disabled check | Tests that failed |
|---|---|
| Filtering requests by the Exporter's own products | 5 |
| The Exporter role check on `GET` | 1 (TC-07) |
| The Importer role check on `POST` | 1 (TC-10) |

## 6. Review Items

1. **The branch is not merged yet.** `feature/individual-price-request` is 73 commits behind `main` and has merge conflicts in `products/models.py`, `products/serializers.py` and `products/views.py`. These tests ran against the branch as it is. They should be run again after the branch is merged.
2. **The list response does not have the fields the frontend needs.**
   - **What the API returns:** `GET` returns only `product_id`, `quantity`, `target_price` and `message`.
   - **What the frontend expects (JN-51):** `id`, `productName`, `productCategory`, `importerName`, `importerCompany`, `quantity`, `requestedAt`, `targetPrice`, `message` and `status`.
   - **Effect:** without `id` and `status`, an Exporter cannot tell one request from another.
3. **The endpoint path is different.** The frontend service (`priceRequestService.js`) expects `GET /api/v1/price-requests/received/`. The branch uses `/api/v1/products/rfqs/`.
4. **The schema now matches the model.** The current `rfqs` table in `database/erd/turklink_erd.dbml` has the same columns as the `RFQ` model. The live Supabase table was not checked as part of this task.
