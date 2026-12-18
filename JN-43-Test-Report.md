JN-43 – Test Search, Filters, and Empty Results

Project: TurkLink B2B Trading Platform
Jira Task: JN-43 – Test Search, Filters, and Empty Results
Parent Story (reference only): JN-37 – Search and Filter Products
Test Method: Manual UI testing
Accounts Used: Importer and Exporter
Report Date: 2026-12-16
Report Status: Partially Verified – Some scenarios remain unverified.

---

1. Scope

This report covers JN-43 and its Definition of Done:

1. Main scenarios.
2. Validation.
3. Persistence.
4. Access restrictions.

JN-37 is used as the parent-story requirements reference.

The acceptance criteria for JN-37 state that:

- An Importer can search by product name and apply the agreed filters.
- Search results update correctly.
- Empty results are handled clearly.

Product creation, editing, deletion, general authentication, deployment, and unrelated dashboard functionality are outside this task.

2. Requirements and Test Expectations

2.1 Search

The confirmed parent-story requirements are:

- Search products by name.
- Apply the agreed product filters.
- Update results correctly according to the search criteria.
- Handle searches with no matching products clearly.

Additional search behaviors, such as partial-name matching and case-insensitive matching, are included as test considerations where applicable. They should not be treated as formal acceptance criteria unless separately confirmed by the team.

2.2 Filters

According to the documented product-search requirements, the product-discovery page should provide:

- Category
- Country
- Minimum Price (USD)
- Maximum Price (USD)
- Clear Filters

Filters should work together, and displayed products should satisfy the selected criteria.

2.3 Empty Results

The system should clearly handle searches or filters that return no matching products.

The observed interface displayed:

No products found

It also provided guidance to adjust the search or filters.

The exact sentence below was included as a proposed wording in the test expectations:

No products found. Try adjusting your search or filters.

The parent story requires clear empty-results handling but does not specify this exact sentence.

2.4 Validation

The following validation scenarios were considered:

- Entering letters, numbers, and special characters.
- Handling search queries with no matching products.
- Handling negative price input safely.

No minimum search-input length is established in the parent story acceptance criteria.

2.5 Persistence

According to the team clarification used for this test, search terms and filters are allowed to reset to their default state after refresh. Retaining them after refresh is not required.

2.6 Access Restrictions

The test considers the role-specific product interfaces:

- Importer uses the product-discovery page with search and filters.
- Exporter uses the role-specific product catalog.
- Search and filters must not expose products the current user is not authorized to access.

Backend authorization and API-level data protection require separate verification.

---

3. Test Execution Results

3.1 Main Scenarios

MS-01 – Open Products as Importer

Expected Result: The Importer product-discovery page should be displayed.

Observed Result: The Products page opened and displayed the product search field, Category, Country, Minimum Price, Maximum Price, and Clear Filters.

Status: Passed.

MS-02 – Search for an Existing Product

Expected Result: Matching products should remain visible, and non-matching products should be excluded.

Observed Result: An earlier search attempt did not consistently narrow the displayed product cards. A separate controlled partial-name test on the final product-discovery page was not confirmed.

Status: Not Fully Verified.

MS-03 – Search for a Non-Existing Term

Test Input: "ZZZ999"

Expected Result: No unrelated products should appear, and the system should display a clear empty-results state.

Observed Result: The product list became empty, and the page displayed "No products found" with guidance to adjust the search or filters.

Status: Passed for empty-results handling.

Note: The displayed wording was not identical to the proposed exact sentence. However, the parent story requires clear handling and does not specify exact wording.

MS-04 – Select Category = Textiles & Fabrics

Expected Result: Only products belonging to the selected category should appear.

Observed Result: The category filter was available and used during the filter tests. An isolated category-only result was not separately confirmed.

Status: Observed – Individual Result Not Fully Verified.

MS-05 – Select Country = Türkiye

Expected Result: Only products from the selected country should appear.

Observed Result: Türkiye was selected during the combined-filter test. An isolated country-only result was not separately confirmed.

Status: Observed in Combined Test – Individual Result Not Fully Verified.

MS-06 – Apply Combined Filters

Selected Criteria:

- Category: Textiles & Fabrics
- Country: Türkiye
- Minimum Price: 20 USD
- Maximum Price: 30 USD

Expected Result: Every displayed product should satisfy all selected conditions.

Observed Result: Two products were displayed:

- Anatolia Cotton Fabric ($25.50)
- Cotton Fabric Test ($25.50)

Status: Passed for the tested combination.

MS-07 – Apply a Price Range with No Matching Products

Expected Result: No unrelated products should appear, and the empty-results state should be displayed.

Observed Result: A tested price/filter combination returned "No products found."

Status: Observed.

MS-08 – Click Clear Filters

Expected Result: All filters should return to their default values, and the default product list should be restored.

Observed Result: After clearing the filters, the default list returned and showed 5 of 5 products.

Status: Passed.

3.2 Validation

VA-01 – Enter Special Characters and Numbers

Test Input: Special-character and number-containing search input.

Expected Result: The input should be accepted without causing an application error. Matching results or an empty-results state should be displayed as appropriate.

Observed Result: Special-character input was accepted. No crash was observed. The no-match state was later observed for "ZZZ999".

Status: Partially Passed.

VA-02 – Enter a Negative Minimum Price

Test Input: "-10"

Expected Result: The input should be handled safely without causing an application error.

Observed Result: The negative value was accepted by the field, and the product list remained visible. No crash was observed.

Status: Observed – Expected Handling Not Fully Specified.

Note: The provided acceptance criteria do not specify whether negative prices must be rejected, normalized, or handled in another way. Therefore, no confirmed validation failure is concluded from this observation alone.

VA-03 – Verify Case-Insensitive Search

Expected Result: Different letter casing should return the same matching product results, if case-insensitive matching is an agreed requirement.

Observed Result: No separate controlled case-variation result was captured.

Status: Not Verified.

VA-04 – Verify Partial Product-Name Search

Expected Result: A partial product name should return matching products, if partial-name matching is an agreed requirement.

Observed Result: No separate controlled partial-name result was captured on the final product-discovery page.

Status: Not Verified.

VA-05 – Verify Exact Empty-Results Wording

Expected Result: If the team has approved the proposed exact wording, the interface should display:

"No products found. Try adjusting your search or filters."

Observed Result: The UI displayed "No products found" and additional guidance, but the full text was not identical to the proposed sentence.

Status: Clear Empty-Results Handling Observed – Exact Wording Not Matched.

Note: Exact wording is not specified in the parent story acceptance criteria.

3.3 Persistence

PE-01 – Refresh the Page After Using Search and Filters

Expected Result: Search terms and filters may reset to their default state after refresh, according to the team clarification.

Observed Result: After refresh, the application returned to the default/dashboard view, and the previous search/filter state was no longer present.

Status: Passed.

Resetting after refresh is allowed by the team clarification and is not considered a failure.

3.4 Access Restrictions

AR-01 – Open Products as Importer

Expected Result: Importer should access product discovery and its search/filter controls.

Observed Result: Importer opened the Products page, and the product search/filter controls were visible.

Status: Passed – UI Access Observed.

AR-02 – Open the Product Area as Exporter

Expected Result: Exporter should use the role-specific product catalog.

Observed Result: Exporter opened "My Products," which displayed three product cards and catalog actions, including Edit and Delete.

Status: Passed – Role-Specific UI Observed.

Note: This test records the visible interface only. It does not verify the implementation of editing, deletion, or backend ownership permissions.

AR-03 – Verify Importer-Only Search/Filter Restrictions for Exporter

Expected Result: Exporter should use the role-specific product catalog rather than the Importer product-discovery interface.

Observed Result: The Exporter interface showed "My Products" and catalog controls rather than the Importer product-discovery layout.

Status: Partially Verified – UI Difference Observed.

Note: Direct denial of Importer-only search/filter functions was not tested.

AR-04 – Verify Backend/Data Authorization

Expected Result: Results and API responses must not expose products outside the current user's permissions.

Observed Result: Backend permission code and API response evidence were not available during this manual UI test.

Status: Not Verified.

Important: Seeing different pages for Importer and Exporter confirms a visible role-specific UI difference. It does not, by itself, prove server-side authorization or API-level data protection.

---

4. Definition of Done Status

Main Scenarios

Status: Partially Complete.

The product filters were available. The tested combined-filter scenario returned two products, and Clear Filters restored the default list of five products. A no-results state was also observed. Existing-product search and individual filter scenarios were not fully verified.

Validation

Status: Partially Complete.

Special characters were accepted without a crash, and an empty-results state was displayed. Negative-price handling was observed, but its expected behavior is not specified. Case-insensitive and partial-name search remain unverified.

Persistence

Status: Verified.

Resetting search/filter state after refresh is allowed by the team clarification and was observed.

Access Restrictions

Status: Partially Verified.

Importer and Exporter displayed role-specific product interfaces. Backend/API authorization and explicit denial tests remain unverified.

---

5. Outstanding Items – JN-43 Only

1. Verify existing-product search with controlled test inputs.
2. Verify partial-name and case-insensitive search if these behaviors are confirmed as team requirements.
3. Verify Category-only and Country-only filtering separately.
4. Verify additional combined-filter scenarios if required by the agreed test coverage.
5. Confirm whether the proposed exact empty-results wording is an approved team requirement.
6. Verify server-side/API authorization and confirm that unauthorized products cannot be returned to either role.

These items remain outstanding because the required evidence was not established during the observed UI tests.

---

6. Conclusion

Manual UI testing confirmed that the Importer Products page exposes the product filter controls. The tested combination of Category, Country, Minimum Price, and Maximum Price returned two products priced within the selected range. Clear Filters restored the default list of five products.

A no-results state was also displayed for a non-matching search, providing guidance to adjust the search or filters. This demonstrates clear empty-results handling at the UI level.

The Exporter account displayed a separate My Products catalog with three product cards and Edit/Delete controls. This confirms a visible role-specific interface difference, but does not prove backend/API permission enforcement.

Persistence behavior was verified according to the team clarification that search and filter state may reset after refresh.

JN-43 should therefore be reported as Partially Verified – Not Fully Complete until the outstanding search, filter-coverage, and authorization checks are evidenced.

---

Evidence Note: Results were recorded from the manual UI session and screenshots shared during the conversation. Screenshots are not embedded in this report.
