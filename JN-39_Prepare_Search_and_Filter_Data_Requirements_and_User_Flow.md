JN-39 – Search and Filter Data Requirements and User Flow

1. Required Inputs

Search Query

- Type: Text input.
- The Products page provides a search field with the placeholder "Search suppliers, products, RFQs...".
- The Importer can enter a product name to search for products.

Search Scope

- Type: Selection.
- The reviewed search interface showed a "Search in" selector with the following options:
  - "Everything"
  - "Suppliers"
  - "RFQs & products"

These options represent search scopes and should not be confused with individual product filters.

Product Filters

According to the shared Backend Requirements Report, the documented product-search and filtering capabilities include:

- Category
- Country
- Minimum Price
- Maximum Price
- Clear Filters
- Combined Filtering (applying multiple filters together).

These items are documented requirements from the Backend Requirements Report. Not all of them were visibly verified in the reviewed UI screens.

2. Displayed Information

Product Results

The Products page displays product cards containing the following information, as observed in the reviewed product-list screen:

- Product category
- Product name
- Price and currency
- Available quantity and measurement unit
- Exporter name
- Exporter country
- Product availability
- "Add to Compare" control

Product Details Page (Reference)

The reviewed Product Details page also displays a product ID and description, in addition to product information such as category, name, price, quantity, exporter, country, and availability.

These are details-page fields and are not listed above as product-card fields.

3. User Flow

1. The Importer opens the "Products" page.
2. The Importer enters a product name or related search query in the search field.
3. The Importer can open the "Filters" control to access the available search options.
4. If using the "Search in" selector, the Importer selects one of the available options: "Everything", "Suppliers", or "RFQs & products".
5. The Importer can apply the available product filters:
   - Category
   - Country
   - Minimum Price
   - Maximum Price
6. The Importer can combine multiple filters and use "Clear Filters" to remove the selected filters.
7. The system updates the displayed product results according to the entered search query and selected filters.
8. The Importer reviews the matching product results and their displayed information.
9. The Importer can open a product to view its Product Details page.

4. Search Results Behavior

- Search results must correspond to the entered product name or search query.
- When the Importer changes the search query or applies different filters, the displayed results must update accordingly.
- When multiple filters are applied together, the system must display products matching the combined filtering criteria.
- When filters are cleared, the results should return to the state corresponding to the remaining search criteria.
- The system must not display unrelated products as matching search results.

5. Empty Results Handling

- If no products match the entered search query or selected filters, the system must display a clear empty-results state.
- The empty-results state must clearly inform the Importer that no matching products were found.
- The system should allow the Importer to modify the search query or filters to find other products.
- The empty-results behavior is part of the parent User Story's Acceptance Criteria.

6. Scope Notes

- This document describes the data requirements, displayed information, and user flow for the "Search and Filter Products" User Story (JN-37).
- The parent User Story's Acceptance Criteria are the basis for this documentation.
- The observed "Search in" options represent search-scope selections and should not be treated as individual product filters.
- Category, Country, Minimum Price, Maximum Price, Clear Filters, and Combined Filtering are documented in the shared Backend Requirements Report.
- Not all documented filtering capabilities were visibly verified in the reviewed UI screens.
- No search or filtering functionality is implemented or changed as part of this documentation task.
- Search-results updating and empty-results handling are required behaviors based on the parent User Story's Acceptance Criteria.
