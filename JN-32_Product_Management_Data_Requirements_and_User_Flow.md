JN-32 – Prepare Product Management Data Requirements and User Flow

1. Task Information

- Task ID: JN-32
- Task Title: Prepare Product Management Data Requirements and User Flow
- Responsible: Frontend
- Parent Story: JN-30 – View and Manage Own Products

2. Scope

This document records the product data fields, information displayed in the marketplace, and the Exporter's product-management user flow for JN-32.

The parent story JN-30 is used as the requirements reference:

- An Exporter can view only their own products and edit or delete them.
- Changes are saved and displayed correctly.
- A user cannot edit or delete another Exporter's product.

Scope Note: JN-32 is a documentation task. This document does not claim that edit, delete, save, or ownership-permission functionality has been implemented or verified.

3. Product Data Requirements

The Add Product form was inspected. The following fields were visible:

- Product Name: Text input for the product name.
- Category: Category selection dropdown.
- Description: Multi-line text field describing the product.
- Price: Product price input.
- Currency: Currency field; the form displayed USD.
- Available Quantity: Numeric quantity input.
- Measurement Unit: Unit text input; placeholder examples included pieces or meters.
- Product Availability: Dropdown with "Available" and "Unavailable" options.
- Product Image: File selection input for the product image.

The form's Add Product and Cancel buttons were visible. No product was submitted as part of this documentation work.

4. Product Information Displayed

4.1 Marketplace Product Card

The Products page displayed product cards containing:

- Product image
- Product name
- Category
- Price and currency
- Available quantity
- Exporter name
- Exporter country
- Add to Compare checkbox
- View Details button

The page also displayed an Add Product button and a Compare control. The presence of these controls is recorded as an observed UI detail; this document does not assess their implementation.

4.2 Product Details View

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

Example values visible during inspection included:

- Product ID: "TR-TEX-001"
- Product name: "Premium Cotton Fabric"
- Price: "4.80 USD"
- Available quantity: "12,000"
- Exporter: "Anatolia Textiles"
- Country: "Türkiye"

These are examples from the inspected screen, not fixed requirements.

5. Exporter Product-Management User Flow

The following is the documented target flow based on the JN-30 parent-story acceptance criteria. It describes the expected behavior and does not claim that every step is currently available in the UI.

1. The Exporter signs in with an Exporter account.
2. The Exporter opens the product-management area.
3. The system displays only products owned by the signed-in Exporter.
4. The Exporter selects one of their own products.
5. The Exporter can choose to edit or delete that product.
6. When editing, the Exporter updates the relevant product fields and saves the changes.
7. The system saves the changes and displays the updated product information.
8. When deleting, the Exporter can delete their own selected product.
9. The system must prevent the Exporter from editing or deleting a product owned by another Exporter.

Flow Summary

Exporter signs in → Opens own product catalog → Views own products → Selects a product → Edits and saves OR deletes the selected product → Updated product information is displayed where applicable.

6. UI Inspection Notes and Gaps

The following points were observed during the documentation walkthrough:

- The marketplace Products page and Add Product form were accessible.
- The Profile option appeared in the account menu, but clicking it did not open a page during the inspection.
- The inspected product details page was a buyer-facing view, with Request a Price and Chat with Exporter actions. It did not show edit or delete controls.
- A dedicated Exporter-owned product-management view with edit and delete actions was not identified during this walkthrough.

These are inspection notes only. They do not establish whether the missing management functions exist elsewhere or whether backend authorization is implemented.

7. Requirements to Be Reflected in the Design

Based on the parent story, the product-management design should account for:

- Ownership: Display only products belonging to the authenticated Exporter.
- Editing: Allow Exporters to edit only their own products.
- Saving: Persist changes and display the updated product information correctly.
- Deletion: Allow Exporters to delete only their own products.
- Access Restrictions: Prevent users from modifying products owned by another Exporter.

8. Definition of Done Checklist

- [x] Product data fields documented from the Add Product form.
- [x] Product information displayed on marketplace cards documented.
- [x] Product details information documented.
- [x] Exporter product-management target flow documented based on the parent-story criteria.
- [x] UI inspection gaps recorded without claiming unverified functionality.

9. Scope Boundary

This task is documentation only. It does not include:

- Implementing the product-management page.
- Implementing product editing or deletion.
- Implementing product ownership or access-control logic.
- Testing whether changes are saved correctly.
- Adding or modifying product fields.
- Implementing marketplace comparison functionality.

10. Conclusion

The product data fields, marketplace product information, product details, and Exporter product-management user flow have been documented based on the inspected interface and JN-30 parent-story acceptance criteria.

The current inspection confirms the available product information and Add Product form fields. However, a dedicated Exporter product-management view and its edit, delete, save, and ownership-restriction behavior were not verified during this walkthrough.

These limitations are clearly distinguished from the requirements in JN-30. No implementation or functionality changes are included in this documentation task.
