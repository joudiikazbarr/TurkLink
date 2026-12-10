# JN-136 — Test Sign-out and Session Handling

**Project:** TurkLink — B2B Trade Platform  
**Task ID:** JN-136 — Test Sign-out and Session Handling  
**Parent Story:** JN-26 — Implement Sign-out and Basic Session Handling  
**Application:** https://turk-link-xi.vercel.app/  
**Browser:** Google Chrome  
**Test Type:** Manual Functional Testing  
**Status:** Manual testing performed; results documented below.

---

## 1. Objective

To test the application's sign-out functionality, verify that protected views are not accessible after sign-out, and assess whether session state is handled consistently during the tested user flows.

## 2. Scope

This task covers only the JN-136 testing responsibility:

- Sign out from the dashboard.
- Attempt to return to the dashboard using browser navigation after sign-out.
- Refresh the application after sign-out.
- Refresh the application while signed in.
- Navigate between dashboard views while signed in.
- Open the application in a new browser tab after sign-out.

No application code was modified. This report records the observed results from the manual test cases performed.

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

**Actual result:** The application returned to the login page.

**Status:** **PASS**

### TC-02 — Browser Back after sign-out

**Precondition:** The user has signed out and the login page is displayed.

**Steps:**
1. Check the browser's Back button.
2. Attempt to return to the previously displayed dashboard.

**Expected result:** The signed-out user must not return to the dashboard.

**Actual result:** The browser Back button was disabled, so the user could not navigate back to the dashboard.

**Status:** **PASS — observed behavior**

### TC-03 — Refresh after sign-out

**Precondition:** The user has signed out and the login page is displayed.

**Steps:**
1. Refresh the browser page.

**Expected result:** The login page remains displayed and the dashboard does not reappear.

**Actual result:** The application remained on the login page after refresh.

**Status:** **PASS**

### TC-04 — Refresh while signed in

**Precondition:** The user is signed in and the dashboard is displayed.

**Steps:**
1. Refresh the browser page.

**Expected result:** The application should handle the user's session consistently. The precise expected behavior after refresh should follow the project's intended session policy.

**Actual result:** The application redirected the user to the login page after refresh.

**Status:** **OBSERVED — REVIEW REQUIRED**

**Finding:** The authenticated view was not restored after refresh. The parent acceptance criteria require consistent session handling but do not explicitly state whether a valid session must persist across refresh. This behavior is therefore recorded for review rather than being classified as a confirmed acceptance-criteria failure.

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
| PASS | TC-01, TC-02, TC-03, TC-05, TC-06 | 5 |
| OBSERVED — REVIEW REQUIRED | TC-04 | 1 |
| **Total** | **TC-01 to TC-06** | **6** |

## 6. Findings

### 6.1 Sign-out behavior

The Log out action returned the user to the login page in the tested scenario.

### 6.2 Access after sign-out

The dashboard did not reappear in the tested browser scenarios:

- The browser Back button was disabled after sign-out.
- Refreshing after sign-out kept the login page displayed.
- Opening the application in a new tab after sign-out displayed the login page.

### 6.3 Session behavior after refresh

Refreshing while signed in returned the user to the login page instead of restoring the dashboard. This is documented as an observation requiring review against the intended session policy.

## 7. Parent Story Acceptance Criteria Assessment

| JN-26 Acceptance Criterion | Assessment | Evidence |
|---|---|---|
| A signed-in user can sign out. | **PASS** | TC-01 confirmed that Log out returned the user to the login page. |
| Protected views are not accessible after sign-out. | **PASS in tested scenarios** | TC-02, TC-03, and TC-06 showed that the dashboard did not reappear after sign-out through the tested browser scenarios. |
| Session state is handled consistently. | **REQUIRES REVIEW** | TC-03 and TC-06 showed the signed-out state after sign-out. TC-04 showed that refreshing while signed in returned the user to the login page. The intended refresh/session policy is not explicitly defined in the acceptance criteria. |

## 8. Limitations

- Testing was performed manually through the deployed web interface.
- The parent acceptance criteria do not explicitly define whether a valid session must persist after a browser refresh.
- No application source code was modified during this task.

## 9. Conclusion

The manual tests confirmed that the sign-out action returned the user to the login page. After sign-out, the browser Back button was disabled, refreshing the application kept the login page displayed, and opening the application in a new browser tab also displayed the login page. Navigation between the tested dashboard views worked while signed in.

Refreshing the application while signed in returned the user to the login page. This behavior is documented as an observation requiring review because the parent acceptance criteria do not explicitly define session persistence after refresh.

For the parent story's acceptance criteria, the sign-out criterion passed in the tested scenario. The protected-view criterion passed in the tested browser scenarios. The session-consistency criterion requires review against the intended session policy.

This report documents the manual testing performed for JN-136 only. No implementation changes or work outside the assigned testing scope were performed.

---

**Prepared for:** TurkLink Development Team  
**Task:** JN-136 — Test Sign-out and Session Handling  
**Parent Story:** JN-26 — Implement Sign-out and Basic Session Handling
