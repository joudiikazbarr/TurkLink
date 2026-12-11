# JN-147 — Prepare Product Details and Exporter Profile Data Requirements

**Jira task:** JN-147 — Prepare Product Details and Exporter Profile Data Requirements  
**Parent story:** JN-29 — View Product Details and Exporter Profile  
**Document type:** Data requirements  
**Scope:** Requirements documentation only

## 1. Purpose

Define the information required to display a product's details together with the profile of its associated exporter. This document is based on the parent story's acceptance criteria and the product/supplier screenshots, code excerpts, and implementation summary supplied for this task.

## 2. Parent Story Requirements

The parent story (JN-29) has the following acceptance criteria:

1. Product details show the agreed product information and the associated Exporter profile.
2. The user can access the price-request and chat entry points.

The parent story lists these dependencies:
- Browse Available Products.
- Add a Product.

This task documents the data needed to support those requirements. It does not implement the pages or their functionality.

## 3. Product Details Data Requirements

The supplied Product Details screenshots show the following product information:

| Data field | Requirement / purpose | Evidence |
|---|---|---|
| Product ID | Identify the selected product. | Visible in the supplied Product Details screenshots. |
| Product Name | Display the product's name. | Visible in the supplied Product Details screenshots. |
| Category | Display the product category. | Visible in the supplied Product Details screenshots. |
| Description | Display a description of the product. | Visible in the supplied Product Details screenshots. |
| Product Image | Display the product image. | Visible in the supplied Product Details screenshots. |
| Price | Display the product price. | Visible in the supplied Product Details screenshots. |
| Currency | Display USD only. The currency value must be fixed to the USD currency code; other currencies are not permitted for this requirement. | Required by the review feedback. |
| Available Quantity | Display the available quantity as an integer only. Decimal/fractional values are not permitted. | Required by the review feedback. |

The screenshots show these sample products:
- Premium Cotton Fabric
- Corrugated Packaging Boxes
- Precision Industrial Gears

The names, IDs, prices, quantities, and descriptions shown in the screenshots are examples from the current frontend demonstration. They are not confirmed production records.

## 4. Exporter Profile Data Requirements

The implementation summary supplied by the teammate states that the Exporter Profile page displays company information and contact details. The supplied material does not specify the exact fields shown on that page.

The supplier listing screenshot and `dashboardDemoData.js` code excerpt provide these existing supplier data fields:

| Existing supplier data | Example / meaning | Evidence and limitation |
|---|---|---|
| Company / Supplier Name | Anatolia Textiles | Present in the supplied supplier listing and demo data. |
| Location | Bursa, Türkiye | Present in the supplied supplier listing and demo data. |
| Rating | 4.8 | Present in the supplied supplier listing and demo data. |
| Review Count | 124 reviews | Present in the supplied supplier listing and demo data. |
| Category | Textiles & Fabrics | Present in the supplied supplier listing and demo data. |
| Lead Time | 7–14 days | Present in the supplied supplier listing and demo data. |
| Supplier Image | Image associated with the supplier listing | Present in the supplied supplier listing and demo data; whether this is the company's logo or another representative image is not specified. |
| Verification Indicator | Verified | Visible in the supplier listing screenshot; not present in the supplied `dashboardDemoData.js` supplier objects. |
| Contact Details | Contact information for the exporter | Mentioned in the teammate's implementation summary, but the specific contact fields were not supplied. |

These fields distinguish what is currently visible in the supplier listing/demo data from what is confirmed for the Exporter Profile page. The exact Exporter Profile field set must be confirmed against the agreed design or team decision; this document does not assume that every supplier-listing field must appear on the profile page.

## 5. Product and Exporter Association

The parent story requires product details to show the associated Exporter profile. Therefore, the displayed exporter information must belong to the exporter associated with the selected product.

The supplied screenshots demonstrate these sample associations:
- Premium Cotton Fabric — Anatolia Textiles.
- Corrugated Packaging Boxes — Marmara Packaging.
- Precision Industrial Gears — Ege Industrial Parts.

These are frontend demonstration examples. The supplied material does not define the backend relationship, database key, or API field used to associate a product with an exporter.

## 6. Price-Request and Chat Entry-Point Data Context

The parent story requires the user to access:
- **Request a Price:** an entry point to start a price request in the context of the selected product and its exporter. Each Price Request must be associated with exactly one product; a single request must not cover multiple products.
- **Chat with Exporter:** an entry point to start a conversation with the exporter associated with the selected product. A user must be able to start a conversation without first creating a Price Request. Conversations are independent of Price Requests, and creating a Price Request is not a prerequisite for starting or maintaining a conversation.

The teammate's implementation summary reports that both entry points and a basic Conversation UI have been added on the frontend using local React state. It also states that backend integration, permanent data storage, and actual message delivery are not implemented.

For this task, the data requirements are that the entry points have the correct selected-product and associated-exporter context, each Price Request refers to one product only, and chat can be initiated independently of the Price Request workflow. The detailed request workflow, message-delivery behavior, and backend implementation are outside this task's scope.

## 7. Current Implementation Context

The following points are based only on the supplied screenshots, code excerpts, and teammate's written implementation summary:

- The Product Details screenshots show Product ID, Product Name, Category, Description, Product Image, Price, Currency, Available Quantity, and exporter information.
- The teammate's summary reports that the Product Details page and Exporter Profile page have been implemented on the frontend.
- The teammate's summary reports that Request a Price and Chat with Exporter entry points have been added, along with a basic Conversation UI.
- The teammate's summary states that backend integration, permanent storage, and actual message delivery are not implemented.
- The supplied `dashboardDemoData.js` contains demo supplier records. It is frontend demonstration data, not a confirmed backend/API schema.

No claim is made here that the latest branch implementation or live application behavior has been independently tested.

## 8. Items Requiring Team Confirmation

The supplied material does not provide enough information to finalize the following details:

1. The exact fields that the approved Exporter Profile design requires, beyond the general company information and contact details mentioned in the implementation summary.
2. Which specific contact details should be displayed (for example, email, phone, or website).
3. Whether the supplier image represents a company logo, a company photo, or another representative image.
4. Whether rating, review count, lead time, and verification status should appear on the Exporter Profile itself or only in the supplier listing.
5. The backend/API field names and the identifier or relationship used to associate a product with its exporter.
6. The exact backend/API identifiers used to associate a single product with each Price Request and to identify the exporter in a conversation. The requirement that each Price Request is for one product, and that conversations are independent of Price Requests, is defined in Section 6.

These are open confirmation points. No unsupported field definitions, data types, database schema, or API contract are assumed.

## 9. Out of Scope

This task does not include:
- Designing or implementing the Product Details page.
- Designing or implementing the Exporter Profile page.
- Implementing product retrieval, API endpoints, backend services, or database tables.
- Implementing the complete price-request workflow.
- Implementing actual chat delivery or permanent message storage.
- Fixing unrelated navigation, supplier-listing buttons, or dashboard behavior.

## 10. Completion Summary

The JN-147 requirements document:
- Identifies the product information visible in the supplied Product Details screenshots.
- Records the supplier/company information present in the supplied supplier listing and demo data, while distinguishing it from the Exporter Profile fields that still need confirmation.
- States the requirement to show the exporter associated with the selected product.
- Documents the product/exporter context required by the Request a Price and Chat with Exporter entry points.
- Specifies USD as the only permitted currency and Integer as the only permitted type for Available Quantity.
- Requires each Price Request to be associated with exactly one product.
- Specifies that conversations can be started without a Price Request and remain independent of Price Requests.
- Separates supplied implementation information from unresolved team decisions.

This deliverable is requirements documentation only. No source code, UI, backend, API, or database changes are included.
