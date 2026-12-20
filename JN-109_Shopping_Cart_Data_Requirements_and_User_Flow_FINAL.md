# JN-109 – Prepare Shopping Cart Data Requirements and User Flow

**Project:** TurkLink B2B Trading Platform  
**Task ID:** JN-109  
**Task Title:** Prepare Shopping Cart Data Requirements and User Flow  
**Parent Story:** JN-107 – Shopping Cart  
**Responsible:** Frontend  
**Task Type:** Documentation

> **Status: Out of MVP scope (Product Owner decision).**
> The Product Owner has decided that the Shopping Cart is out of scope for the MVP.
> This document is kept only as a historical record of the analysis. It is **not** a
> requirement for the MVP. No Shopping Cart page, API or data model should be built,
> and the Shopping Cart is not part of `API_CONTRACTS.md`.

---

## 1. Objective

Document the data requirements, cart operations, and user flow for the Shopping Cart feature.

This document covers only the scope of JN-109. The acceptance criteria and dependencies of parent story JN-107 are used as the requirements reference.

## 2. Required Data and Inputs

### 2.1 Importer Identification

- **Authenticated Importer:** The signed-in Importer who is using the cart.
- **Importer ID:** Identifies the Importer to whom the cart contents belong.

The cart contents must be associated with the correct Importer.

### 2.2 Product Identification

- **Product ID:** Identifies each product added to the cart.
- **Product Information:** The information associated with that product and available from the product listing.

The selected product must remain identifiable when it is displayed in the cart or used to start an individual Price Request.

### 2.3 Cart Actions and Their Inputs

| Action | Required Input |
|---|---|
| Add a product | The product selected by the Importer, identified by its Product ID. |
| View the cart | The authenticated Importer identity, so the correct cart contents can be displayed. |
| Remove a product | The selected cart product, identified by its Product ID. |
| Submit an individual Price Request | The specific product for which the Importer is submitting the request. |

### 2.4 Individual Price Request

Each product in the cart must be handled as an individual Price Request.

- The Importer selects the specific product for which a price is requested.
- The request is submitted for that product individually.
- A separate product must be submitted through its own Price Request.

The parent story does not specify additional Price Request form fields. This document does not define or assume any.

## 3. Displayed Information

### 3.1 Cart Contents

The Shopping Cart view must display the products added by the authenticated Importer.

For each cart item:

- Display the product information available from the corresponding product listing.
- Keep the displayed information associated with the correct Product ID.
- Provide the Importer with a way to identify the product to be removed or submitted for an individual Price Request.

### 3.2 Cart Ownership

- Display only the cart contents associated with the authenticated Importer.
- Ensure that the cart contents are associated with the correct Importer.

### 3.3 Cart After Removal

After the Importer removes a product:

- The removed product must no longer be shown in the cart.
- The cart view must show the remaining products.

## 4. Required Cart Operations

| Operation | Requirement |
|---|---|
| Add Product | Add a selected product to the Importer's cart. |
| View Cart | Display the products associated with the authenticated Importer. |
| Remove Product | Remove the selected product from the cart. |
| Refresh Cart Display | Reflect the remaining cart products after removal. |
| Submit Individual Price Request | Allow a Price Request to be submitted separately for each selected product. |

## 5. User Flow

### Step 1: Register or Sign In as an Importer

The user registers or signs in as an Importer, as required by the parent story dependency.

### Step 2: Browse Available Products

The Importer browses the available product listings.

### Step 3: Add a Product to the Cart

The Importer selects a product and adds it to the cart. The selected product is identified by its Product ID and associated with the authenticated Importer.

### Step 4: View the Cart

The Importer opens the Shopping Cart and views the products associated with their account.

### Step 5: Remove a Product (If Needed)

The Importer can remove a selected product. The cart display is updated to show the remaining products.

### Step 6: Submit an Individual Price Request

The Importer selects a product in the cart and follows the individual Price Request flow for that product.

### Step 7: Submit a Separate Request for Another Product (If Needed)

If the Importer wants a Price Request for another product, that product is submitted through a separate individual Price Request.

## 6. Parent Story Acceptance Criteria Alignment

The following table maps the JN-109 documentation directly to the four acceptance criteria of JN-107.

| JN-107 Acceptance Criteria | JN-109 Documentation |
|---|---|
| Importers can add products to their cart. | Sections 2.3, 4, and 5 document the product input and add-to-cart flow. |
| Importers can view and remove products. | Sections 2.3, 3, 4, and 5 document cart viewing, product removal, and the updated cart display. |
| Cart contents are associated with the correct Importer. | Sections 2.1, 2.3, and 3.2 document Importer identification and cart ownership. |
| Each product can be submitted as an individual Price Request. | Sections 2.4, 4, and 5 document a separate Price Request flow for each product. |

## 7. Dependencies

The parent story JN-107 identifies these dependencies:

- **Register and Sign In as Importer:** Provides the authenticated Importer identity associated with the cart.
- **Browse Available Products:** Provides the products that the Importer can add to the cart.
- **Submit an Individual Price Request:** Provides the individual Price Request flow for a selected product.

## 8. Scope Boundaries

This task documents only the Shopping Cart data requirements, cart operations, and individual Price Request user flow.

The following are not specified in the provided parent story and are therefore not introduced as requirements in JN-109:

- Payment or checkout.
- Cart totals or price calculations.
- Product quantity editing.
- A combined Price Request for the entire cart.
- Additional Price Request form fields.

No frontend or backend implementation is part of this documentation task.

## 9. Definition of Done

JN-109 documentation is complete when:

- Shopping Cart data requirements are documented.
- Cart operations are documented.
- The individual Price Request flow is documented.
- All four acceptance criteria of parent story JN-107 are covered.
- The documentation is shared with the project team.

**Final Deliverable:** Shopping Cart Data Requirements and User Flow documentation for JN-109.
