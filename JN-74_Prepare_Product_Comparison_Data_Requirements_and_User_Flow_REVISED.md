# JN-74 – Prepare Product Comparison Data Requirements and User Flow

**Project:** TurkLink B2B Trading Platform  
**Task ID:** JN-74  
**Task Title:** Prepare Product Comparison Data Requirements and User Flow  
**Parent Story:** JN-72 – Compare Products  
**Responsible:** Frontend  
**Task Type:** Documentation Only

---

## 1. Task Objective

This document defines the required inputs, displayed information, and user flow for the Product Comparison feature in the TurkLink B2B Trading Platform.

The documentation is limited to the scope of JN-74 and uses the acceptance criteria and dependencies of the parent story JN-72 as its reference.

## 2. Required Inputs

### 2.1 Selected Products

- **Selected Products:** The products chosen by the Importer for comparison.
- **Product ID:** The identifier needed to distinguish each selected product.
- **Product Information Source:** The relevant information associated with each selected product, obtained from the available product listing and product details.

### 2.2 Exporter and Category Context

- The selected products must retain their associated Exporter information.
- The selected products must retain their category information.
- Product selection and comparison must support products from different Exporters and different categories.

### 2.3 Importer Actions

The Importer must be able to:

- Select multiple products for comparison.
- Open the comparison view for the selected products.
- Remove a selected product from the comparison.

The parent story does not specify a maximum number of products that may be selected.

## 3. Displayed Information

### 3.1 Product Comparison View

The comparison view must display the selected products' agreed product information side by side.

The displayed information must:

- Remain associated with the correct selected product.
- Make it possible to distinguish the selected products.
- Support comparison of products from different Exporters.
- Support comparison of products from different categories.

### 3.2 Information Sources

The parent story identifies the requirement to display agreed product information but does not enumerate the exact fields. The Product Owner has since confirmed the MVP comparison fields (Section 3.2.1).

The information is taken from:

- **Browse Available Products:** Product listing information.
- **View Product Details and Exporter Profile:** Product details and associated Exporter information.

### 3.2.1 Approved MVP Comparison Fields (Product Owner decision)

The Product Owner has confirmed the following fields for the MVP product comparison. These define the **approved scope**:

| # | Comparison field | Description |
|---|---|---|
| 1 | Image | The product image, or an empty placeholder when no image is set. |
| 2 | Product name | The product's name. |
| 3 | Category | The product's category. |
| 4 | Price | The product price, shown with its currency. |
| 5 | Available quantity | The available quantity, with its measurement unit when one is set. |
| 6 | Availability | Whether the product is available. |
| 7 | Exporter | The associated Exporter's company name. |

**Excluded by Product Owner decision:** **Exporter country** must **not** be included in the product comparison. It is not part of the approved MVP comparison fields.

No other fields are part of the approved comparison scope. The product description remains available in Product Details but is not a comparison field.

### 3.2.2 Implementation Details (for reference, not scope)

This section records how the approved fields map to the current implementation. It describes the code, not the agreed scope; if they differ, Section 3.2.1 applies.

The comparison view on the `main` branch is the "Compare Products" table in `frontend/src/components/Products.jsx`. Its values come from the product list API (`GET /api/v1/products/`, `ProductListSerializer` in `products/serializers.py`).

| Approved field | Product data field (API) | Implementation notes |
|---|---|---|
| Image | `image` | A temporary link to the product image stored at `products.image_path` (empty when no image is set). |
| Product name | `name` | |
| Category | `category` | The category name. |
| Price | `price`, `currency` | USD is the only permitted currency (JN-143, JN-147). |
| Available quantity | `availableQuantity`, `measurementUnit` | A whole number (JN-143, JN-147). |
| Availability | `availability` | "Available" or "Unavailable", from `products.is_available`. The product list only returns available products, so compared products show "Available". |
| Exporter | `exporterName` | The Exporter's company name. |

- The product `id` keeps each column linked to the correct selected product. It is an internal identifier, not a displayed comparison field.
- **Known difference from the approved scope:** the current comparison table on `main` still shows an "Exporter country" row (`exporterCountry`). Under the Product Owner decision this row should be removed from the comparison view. That is a frontend change, outside this documentation-only task, and should be tracked separately.
- The `exporterCountry` API field is also used by the product list's country filter. The decision applies to the comparison view only, so the API field and the list filter are not affected.

### 3.3 Updated Comparison View

When the Importer removes a product:

- The removed product must no longer appear in the comparison.
- The remaining selected products must continue to be displayed.
- The comparison view must reflect the updated selection.

## 4. Required User Operations

| Operation | Description |
|---|---|
| Select Multiple Products | Allows the Importer to select more than one product for comparison. |
| Compare Products | Opens the comparison view for the selected products. |
| Display Agreed Product Information | Displays the selected products' agreed information side by side. |
| Compare Different Exporters | Supports comparison of products associated with different Exporters. |
| Compare Different Categories | Supports comparison of products belonging to different categories. |
| Remove Product | Allows the Importer to remove a selected product from the comparison. |
| Update Comparison | Reflects the remaining products after a product is removed. |

## 5. User Flow

### Step 1: Browse Available Products

The Importer opens the available products and browses the product listings.

### Step 2: Select Multiple Products

The Importer selects multiple products for comparison.

The selected products may belong to different Exporters and different categories.

### Step 3: Open the Comparison View

The Importer activates the Compare action for the selected products.

### Step 4: View Product Comparison

The comparison view displays the selected products and their agreed product information side by side.

### Step 5: Review the Selected Products

The Importer reviews and compares the displayed product information.

### Step 6: Remove a Product

The Importer removes a product from the comparison when it is no longer needed.

### Step 7: View the Updated Comparison

The comparison view updates to show the remaining selected products.

## 6. Parent Story Acceptance Criteria Alignment

The following table maps the JN-74 documentation to the acceptance criteria of JN-72.

| JN-72 Acceptance Criteria | JN-74 Documentation Coverage |
|---|---|
| An Importer can select multiple products for comparison. | Sections 2, 4, and 5 document multiple product selection. |
| Products from different Exporters and categories can be compared. | Sections 2, 3, and 4 document comparison across different Exporters and categories. |
| Agreed product information is displayed. | Section 3 documents the side-by-side display of agreed product information. Section 3.2.1 lists the fields approved by the Product Owner, with Exporter country excluded. |
| An Importer can remove products from comparison. | Sections 2, 3.3, 4, and 5 document product removal and the updated comparison view. |

## 7. Dependencies

The parent story JN-72 identifies the following dependencies:

- Browse Available Products.
- View Product Details and Exporter Profile.

These dependencies provide the product listing, product details, and associated Exporter information needed by the comparison feature.

## 8. Scope Notes

- JN-74 covers documentation of required inputs, displayed information, and user flow only.
- JN-72 is used as the source of the acceptance criteria.
- This task does not include frontend implementation or backend development.
- Products from different Exporters and categories must be supported, as required by the parent story.
- The parent story does not specify the maximum number of products in one comparison.
- The parent story does not list the exact fields included in “agreed product information”. The Product Owner has confirmed the MVP comparison fields listed in Section 3.2.1.
- Exporter country is excluded from the product comparison by Product Owner decision.

## 9. Definition of Done

The JN-74 task documentation is complete when:

- Required inputs are documented.
- Displayed information is documented.
- The user flow is documented.
- The documentation is shared with the project team.

**Final Deliverable:** Product Comparison Data Requirements and User Flow documentation for JN-74.
