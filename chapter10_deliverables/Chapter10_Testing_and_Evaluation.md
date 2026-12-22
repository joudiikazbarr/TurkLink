# Chapter 10 – Testing and Evaluation

**Project:** TurkLink – Smart B2B Trade Platform  
**Audit date:** 22 December 2026  
**Version on `main`:** `211b8b1` (merge of PR #92). Open, unmerged PRs: #93 (`00cc89f`), #94 (`87396c6`), #95 (`c5e803a`).  
**Companion files:** `TurkLink_Chapter10_Testing_Workbook.xlsx` (sheets *Test Cases*, *Test Summary*, *Bugs and Issues*, *Evidence Inventory*, *Not Verified - Not Completed*) and `Chapter10_Evidence_Inventory.md`.

## How this chapter was prepared

This chapter is an evidence audit. No application code, test, configuration, database or deployment was changed. No production system was contacted for this audit.

Every result below comes from one of these sources:

- the test reports committed to the repository;
- the production smoke-test report of 22 December 2026 and its raw result files (copied into `evidence/production/`);
- GitHub Actions CI logs;
- a local re-run of the automated suites on `main` `211b8b1` and PR #95 `c5e803a`. Its counts matched CI exactly.

Where no evidence exists, this chapter says **Not found**, **NOT VERIFIED** or **NOT COMPLETED**. Code that exists is not counted as tested.

**Status vocabulary used throughout**

| Status | Meaning | Source labels mapped to it |
|---|---|---|
| PASS | Executed, and the recorded result matched the expected result | PASS, Passed |
| FAIL | Executed, and the result did not match | FAIL, NOT PASSED; 'Known gap' where the expected behaviour is a Product Owner requirement |
| NOT VERIFIED | Executed, but the result is inconclusive or partial | Not Verified, Not Fully Verified, Partially Verified/Passed, Observed |
| NOT COMPLETED | Not executed | BLOCKED, NOT TESTED, Not re-tested, not implemented, out of scope |

## 10.1 Testing Approach

### A. Types of testing performed

| Type | What it covered | Where it ran | Evidence |
|---|---|---|---|
| Backend automated (unit/integration) | Django REST Framework views, serializers, permissions and database writes, tested through the API client. Supabase Storage is mocked | Local PostgreSQL 16 and CI (PostgreSQL 17) | CI logs; `evidence/automated-test-runs/` |
| Frontend automated (unit/component) | Service modules (API calls, error mapping), view-state helpers, attachment rules, session storage, and App/Products/Conversation components in jsdom | Node test runner and jsdom, local and CI | CI logs |
| Static checks and build | Lint (oxlint) and the Vite production build | CI | CI logs |
| Manual functional (UI) | Sign-out and session (JN-136); product ownership, edit and delete (JN-36); search and filters (JN-43); text messaging (JN-71) | JN-136: the deployed site. The others: not recorded | Written reports only. No screenshots |
| Scripted functional (browser) | Comparison (JN-78), error handling with the server stopped (JN-125), attachment UI (chat attachments report) | Local servers, Chromium (Playwright) | Reports; JN-78 screenshots and JSON |
| API and security (scripted HTTP) | Repetition (5 rounds), 135 invalid requests, 56 refused-access checks, attachment API cases | Local gunicorn and local PostgreSQL; storage stand-in | JN-125, JN-122 and attachments reports |
| Performance | Page and operation timings | Local (JN-123); production product-list timing (R-05) | JN-123 report; production report |
| Production smoke testing | 28 functional checks, 5 deployment checks and 5 re-checks of earlier issues. 23 scripted API checks (A-01 to A-23) and browser runs | Production: Vercel, Render and Supabase, `main` `211b8b1` | Production report and raw JSON |

**Not performed:**

- **Postman:** no collections or exports exist in the repository or its history.
- Load or stress testing.
- Penetration testing.
- Dependency vulnerability scanning.
- Usability testing with real users.
- Mobile or narrow-screen testing.
- Cross-browser testing. Only Chrome and Chromium were used.

### B. Tools used

| Tool | Used for | Evidence |
|---|---|---|
| Django test runner, DRF `APIClient`, `unittest.mock` | Backend automated tests | `manage.py test` logs |
| PostgreSQL 16 (local), PostgreSQL 17 (CI service) | Throwaway test databases | `.github/workflows/ci.yml`, logs |
| Node.js test runner (`node --test`) and jsdom | Frontend automated tests | `npm test` logs |
| oxlint, Vite | Lint and production build | CI logs |
| GitHub Actions | CI on every pull request and push to `main` | Runs 51102013852, 51127797787, 51133106808 and 51149485080 |
| Playwright with Chromium | Scripted browser tests (local) and the production browser checks | JN-78, JN-123, JN-125 and attachments reports; production report |
| Python HTTP client (`httpx`) | Scripted API requests in production | `prod-api-results.json` |
| gunicorn (2 workers) | Local backend set up as on Render | JN-123, JN-125 and JN-122 reports |
| Google Chrome (manual) | JN-136 | JN-136 report |
| Postman | **Not found.** No evidence of use | – |

### C. Components tested

| Component | Tested | Not tested |
|---|---|---|
| Frontend | 122 automated tests on `main`. Manual UI tests (JN-36, JN-43, JN-71, JN-136). Scripted browser tests on local servers. Production browser checks: sign-up, sign-in, add and edit a product, sign-out | Most production browser steps after sign-in, which were blocked by the Vercel challenge (BUG-03). Filters have no automated test |
| Backend | 234 automated tests on `main`. Local runtime security and reliability checks. Production API checks | Product edit (PATCH) and the My Products list have no automated test |
| Database | Local PostgreSQL in every automated and local run. In production: users, profiles, companies, categories, products and received price requests through the API (R-03) | Production conversations, messages and attachment-preview tables were not reached (blocked by BUG-02). PR #95 migration SQL was rehearsed locally only |
| Storage | Production product-image upload, signed link, and refusal of the unsigned URL (T-08 to T-10) | Production chat-attachment bucket and link expiry (PROD-01 to PROD-08: BLOCKED). Locally a stand-in was used |
| Integration | Frontend to backend through the Vercel `/api` rewrite (D-03). Backend to Supabase database and storage in production (T-08 to T-17). Frontend to backend locally (JN-78, JN-125, attachments UI) | Render's deployed commit (D-04) and logs (D-05) |

### D. How integration was verified

- **Frontend to backend (production):**
  - A signed-out session check through Vercel returned Django's 401 JSON (D-03).
  - The production bundles were identical to a local build of `211b8b1` (D-02).
- **Backend to database (production):** products were created, listed, searched, compared, edited and deleted through the API. Every change was visible on the next read (T-08 to T-17, A-04 to A-22).
- **Backend to storage (production):** an image was uploaded to Supabase Storage. The signed link loaded (200, `image/png`). The unsigned public URL was refused (400) (A-06, A-07).
- **End to end (local):**
  - JN-78 and JN-125 ran the production frontend build, or the dev server, against the local backend.
  - JN-125 TC-03 repeated every main workflow 5 times for both roles (29 steps per round, 160 requests, as recorded in the report), with identical results.
- **Not verified:**
  - Which backend commit Render is running (D-04).
  - Production messaging and chat attachments (blocked by BUG-02).

### E. How authentication and access restrictions were tested

- **Automated:**
  - Signed-out, wrong-role, CSRF and non-participant tests in every backend test module.
  - Logout and session-reuse tests (`accounts.tests`, 11 tests).
- **Local runtime (JN-122):**
  - All 16 protected endpoints refuse signed-out requests.
  - A session cookie reused after logout is refused.
  - Each role is refused the other role's endpoints.
  - Editing or deleting another Exporter's product returns 404.
  - Non-participants get 404 for conversations.
  - 56 refused attempts, with 0 server errors.
- **Production:**
  - 25 requests for wrong role, signed out, unknown ID, invalid values and wrong method were all refused, with no 500 (T-25).
  - A request without a CSRF token was refused with 403 (T-26).
  - Refused requests created no data (T-27).
  - The session cookie is Secure and HttpOnly (D-04 note, A-03).
- **Manual:**
  - JN-36 OWN-02 and OWN-03 (UI level) passed.
  - JN-43 AR-01 and AR-02 (UI level) passed.
  - JN-136 TC-02 (protected page after sign-out) is **NOT VERIFIED**: direct URL access was not tested.
- **Not testable or not in scope:**
  - Rule 5 (Importer's own price requests): the endpoints are not implemented.
  - Rules 7 and 8 (profile, settings, notifications): outside the MVP by Product Owner decision.

## 10.2 Test Cases

The full matrix has **154 rows** in the workbook sheet *Test Cases*, with all twelve required fields.

Each row cites its source report, test ID or CI run. Rows marked *Backend automated* or *Frontend automated* summarise a test suite. The number of tests in a suite is given only in 10.3 A, never as matrix rows.

Below, the rows for each workflow are shown in short form. The workbook has the preconditions, steps, expected and actual results, and notes.

### Workflow verdicts

| # | Workflow | Production result | Local / automated result | Verdict |
|---|---|---|---|---|
| 1 | Importer registration/login | Sign-up, sign-in, session and logout PASS. Refresh NOT COMPLETED (blocked) | PASS | Verified in production, except refresh |
| 2 | Exporter registration/login | Sign-up with company, company required, sign-in, logout: PASS | PASS | Verified in production |
| 3 | Product creation | Product with image: PASS. Signed image link: PASS | PASS; exporter without company refused | Verified in production |
| 4 | Product management (view/edit/delete) | Edit PASS; delete PASS (API). Browser delete NOT COMPLETED (blocked) | JN-36 7/7 PASS (environment not recorded) | Verified (API). No automated edit test |
| 5 | Browsing | API PASS. Browser NOT COMPLETED. Speed **FAIL** (4.3 s) | PASS | Works; performance defect open (fix in unmerged PR #93) |
| 6 | Search | API search by name and supplier PASS. Browser NOT COMPLETED | Automated PASS. Manual MS-03 PASS; 5 manual cases NOT VERIFIED | API verified. UI partly verified |
| 7 | Filter | NOT COMPLETED (filters run in the browser, which was blocked) | Manual: combined filter and Clear Filters PASS; 4 NOT VERIFIED. **No automated test** | Partly verified (manual only) |
| 8 | Compare | API PASS. Refresh in the browser NOT COMPLETED | JN-78 12/12 PASS locally | Verified locally; API verified in production |
| 9 | Submit price requests | **FAIL**: newly registered Importer refused (BUG-02) | PASS only with a company added by hand. PR #95 tests PASS (unmerged) | **Not working for real sign-ups in production** |
| 10 | Receive/respond to price requests | Received page loads (0 requests). Receiving one NOT COMPLETED | Receiving PASS locally. **Responding: not implemented, not tested** | Receive verified locally only; respond not found |
| 11 | Order management | – | – | **Not implemented; outside MVP scope** (API_CONTRACTS 7.4, 16) |
| 12 | Text messages | **FAIL**: cannot start a conversation (BUG-02). **FAIL**: no conversation list or unread counts (BUG-01) | PASS locally (API and UI). JN-71 (old demo UI): FAIL/NOT VERIFIED | **Not working in production**; fixes in unmerged PR #95 |
| 13 | Images/files | Product images PASS. Chat attachments NOT COMPLETED (blocked) | Upload PASS (stand-in). Receipt by the other side: by design never delivered (PO "preview-only"), verified | Upload verified locally only; production blocked |
| 14 | Real-time messaging | NOT COMPLETED | Manual Refresh PASS locally. **Automatic delivery (polling/push) not implemented** | Manual refresh only |
| 15 | Access restrictions | Role, sign-in, invalid input, CSRF: PASS | JN-122 rules 1, 2, 3, 4, 6, 10 PASS; rule 9 partial; rule 5 not testable | Verified, except JN-136 TC-02, rule 5 and the storage settings |

### 00 Deployment and build

Rows: PASS 4, FAIL 0, NOT VERIFIED 1, NOT COMPLETED 2.

| Test ID | Test | Type | Environment | Status | Evidence |
|---|---|---|---|---|---|
| CH10-00-01 | Vercel deployment of main 211b8b1 is Ready | Deployment check | Production (211b8b1) | **PASS** | TurkLink_Production_Testing_Report.md D-01 |
| CH10-00-02 | Production frontend is the main code | Deployment check | Production (211b8b1) | **PASS** | TurkLink_Production_Testing_Report.md D-02 |
| CH10-00-03 | Frontend reaches the backend through the Vercel /api rewrite | Deployment check | Production (211b8b1) | **PASS** | TurkLink_Production_Testing_Report.md D-03; prod-e2e-results.json P-01 |
| CH10-00-04 | Render runs the latest backend commit | Deployment check | Production (211b8b1) | **NOT COMPLETED** | TurkLink_Production_Testing_Report.md D-04 |
| CH10-00-05 | Render and Vercel logs reviewed | Deployment check | Production (211b8b1) | **NOT COMPLETED** | TurkLink_Production_Testing_Report.md D-05 |
| CH10-00-06 | Frontend lint and production build | Frontend automated | Automated (main 211b8b1) | **PASS** | CI run 51102013852 (main 211b8b1); local log evidence/automated-test-runs/frontend-main-211b8b1.log |
| CH10-00-07 | Database schema consistency (production) | Production smoke – API | Production (211b8b1) | **NOT VERIFIED** | TurkLink_Production_Testing_Report.md R-03 |

### 01 Importer registration/login

Rows: PASS 5, FAIL 0, NOT VERIFIED 0, NOT COMPLETED 1.

| Test ID | Test | Type | Environment | Status | Evidence |
|---|---|---|---|---|---|
| CH10-01-01 | Register an Importer | Production smoke – browser | Production (211b8b1) | **PASS** | TurkLink_Production_Testing_Report.md T-02; prod-e2e-results.json P-03 |
| CH10-01-02 | Importer signs in | Production smoke – API | Production (211b8b1) | **PASS** | TurkLink_Production_Testing_Report.md T-04; prod-api-results.json A-02; prod-e2e-results.json P-05; prod-importer-ui-results.json U-01 |
| CH10-01-03 | Importer session kept between requests | Production smoke – API | Production (211b8b1) | **PASS** | TurkLink_Production_Testing_Report.md T-05; prod-api-results.json A-03 |
| CH10-01-04 | Session kept after a browser refresh (production) | Production smoke – browser | Production (211b8b1) | **NOT COMPLETED** | TurkLink_Production_Testing_Report.md T-06; prod-e2e-results.json P-06 |
| CH10-01-05 | Importer logs out; refresh shows the sign-in page | Production smoke – API | Production (211b8b1) | **PASS** | TurkLink_Production_Testing_Report.md T-07; prod-api-results.json A-21; prod-importer-ui-results.json U-07 |
| CH10-01-06 | Importer registration rules (automated) | Backend automated | Automated (main 211b8b1) | **PASS** | CI run 51102013852 (main 211b8b1); local log evidence/automated-test-runs/backend-main-211b8b1.log |

### 02 Exporter registration/login

Rows: PASS 5, FAIL 0, NOT VERIFIED 0, NOT COMPLETED 0.

| Test ID | Test | Type | Environment | Status | Evidence |
|---|---|---|---|---|---|
| CH10-02-01 | Register an Exporter with a company name | Production smoke – browser | Production (211b8b1) | **PASS** | TurkLink_Production_Testing_Report.md T-01; prod-e2e-results.json P-02 |
| CH10-02-02 | Exporter without a company name cannot register | Production smoke – API | Production (211b8b1) | **PASS** | TurkLink_Production_Testing_Report.md T-03 |
| CH10-02-03 | Exporter signs in | Production smoke – API | Production (211b8b1) | **PASS** | TurkLink_Production_Testing_Report.md T-04; prod-api-results.json A-01; prod-e2e-results.json P-04 |
| CH10-02-04 | Exporter logs out | Production smoke – API | Production (211b8b1) | **PASS** | prod-api-results.json A-23 |
| CH10-02-05 | Exporter registration rules (automated) | Backend automated | Automated (main 211b8b1) | **PASS** | CI run 51102013852 (main 211b8b1); local log evidence/automated-test-runs/backend-main-211b8b1.log |

### 01+02 Sign-in, session, sign-out (both roles)

Rows: PASS 9, FAIL 0, NOT VERIFIED 0, NOT COMPLETED 0.

| Test ID | Test | Type | Environment | Status | Evidence |
|---|---|---|---|---|---|
| CH10-AU-01 | Sign out from the dashboard | Manual functional (UI) | Deployed, earlier (commit not recorded) | **PASS** | JN-136-Test-Sign-out-and-Session-Handling.md TC-01 |
| CH10-AU-02 | Refresh after sign-out | Manual functional (UI) | Deployed, earlier (commit not recorded) | **PASS** | JN-136 TC-03 |
| CH10-AU-03 | Refresh while signed in | Manual functional (UI) | Deployed, earlier (commit not recorded) | **PASS** | JN-136 TC-04 (commit 69f8549) |
| CH10-AU-04 | Navigate between dashboard views | Manual functional (UI) | Deployed, earlier (commit not recorded) | **PASS** | JN-136 TC-05 |
| CH10-AU-05 | New tab after sign-out | Manual functional (UI) | Deployed, earlier (commit not recorded) | **PASS** | JN-136 TC-06 |
| CH10-AU-06 | Session and logout API (automated) | Backend automated | Automated (main 211b8b1) | **PASS** | CI run 51102013852 (main 211b8b1); local log evidence/automated-test-runs/backend-main-211b8b1.log |
| CH10-AU-07 | Refused sign-in (wrong password, unknown email, wrong role) | API / security (scripted, local) | Local (1cdf303) | **PASS** | docs/SECURITY_VERIFICATION_REPORT.md section 5 |
| CH10-AU-08 | Session expiry handling | Scripted functional (browser, local) | Local (f8233ea) | **PASS** | Verify-Application-Reliability.md TC-13, TC-14 |
| CH10-AU-09 | Sign-out, refresh and user-switch handling (automated) | Frontend automated | Automated (main 211b8b1) | **PASS** | CI run 51102013852 (main 211b8b1); local log evidence/automated-test-runs/frontend-main-211b8b1.log |

### 03 Product creation

Rows: PASS 5, FAIL 0, NOT VERIFIED 0, NOT COMPLETED 0.

| Test ID | Test | Type | Environment | Status | Evidence |
|---|---|---|---|---|---|
| CH10-03-01 | Exporter adds a product with an image | Production smoke – API | Production (211b8b1) | **PASS** | TurkLink_Production_Testing_Report.md T-08, R-01; prod-api-results.json A-04; prod-e2e-results.json P-07 |
| CH10-03-02 | My Products shows the new product with a signed image link | Production smoke – API | Production (211b8b1) | **PASS** | TurkLink_Production_Testing_Report.md T-09; A-05; P-08 |
| CH10-03-03 | Signed image link works; image not public without token | Production smoke – API | Production (211b8b1) | **PASS** | TurkLink_Production_Testing_Report.md T-10, R-04; A-06, A-07 |
| CH10-03-04 | Exporter without a company cannot add a product | API / security (scripted, local) | Local (f8233ea) | **PASS** | Verify-Application-Reliability.md TC-09 |
| CH10-03-05 | Product creation API (automated) | Backend automated | Automated (main 211b8b1) | **PASS** | CI run 51102013852 (main 211b8b1); local log evidence/automated-test-runs/backend-main-211b8b1.log |

### 04 Product management (view/edit/delete)

Rows: PASS 9, FAIL 0, NOT VERIFIED 0, NOT COMPLETED 1.

| Test ID | Test | Type | Environment | Status | Evidence |
|---|---|---|---|---|---|
| CH10-04-01 | Exporter sees only own products in My Products | Manual functional (UI) | Not recorded | **PASS** | JN-36_Final_Test_Report.md OWN-01 |
| CH10-04-02 | Exporter edits own product | Manual functional (UI) | Not recorded | **PASS** | JN-36 EDIT-01 |
| CH10-04-03 | Edited product persists after reopening | Manual functional (UI) | Not recorded | **PASS** | JN-36 PER-01 |
| CH10-04-04 | Exporter deletes own product | Manual functional (UI) | Not recorded | **PASS** | JN-36 DEL-01 |
| CH10-04-05 | Deletion persists after reopening | Manual functional (UI) | Not recorded | **PASS** | JN-36 DEL-02 |
| CH10-04-06 | Exporter edits a product (production) | Production smoke – API | Production (211b8b1) | **PASS** | TurkLink_Production_Testing_Report.md T-11; A-08, A-12; prod-e2e-results.json P-09 |
| CH10-04-07 | Exporter deletes a product (production API) | Production smoke – API | Production (211b8b1) | **PASS** | TurkLink_Production_Testing_Report.md T-12; A-22 |
| CH10-04-08 | Exporter deletes a product (production browser) | Production smoke – browser | Production (211b8b1) | **NOT COMPLETED** | TurkLink_Production_Testing_Report.md T-12; prod-e2e-results.json P-20 |
| CH10-04-09 | Deleting a product with a price request marks it unavailable (automated) | Backend automated | Automated (main 211b8b1) | **PASS** | CI run 51102013852 (main 211b8b1); local log evidence/automated-test-runs/backend-main-211b8b1.log (ProductWithPriceRequestDeleteTests, 1 test) |
| CH10-04-10 | My Products performance (68 products) | Performance | Local (75889a8) | **PASS** | JN-123_Basic_Performance_Testing_Report.md |

### 05 Browsing

Rows: PASS 6, FAIL 1, NOT VERIFIED 0, NOT COMPLETED 1.

| Test ID | Test | Type | Environment | Status | Evidence |
|---|---|---|---|---|---|
| CH10-05-01 | Importer browses products (production API) | Production smoke – API | Production (211b8b1) | **PASS** | TurkLink_Production_Testing_Report.md T-13; A-09 |
| CH10-05-02 | Importer browses products (production browser) | Production smoke – browser | Production (211b8b1) | **NOT COMPLETED** | TurkLink_Production_Testing_Report.md T-13; prod-importer-ui-results.json U-02; evidence/production/ui-U-02.png |
| CH10-05-03 | Product list speed (production) | Performance | Production (211b8b1) | **FAIL** | TurkLink_Production_Testing_Report.md R-05 |
| CH10-05-04 | Products page performance (local, 195 products, no images) | Performance | Local (75889a8) | **PASS** | JN-123 report |
| CH10-05-05 | Product details and exporter profile (production) | Production smoke – API | Production (211b8b1) | **PASS** | TurkLink_Production_Testing_Report.md T-16; A-12, A-14 |
| CH10-05-06 | Open Products as Importer (manual) | Manual functional (UI) | Not recorded | **PASS** | JN-43-Test-Report.md MS-01 |
| CH10-05-07 | Product list, details, exporter profile API (automated) | Backend automated | Automated (main 211b8b1) | **PASS** | CI run 51102013852 (main 211b8b1); local log evidence/automated-test-runs/backend-main-211b8b1.log |
| CH10-05-08 | Product details performance (local) | Performance | Local (75889a8) | **PASS** | JN-123 report |

### 06 Search

Rows: PASS 6, FAIL 0, NOT VERIFIED 5, NOT COMPLETED 1.

| Test ID | Test | Type | Environment | Status | Evidence |
|---|---|---|---|---|---|
| CH10-06-01 | Search by product name (production API) | Production smoke – API | Production (211b8b1) | **PASS** | TurkLink_Production_Testing_Report.md T-14; A-10 |
| CH10-06-02 | Search by supplier (production API) | Production smoke – API | Production (211b8b1) | **PASS** | TurkLink_Production_Testing_Report.md T-14; A-11 |
| CH10-06-03 | Search in the production browser | Production smoke – browser | Production (211b8b1) | **NOT COMPLETED** | prod-importer-ui-results.json U-03; prod-e2e-results.json P-11 |
| CH10-06-04 | Search for an existing product (manual) | Manual functional (UI) | Not recorded | **NOT VERIFIED** | JN-43 MS-02 |
| CH10-06-05 | Search for a non-existing term | Manual functional (UI) | Not recorded | **PASS** | JN-43 MS-03 |
| CH10-06-06 | Special characters and numbers in search | Manual functional (UI) | Not recorded | **NOT VERIFIED** | JN-43 VA-01 |
| CH10-06-07 | Case-insensitive search (manual) | Manual functional (UI) | Not recorded | **NOT VERIFIED** | JN-43 VA-03 |
| CH10-06-08 | Partial-name search (manual) | Manual functional (UI) | Not recorded | **NOT VERIFIED** | JN-43 VA-04 |
| CH10-06-09 | Exact empty-results wording | Manual functional (UI) | Not recorded | **NOT VERIFIED** | JN-43 VA-05 |
| CH10-06-10 | Search API (automated) | Backend automated | Automated (main 211b8b1) | **PASS** | CI run 51102013852 (main 211b8b1); local log evidence/automated-test-runs/backend-main-211b8b1.log |
| CH10-06-11 | Search request building (automated) | Frontend automated | Automated (main 211b8b1) | **PASS** | CI run 51102013852 (main 211b8b1); local log evidence/automated-test-runs/frontend-main-211b8b1.log |
| CH10-06-12 | Search performance (local) | Performance | Local (75889a8) | **PASS** | JN-123 report |

### 07 Filter

Rows: PASS 3, FAIL 0, NOT VERIFIED 4, NOT COMPLETED 1.

| Test ID | Test | Type | Environment | Status | Evidence |
|---|---|---|---|---|---|
| CH10-07-01 | Category filter alone | Manual functional (UI) | Not recorded | **NOT VERIFIED** | JN-43 MS-04 |
| CH10-07-02 | Country filter alone | Manual functional (UI) | Not recorded | **NOT VERIFIED** | JN-43 MS-05 |
| CH10-07-03 | Combined filters | Manual functional (UI) | Not recorded | **PASS** | JN-43 MS-06 |
| CH10-07-04 | Price range with no matches | Manual functional (UI) | Not recorded | **NOT VERIFIED** | JN-43 MS-07 |
| CH10-07-05 | Clear Filters | Manual functional (UI) | Not recorded | **PASS** | JN-43 MS-08 |
| CH10-07-06 | Negative minimum price | Manual functional (UI) | Not recorded | **NOT VERIFIED** | JN-43 VA-02 |
| CH10-07-07 | Search/filter state after refresh | Manual functional (UI) | Not recorded | **PASS** | JN-43 PE-01 |
| CH10-07-08 | Filters in production | Production smoke – browser | Production (211b8b1) | **NOT COMPLETED** | TurkLink_Production_Testing_Report.md T-15; prod-e2e-results.json P-12 |

### 08 Compare

Rows: PASS 15, FAIL 0, NOT VERIFIED 0, NOT COMPLETED 1.

| Test ID | Test | Type | Environment | Status | Evidence |
|---|---|---|---|---|---|
| CH10-08-01 | Select multiple products | Scripted functional (browser, local) | Local (b662307) | **PASS** | JN-78_Test_Product_Comparison.md TC-01; evidence/jn78-local/usd-results.json, usd-compare-4.png |
| CH10-08-02 | Compare across categories and exporters | Scripted functional (browser, local) | Local (b662307) | **PASS** | JN-78 TC-02; usd-compare-4.png |
| CH10-08-03 | Approved comparison fields shown | Scripted functional (browser, local) | Local (b662307) | **PASS** | JN-78 TC-03; usd-compare-4.png |
| CH10-08-04 | Remove products from the comparison | Scripted functional (browser, local) | Local (b662307) | **PASS** | JN-78 TC-04 |
| CH10-08-05 | Comparison kept after refresh | Scripted functional (browser, local) | Local (b662307) | **PASS** | JN-78 TC-05; usd-tc05-results.json; usd-tc05-*.png |
| CH10-08-06 | Exporter cannot compare | API / security (scripted, local) | Local (b662307) | **PASS** | JN-78 TC-06 |
| CH10-08-07 | Fewer than two products | Scripted functional (browser, local) | Local (b662307) | **PASS** | JN-78 TC-07 |
| CH10-08-08 | One product or duplicate sent to API | API / security (scripted, local) | Local (b662307) | **PASS** | JN-78 TC-08 |
| CH10-08-09 | Unavailable product | API / security (scripted, local) | Local (b662307) | **PASS** | JN-78 TC-09 |
| CH10-08-10 | Exporter without company (legacy data) | Scripted functional (browser, local) | Local (b662307) | **PASS** | JN-78 TC-10 |
| CH10-08-11 | Comparison request fails, then retry | Frontend automated | Local (b662307) | **PASS** | JN-78 TC-11 |
| CH10-08-12 | Unavailable saved product dropped after refresh | Frontend automated | Local (b662307) | **PASS** | JN-78 TC-12 |
| CH10-08-13 | Compare 2 products (production API) | Production smoke – API | Production (211b8b1) | **PASS** | TurkLink_Production_Testing_Report.md T-17; A-13 |
| CH10-08-14 | Comparison kept after refresh (production) | Production smoke – browser | Production (211b8b1) | **NOT COMPLETED** | TurkLink_Production_Testing_Report.md T-18; P-16; U-05 |
| CH10-08-15 | Comparison API (automated) | Backend automated | Automated (main 211b8b1) | **PASS** | CI run 51102013852 (main 211b8b1); local log evidence/automated-test-runs/backend-main-211b8b1.log |
| CH10-08-16 | Compare 3 products performance (local) | Performance | Local (75889a8) | **PASS** | JN-123 report |

### 09 Submit price requests

Rows: PASS 6, FAIL 2, NOT VERIFIED 0, NOT COMPLETED 1.

| Test ID | Test | Type | Environment | Status | Evidence |
|---|---|---|---|---|---|
| CH10-09-01 | Newly registered Importer submits a price request (production) | Production smoke – API | Production (211b8b1) | **FAIL** | TurkLink_Production_Testing_Report.md T-19; prod-api-results.json A-15 |
| CH10-09-02 | Newly registered Importer submits a price request (local) | API / security (scripted, local) | Local (f8233ea) | **FAIL** | Verify-Application-Reliability.md TC-04 |
| CH10-09-03 | Importer with a hand-added company submits; Exporter sees it | API / security (scripted, local) | Local (f8233ea) | **PASS** | Verify-Application-Reliability.md TC-03 |
| CH10-09-04 | Submit Request clicked 3 times at once | Scripted functional (browser, local) | Local (f8233ea) | **PASS** | Verify-Application-Reliability.md TC-06 |
| CH10-09-05 | Submit rules: roles, company, payload, CSRF (automated) | Backend automated | Automated (main 211b8b1) | **PASS** | Test-Price-Request-Visibility-and-Access-Restrictions.md section 4.2; CI run 51102013852 (main 211b8b1); local log evidence/automated-test-runs/backend-main-211b8b1.log |
| CH10-09-06 | Price request API module (automated) | Backend automated | Automated (main 211b8b1) | **PASS** | CI run 51102013852 (main 211b8b1); local log evidence/automated-test-runs/backend-main-211b8b1.log |
| CH10-09-07 | Price request service (automated) | Frontend automated | Automated (main 211b8b1) | **PASS** | CI run 51102013852 (main 211b8b1); local log evidence/automated-test-runs/frontend-main-211b8b1.log |
| CH10-09-08 | Individual Importer submits a price request (PR #95) | Backend automated | Automated, PR #95 (unmerged) | **PASS** | CI run 51149485080 (PR #95 c5e803a); local log evidence/automated-test-runs/backend-pr95-c5e803a.log |
| CH10-09-09 | Price request after the B-2 fix, in production | Not executed (gap) | Not executed | **NOT COMPLETED** | None |

### 10 Receive/respond to price requests

Rows: PASS 5, FAIL 0, NOT VERIFIED 0, NOT COMPLETED 3.

| Test ID | Test | Type | Environment | Status | Evidence |
|---|---|---|---|---|---|
| CH10-10-01 | Exporter opens Received Price Requests (production) | Production smoke – API | Production (211b8b1) | **PASS** | TurkLink_Production_Testing_Report.md T-20; A-17; P-17 |
| CH10-10-02 | Exporter receives a submitted request (production) | Production smoke – API | Production (211b8b1) | **NOT COMPLETED** | TurkLink_Production_Testing_Report.md T-20 |
| CH10-10-03 | Exporter receives requests (local) | API / security (scripted, local) | Local (f8233ea) | **PASS** | Verify-Application-Reliability.md TC-03 |
| CH10-10-04 | Visibility: own products only, ordering, empty list (automated) | Backend automated | Automated (main 211b8b1) | **PASS** | Test-Price-Request-Visibility report section 4.1; CI run 51102013852 (main 211b8b1); local log evidence/automated-test-runs/backend-main-211b8b1.log |
| CH10-10-05 | Received requests view states (automated) | Frontend automated | Automated (main 211b8b1) | **PASS** | CI run 51102013852 (main 211b8b1); local log evidence/automated-test-runs/frontend-main-211b8b1.log |
| CH10-10-06 | Received requests performance (local, 20 requests) | Performance | Local (75889a8) | **PASS** | JN-123 report |
| CH10-10-07 | Exporter responds to a price request | Not executed (gap) | Not executed | **NOT COMPLETED** | products/price_request_urls.py; API_CONTRACTS.md section 7 |
| CH10-10-08 | Importer views own price requests (My RFQs) | Not executed (gap) | Local (1cdf303) | **NOT COMPLETED** | docs/SECURITY_VERIFICATION_REPORT.md rule 5 |

### 11 Order management

Rows: PASS 0, FAIL 0, NOT VERIFIED 0, NOT COMPLETED 1.

| Test ID | Test | Type | Environment | Status | Evidence |
|---|---|---|---|---|---|
| CH10-11-01 | Order management | Not executed (gap) | Not executed | **NOT COMPLETED** | API_CONTRACTS.md sections 7.4 and 16 |

### 12 Text messages

Rows: PASS 7, FAIL 3, NOT VERIFIED 3, NOT COMPLETED 1.

| Test ID | Test | Type | Environment | Status | Evidence |
|---|---|---|---|---|---|
| CH10-12-01 | Send a text message (demo UI, 16 Dec) | Manual functional (UI) | Not recorded | **NOT VERIFIED** | JN-71_Test_Text_Messaging.md 3.1 |
| CH10-12-02 | Receive a text message (demo UI) | Manual functional (UI) | Not recorded | **NOT VERIFIED** | JN-71 3.2 |
| CH10-12-03 | Message persists after reopening (demo UI) | Manual functional (UI) | Not recorded | **FAIL** | JN-71 3.3 |
| CH10-12-04 | Participant access (demo UI) | Manual functional (UI) | Not recorded | **NOT VERIFIED** | JN-71 participant access |
| CH10-12-05 | Text messages both ways (local API) | API / security (scripted, local) | Local (badd9ea) | **PASS** | Test-Chat-Attachments.md MSG-01 |
| CH10-12-06 | Message fields and text limits | API / security (scripted, local) | Local (badd9ea) | **PASS** | Test-Chat-Attachments.md MSG-02, MSG-03 |
| CH10-12-07 | Messages repeated 5 rounds; replies reach the other participant | API / security (scripted, local) | Local (f8233ea) | **PASS** | Verify-Application-Reliability.md TC-03 |
| CH10-12-08 | Send while the server is stopped; recover | Scripted functional (browser, local) | Local (f8233ea) | **PASS** | Verify-Application-Reliability.md TC-10, TC-11, TC-12 |
| CH10-12-09 | Newly registered Importer starts a conversation (production) | Production smoke – API | Production (211b8b1) | **FAIL** | TurkLink_Production_Testing_Report.md T-21; A-16 |
| CH10-12-10 | Send and receive messages (production) | Production smoke – API | Production (211b8b1) | **NOT COMPLETED** | TurkLink_Production_Testing_Report.md T-22 |
| CH10-12-11 | Conversation list and unread counts (production) | Production smoke – browser | Production (211b8b1) | **FAIL** | TurkLink_Production_Testing_Report.md T-23; prod-importer-ui-results.json U-06; ui-U-02.png |
| CH10-12-12 | Messages and conversations API (automated) | Backend automated | Automated (main 211b8b1) | **PASS** | CI run 51102013852 (main 211b8b1); local log evidence/automated-test-runs/backend-main-211b8b1.log |
| CH10-12-13 | Chat services and views (automated) | Frontend automated | Automated (main 211b8b1) | **PASS** | CI run 51102013852 (main 211b8b1); local log evidence/automated-test-runs/frontend-main-211b8b1.log |
| CH10-12-14 | Conversation list, unread counts, isolation (PR #95) | Backend automated | Automated, PR #95 (unmerged) | **PASS** | CI run 51149485080 (PR #95 c5e803a); local log evidence/automated-test-runs/backend-pr95-c5e803a.log; CI run 51149485080 (PR #95 c5e803a); local log evidence/automated-test-runs/frontend-pr95-c5e803a.log |

### 13 Images/files

Rows: PASS 9, FAIL 0, NOT VERIFIED 0, NOT COMPLETED 2.

| Test ID | Test | Type | Environment | Status | Evidence |
|---|---|---|---|---|---|
| CH10-13-01 | Upload a chat preview (PDF, JPG, JPEG, PNG) | API / security (scripted, local) | Local (badd9ea) | **PASS** | Test-Chat-Attachments.md AP-01 to AP-03 |
| CH10-13-02 | Open the returned link (uploader) | API / security (scripted, local) | Local (badd9ea) | **PASS** | Test-Chat-Attachments.md AP-04 |
| CH10-13-03 | Other participant does not receive the file (PO 'preview-only') | API / security (scripted, local) | Local (badd9ea) | **PASS** | Test-Chat-Attachments.md AP-05, AP-06, UI-06 |
| CH10-13-04 | File validation (type, content, size, one file) | API / security (scripted, local) | Local (badd9ea) | **PASS** | Test-Chat-Attachments.md AP-07 to AP-14 |
| CH10-13-05 | Failure handling (table missing, storage fails) | API / security (scripted, local) | Local (badd9ea) | **PASS** | Test-Chat-Attachments.md AP-17 to AP-21, MSG-05 |
| CH10-13-06 | Preview in the chat page | Scripted functional (browser, local) | Local (badd9ea) | **PASS** | Test-Chat-Attachments.md section 6 |
| CH10-13-07 | Real upload to the private chat bucket (production) | Not executed (gap) | Production (211b8b1) | **NOT COMPLETED** | Test-Chat-Attachments.md section 9; Production report T-24 |
| CH10-13-08 | Signed link expiry and bucket privacy (production) | Not executed (gap) | Production (211b8b1) | **NOT COMPLETED** | Test-Chat-Attachments.md PROD-04 to PROD-07 |
| CH10-13-09 | Attachments API (automated) | Backend automated | Automated (main 211b8b1) | **PASS** | CI run 51102013852 (main 211b8b1); local log evidence/automated-test-runs/backend-main-211b8b1.log |
| CH10-13-10 | Attachment UI helpers (automated) | Frontend automated | Automated (main 211b8b1) | **PASS** | CI run 51102013852 (main 211b8b1); local log evidence/automated-test-runs/frontend-main-211b8b1.log |
| CH10-13-11 | Secret key never returned (PR #95) | Backend automated | Automated, PR #95 (unmerged) | **PASS** | CI run 51149485080 (PR #95 c5e803a); local log evidence/automated-test-runs/backend-pr95-c5e803a.log |

### 14 Real-time messaging

Rows: PASS 2, FAIL 0, NOT VERIFIED 0, NOT COMPLETED 2.

| Test ID | Test | Type | Environment | Status | Evidence |
|---|---|---|---|---|---|
| CH10-14-01 | Manual Refresh Messages | Scripted functional (browser, local) | Local (badd9ea) | **PASS** | Test-Chat-Attachments.md MSG-06, UI-06 |
| CH10-14-02 | Refresh while the server is stopped | Scripted functional (browser, local) | Local (f8233ea) | **PASS** | Verify-Application-Reliability.md TC-11 |
| CH10-14-03 | Automatic delivery without refresh (polling/push) | Not executed (gap) | Not executed | **NOT COMPLETED** | frontend/src (no setInterval for messages); PR #95 MessagesPage.jsx comment 'no polling' |
| CH10-14-04 | Manual refresh in production | Production smoke – browser | Production (211b8b1) | **NOT COMPLETED** | TurkLink_Production_Testing_Report.md T-22 |

### 15 Access restrictions

Rows: PASS 16, FAIL 0, NOT VERIFIED 3, NOT COMPLETED 2.

| Test ID | Test | Type | Environment | Status | Evidence |
|---|---|---|---|---|---|
| CH10-15-01 | Protected page after sign-out | Manual functional (UI) | Deployed, earlier (commit not recorded) | **NOT VERIFIED** | JN-136 TC-02 |
| CH10-15-02 | Exporter cannot edit another Exporter's product (UI) | Manual functional (UI) | Not recorded | **PASS** | JN-36 OWN-02 |
| CH10-15-03 | Exporter cannot delete another Exporter's product (UI) | Manual functional (UI) | Not recorded | **PASS** | JN-36 OWN-03 |
| CH10-15-04 | Importer sees discovery page | Manual functional (UI) | Not recorded | **PASS** | JN-43 AR-01 |
| CH10-15-05 | Exporter sees role-specific catalog | Manual functional (UI) | Not recorded | **PASS** | JN-43 AR-02 |
| CH10-15-06 | Importer-only search denied to Exporter | Manual functional (UI) | Not recorded | **NOT VERIFIED** | JN-43 AR-03 |
| CH10-15-07 | Backend/data authorization (manual) | Manual functional (UI) | Not recorded | **NOT VERIFIED** | JN-43 AR-04 |
| CH10-15-08 | Protected resources require authentication | API / security (scripted, local) | Local (1cdf303) | **PASS** | docs/SECURITY_VERIFICATION_REPORT.md rule 1 |
| CH10-15-09 | Role-appropriate permissions | API / security (scripted, local) | Local (1cdf303) | **PASS** | SECURITY report rule 2 |
| CH10-15-10 | Exporters manage only their own products (API) | API / security (scripted, local) | Local (1cdf303) | **PASS** | SECURITY report rule 3 |
| CH10-15-11 | Exporters see only requests for their products | API / security (scripted, local) | Local (1cdf303) | **PASS** | SECURITY report rule 4 |
| CH10-15-12 | Importers see only their own price requests | Not executed (gap) | Local (1cdf303) | **NOT COMPLETED** | SECURITY report rule 5 |
| CH10-15-13 | Only conversation participants access messages and uploads | API / security (scripted, local) | Local (1cdf303) | **PASS** | SECURITY report rule 6; Test-Chat-Attachments.md AUTH-01 to AUTH-05 |
| CH10-15-14 | File access authorized (application side) | API / security (scripted, local) | Local (1cdf303) | **PASS** | SECURITY report rule 9 |
| CH10-15-15 | Refused attempts give a clear status, never 500 | API / security (scripted, local) | Local (1cdf303) | **PASS** | SECURITY report rule 10 |
| CH10-15-16 | Invalid requests to every main API | API / security (scripted, local) | Local (f8233ea) | **PASS** | Verify-Application-Reliability.md TC-07 |
| CH10-15-17 | Permissions and invalid input (production) | Production smoke – API | Production (211b8b1) | **PASS** | TurkLink_Production_Testing_Report.md T-25; A-18 |
| CH10-15-18 | Signed-in change without CSRF (production) | Production smoke – API | Production (211b8b1) | **PASS** | TurkLink_Production_Testing_Report.md T-26; A-19 |
| CH10-15-19 | Refused requests create no data (production) | Production smoke – API | Production (211b8b1) | **PASS** | TurkLink_Production_Testing_Report.md T-27; A-20 |
| CH10-15-20 | Browser console and network (production) | Production smoke – browser | Production (211b8b1) | **PASS** | TurkLink_Production_Testing_Report.md T-28 |
| CH10-15-21 | Profile/settings and notifications ownership | Not executed (gap) | Not executed | **NOT COMPLETED** | SECURITY report rules 7, 8 |

## 10.3 Test Results

### A. Automated test counts (test functions run)

These are counts of executed test functions. Backend and frontend counts are **not added together**: they come from different frameworks.

Counts from unmerged PRs are shown separately. They are **not** evidence for the deployed version.

| Run | Commit | Merged / deployed | Backend tests | Backend result | Frontend tests | Frontend result | Lint / build | CI run |
|---|---|---|---:|---|---:|---|---|---|
| main (current) | `211b8b1` | Merged; deployed frontend verified (D-02); backend commit unverified (D-04) | 234 | OK | 122 | 122 pass / 0 fail | Pass | 51102013852 |
| PR #93 batch image links | `00cc89f` | OPEN – not merged, not deployed | 238 | OK | 122 | 122 pass / 0 fail | Pass | 51127797787 |
| PR #94 remove placeholders | `87396c6` | OPEN – not merged, not deployed | 234 | OK | 123 | 123 pass / 0 fail | Pass | 51133106808 |
| PR #95 individual importers + messaging | `c5e803a` | OPEN – not merged, not deployed | 266 | OK | 129 | 129 pass / 0 fail | Pass | 51149485080 |
| PR #89 first CI run (historical) | `2b9fe0e` | Historical | 232 | FAILED (failures=1) | 101 | 101 pass / 0 fail | - | 50873378919 |

**Leads checked:**

- **234 backend / 122 frontend on `main`:** confirmed. CI on `211b8b1` and the local re-run gave the same counts.
- **266 / 129 on PR #95:** confirmed, on `c5e803a`.
- **Other open PRs:** PR #93 runs 238 backend tests. PR #94 runs 123 frontend tests.

**Backend tests by module (`main` → PR #95):**

`accounts.test_registration` 19→19, `accounts.tests` 11→11, `products.tests` 51→51, `products.test_attachments` 35→43, `products.test_comparison` 22→22, `products.test_conversations` 24→28, `products.test_exporters` 10→10, `products.test_messages` 29→29, `products.test_price_requests` 33→34, `products.test_individual_importers` 0→19.

**Frontend tests by file (`main` → PR #95):**

`src/App.test.js` 10→14, `src/components/Conversation.test.js` 4→4, `src/components/Products.test.js` 2→2, `src/components/chatAttachments.test.js` 12→12, `src/components/conversationViewState.test.js` 16→19, `src/components/receivedRequestsViewState.test.js` 12→12, `src/services/authService.test.js` 9→9, `src/services/conversationService.test.js` 24→24, `src/services/priceRequestService.test.js` 13→13, `src/services/productService.test.js` 9→9, `src/services/workspaceStorage.test.js` 11→11.

### B. Manual, functional, API/security and production results

Each source report is a separate execution, so the rows below are **not** added up across reports. The automated tests above are not part of these counts, except where a report itself maps its cases to automated tests (noted).

| Report | Environment | Version | Cases | PASS | FAIL | Not verified / partial | Blocked / not tested | Other | Note |
|---|---|---|---:|---:|---:|---:|---:|---:|---|
| JN-136 Sign-out and session (current, 69f8549) | Deployed app, manual | Not recorded | 6 | 5 | 0 | 1 | 0 | 0 | First version c2a7f60 (10 Dec): 5 PASS, 1 'OBSERVED – REVIEW REQUIRED' (TC-04). The lead '4 PASS, 1 FAIL, 1 NOT VERIFIED' matches neither version. |
| JN-36 Product ownership, edit, delete | Not recorded, manual | Not recorded | 7 | 7 | 0 | 0 | 0 | 0 | Report: 7/7 scenarios passed |
| JN-43 Search, filters, empty results | Not recorded, manual | Not recorded | 18 | 7 | 0 | 11 | 0 | 0 | Counted by this audit from the report (MS-01..08, VA-01..05, PE-01, AR-01..04). PASS: MS-01, MS-03, MS-06, MS-08, PE-01, AR-01, AR-02. Others: not (fully) verified, observed, partially passed/verified, wording not matched |
| JN-71 Text messaging | Not recorded, manual | Not recorded (demo-only UI) | 4 | 0 | 1 | 3 | 0 | 0 | Sending and participant access 'PARTIALLY VERIFIED'; receiving 'NOT VERIFIED'; persistence 'NOT PASSED' (counted as FAIL) |
| JN-78 Product comparison | Local | b662307 | 12 | 12 | 0 | 0 | 0 | 0 | TC-11 and TC-12 passed in automated tests only |
| JN-123 Basic performance | Local | 75889a8 | 10 | 10 | 0 | 0 | 0 | 0 | 'No major issue (local)'. 4 placeholder/demo pages listed but not counted |
| Test Chat Attachments | Local (storage stand-in) | badd9ea | 50 | 42 | 0 | 0 | 8 | 0 | Sections A–D 42 PASS; section E (production) 8 BLOCKED |
| Price Request Visibility and Access | Automated backend | main after PR #50 | 17 | 17 | 0 | 0 | 0 | 0 | These are automated backend tests, already inside the backend test total |
| JN-125 Reliability | Local | f8233ea | 14 | 11 | 0 | 0 | 2 | 1 | TC-05 and TC-08 (deployed site) not re-tested; TC-04 'Known gap' (other). TC-01/TC-02 are the automated suites |
| JN-122 Security (10 rules) | Local | 1cdf303 | 10 | 6 | 0 | 1 | 1 | 2 | Verified: rules 1, 2, 3, 4, 6, 10. Rule 9 partial (application verified, storage not tested). Rule 5 not testable. Rules 7, 8 'Not in the MVP' (other) |
| Production smoke test T-01 to T-28 | Production | 211b8b1 | 28 | 17 | 3 | 0 | 5 | 3 | Counted by this audit from the report. Other = T-12, T-13, T-20 (API PASS, browser/receiving part BLOCKED). FAIL = T-19, T-21, T-23 |
| Production deployment checks D-01 to D-05 | Production | 211b8b1 | 5 | 3 | 0 | 0 | 2 | 0 | D-04, D-05 BLOCKED |
| Production re-checks R-01 to R-05 | Production | 211b8b1 | 5 | 2 | 1 | 0 | 0 | 2 | R-05 FAIL; R-03, R-04 PASS for part, BLOCKED/NOT TESTED for the rest (other) |

**Leads checked against the reports:**

- **JN-136 "4 PASS, 1 FAIL, 1 NOT VERIFIED": not confirmed.** It matches neither version of the report.
  - The first version (`c2a7f60`, 10 Dec) has 5 PASS and 1 "OBSERVED – REVIEW REQUIRED" (TC-04).
  - The current version (`69f8549`, 14 Dec) has 5 PASS, 0 FAIL and 1 NOT VERIFIED (TC-02).
- **JN-43:** confirmed as "Partially Verified". 7 of its 18 cases passed.
- **JN-71 "merhaba" demo-only:** confirmed.
  - The message showed only locally, with the notice "Demo only: messages are shown on this page and are not delivered or saved."
  - Persistence was NOT PASSED.
  - The test predates the messages API (PR #76) and the chat integration (PR #77), so it is historical evidence.
- **Production observations:** confirmed from the report and the raw JSON files.
- **PRs #93, #94 and #95:** all three are **open, not merged and not deployed**, with CI green at the heads listed above.

### Test-case matrix totals (workbook *Test Summary* B–D, computed by formula)

All 154 rows: PASS 112, FAIL 6, NOT VERIFIED 16, NOT COMPLETED 20.

By environment (production is kept apart from local and automated):

| Environment | PASS | FAIL | NOT VERIFIED | NOT COMPLETED |
|---|---:|---:|---:|---:|
| Production | 26 | 4 | 1 | 13 |
| Deployed | 5 | 0 | 1 | 0 |
| Local | 44 | 1 | 0 | 2 |
| Automated, main 211b8b1 | 20 | 0 | 0 | 0 |
| Automated, PR #95 (unmerged) | 3 | 0 | 0 | 0 |
| Not recorded | 14 | 1 | 14 | 0 |
| Not executed | 0 | 0 | 0 | 5 |

Matrix rows are not test counts. For example, one automated row can stand for 21 tests. Use section A for test counts.

### C. Bugs and issues found

| ID | Issue | Found by | Fix | Fix verified | Status |
|---|---|---|---|---|---|
| BUG-01 | Conversation list and unread counts not implemented; dashboard shows fixed demo badges ('5' messages, '3' notifications) | Production smoke test, 22 Dec 2026 (T-23, U-06) | PR #95 (c5e803a) and PR #94 (87396c6), both OPEN | PR #95 CI: 266 backend / 129 frontend pass; PR #94 CI: 234 / 123 pass. No manual or production retest | **OPEN – fix in unmerged PRs** |
| BUG-02 | Every newly registered Importer is refused for price requests and conversations: 'Importer company was not found.' | Local reliability test JN-125 (TC-04) and production smoke test (T-19, T-21) | PR #95 (Option A), OPEN; needs a production database migration that requires explicit approval | PR #95 CI: IndividualImporterFlowTests and related tests pass. No production retest | **OPEN – fix in unmerged PR** |
| BUG-03 | Vercel protection challenged API requests (403 'challenge') from the automated browser: product list, delete | Production smoke test (P-10, P-20, U-02) | None | None | **OPEN – not known whether real users are affected** |
| BUG-04 | Product list takes about 0.5 s per product image (one signed-link request per product) | Suspected in JN-123 (local, assumed delay); confirmed in production R-05 | PR #93 (00cc89f), OPEN | PR #93 CI: 238 backend / 122 frontend pass. Production not re-measured | **OPEN – fix in unmerged PR** |
| BUG-05 | Deployed backend commit and Render/Vercel logs cannot be checked | Production smoke test (D-04, D-05) | None (access issue) | None | **OPEN – access needed** |
| BUG-06 | Comparison selection lost after a page refresh | JN-78 first run, 20 Dec 2026 | PR #91 (37408da), merged 22 Dec 2026 | JN-78 TC-05 retest on main b662307: PASS (local); App.test.js and workspaceStorage.test.js pass | **FIXED – verified locally only (production T-18 blocked)** |
| BUG-07 | Text messages were demo-only: not delivered or saved | JN-71 manual test, 16 Dec 2026 | PR #76 (messages API, merged 19 Dec) and PR #77 (chat UI integration, merged 20 Dec) | Local: Test-Chat-Attachments MSG-01 and JN-125 TC-03 pass; test_messages (29) pass. Production: blocked by BUG-02 | **FIXED IN CODE – not verified in production** |
| BUG-08 | Refresh while signed in redirected to the login page | JN-136 first version (c2a7f60, 10 Dec 2026), TC-04 'OBSERVED – REVIEW REQUIRED' | Not found: no fix PR or commit is named | JN-136 retest (69f8549): TC-04 PASS on the deployed app | **RESOLVED ON RETEST – cause and fix not documented** |
| BUG-09 | Existing backend test failed on main: Exporter without a company got 500 instead of 400 on product creation | First CI runs on PR #89 (21 Dec 2026, runs 50873378919 and 50873946639): 232 tests, 1 failure | PR #90 (bd5ad9c), merged 21 Dec 2026 | Later CI runs pass (e.g. 51102013852); JN-125 TC-09 PASS locally | **FIXED – verified by CI and locally; production backend commit unverified (BUG-05)** |
| BUG-10 | Expired session handled differently on Products: technical text 'Authentication credentials were not provided.' and 0 products; no redirect to login | JN-125 local reliability test (observation 3) | None found | None | **OPEN – recorded as observation** |
| BUG-11 | PDF content check reads only the first 5 bytes (%PDF-) | Chat attachments retest, 21 Dec 2026 (OBS-01) | None | None | **OPEN – observation, not a requirement** |
| BUG-12 | Importer price request endpoints (my-requests, details) in API_CONTRACTS are not implemented; My RFQs is a placeholder | JN-122 security verification (rule 5) | None | None | **OPEN – gap (scope decision not assumed)** |
| BUG-13 | Received price requests API still returns 'message' although the PO decision says it is not shown | Price request visibility test, review item 3 | PR #73 removed importer_company; 'message' unchanged | None | **OPEN – observation** |
| BUG-14 | Search did not consistently narrow product cards (manual UI) | JN-43 manual test, 16 Dec 2026 (MS-02) | Possibly related: PR #69 and PR #74 (search integration and lookup fix), merged 18 Dec 2026. Link not confirmed | Search API tests pass; production API search passes (A-10, A-11). No UI retest | **NOT VERIFIED – no UI retest** |
| BUG-15 | Chat attachments original design cases TC-18 to TC-21 failed (20 Dec 2026) | First chat attachments test (Rama), earlier send-with-message design | Design replaced by PO 'preview-only' decision; PR #81 and #86 | Retest on badd9ea: all local cases PASS; mapping in report appendix | **CLOSED – superseded by PO decision** |
| BUG-16 | Sign-in takes about 4 s in production | Production smoke test (O-2) | None | None | **OPEN – observation (Render free plan)** |
| BUG-17 | Dashboard demo content and placeholder pages outside the MVP (Find Suppliers demo, My RFQs, Messages placeholders) | JN-123 (not counted pages) and production smoke test | PR #94 (87396c6), OPEN | PR #94 CI: 123 frontend tests pass | **OPEN – fix in unmerged PR** |

Details, with expected and actual results and sources, are in the workbook sheet *Bugs and Issues*.

### D. Fixed, unverified, unresolved and not retestable

- **Fixed and verified:**
  - BUG-09 (exporter without a company): CI and local.
  - BUG-06 (comparison refresh): **local only**.
  - BUG-07 (messages not saved): **local only**. Production is blocked by BUG-02.
  - BUG-08 (refresh while signed in): resolved on retest. The cause and fix are not documented.
- **Fixed in code, not merged or deployed** (automated tests only; no production evidence):
  - BUG-01: PRs #95 and #94.
  - BUG-02: PR #95, which needs an approved production migration.
  - BUG-04: PR #93.
  - BUG-17: PR #94.
- **Unresolved:**
  - BUG-03: Vercel challenge.
  - BUG-05: Render visibility.
  - BUG-10: expired-session message.
  - BUG-11: PDF content check.
  - BUG-12: Importer price-request endpoints.
  - BUG-13: `message` still in the API.
  - BUG-16: slow sign-in.
- **Not verified:** BUG-14 (manual search narrowing). There was no UI retest after the search fixes.
- **Not retestable now:**
  - Production price requests, messaging, manual refresh and attachments, until BUG-02 is fixed in production.
  - Production browser checks, until BUG-03 is understood.
  - Importer price-request visibility (rule 5), until its endpoints exist.
- **Superseded:** BUG-15 (the original attachment design, replaced by the Product Owner's "preview-only" decision).

### E. Limitations

- **No screenshots** exist for JN-36, JN-43, JN-71, JN-136, JN-122, JN-125 or the chat-attachments report. Their results rest on the written reports.
- **Environment and version not recorded** in JN-36, JN-43 and JN-71.
- **Most functional evidence is local:**
  - Local results use a local PostgreSQL database and, for files, a storage stand-in.
  - DEBUG was on locally and is off on Render. The effect was not measured.
- **Production smoke test limits:**
  - It used two test accounts and one test product, which was deleted afterwards.
  - Most browser steps after sign-in were blocked by the Vercel challenge.
  - Two test accounts remain in production (O-1). Removing them needs a database change, which needs approval.
- **No Postman, load, penetration, dependency-scan, mobile, cross-browser or user-acceptance testing was found.**
- **Jira** records were not accessible to this audit.
- **Raw logs** for JN-122, JN-123 and JN-125 exist only in an ephemeral session workspace and were not archived. The committed reports are the evidence.

### F. Product Owner decisions and requirements – evidence check

| Product Owner decision / requirement | Evidence | Result |
|---|---|---|
| Importers are individuals (no company) and can request prices and chat | Production T-19, T-21; JN-125 TC-04; PR #95 tests | **FAIL in production.** Fix in unmerged PR #95 |
| Exporters must have a company; an Exporter without one cannot add products | Production T-01, T-03; JN-125 TC-09; `ExporterWithoutCompanyTests` | PASS (registration in production; product rule locally and in CI) |
| Conversation list and unread counts | Production T-23; PR #95 tests | **FAIL in production.** Fix in unmerged PR #95 |
| Chat attachments are preview-only: PDF/JPG/JPEG/PNG, 5 MB, one file, never shown to the other side | Chat attachments AP/UI cases; `test_attachments` | PASS locally (stand-in). Production NOT COMPLETED |
| Comparison fields: the 7 approved fields; no Exporter country | JN-78 TC-03 | PASS locally |
| Products priced in USD only, price > 0, whole-number quantity > 0 (JN-143, JN-147) | JN-78 test data note; ProductCreateViewTests | Covered by test data and automated validation tests; no dedicated manual case |
| Received price requests show the Importer name, not company, email or message | Price request report section 6; PR #73 | UI PASS. API still returns `message` (BUG-13) |
| Search and filter state may reset after refresh (team clarification) | JN-43 PE-01 | PASS |
| Shopping Cart, Orders, Profile/Settings and Notifications are outside the MVP | API_CONTRACTS 8, 7.4, 16; JN-122 rules 7, 8 | Not implemented, as decided (not tested as features) |
| Comparison selection kept after refresh (JN-78 DoD) | JN-78 TC-05 | PASS locally; production NOT COMPLETED |

Open decisions that this chapter does **not** assume:

- whether Exporters must be able to respond to price requests;
- whether real-time messaging is required;
- the exact empty-results wording;
- how negative minimum prices should be handled;
- how long attachment previews are kept.

### G. Overall evaluation

- **Automated suites:** green on `main` and on all open PRs.
- **Local functional, security and reliability testing:** broad, and no access-control failure was found.
- **Production smoke test (`211b8b1`):** these work in production:
  - registration and sign-in;
  - product creation with images, editing and deletion;
  - search and comparison (API);
  - permissions and CSRF.
- **Not met in production:**
  - Importer price requests and messaging (BUG-02);
  - the conversation list and unread counts (BUG-01);
  - product-list speed (BUG-04).
- **Fixes not deployed:** the fixes for these issues exist only in unmerged PRs #93, #94 and #95. They have not been tested in production.

**Status for Chapter 10: testing is partially complete.** The production retest of workflows 9, 10, 12, 13 and 14 remains **NOT COMPLETED** until those PRs are reviewed, approved, merged and deployed (including the approved database migration for PR #95).
