# JN-143 -- Product Display Data Requirements

## 1. Purpose

This document defines the product data requirements relevant to
displaying available products to an Importer in TurkLink. It supports
the parent story **JN-28 -- Browse Available Products**.

The parent story states that: - An Importer can view available products
with agreed summary information. - An Importer can open a product detail
view.

## 2. Scope

This document records: - Product fields reported in the current sample
data. - The information relevant to the product listing and product
detail view. - The current sample-data source and the expected future
data source. - The Importer actions described in the frontend
implementation summary.

This is a requirements document only. It does not implement or modify
frontend code, backend logic, APIs, or the product database.

## 3. Current Frontend Context

The frontend implementation summary supplied for this task reports
that: - The Products page is linked from the Dashboard. - An Importer
can view a product listing. - A separate `ProductDetails.jsx`
component/page is used for product details. - Selecting **View Details**
opens the product detail view. - The detail view provides a way to
return to the product list. - The current product data is sample data
stored in `productsData.js`. - The frontend is not yet connected to the
backend or product database.

**Important:** This section reflects the implementation summary supplied
by the teammate. The source code and live backend integration have not
been independently inspected as part of this JN-143 document.

## 4. Product Data Fields

The following ten fields were reported as present in the current sample
product data:

1.  **Product ID**
    -   Meaning: Identifier for the product.
    -   Proposed type: `BIGINT`.
    -   Purpose: Identifies the selected product.
2.  **Product Name**
    -   Meaning: Name of the product.
    -   Proposed type: String.
    -   Purpose: Identifies the product in the listing and detail view.
3.  **Image**
    -   Meaning: Product image or image reference.
    -   Proposed type: Image URL or file reference.
    -   Purpose: Provides a visual representation of the product.
4.  **Description**
    -   Meaning: Text describing the product.
    -   Proposed type: Text.
    -   Purpose: Provides further product information, particularly in
        the detail view.
5.  **Category**
    -   Meaning: Product category.
    -   Proposed type: String or category reference.
    -   Purpose: Helps the Importer understand the product type.
6.  **Price**
    -   Meaning: Product price.
    -   Proposed type: Decimal number.
    -   Purpose: Displays the product price.
7.  **Currency**
    -   Meaning: Currency used for the price.
    -   Required value: `USD` only.
    -   Data format: Fixed three-letter currency code.
    -   Purpose: Makes the price currency clear and keeps product prices
        consistent across the platform.
8.  **Available Quantity**
    -   Meaning: Quantity currently available.
    -   Required type: Integer only. Decimal/fractional values must not
        be accepted.
    -   Purpose: Displays the available quantity as a whole number.
9.  **Exporter Name**
    -   Meaning: Name of the exporter.
    -   Proposed type: String.
    -   Purpose: Identifies the exporter.
10. **Exporter Country**
    -   Meaning: Country of the exporter.
    -   Proposed type: String or country code.
    -   Purpose: Shows the exporter's country.

**Data-type note:** The field names above come from the teammate's
implementation summary. The requirements for `Currency` and
`Available Quantity` are confirmed for this task: `Currency` must be
`USD` only, and `Available Quantity` must be an integer with no decimal
values. Other proposed types are documentation suggestions, not verified
types from `productsData.js` or an approved database schema; they should
be confirmed by the responsible frontend/backend/database team.

## 5. Display Requirements

### 5.1 Product Listing

The product listing must support the parent-story requirement that an
Importer can view available products with agreed summary information.

The ten fields listed in Section 4 are reported as present in the sample
product data. However, the available information does not confirm which
exact fields are displayed directly on each product card.

The final set of listing-card fields must be confirmed against the
approved Product Listing UI design. This document does not assume that
every field in the sample data appears on the listing card.

### 5.2 Product Detail View

The parent story requires that an Importer can open a product detail
view.

According to the supplied implementation summary, selecting **View
Details** opens the separate `ProductDetails.jsx` view, which presents
product information and provides a way to return to the product list.

The ten fields in Section 4 are reported as present in the sample
product data. The exact placement and visibility of each field in the
detail view should be confirmed against the implemented UI.

## 6. Data Source and Current Status

-   **Current frontend source:** `productsData.js`.
-   **Current data status:** Sample/mock product data.
-   **Backend/database integration:** Not yet connected, according to
    the supplied implementation summary.
-   **Future source:** The backend and product database are expected to
    provide the product data when integration is completed.

The available information does not define API endpoints, response
formats, database table/column names, or data ownership. These details
should be confirmed by the relevant backend and database tasks.

For the product display requirements, the following field constraints
must be followed:
- `Currency` must be `USD` only; other currency values must not be accepted.
- `Available Quantity` must be an integer; decimal/fractional values must
  not be accepted.

These are documented requirements. This document does not claim that
frontend or backend validation has already been implemented.

## 7. Importer Actions

Based on the supplied frontend implementation summary, the Importer can:

1.  Open the Products page from the Dashboard.
2.  View the product listing.
3.  Select **View Details** for a product.
4.  View the selected product's details.
5.  Return to the product listing from the detail view.

## 8. Out of Scope for JN-143

This task does not include: - Implementing or changing frontend
components. - Implementing backend retrieval logic or APIs. - Creating
or modifying the product database. - Implementing product comparison,
selecting products for comparison, or removing products from a
comparison table. - Defining search or filter functionality.

These activities should remain with their respective tasks.

## 9. Items Requiring Confirmation

The following details are not specified in the information currently
available: - Which exact fields appear on each product listing card. -
Which fields are displayed only in the product detail view. - The actual
stored values currently used in `productsData.js` (the required currency
and quantity constraints are defined in this document, but the current
implementation has not been independently inspected). - The unit used
for available quantity. - The backend API response structure and
database field mapping. - Whether product availability is represented
by a separate status field; no such field was included in the supplied
summary.

These points are recorded for coordination and should not be treated as
confirmed requirements or existing implementation behavior.

## 10. Completion Summary

This document records the ten product fields reported in the current
sample data, the product listing and detail-view requirements derived
from parent story JN-28, the current sample-data source, the expected
future backend/database source, and the Importer actions described in
the supplied frontend summary.

No application source code, API, or database structure was modified as
part of JN-143.
