# JN-43 – Test Search, Filters, and Empty Results

**Project:** TurkLink B2B Trading Platform  
**Jira Task:** JN-43 – Test Search, Filters, and Empty Results  
**Parent Story (reference only):** JN-37 – Search and Filter Products  
**Test Method:** Manual UI testing  
**Accounts Used:** Importer and Exporter  
**Report Date:** 2026-12-16  
**Report Status:** Testing documented; some acceptance criteria remain partially verified or unverified.

---

## 1. Scope

This report covers only JN-43 and its Definition of Done:

1. Main scenarios
2. Validation
3. Persistence
4. Access restrictions

JN-37 is used only as reference context. Product creation, editing, deletion, general authentication, deployment, and unrelated dashboard functionality are outside this task.

## 2. Confirmed Requirements

### Search
- Search by product name.
- Support partial-name matching.
- Search must be case-insensitive.
- Letters, numbers, and special characters must be accepted.
- A search with no matching products must not display unrelated products or cause an error.

### Filters
The Importer product-discovery page must provide:
- Category
- Country
- Minimum Price (USD)
- Maximum Price (USD)
- Clear Filters

Filters must work together, and displayed products must satisfy all selected conditions.

### Empty Results
The required empty-results text is:

> No products found. Try adjusting your search or filters.

Non-matching products must be hidden.

### Validation
- Accept letters, numbers, and special characters.
- A query with no match must be handled without an error.
- No minimum input length is required unless the team specifies one.

### Persistence
Search terms and filters are allowed to reset to their default state after refresh. Retaining them after refresh is not required.

### Access Restrictions
- Product discovery search and filters are intended for Importer.
- Exporter uses the role-specific product catalog.
- Search and filters must not expose products the current user is not authorized to access.

---

## 3. Test Execution Results

### 3.1 Main Scenarios

| ID | Test | Expected Result | Observed Result | Status |
|---|---|---|---|---|
| MS-01 | Open Products as Importer | Importer product-discovery page is displayed. | Products page opened and displayed the product search field, Category, Country, Min Price, Max Price, and Clear Filters. | Passed |
| MS-02 | Search for an existing product | Only matching products should remain visible; partial matching should work. | Earlier search attempt did not consistently narrow the displayed product cards. A separate controlled partial-name test on the final product page was not confirmed. | Not fully verified |
| MS-03 | Search for a non-existing term (`ZZZ999`) | No unrelated products should appear; an empty-results message should be displayed. | The product list became empty and the page displayed “No products found” with guidance to adjust the search or filters. | Partially passed — wording differs from the exact required text |
| MS-04 | Select Category = Textiles & Fabrics | Only products in the selected category should appear. | The category filter was available and used during the filter tests. | Observed; isolated category-only result not separately confirmed |
| MS-05 | Select Country = Türkiye | Only products from the selected country should appear. | Türkiye was selected during the combined-filter test. | Observed in combined test |
| MS-06 | Apply combined filters: Category = Textiles & Fabrics, Country = Türkiye, Min Price = 20 USD, Max Price = 30 USD | Every displayed product must satisfy all selected conditions. | Two products were displayed: Anatolia Cotton Fabric ($25.50) and Cotton Fabric Test ($25.50). | Passed for the tested combination |
| MS-07 | Apply a price range with no matching products | No unrelated products should appear and the empty-results state should be displayed. | A tested price/filter combination returned “No products found.” | Observed |
| MS-08 | Click Clear Filters | All filters return to their default values and the default product list is restored. | After clearing the filters, the default list returned and showed 5 of 5 products. | Passed |

### 3.2 Validation

| ID | Test | Expected Result | Observed Result | Status |
|---|---|---|---|---|
| VA-01 | Enter a search term containing special characters/numbers | Input is accepted; the page must not crash and must show matching results or the empty state. | Special-character input was accepted. No crash was observed. The no-match state was later observed for `ZZZ999`. | Partially passed |
| VA-02 | Enter a negative minimum price (`-10`) | Input should be handled safely; invalid values must not cause an application error. | The negative value was accepted by the field and the product list remained visible. No crash was observed. Whether negative values should be rejected or normalized is not specified in the confirmed requirements. | Observed; expected handling not specified |
| VA-03 | Verify case-insensitive search | Different letter casing should return the same matching product results. | No separate controlled case-variation result was captured. | Not verified |
| VA-04 | Verify partial product-name search | A partial product name should return matching products. | No separate controlled partial-name result was captured on the final product-discovery page. | Not verified |
| VA-05 | Verify exact empty-results message | The exact required sentence should be displayed. | The UI displayed “No products found” and additional guidance, but the full text was not identical to the specified sentence. | Partially passed — text mismatch |

### 3.3 Persistence

| ID | Test | Expected Result | Observed Result | Status |
|---|---|---|---|---|
| PE-01 | Refresh the page after using search/filters | Search terms and filters may reset to default after refresh. | After refresh, the application returned to the default/dashboard view and the previous search/filter state was no longer present. | Passed |

Resetting after refresh is allowed by the confirmed team requirement and is not a failure.

### 3.4 Access Restrictions

| ID | Test | Expected Result | Observed Result | Status |
|---|---|---|---|---|
| AR-01 | Open Products as Importer | Importer should access product discovery and its search/filter controls. | Importer opened the Products page and the product search/filter controls were visible. | Passed — UI access observed |
| AR-02 | Open the product area as Exporter | Exporter should use the role-specific product catalog. | Exporter opened “My Products,” which displayed three product cards and catalog actions (Edit/Delete). At the time of testing, these three products were built-in demo/sample data, not real products loaded from the database, so this observation does not show that the Exporter saw only their own database products. | Passed — role-specific UI observed |
| AR-03 | Verify Importer-only search/filter restrictions for Exporter | Exporter should not receive Importer-only product-discovery functionality. | The Exporter interface showed “My Products” and catalog controls rather than the Importer product-discovery layout. | Partially verified — UI difference observed; direct denial of Importer-only functions not tested |
| AR-04 | Verify backend/data authorization | Results and API responses must not expose products outside the current user's permissions. | Backend permission code and API response evidence were not available during this manual UI test. | Not verified |

**Important:** Seeing different pages for Importer and Exporter confirms a visible role-specific UI difference. It does not, by itself, prove server-side authorization or API-level data protection.

---

## 4. Definition of Done Status

| Definition of Done | Status | Notes |
|---|---|---|
| Main scenarios | Partially complete | Product filters were available; the tested combined filter returned two matching products; Clear Filters restored all five products. Existing-product search and all filter combinations were not fully verified. |
| Validation | Partially complete | Special characters were accepted without a crash. The empty state appeared, but its wording differed from the exact required sentence. Case-insensitive and partial-name behavior remain unverified. |
| Persistence | Verified | Resetting search/filter state after refresh is explicitly allowed and was observed. |
| Access restrictions | Partially verified | Importer and Exporter displayed role-specific product interfaces. Backend/API authorization and explicit denial tests remain unverified. |

## 5. Outstanding Items – JN-43 Only

1. Verify partial-name and case-insensitive product search with controlled test inputs.
2. Confirm the exact required empty-results sentence is displayed.
3. Verify the remaining individual filter cases and additional combined-filter combinations, if required by the task's test coverage.
4. Verify server-side/API authorization and confirm that unauthorized products cannot be returned to either role.

These items are recorded as outstanding because the required evidence was not established during the observed UI tests.

## 6. Conclusion

Manual UI testing confirmed that the Importer Products page exposes the required product filter controls. The tested combination of Category, Country, minimum price, and maximum price returned two products priced within the selected range. Clear Filters restored the default list of five products. A no-results state was also displayed for a non-matching search, although its wording did not exactly match the required sentence.

The Exporter account displayed a separate My Products catalog with three product cards and Edit/Delete controls. This confirms a visible role-specific interface difference, but does not prove backend/API permission enforcement.

JN-43 should therefore be reported as **partially verified, not fully complete** until the outstanding search, exact-message, and authorization checks are evidenced.

---

**Evidence note:** Results were recorded from the manual UI session and screenshots shared in the conversation. Screenshots are not embedded in this Markdown file.
