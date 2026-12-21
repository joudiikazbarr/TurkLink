# Perform Usability Testing

**Project:** TurkLink — B2B Trade Platform  
**Task:** Perform Usability Testing  
**Acceptance criterion covered:** Usability: main workflows are understandable and responsive.  
**Test date:** 21 December 2026  
**Version tested:** `main` at commit `7ae54e3`  
**Status:** Partly met. Most workflows are clear and respond quickly. The Exporter cannot reach messages, and some pages mix demo data with real data. No application code was changed.

---

## 1. Scope

This report covers the **Usability** criterion only. Security, Performance (JN-123) and Reliability are reported separately.

The workflows were used in the interface the way a user would, with both roles.

| Role | Workflows |
|---|---|
| Both | Sign up, log in, log out |
| Exporter | Add, edit and delete a product; view received price requests; messages |
| Importer | Browse, search and filter products; compare; product details; exporter profile; price request; chat |

Each workflow was checked for:

- **Understandable:** clear labels, required fields marked, clear success and error messages, and a confirmation before destructive actions.
- **Responsive:**
  - the time from a click to the result;
  - feedback while an action is in progress;
  - layout on a phone (375 px), a tablet (768 px) and a desktop.

## 2. Test Environment

| Part | Environment |
|---|---|
| Interface | Local frontend from `main`, in a browser |
| Backend | Local Django server, local PostgreSQL and a local stand-in for Supabase Storage |
| Accounts | A new Exporter created through Sign Up, plus an Importer and an Exporter that have a company |

Times were measured locally. They show how quickly the interface reacts, not how fast the deployed site is.

## 3. Results

### 3.1 Sign Up, Log In and Log Out

| ID | Test case | Result |
|---|---|---|
| TC-01 | Sign-up form | PASS: clear labels. Company Name appears only when Exporter is selected. Missing fields and an invalid email are refused by the browser. |
| TC-02 | Create an account | PASS: "Creating account…" while waiting, then "Account created successfully. Sign in to continue." The form switches to Login with the email already filled in (0.3 s). |
| TC-03 | Wrong password; wrong role | PASS: "Invalid email or password." and "The selected role does not match this account."; "Signing in…" while waiting |
| TC-04 | Log in | PASS: the dashboard opens (about 1 s) with a greeting that uses the user's name |
| TC-05 | Log out from the account menu | PASS: returns to the login page; the session ends |

### 3.2 Exporter

| ID | Test case | Result |
|---|---|---|
| TC-06 | Add Product form | PASS: clear labels; required fields are enforced; quantity 0 is refused |
| TC-07 | Save a new product | PASS: "Product created successfully." (1.2 s); the product appears at the top of the list |
| TC-08 | Edit a product | PASS: the form opens with the current values; the change appears right away |
| TC-09 | Delete a product | PASS: the confirmation says what deletion does; "Deleting…", then "Product deleted successfully." |
| TC-10 | Received Price Requests | PASS: quantity, target price, date and status are shown; details open with View (0.3 s) |
| TC-11 | My Products and Dashboard for a new Exporter | **FAIL**: demo data is shown next to real data (issue 2) |
| TC-12 | Messages | **FAIL**: an empty page; the Exporter cannot open a conversation (issue 1) |

### 3.3 Importer

| ID | Test case | Result |
|---|---|---|
| TC-13 | Products page | PASS: loads in 0.3 s; "Showing 3 of 3 products" |
| TC-14 | Search and filters | PASS: the list updates while typing (0.5 s). Clear filters restores the list. |
| TC-15 | No results; minimum price above maximum price | Observation: only "Showing 0 of …", with no explanation (observation 6) |
| TC-16 | Compare | PASS: Compare stays disabled until 2 products are selected; the table opens in 0.1 s; the selection is kept when going back |
| TC-17 | Product details and exporter profile | PASS: clear labels; each opens in under 0.3 s; Back returns to the previous page |
| TC-18 | Request a Price form | PASS: product and exporter are filled in and read-only; quantity is required; 500-character counter; a clear error for a message that is too long |
| TC-19 | Submit a price request | PASS: a summary of the submitted request (0.1 s); the form is empty when opened again |
| TC-20 | Price request: very large quantity | Observation: the message shows the technical limit 2147483647, and it stays after the value is corrected (observation 7) |
| TC-21 | Chat | PASS: opens in 0.2 s; 1024-character counter; the message appears in 0.2 s and the box is cleared |
| TC-22 | Press Enter in the chat | Observation: adds a new line and does not send; no hint (observation 5) |

### 3.4 Phone, Tablet and Desktop

| ID | Test case | Result |
|---|---|---|
| TC-23 | Phone (375 px), every page above | PASS: no page is wider than the screen. The menu becomes a bottom bar of labelled icons. The comparison table scrolls sideways inside its box. |
| TC-24 | Tablet (768 px) | PASS: pages fit; the dashboard table scrolls sideways inside its box |
| TC-25 | Desktop | PASS |

## 4. Issues and Observations

1. **Issue: the Exporter cannot reach conversations.**
   - Messages opens the placeholder "This messages view is ready for your trade workflow."
   - The Exporter cannot see or answer the Importer's messages.
2. **Issue: demo data is mixed with real data.**
   - A new Exporter sees 3 products under My Products that they never added (from `frontend/src/data/productsData.js`). These products can be edited or deleted.
   - The dashboards show fixed numbers and requests (5 RFQs, RFQ-1047…).
   - The Notifications (3) and Messages (5) badges are fixed numbers.
   - Users cannot tell which data is real.
3. **Issue: a new Importer cannot chat or request a price.** They get "Importer company was not found." This was found in the reliability report and needs a Product Owner decision.
4. **Observation: an expired session shows a technical message on Products.** "Authentication credentials were not provided." This was found in the reliability report.
5. **Observation: Enter does not send a chat message**, and nothing tells the user to click Send.
6. **Observation: an empty result is not explained.** "Showing 0 of 0 products" appears with no "No products match your search" message, and nothing says that the minimum price is higher than the maximum.
7. **Observation: the very-large-quantity error is technical.** "Ensure this value is less than or equal to 2147483647." stays on the form after the value is corrected.

## 5. Outside This Criterion

Sign-up accepted the password "123". Password rules are set in `config/settings.py`, but sign-up does not apply them. This belongs to the **Security** criterion and is reported here for the owner of that task.

## 6. Not Tested

- The deployed site while signed in: test accounts there were not used.
- Testing with real users. This report records one tester's walkthrough of the workflows.
- Product images, because the local storage stand-in does not serve images.

## 7. Acceptance Criterion

| Usability criterion | Result |
|---|---|
| Main workflows are understandable | Met for most workflows, except issues 1 to 3 |
| Main workflows are responsive | Met: actions answer in 0.1 to 1.2 s with feedback while waiting, and pages fit phone, tablet and desktop |
