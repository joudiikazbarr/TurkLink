# JN-32 – Prepare Product Management Data Requirements and User Flow

**Parent story:** JN-30 – View and Manage Own Products  
**Task:** JN-32 – Prepare Product Management Data Requirements and User Flow  
**Responsible:** Frontend  
**Definition of Done:** Product fields, displayed information, and the management flow are documented.

---

## 1. Scope

This document records the product data fields, information displayed in the marketplace, and the proposed exporter product-management flow for JN-32.

The parent story (JN-30) is used only as a requirements reference:
- An exporter should view only their own products and be able to edit or delete them.
- Changes should be saved and displayed correctly.
- A user must not edit or delete another exporter's product.

**Scope note:** JN-32 is a documentation task. This document does not claim that edit, delete, save, or ownership-permission functionality has been implemented or verified.

## 2. Product Data Requirements

The Add Product form was inspected. The following fields were visible:

| Field | Description / observed input |
|---|---|
| Product Name | Text input for the product name. |
| Category | Category selection dropdown. |
| Description | Multi-line text field describing the product. |
| Price | Product price input. |
| Currency | Currency field; the form displayed USD. |
| Available Quantity | Numeric quantity input. |
| Measurement Unit | Unit text input; placeholder examples included pieces or meters. |
| Product Availability | Dropdown with `Available` and `Unavailable` options. |
| Product Image | File selection input for the product image. |

The form's Add Product and Cancel buttons were visible. No product was submitted as part of this documentation work.

## 3. Product Information Displayed

### 3.1 Marketplace product card

The Products page displayed product cards containing:

- Product image
- Product name
- Category
- Price and currency
- Available quantity
- Exporter name
- Exporter country
- Add to compare checkbox
- View Details button

The page also displayed an Add Product button and a Compare control. The presence of these controls is recorded as observed UI; this document does not assess their implementation.

### 3.2 Product details view

The inspected product details page displayed:

- Product ID
- Category
- Product name
- Product description
- Price and currency
- Available quantity
- Exporter name
- Exporter country
- View Exporter Profile button
- Request a Price button
- Chat with Exporter button
- Back to Products button

Example values visible during inspection included product ID `TR-TEX-001`, product name `Premium Cotton Fabric`, price `4.80 USD`, available quantity `12,000`, exporter `Anatolia Textiles`, and country `Türkiye`. These are examples from the inspected screen, not fixed requirements.

## 4. Exporter Product-Management User Flow

The following is the documented target flow derived from the JN-30 parent-story acceptance criteria. It is a requirements flow, not a claim that every step is currently available in the UI.

1. The exporter signs in with an exporter account.
2. The exporter opens the product-management area.
3. The system displays only products owned by the signed-in exporter.
4. The exporter selects one of their own products.
5. The exporter can choose to edit or delete that product.
6. For an edit, the exporter updates the relevant product fields and saves the changes.
7. The system displays the updated product information.
8. For a delete, the system should request confirmation before removing the selected product.
9. The system must prevent the exporter from editing or deleting a product owned by another exporter.

### Flow summary

`Exporter signs in → Opens own product catalog → Views own products → Selects a product → Edits and saves OR requests deletion → Updated catalog is displayed`

## 5. UI Inspection Notes and Gaps

The following points were observed during the documentation walkthrough:

- The marketplace Products page and Add Product form were accessible.
- The Profile option appeared in the account menu, but clicking it did not open a page during the inspection.
- The inspected product details page was a buyer-facing view, with Request a Price and Chat with Exporter actions. It did not show edit or delete controls.
- A dedicated exporter-owned product-management view with edit and delete actions was not identified during this walkthrough.

These are inspection notes only. They do not establish whether the missing management functions exist elsewhere or whether backend authorization is implemented.

## 6. Requirements to Be Reflected in the Design

Based on the parent story, the product-management design should account for:

- Ownership: list only products belonging to the authenticated exporter.
- Editing: allow changes only to the owner's products.
- Saving: persist changes and display the updated values.
- Deletion: allow deletion only of the owner's products.
- Access restriction: reject attempts to modify another exporter's product.

## 7. Completion Checklist for JN-32

- [x] Product data fields documented from the Add Product form.
- [x] Product information displayed on marketplace cards documented.
- [x] Product details information documented.
- [x] Exporter product-management target flow documented from the parent-story criteria.
- [x] UI inspection gaps recorded without claiming unverified functionality.

---

**Deliverable:** Product management data requirements and user flow documentation for JN-32.
