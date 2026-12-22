# JN-125 -- Verify Application Reliability

**Project:** TurkLink — B2B Trade Platform  
**Task:** JN-125 Verify application reliability  
**Definition of Done (JN-125):** "Main workflows are repeated and error handling is checked."  
**Test date:** 22 December 2026 (first run: 21 December 2026, on `main` at `7ae54e3`)  
**Version tested:** `main` at commit `f8233ea`  
**Status:** Main workflows were repeated and error handling was checked, locally. No crash or server error was found. One known gap (issue 2) is covered by planned work. The deployed site was not re-tested. No application code was changed.

---

## 1. Scope

This report covers application reliability only: the main workflows are repeated, and error handling is checked. Security, performance and usability are not part of this task.

The main workflows tested are the MVP workflows in `API_CONTRACTS.md`:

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
| Automated tests | Local PostgreSQL. Backend: `python manage.py test`. Frontend: `npm ci`, then `npm test`, `npm run lint` and `npm run build` |
| Repeated workflows and invalid requests | Local backend under gunicorn with 2 workers, as on Render, with a local test database. Requests sent by a test script (HTTP client) |
| Failures in the interface | The production frontend build (`vite preview`) and the local backend, in Chromium (Playwright). The backend was stopped and started again on purpose, and sessions were ended by deleting them in the local database |
| Product images and chat files | A local stand-in for Supabase Storage. Real Supabase Storage was not used |
| Deployed site | Not re-tested on this version (section 5) |

- Django's DEBUG setting was on locally; on Render it is off. The effect of this difference was not measured.
- **Local test data:** 2 Exporters with a company, 1 Exporter without a company, 1 Importer whose company was added to the database by hand (needed for price requests and chat, see issue 2), 3 categories and 12 products (11 available). New Importers were created by sign-up during the tests.
- No production data was used, and no request was sent to the deployed site.

## 3. Results

### 3.1 Main Workflows Are Repeated

| ID | Test case | Result |
|---|---|---|
| TC-01 | Automated backend tests | PASS: 234 tests passed |
| TC-02 | Automated frontend tests, lint and production build | PASS: 122 tests passed (0 failed), including `Products.test.js`; lint and build passed |
| TC-03 | Every main workflow in section 1, run 5 times by both the Importer and the Exporter (29 steps per round, 160 requests) | PASS: every step gave the same result in all 5 rounds; every message and reply reached the other participant; every price request appeared in the Exporter's Received Price Requests |
| TC-04 | A newly registered Importer submits a price request or starts a chat (5 times) | **Known gap:** always refused (400) with "Importer company was not found." (issue 2) |
| TC-05 | Deployed site: repeated signed-out requests | **Not re-tested** on this version (section 5) |
| TC-06 | Click Submit Request, or Send, 3 times at once | PASS: only one price request and one message are saved |

In TC-03, "Start conversation" returns 201 (created) in the first round and 200 (the existing conversation) in rounds 2 to 5. This is the intended behaviour: there is one conversation per Importer and Exporter.

### 3.2 Error Handling Is Checked

| ID | Test case | Result |
|---|---|---|
| TC-07 | 135 invalid requests to every main API: missing, wrong-type and very large values, unknown IDs, bad JSON, invalid files, the wrong role, signed-out requests and the wrong HTTP method | PASS: no server error (500) and no crash. 132 were refused with a clear error (400, 401, 403, 404, 405, 414 or 415); 3 were accepted (details below) |
| TC-08 | Deployed site: bad JSON, an empty sign-up form, an unknown address and the wrong method | **Not re-tested** on this version (section 5) |
| TC-09 | An Exporter without a company tries to add a product (5 times) | PASS: always refused with HTTP 400 and "Your account is not linked to a company."; no product is saved, and the Importer's product list is unchanged (Product Owner decision, implemented in PR #90) |
| TC-10 | Send a message while the server is stopped | PASS: "The message could not be sent. Please try again."; the typed text is kept; nothing is saved |
| TC-11 | Open Products, or refresh messages, while the server is stopped | PASS: Products shows "Something went wrong. Please try again." with a Try again button. Refresh shows "Could not load conversation messages. Please try again." and the messages already on screen stay |
| TC-12 | Start the server again and click Try again | PASS: the products are shown again without a reload; the message sent while the server was stopped was not saved, and nothing is saved twice |
| TC-13 | Session expires, then send a message | PASS: "Your session has expired. Please sign in again."; nothing is saved (observation 3) |
| TC-14 | Session expires, then reload the page | PASS: the login page is shown |

**TC-07 details:**

- **Responses:** 400 (76), 403 (22), 404 (24), 405 (4), 415 (3), 401 (2), 414 (1). No 500.
- **Accepted as valid input (3):**
  - a search containing `%`, `_` and quotes (no match, an empty list);
  - a 20-digit available quantity, which the model allows;
  - a number sent as message text, saved as text.
- **Not JSON (5):** these are clear error pages, not crashes.
  - 4 addresses that match no API route (a text ID such as `/api/v1/products/abc/`, and unknown addresses) return Django's "Not Found" page (404).
  - A 5,000-character search is refused by gunicorn with 414 (request line too long) before it reaches Django.

## 4. Issues and Observations

1. **Finding (corrected): an Exporter without a company is refused, as decided.**
   - By Product Owner decision, an Exporter without an associated company cannot add products. PR #90 implements this.
   - `POST /api/v1/products/` returns HTTP 400 with "Your account is not linked to a company." Nothing is saved or uploaded.
   - The test `test_exporter_without_company_is_rejected` checks this behaviour and passes on current `main` (TC-01, TC-09).
   - The first run of this report, on `7ae54e3`, came before PR #90 was merged, so its 201 result no longer applies.
2. **Known gap: Importers who sign up cannot submit a price request or chat.**
   - By Product Owner decision, Importers are individuals with no company.
   - Price requests and chat still need an Importer company, so they are refused for Importers who sign up: "Importer company was not found." (TC-04).
   - Support for individual Importers is planned (Option A). Until then, only an Importer whose company was added to the database by hand can use these workflows, as in TC-03.
3. **Observation: an expired session is not handled the same way on every page.**
   - The chat shows "Your session has expired. Please sign in again."
   - The Products page, opened after the session expired, shows the technical text "Authentication credentials were not provided." and 0 products, until the page is reloaded.
   - Neither page sends the user back to the login page. After a reload, the login page is shown (TC-14).

## 5. Not Tested

- **The deployed site** (Vercel, Render and Supabase): TC-05 and TC-08 were not re-run on this version, and no signed-in action was tested there. On 21 December 2026, on `main` at `7ae54e3`, the signed-out checks on the deployed site gave the same answer every time and no server error.
- **Real Supabase Storage:** product images and chat files used a local stand-in.
- **DEBUG off:** the local backend ran with DEBUG on (section 2).

## 6. Definition of Done

| JN-125 Definition of Done | Result |
|---|---|
| Main workflows are repeated | Done: every main workflow ran 5 times with both roles and gave the same result each time (TC-03, TC-06). Known gap: issue 2 |
| Error handling is checked | Done: invalid requests, a stopped server, a restarted server and an expired session were checked, with no crash or server error (TC-07, TC-09 to TC-14) |

All results above are from local tests on `main` at `f8233ea`. The deployed site was not re-tested (section 5).
