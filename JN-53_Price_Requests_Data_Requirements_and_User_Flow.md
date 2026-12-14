# JN-53 – Prepare Price Requests Data Requirements and User Flow

## 1. Task Information

- **Task ID:** JN-53
- **Task Title:** Prepare Price Requests Data Requirements and User Flow
- **Responsible:** Frontend
- **Parent Story:** View Received Price Requests

## 2. Purpose

Document the information required to display received price requests to an Exporter and describe the Exporter's user flow for viewing those requests.

This document is limited to the assigned documentation task. It does not specify implementation of price-request submission, product creation, offer comparison, or request processing.

## 3. Price Request Data Requirements

The following fields are required for the received price request details based on the team clarifications:

| Field | Requirement |
|---|---|
| Request ID | Include |
| Request creation date | Include |
| Request status | Include |
| Requested quantity | Include |
| Delivery location | Include |
| Requested delivery date | Include |

### 3.1 Request Status Values

Use the status values currently defined for `rfqs_status_check`:

- `Pending`
- `Offers Received`
- `Pending Review`
- `Accepted`
- `Closed`

### 3.2 Fields Excluded by Team Clarification

Do not include the following in the documented request details:

- Buyer's personal name
- Importing company name
- Message or notes
- Additional details

## 4. Product Data Requirements

The received price request should be associated with its relevant product so the Exporter can identify which product the request concerns.

The Add Product form in the current TurkLink interface contains the following nine fields. These are documented as the product data fields available in the form:

| # | Field | Description |
|---:|---|---|
| 1 | Product Name | Name of the product |
| 2 | Category | Product category |
| 3 | Description | Product description |
| 4 | Price | Product price |
| 5 | Currency | Currency used for the price (the form shows USD by default) |
| 6 | Available Quantity | Quantity available for the product |
| 7 | Measurement Unit | Unit used to measure the quantity (e.g., pieces or meters) |
| 8 | Product Availability | Product availability selection |
| 9 | Product Image | Image associated with the product |

**Scope note:** The nine fields above are confirmed as fields in the Add Product form based on the provided screenshots. The screenshots and team clarifications do not explicitly confirm that every one of these fields must be repeated in the received price request details view. This document records the available product data without assuming an unconfirmed display rule.

## 5. Exporter User Flow

The documented user flow for viewing received price requests is:

1. Exporter logs in.
2. Exporter opens the Dashboard.
3. Exporter opens Received Price Requests.
4. Exporter selects a request to view its details.

## 6. Access Restrictions

- An Exporter can view received price requests associated with their own products.
- Unrelated users must not be able to access those requests.

These access rules are taken from the parent story's acceptance criteria. This task documents the requirement; it does not implement or test authorization.

## 7. Interface Observations

The current Exporter Dashboard includes a **Recent RFQs** section. The observed list displays:

- Product
- RFQ ID
- Category
- Quantity
- Last Updated
- Status
- View action

The observed request details view displays:

- RFQ ID
- Product name
- Category
- Quantity
- Status
- Last Updated

The product details page was observed to display:

- Product ID
- Product name
- Category
- Description
- Price
- Available quantity
- Exporter
- Exporter country

The Add Product form contains the nine fields listed in Section 4.

**Observation note:** Delivery location, requested delivery date, and request creation date are team-confirmed documentation requirements, but they were not visible in the screenshots reviewed during this task.

## 8. Definition of Done Checklist

- [x] Required price request information is documented.
- [x] Product data fields from the Add Product form are documented.
- [x] Exporter user flow is documented.

## 9. Scope Boundary

This task is documentation only. It does not include:

- Implementing the received price requests page.
- Submitting an individual price request.
- Adding or editing a product.
- Comparing offers.
- Accepting, rejecting, or closing requests.
- Implementing or testing access-control logic.
