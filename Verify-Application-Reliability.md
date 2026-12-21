# Verify Application Reliability

**Project:** TurkLink — B2B Trade Platform  
**Task:** Verify application reliability  
**Acceptance criterion covered:** Reliability: main features operate consistently and errors are handled without crashes.  
**Test date:** 21 December 2026  
**Version tested:** `main` at commit `7ae54e3`  
**Status:** Not met yet: 1 main feature does not work consistently (issue 2). No crash was found. No application code was changed.

---

## 1. Scope

The story has four acceptance criteria. This report covers the **Reliability** criterion only. Security, Performance (JN-123) and Usability are reported separately.

The main features tested are the MVP workflows in `API_CONTRACTS.md`:

- Sign-up, login, session and logout
- Adding, editing and deleting products
- Browsing, searching and filtering products
- Product details and exporter profile
- Product comparison
- Price requests: submitting, and the list received by the Exporter
- Starting a conversation, sending messages and attachment previews

## 2. Test Environment

| Part | Environment |
|---|---|
| Automated tests | Local PostgreSQL; backend tests split into 4 parallel groups |
| Repeated workflows and invalid input | Local Django server, local test accounts, and a local stand-in for Supabase Storage |
| Failures in the interface | Local frontend and backend; the server and the session were stopped on purpose |
| Deployed site | Vercel (`turk-link-xi.vercel.app`) and Render (`turklink-backend.onrender.com`); only a few requests, all signed out |

## 3. Results

### 3.1 The Main Features Work Consistently

| ID | Test case | Result |
|---|---|---|
| TC-01 | Automated backend tests: 232 tests | 231 passed; 1 out-of-date test failed (finding 1); 232 passed after the test was updated |
| TC-02 | Automated frontend tests, lint and production build | 99 unit tests passed; lint and build passed; `Products.test.js` could not run (section 5) |
| TC-03 | Every main feature in section 1 run 5 times, by both the Importer and the Exporter (28 steps, 140 requests) | PASS: same result in all 5 rounds; every message reached the other participant |
| TC-04 | A newly registered Importer starts a chat or requests a price | **FAIL**: always "Importer company was not found." (issue 2) |
| TC-05 | Deployed site: 4 API routes, 8 times each, signed out (32 requests) | PASS: same answer every time |
| TC-06 | Click Send, or Submit Request, 3 times quickly | PASS: only one message or one price request is saved |

### 3.2 Errors Are Handled Without Crashes

| ID | Test case | Result |
|---|---|---|
| TC-07 | 122 invalid requests to every main API: missing, wrong-type and very large values, unknown IDs, bad JSON, invalid files, the wrong role, the wrong HTTP method | PASS: no server error (500) and no crash; every answer was JSON |
| TC-08 | Deployed site: bad JSON, an empty sign-up form, an unknown address and the wrong method | PASS: a clear error (400, 401, 403 or 404); no server error |
| TC-09 | An Exporter without a company adds a product, and Importers use it | PASS: the product is created (201) and can be browsed, compared and requested; no server error. Only starting a chat about it is refused, with "Exporter company was not found." |
| TC-10 | Send a message while the server is stopped | PASS: "The message could not be sent. Please try again."; the typed text is kept; nothing is saved |
| TC-11 | Open Products or refresh messages while the server is stopped | PASS: an error with a Try again button; messages already on screen stay |
| TC-12 | Start the server again and click Try again | PASS: the page works again without a reload; nothing is saved twice |
| TC-13 | Session expires, then send a message | PASS: "Your session has expired. Please sign in again." (observation 3) |
| TC-14 | Session expires, then reload the page | PASS: the login page is shown |

## 4. Issues and Observations

1. **Finding (resolved): an out-of-date test, not a crash.**
   - `test_exporter_without_company_is_rejected` expected an Exporter without a company to be refused (400).
   - Since commit `720bb2b` ("Update product ownership to exporter"), products belong to the Exporter user and the company check was removed on purpose. The request now succeeds.
   - The test failed with an error inside the test only. The real application returns 201.
   - The test was updated on branch `test/update-product-create-without-company`; all 232 backend tests pass there.
2. **Issue: Importers who sign up cannot chat or request a price.**
   - Sign-up creates a company for Exporters only.
   - Chatting and price requests need the Importer's company, so they always fail for new Importers. Only Importers whose company was added to the database by hand can use them.
   - This needs a decision from the Product Owner:
     - either ask Importers for a company name at sign-up,
     - or create a company for them automatically.
3. **Observation: an expired session is not handled the same way on every page.**
   - The chat shows a clear message.
   - The Products page shows the technical text "Authentication credentials were not provided." and 0 products, until the page is reloaded.
   - Neither page sends the user back to the login page.

## 5. Not Tested

- Signed-in actions on the deployed site: test accounts there were not used.
- Real Supabase Storage.
- `Products.test.js`. The `jsdom` package (listed in `package.json`) is not installed on the test machine. Running `npm ci` in `frontend` is needed to run it.

## 6. Acceptance Criterion

| Reliability criterion | Result |
|---|---|
| Main features operate consistently | Met, except for issue 2 |
| Errors are handled without crashes | Met |
