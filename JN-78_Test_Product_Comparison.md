# JN-78 --- Test Product Comparison

## Test Summary

-   **Task:** JN-78 --- Test Product Comparison
-   **Parent story (reference only):** JN-72 --- Compare Products
-   **Scope:** Test only the assigned child task, JN-78. JN-72 is used
    solely as the source of acceptance criteria; the parent story is not
    being implemented.
-   **Overall result:** **Passed --- Definition of Done met.** All four
    JN-72 acceptance criteria and persistence after a refresh pass on
    `main` at `b662307` (local environment). The Importer-only access
    restriction also passes. The items under "Not Tested" are extra
    coverage outside the JN-78 scope; they are not tested and are not
    counted as passed.
-   **Definition of Done basis:** the four JN-72 acceptance criteria and
    persistence after a refresh (TC-05). The first version of this report
    named both as conditions for the Definition of Done.
-   **Test roles:** Importer and Exporter

## Test Environment

-   **Retest date:** 22 December 2026
-   **Version tested:** `main` at commit `b662307`. This includes:
    -   #85: the comparison now loads from the backend
        (`POST /api/v1/products/compare/`);
    -   #91: the comparison selection and the current page are kept
        after a page refresh.
-   **Previous run:** 20 December 2026, on a version before #85 and #91.
    That run's environment and test data were not recorded. Its results
    are replaced by this retest.
-   **Where it ran:** locally, not on the deployed site.
    -   Frontend: Vite dev server at `127.0.0.1:5173`.
    -   Backend: Django at `127.0.0.1:8000`.
    -   Database: a local PostgreSQL test database.
    -   No production data was used, and no request went to any host
        other than these local servers.
    -   Product image storage was not configured, so every product shows
        "Image unavailable".
-   **Browser:** Chromium (Playwright), desktop window 1360 × 900.
-   **Automated checks on the same commit:**
    -   Backend comparison tests (`products.test_comparison`): 22 of 22
        pass.
    -   Frontend tests: 122 of 122 pass. These include the comparison
        page tests (`Products.test.js`), the refresh, sign-out and
        user-switch tests (`App.test.js`) and the storage tests
        (`workspaceStorage.test.js`).
    -   Frontend lint and build: both pass.
-   **Test accounts (local only):**
    -   Importer `imp@local.test` ("Ilker Importer");
    -   a second importer `new.imp@local.test` ("New Importer"), for the
        user-switch check;
    -   exporters `a@local.test` (company "Anatolia Textiles"),
        `b@local.test` (company "Izmir Industrial Parts") and
        `c@local.test` (no company).
-   **Test data:** all values follow the product rules (JN-143, JN-147):
    price in USD only, greater than zero, and a whole-number available
    quantity greater than zero. Products 1 to 4 belong to exporters with
    a company, as the app requires. Product 5 is **legacy data**: it was
    inserted directly into the test database, because an exporter
    without a company can no longer add products (#90). It is used only
    for TC-10.

| ID | Product | Category | Exporter | Price | Available quantity | Available |
|---|---|---|---|---|---|---|
| 1 | Cotton Fabric Roll | Textiles & Fabrics | Anatolia Textiles | 4.50 USD | 800 meters | Yes |
| 2 | Kraft Boxes | Packaging & Materials | Anatolia Textiles | 0.75 USD | 5,000 pcs | Yes |
| 3 | Steel Gear 40T | Industrial Parts & Components | Izmir Industrial Parts | 12.00 USD | 40 pcs | Yes |
| 4 | Hidden Bearing | Industrial Parts & Components | Izmir Industrial Parts | 3.00 USD | 10 pcs | **No** |
| 5 | Legacy Linen | Textiles & Fabrics | exporter with no company (legacy data) | 6.00 USD | 50 meters | Yes |

## Reference Acceptance Criteria

The parent story JN-72 defines the following criteria, used only as the
testing baseline:

1.  An Importer can select multiple products for comparison.
2.  Products from different Exporters and categories can be compared.
3.  Agreed product information is displayed.
4.  An Importer can remove products from comparison.

**Approved comparison fields (JN-74, section 3.2.1):** Image, Product
name, Category, Price with currency, Available quantity with measurement
unit, Availability, and Exporter (the exporter's company name).
**Exporter country is excluded** by Product Owner decision and is not an
expected comparison field.

## Test Results

| ID | Scenario | Expected result | Actual result / evidence | Status |
|---|---|---|---|---|
| TC-01 | Select multiple products | Importer can select more than one product for comparison. | Products 1, 2, 3 and 5 were selected. The button showed "Compare (4)" and sent `{"product_ids":[1,2,3,5]}`. The server answered 200, and the Compare Products page showed 4 columns. | **Passed** |
| TC-02 | Compare products across categories / exporters | Products from different categories and exporters can be compared. | The 4 columns covered 3 categories (Textiles & Fabrics, Packaging & Materials, Industrial Parts & Components). The Exporter row showed "Anatolia Textiles", "Anatolia Textiles", "Izmir Industrial Parts" and "Not specified" (the exporter with no company). | **Passed** |
| TC-03 | Display product information | The comparison view displays the approved fields: Image, Product name, Category, Price, Available quantity, Availability, Exporter. No Exporter country row. | Exactly these 7 rows were shown, with no Exporter country row. Price: "$4.50 USD", "$0.75 USD", "$12.00 USD", "$6.00 USD". Available quantity: "800 meters", "5,000 pcs", "40 pcs", "50 meters". Availability: "Available" for all 4. Image: "Image unavailable" placeholder for all 4, because no image is set in the test data. Showing a product image from its link is covered by the automated test in `Products.test.js`. | **Passed** |
| TC-04 | Remove a product from comparison | Importer can remove a selected product. | Removing 1 of 4 products left 3 columns. Removing more, down to 1 product, returned to the product list, which showed "Compare (1)". | **Passed** |
| TC-05 | Persistence after refresh | Selected comparison items remain available after refreshing the page / reopening the comparison. | Details in TC-05 Details below. With 2 products selected, after a refresh the Products page was still open, both products were ticked and the button showed "Compare (2)". With the comparison open, after a refresh the comparison reopened with fresh data from the server (request `{"product_ids":[1,3,2]}`). | **Passed** |
| TC-06 | Access restriction for Exporter | Comparison functionality is restricted to the Importer role. | The exporter's My Products page had no comparison checkboxes and no Compare button. `POST /api/v1/products/compare/` as an exporter returned 403 `{"detail":"Only importers can compare products."}`. | **Passed** |

### TC-05 Details

Expected behaviour after #91: the selection and the current page are
kept after a refresh in the same browser tab, in `sessionStorage`.
Nothing is kept in `localStorage`, and nothing is shared with other tabs
or after the browser is closed.

| Step | Observed result | Status |
|---|---|---|
| Select products 1 and 3 on Products, then refresh | Still on Products; both ticked; "Compare (2)". Saved data: page "Products", product IDs `[1,3]`. `localStorage` empty. | **Passed** |
| Add product 2, open the comparison, then refresh | The comparison reopened with 3 columns (Cotton Fabric Roll, Kraft Boxes, Steel Gear 40T), loaded again from the server. | **Passed** |
| Remove Kraft Boxes, select Back to Products, then refresh | The product list was shown, not the comparison; "Compare (2)". | **Passed** |
| Open Find Suppliers, then refresh | Still on Find Suppliers. | **Passed** |
| Leave Products, then return | The selection was still there: "Compare (2)". | **Passed** |
| A second importer signs in from another tab, then refresh the first tab | The first tab showed the second importer on the Dashboard, with "Compare (0)" on Products. The first user's selection was not shown. | **Passed** |
| Sign out, then sign in again | After sign-out the saved data was empty. After signing in again: Dashboard, with "Compare (0)" on Products. | **Passed** |

No page errors were recorded during the run.

### Additional Test Cases

| ID | Scenario | Expected result | Actual result / evidence | Status |
|---|---|---|---|---|
| TC-07 | Fewer than two products selected | Compare is not possible with 0 or 1 product. | The Compare button was disabled with 0 selected ("Compare (0)") and with 1 selected. | **Passed** |
| TC-08 | Only one product, or the same product twice, sent to the API | Refused with a clear error. | `{"product_ids":[1]}` and `{"product_ids":[1,1]}` both returned 400 `{"product_ids":["Select at least two different products to compare."]}`. | **Passed** |
| TC-09 | Unavailable product | Unavailable products are not offered for comparison and cannot be compared. | "Hidden Bearing" (product 4) was not in the importer's product list. `{"product_ids":[1,4]}` returned 404 `{"detail":"One or more selected products were not found."}`. | **Passed** |
| TC-10 | Exporter without a company (legacy data) | The comparison still works and shows a clear placeholder. | The Exporter row showed "Not specified" for "Legacy Linen" (product 5, legacy data; see Test Environment). | **Passed** |
| TC-11 | Comparison request fails | An error is shown, the selection is kept, and retrying works. | Covered by the automated test "shows an error, preserves selections, and retries comparison" (`Products.test.js`), which passes. **Not run in the browser.** | **Passed (automated test only)** |
| TC-12 | Saved product no longer available after a refresh | It is dropped from the selection, so the count stays correct. | Covered by the automated test "saved products that are no longer available are dropped after a refresh" (`App.test.js`), which passes. **Not run in the browser.** | **Passed (automated test only)** |

## Issues Observed

### BUG-01 --- Comparison selection is not preserved after refresh

-   **Area:** Product Comparison / Persistence
-   **Steps:** Select products for comparison, then refresh the browser
    page.
-   **Expected:** The selected products remain available in the
    comparison list.
-   **Actual (20 December 2026, before #91):** The selection disappeared
    after refresh, and the application returned to the home page.
-   **Result:** **Resolved by #91.** Retested on `main` at `b662307`:
    TC-05 passed (see TC-05 Details).

### Observation --- Exporter details are blank in comparison view (outdated)

-   **Area:** Product Comparison
-   **Previous observation (20 December 2026):** The Exporter and
    Exporter country rows appeared blank.
-   **Current result:** On `main` at `b662307`, the Exporter row shows
    each exporter's company name, or "Not specified" when the exporter
    has no company (TC-02, TC-10). The Exporter country row is no longer
    shown. This is correct: JN-74 excludes Exporter country from the
    approved MVP comparison fields.
-   **Result:** Not a defect. Comparison across different exporters is
    verified (TC-02).

## Not Tested

These items are **not** part of the JN-78 acceptance criteria or its
Definition of Done:

-   JN-72 and the approved comparison scope (JN-74) do not require them.
-   No project document requires them for this task.

They are listed as extra coverage. They have **not** been tested and are
**not** counted as passed.

-   **Deployed environment:** the site on Vercel, with the backend on
    Render and the database and storage on Supabase. All results above
    come from local servers. Checking the deployed site belongs to the
    release smoke test, not to JN-78.
-   **Real product images:** no image was set in the test data, so every
    image showed the "Image unavailable" placeholder (allowed by JN-74
    3.2.1). Showing an image from its link is covered by an automated
    test, but real images from Supabase Storage were not checked.
-   **Mobile and narrow-screen layout:** only a desktop window
    (1360 × 900) was used. No JN-78 or MVP requirement covers mobile
    layout.
-   **Large comparisons:** at most 4 products were compared. JN-72 and
    JN-74 set no maximum, and "multiple products" was verified with 2 to
    4 products.

## Final Conclusion

JN-78 is **verified locally on `main` at `b662307`**. All six original
test cases and the additional cases TC-07 to TC-10 passed in the
browser. TC-11 and TC-12 passed in automated tests only.

All four JN-72 acceptance criteria are met:

-   selecting multiple products;
-   comparing across categories and exporters;
-   displaying the approved fields;
-   removing products.

Persistence after a refresh (BUG-01) was fixed by #91 and now passes.
The earlier Exporter country expectation was outside the approved MVP
fields and has been removed.

**The JN-78 Definition of Done is met:** the four acceptance criteria
and persistence after a refresh are verified, and so is the Importer-only
access restriction. The items under "Not Tested" are outside the JN-78
scope; they remain untested and are not counted as passed.

## Scope Note

This report records testing for **JN-78 only**. The parent story
**JN-72** was consulted only for its acceptance criteria and was not
treated as work assigned for implementation.
