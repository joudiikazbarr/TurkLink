# JN-36 – Test Product Ownership, Editing, and Deletion

**Project:** TurkLink B2B Trading Platform  
**Jira Task:** JN-36 – Test Product Ownership, Editing, and Deletion  
**Parent Story (requirements reference only):** JN-30 – View and Manage Own Products  
**Test Type:** Manual functional testing  
**Assignee:** Samar Saif Qaid Ghaleb  
**Due Date:** 16 December 2026  
**Overall Test Result:** 7/7 scenarios passed

---

## 1. Purpose and Scope

This document records the manual test results for the assigned child task **JN-36 – Test Product Ownership, Editing, and Deletion**.

The parent story **JN-30** is used only to identify the acceptance criteria that JN-36 must verify. JN-30 states that:

1. An Exporter can view only their own products and edit or delete them.
2. Changes are saved and displayed correctly.
3. A user cannot edit or delete another Exporter's product.

The JN-36 Definition of Done requires verification of:

- Product ownership restrictions.
- Editing.
- Deletion.
- Persistence of changes.

This report is limited to testing those requirements. It does not document implementation work or unrelated product functionality.

## 2. Test Setup

**Application:** TurkLink web application  
**Testing approach:** Manual functional testing  
**Accounts used:**
- **Exporter A:** Used to view and manage products owned by Exporter A.
- **Exporter B:** Used to verify separation between the two Exporters' product lists and ownership.

**Test data:** Products associated with the two separate Exporter accounts.

The two-account setup was used to check that each Exporter is restricted to their own products and cannot manage another Exporter's products.

## 3. Test Scenarios and Results

### 3.1 Product Ownership Restrictions

#### OWN-01 – View Only Own Products

**Account:** Exporter A

**Steps:**
1. Sign in using Exporter A's account.
2. Open the **My Products** page.
3. Review the products displayed.
4. Sign in using Exporter B's account and review that account's **My Products** page.

**Expected Result:**
- Exporter A sees products associated with Exporter A.
- Exporter B sees products associated with Exporter B.
- Products belonging to the other Exporter are not displayed as the signed-in Exporter's own products.

**Actual Result:** The two accounts displayed their respective product lists. Exporter A's list showed Exporter A's products, while Exporter B's account showed a different list of its own products.

**Status:** Passed.

#### OWN-02 – Prevent Editing Another Exporter's Product

**Accounts:** Exporter A and Exporter B

**Steps:**
1. Identify a product owned by Exporter B.
2. Sign in using Exporter A's account.
3. Attempt to access the edit action for Exporter B's product.
4. Check whether the application allows the edit operation.

**Expected Result:**
- Exporter A cannot edit Exporter B's product.
- The application prevents the unauthorized edit.

**Actual Result:** Exporter A was unable to edit the product owned by Exporter B.

**Status:** Passed.

#### OWN-03 – Prevent Deleting Another Exporter's Product

**Accounts:** Exporter A and Exporter B

**Steps:**
1. Identify a product owned by Exporter B.
2. Sign in using Exporter A's account.
3. Attempt to use the delete action for Exporter B's product.
4. Check whether the application allows the deletion operation.

**Expected Result:**
- Exporter A cannot delete Exporter B's product.
- The application prevents the unauthorized deletion.

**Actual Result:** Exporter A was unable to delete the product owned by Exporter B.

**Status:** Passed.

### 3.2 Editing

#### EDIT-01 – Edit Own Product

**Account:** Exporter A

**Steps:**
1. Sign in using Exporter A's account.
2. Open the **My Products** page.
3. Select a product owned by Exporter A.
4. Open the product's **Edit** action.
5. Change an editable product field.
6. Save the changes.
7. Review the product information displayed after saving.

**Expected Result:**
- Exporter A can edit their own product.
- The application saves the changes.
- The updated product information is displayed correctly.

**Actual Result:** Exporter A successfully edited their own product. The changes were saved and the updated product information was displayed.

**Status:** Passed.

### 3.3 Persistence

#### PER-01 – Verify Edited Product After Reopening

**Account:** Exporter A

**Steps:**
1. Edit a product owned by Exporter A and save the changes.
2. Navigate away from the **My Products** page.
3. Reopen the **My Products** page.
4. Review the previously edited product.

**Expected Result:**
- The saved changes remain after reopening the page.
- The product displays the updated information, not the previous values.

**Actual Result:** The edited product retained its updated information after the **My Products** page was reopened.

**Status:** Passed.

### 3.4 Deletion

#### DEL-01 – Delete Own Product

**Account:** Exporter A

**Steps:**
1. Sign in using Exporter A's account.
2. Open the **My Products** page.
3. Select a product owned by Exporter A.
4. Use the product's **Delete** action.
5. Confirm the deletion if the application requests confirmation.
6. Review the product list.

**Expected Result:**
- Exporter A can delete their own product.
- The deleted product is removed from Exporter A's product list.

**Actual Result:** Exporter A successfully deleted their own product, and the product was removed from the product list.

**Status:** Passed.

#### DEL-02 – Verify Deletion Persistence

**Account:** Exporter A

**Steps:**
1. Delete a product owned by Exporter A.
2. Navigate away from the **My Products** page.
3. Reopen the **My Products** page.
4. Check whether the deleted product appears in the list.

**Expected Result:**
- The deleted product remains absent after reopening the page.
- The deleted product does not reappear in the active product list.

**Actual Result:** The deleted product remained absent after the **My Products** page was reopened.

**Status:** Passed.

## 4. Test Results Summary

| Test ID | Test Scenario | Requirement Verified | Result |
|---|---|---|---|
| OWN-01 | View only own products | Each Exporter sees their own products | Passed |
| OWN-02 | Prevent editing another Exporter's product | Ownership restriction for editing | Passed |
| OWN-03 | Prevent deleting another Exporter's product | Ownership restriction for deletion | Passed |
| EDIT-01 | Edit own product | Exporter can edit their own product | Passed |
| PER-01 | Verify edited product after reopening | Saved changes persist and display correctly | Passed |
| DEL-01 | Delete own product | Exporter can delete their own product | Passed |
| DEL-02 | Verify deletion persistence | Deleted product remains absent after reopening | Passed |

**Total scenarios:** 7  
**Passed:** 7  
**Failed:** 0  
**Overall result:** **7/7 Passed**

## 5. Acceptance Criteria Coverage – Parent Story JN-30

| JN-30 Acceptance Criterion | JN-36 Test Coverage | Result |
|---|---|---|
| An Exporter can view only their own products and edit or delete them. | OWN-01, EDIT-01, and DEL-01 | Passed |
| Changes are saved and displayed correctly. | EDIT-01 and PER-01 | Passed |
| A user cannot edit or delete another Exporter's product. | OWN-02 and OWN-03 | Passed |

All three parent-story acceptance criteria are covered by the test scenarios documented in this report.

## 6. JN-36 Definition of Done Verification

| Definition of Done Item | Verification in This Report | Result |
|---|---|---|
| Ownership restrictions | OWN-01, OWN-02, OWN-03 | Passed |
| Editing | EDIT-01 | Passed |
| Deletion | DEL-01 | Passed |
| Persistence | PER-01 and DEL-02 | Passed |

**JN-36 Definition of Done:** All four required areas were verified successfully.

## 7. Scope Boundary

This task covers manual testing and reporting only. It does not include:

- Implementing the **My Products** page or product-management functionality.
- Implementing product editing or deletion.
- Changing product fields or defining new product data requirements.
- Implementing ownership or authorization logic.
- Testing unrelated marketplace search, filters, comparison, or messaging functionality.

## 8. Conclusion

JN-36 required verification of product ownership restrictions, editing, deletion, and persistence, using JN-30 only as the parent-story requirements reference.

Based on the reported manual test results, all seven scenarios passed. The test coverage addresses all three JN-30 acceptance criteria and all four JN-36 Definition of Done areas.

**Final Test Result:** 7/7 Passed.  
**JN-36 Definition of Done:** Completed.
