# JN-136 — Test Sign-out and Session Handling

**Project:** TurkLink — B2B Trade Platform  
**Task ID:** JN-136 — Test Sign-out and Session Handling  
**Parent Story:** JN-26 — Implement Sign-out and Basic Session Handling  
**Application:** https://turk-link-xi.vercel.app/  
**Browser:** Google Chrome  
**Test Type:** Manual Functional Testing  
**Status:** Manual testing performed; results and review items are documented below.

---

## 1. Objective

To test the application's sign-out functionality, verify that protected views cannot be accessed after sign-out, and confirm that a valid signed-in session is preserved when the page is refreshed.

## 2. Scope

This task covers only the JN-136 testing responsibility:

- Sign out from the dashboard.
- Attempt to return to the dashboard using browser navigation after sign-out.
- Attempt to access a protected dashboard URL directly after sign-out.
- Refresh the application after sign-out.
- Refresh the application while signed in.
- Navigate between dashboard views while signed in.
- Open the application in a new browser tab after sign-out.

No application code was modified as part of this testing report. The report records the observed results and identifies any checks that still require verification.

## 3. Test Environment

| Item | Details |
|---|---|
| Application | TurkLink |
| URL | https://turk-link-xi.vercel.app/ |
| Browser | Google Chrome |
| Method | Manual functional testing |
| Target | Deployed web application |

## 4. Test Cases and Results

### TC-01 — Sign out from the dashboard

**Precondition:** The user is signed in and the dashboard is displayed.

**Steps:**
1. Open the account menu.
2. Select **Log out**.

**Expected result:** The user is returned to the login page.

**Actual result:** The application returned the user to the login page.

**Status:** **PASS**

### TC-02 — Verify protected-page access after sign-out

**Precondition:** The user has signed out and the login page is displayed.

**Steps:**
1. Attempt to return to the dashboard using the browser's Back button.
2. Enter the protected dashboard URL directly in the browser's address bar and load it.
3. Verify whether the application redirects the signed-out user to the login page and prevents access to protected content.

**Expected result:** A signed-out user must not be able to access any protected page, either through browser navigation or by entering its URL directly. The application must enforce route protection; disabling the browser's Back button alone is not sufficient.

**Actual result:** The browser's Back button was disabled, so the user could not navigate back to the dashboard. Direct access to a protected dashboard URL was not verified in the recorded test evidence.

**Status:** **NOT VERIFIED — ADDITIONAL TEST REQUIRED**

**Finding:** The observed Back-button behavior does not, by itself, prove that protected routes are secured. Direct URL access must be tested before this criterion can be marked as passed.

### TC-03 — Refresh after sign-out

**Precondition:** The user has signed out and the login page is displayed.

**Steps:**
1. Refresh the browser page.

**Expected result:** The login page remains displayed and protected dashboard content does not appear.

**Actual result:** The application remained on the login page after refresh.

**Status:** **PASS**

### TC-04 — Refresh while signed in

**Precondition:** The user is signed in and the dashboard is displayed.

**Steps:**
1. Refresh the browser page.

**Expected result:** The user's valid authenticated session remains active after refresh, and the application restores the authenticated dashboard without requiring the user to sign in again.

**Actual result:** The user refreshed the page while signed in, and the application continued to display the authenticated dashboard normally.

**Status:** **PASS**

**Finding:** The valid signed-in session remained active after the page refresh, meeting the expected session-persistence behavior.

### TC-05 — Navigate between dashboard views

**Precondition:** The user is signed in and the dashboard is displayed.

**Steps:**
1. Select available views from the dashboard navigation.
2. Observe whether the selected views open.

**Expected result:** The user can navigate between the available dashboard views while signed in.

**Actual result:** The tested dashboard views opened.

**Status:** **PASS**

### TC-06 — Open the application in a new tab after sign-out

**Precondition:** The user has signed out.

**Steps:**
1. Open a new browser tab.
2. Enter the TurkLink application URL.
3. Load the application.

**Expected result:** The new tab displays the login page rather than the authenticated dashboard.

**Actual result:** The login page was displayed in the new tab.

**Status:** **PASS**

## 5. Results Summary

| Result | Test Cases | Count |
|---|---|---:|
| PASS | TC-01, TC-03, TC-04, TC-05, TC-06 | 5 |
| FAIL | None | 0 |
| NOT VERIFIED — ADDITIONAL TEST REQUIRED | TC-02 | 1 |
| **Total** | **TC-01 to TC-06** | **6** |

## 6. Findings

### 6.1 Sign-out behavior

The Log out action returned the user to the login page in the tested scenario.

### 6.2 Protected-page access after sign-out

After sign-out, the browser's Back button was disabled, refreshing the application kept the login page displayed, and opening the application in a new browser tab displayed the login page. However, direct access to a protected dashboard URL was not verified in the recorded test evidence. Therefore, route protection cannot yet be confirmed based only on the Back-button behavior.

### 6.3 Session behavior after refresh

Refreshing while signed in kept the authenticated dashboard available. The valid session remained active after refresh, satisfying the expected behavior.

## 7. Parent Story Acceptance Criteria Assessment

| JN-26 Acceptance Criterion | Assessment | Evidence |
|---|---|---|
| A signed-in user can sign out. | **PASS** | TC-01 confirmed that Log out returned the user to the login page. |
| Protected views are not accessible after sign-out. | **NOT VERIFIED** | TC-02 confirmed only that the browser's Back button was disabled. Direct protected-URL access still needs to be tested; Back-button behavior alone does not establish route protection. |
| Session state is handled consistently and a valid session persists after refresh. | **PASS** | TC-04 confirmed that refreshing while signed in kept the authenticated dashboard available. |

## 8. Limitations

- Testing was performed manually through the deployed web interface.
- Direct navigation to a protected dashboard URL after sign-out has not been confirmed in the recorded test evidence.
- Refreshing while signed in was retested and the authenticated dashboard remained available.
- No application source code was modified as part of this testing task.

## 9. Conclusion

The manual tests confirmed that the sign-out action returned the user to the login page. After sign-out, refreshing the application and opening it in a new browser tab displayed the login page. Navigation between the tested dashboard views worked while signed in.

One item requires follow-up: direct access to a protected dashboard URL after sign-out must be tested to confirm that route protection is enforced independently of browser Back-button behavior. The signed-in refresh test now passes; the authenticated dashboard remains available after refreshing.

Accordingly, the sign-out criterion passed. Protected-route access remains unverified. Session persistence after refresh is now verified as passing.

This report documents the manual testing performed for JN-136 only. No implementation changes or work outside the assigned testing scope were performed.

---

**Prepared for:** TurkLink Development Team  
**Task:** JN-136 — Test Sign-out and Session Handling  
**Parent Story:** JN-26 — Implement Sign-out and Basic Session Handling
