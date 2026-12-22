# TurkLink: Production Testing Report

**Date:** 22 December 2026
**Production URL:** https://turk-link-xi.vercel.app/
**Version on `main`:** `211b8b1`
**Test accounts:** two dedicated accounts (one Exporter, one Importer) with `@example.com` addresses. All test data was labelled "PRODTEST".
**Method:**
- In a browser (Chromium, Playwright) through the real site.
- With an HTTP client sending the same `/api` requests the frontend sends, through Vercel's rewrite to Render.

All results below are **production** results unless they are marked "local".

## 1. Deployment Verification

| ID | Check | Result | Evidence |
|---|---|---|---|
| D-01 | Vercel deployment of `211b8b1` is Ready | **PASS** | GitHub commit status from Vercel on `211b8b1`: "Deployment has completed" |
| D-02 | Production frontend is the `main` code | **PASS** | The production files `index-Ce5W0I1V.js` and `index-D5EZgxxC.css` are identical to a local production build of `211b8b1` |
| D-03 | Frontend reaches the backend | **PASS** | `/api/v1/auth/session/` through Vercel returns 401 JSON from Django when signed out; Vercel rewrites `/api/*` to `turklink-backend.onrender.com` |
| D-04 | Render runs the latest backend code and configuration | **BLOCKED** | Render reports nothing to GitHub, and this session has no Render access. Consistent with production settings: the session cookie is `Secure` and HttpOnly, and CSRF is enforced. The latest backend change (`bd5ad9c`, PR #90) cannot be triggered from outside |
| D-05 | Render logs and Vercel deployment logs | **BLOCKED** | No access to either dashboard |

## 2. Test Cases and Results

### Accounts and sessions

| ID | Test | Result | Evidence |
|---|---|---|---|
| T-01 | Register an Exporter (with company name) | **PASS** | Browser: 201 and success message |
| T-02 | Register an Importer | **PASS** | Browser: 201 and success message |
| T-03 | Exporter without a company name cannot register | **PASS** | 400 |
| T-04 | Exporter and Importer sign in | **PASS** | Browser and API: 200, dashboard shown. Sign-in takes about 4 s (observation O-2) |
| T-05 | Session kept between requests | **PASS** | API: session 200 with the right role |
| T-06 | Session kept after a browser refresh | **BLOCKED** (local PASS) | After the refresh the page did not finish loading: the main JavaScript file request was aborted. This happened in the run where Vercel was challenging the browser's requests (B-3) |
| T-07 | Logout ends the session; refresh shows the sign-in page | **PASS** | Browser and API: logout 200, session 401 afterwards |

### Products and comparison

| ID | Test | Result | Evidence |
|---|---|---|---|
| T-08 | Exporter adds a product with an image | **PASS** | Browser and API: 201; image uploaded to Supabase Storage |
| T-09 | My Products shows it with a signed image link | **PASS** | 200; Supabase signed link |
| T-10 | Signed image link loads; the image is not public without the token | **PASS** | 200 `image/png`; unsigned public URL refused (400) |
| T-11 | Exporter edits the product | **PASS** | Browser and API: 200; new price shown to Importers |
| T-12 | Exporter deletes the product | **PASS** (API) / **BLOCKED** (browser) | API: 200, and the product is gone. Browser: Vercel challenge (403) |
| T-13 | Importer browses products | **PASS** (API) / **BLOCKED** (browser) | API: 200 (9 products). Browser: Vercel challenge (403) on `GET /api/v1/products/` in both browser re-checks |
| T-14 | Search by product name and by supplier | **PASS** (API) | 1 exact result each |
| T-15 | Filters (category, country, price) | **NOT TESTED** in production (local PASS) | These filters run in the browser, which was blocked |
| T-16 | Product details and exporter profile | **PASS** (API) | 200; edited price and exporter company shown |
| T-17 | Compare 2 products | **PASS** (API) | 200; 2 products returned |
| T-18 | Comparison kept after a refresh | **BLOCKED** (local PASS, PR #91) | Browser blocked by the Vercel challenge |

### Price requests and conversations

| ID | Test | Result | Evidence |
|---|---|---|---|
| T-19 | Newly registered Importer submits a price request | **FAIL** | 400 "Importer company was not found." (bug B-2) |
| T-20 | Exporter receives price requests | **PASS** (page loads, 0 requests) / **BLOCKED** (receiving one) | Blocked by T-19 |
| T-21 | Newly registered Importer starts a conversation | **FAIL** | 400 "Importer company was not found." (bug B-2) |
| T-22 | Send and receive messages; manual Refresh | **BLOCKED** | No conversation can be started (T-21) |
| T-23 | Conversation list and unread counts | **FAIL** | Not implemented: Messages is a placeholder page ("This messages view is ready for your trade workflow."). The badges show fixed demo numbers ("5" messages, "3" notifications) (bug B-1) |
| T-24 | Chat attachment previews | **BLOCKED** | No conversation can be started (T-21) |

### Permissions and error handling

| ID | Test | Result | Evidence |
|---|---|---|---|
| T-25 | Role permissions, sign-in required, invalid input (25 requests) | **PASS** | Wrong role 403, signed out 401/403, unknown product 404, invalid values 400, wrong method 405. No server error |
| T-26 | Signed-in change without a CSRF token | **PASS** | 403 |
| T-27 | Refused requests create no data | **PASS** | The test Exporter's product count was unchanged |
| T-28 | Browser console and network | **PASS, with observation** | No JavaScript errors. Console errors were only the expected 401 (signed-out session check) and Vercel's 403 challenges |

### Previously reported production issues

| ID | Issue | Result | Evidence |
|---|---|---|---|
| R-01 | Product creation | **PASS** | 201, image stored |
| R-02 | Product retrieval (list, My Products, details) | **PASS** | All 200, no server error |
| R-03 | Database schema consistency | **PASS** for users, profiles, companies, categories, products and received requests / **BLOCKED** for conversations, messages and attachment previews | Those tables cannot be reached until Importers can start conversations |
| R-04 | Supabase Storage configuration | **PASS** for product images (upload, signed link, not public) / **BLOCKED** for the chat bucket / **NOT TESTED** for link expiry | |
| R-05 | Product list speed (JN-123 suspected bottleneck) | **FAIL, confirmed in production** | Median 4.3 s for 8 products with images, against 0.38 s with no results and 0.78 s for one product's details. That is about 0.5 s per product image (bug B-4) |

## 3. Bugs and Blockers

| ID | Severity | Problem |
|---|---|---|
| B-1 | **Blocker** (Product Owner requirement) | The conversation list and unread counts are not implemented. The dashboard shows fixed demo badges instead (planned I-2). Dashboard demo content and placeholders also remain (planned I-4) |
| B-2 | **Blocker** | Every newly registered Importer is refused for price requests and conversations ("Importer company was not found."). The core B2B workflow does not work for real new Importers (planned individual-importer support, Option A) |
| B-3 | **High, needs checking** | Vercel's protection challenged API requests from an automated browser: product list and delete. It is not known whether real users are affected |
| B-4 | **Major** | The product list takes about 0.5 s per product image (one Supabase signed-link request per product, one after another). It will get slower as products are added |
| B-5 | Blocker for verification | The deployed backend commit and the Render and Vercel logs cannot be checked without dashboard access |

**Observations:**
- **O-1:** two test accounts remain in production. There is no account-delete feature, and removing them would need a database change, which needs your approval. Both test products were deleted. No price request or conversation was created.
- **O-2:** sign-in takes about 4 s on Render's free plan.

## 4. Remaining Work

1. Implement the planned work: individual-importer support (Option A, B-2), the conversation list and unread counts (I-2, B-1), and removal of the placeholders and demo data (I-4).
2. Check the Vercel Firewall settings and logs for challenged `/api` requests (B-3). Then test the product list, delete and refresh in a normal browser.
3. Fix the per-product image-link requests (B-4), for example by batching them, as chat attachments already do. This is a code change and needs approval.
4. Confirm from the Render dashboard that the deployed commit is the latest backend code, and check for errors in the logs (D-04, D-05).
5. After 1 to 4, re-run the blocked tests: price requests received, messages, manual refresh, attachments, and the browser checks.

## 5. Final Recommendation

**NOT READY** for project completion.

Product creation, retrieval, editing, deletion, search, comparison, permissions and Supabase product images work in production. But two Product Owner requirements are not met: Importers cannot request prices or chat (B-2), and the conversation list and unread counts are missing (B-1). The product list is also slow (B-4), and the Vercel challenge (B-3) and the Render deployment (D-04) still need checking.
