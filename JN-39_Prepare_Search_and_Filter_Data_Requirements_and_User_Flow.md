# JN-39 – Search and Filter Data Requirements and User Flow

## 1. Required Inputs

| Input | Type | Observed details |
|---|---|---|
| Search query | Text input | The Products page has a search field with the placeholder `Search suppliers, products, RFQs...`. |
| Search scope | Selection | The `Filters` control opens a `Search in` selector with these options: `Everything`, `Suppliers`, and `RFQs & products`. |

## 2. Displayed Information

### Product results

The Products page displays product cards containing the following information, as visible in the reviewed product-list screenshot:

- Product category
- Product name
- Price and currency
- Available quantity and measurement unit
- Exporter name
- Exporter country
- Product availability
- `Add to Compare` control

### Product details page (reference)

The reviewed Product Details page also displays a product ID and description, in addition to product information such as category, name, price, quantity, exporter, country, and availability. These are details-page fields and are not listed above as product-card fields.

## 3. User Flow

1. The Importer opens the `Products` page.
2. The Importer enters a product-related query in the search field.
3. If a search scope is needed, the Importer opens `Filters`.
4. The Importer selects one of the available `Search in` options: `Everything`, `Suppliers`, or `RFQs & products`.
5. The Importer reviews the displayed product results and their product-card information.
6. The Importer can open a product to view its Product Details page.

## Scope Notes

- This document records the inputs, displayed information, and user flow required by JN-39.
- The parent story, `Search and Filter Products`, is used only as context for this documentation task.
- No search or filtering functionality is implemented or changed as part of JN-39.
- Empty-results behavior is not described here because it was not verified in the reviewed screens.
