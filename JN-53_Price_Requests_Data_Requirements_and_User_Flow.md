JN-53 – Prepare Price Requests Data Requirements and User Flow

1. Task Information

- Task ID: JN-53
- Task Title: Prepare Price Requests Data Requirements and User Flow
- Responsible: Frontend
- Parent Story: View Received Price Requests

2. Purpose

Document the information required to display received price requests to an Exporter and describe the Exporter's user flow for viewing those requests.

This document is limited to the assigned documentation task. It does not specify implementation of price-request submission, product creation, offer comparison, or request processing.

3. Price Request Data Requirements

The following fields are required for the received price request details based on the team clarifications:

- Request ID: Include the request identifier.
- Request Creation Date: Include the date when the request was created.
- Request Status: Include the current status of the request.
- Requested Quantity: Include the quantity requested by the Importer.
- Delivery Location: Include the requested delivery location.
- Requested Delivery Date: Include the requested delivery date.

3.1 Request ID and RFQ ID Clarification

The required request identifier is documented as Request ID.

The current Exporter interface displays the identifier as RFQ ID in the Recent RFQs section and the request details view.

The relationship between these two labels should follow the project's data model. This document does not assume whether they represent separate fields or the same identifier.

3.2 Request Status Values

Use the status values currently defined for "rfqs_status_check":

- Pending
- Offers Received
- Pending Review
- Accepted
- Closed

3.3 Importer Information and Excluded Fields (Product Owner decisions)

The Product Owner has confirmed the following for received price requests:

Included:

- Importer's personal name: shown, so the Exporter can identify the Importer.

Excluded:

- Importing company name and company details (company details are outside the MVP scope)
- Importer's email address
- Message or notes
- Additional details

This replaces the earlier team clarification, which excluded the buyer's personal name.

4. Product Data Requirements

The received price request should be associated with its relevant product so the Exporter can identify which product the request concerns.

The Add Product form in the current TurkLink interface contains the following nine fields:

1. Product Name: Name of the product.
2. Category: Product category.
3. Description: Product description.
4. Price: Product price.
5. Currency: Currency used for the price (the form shows USD by default).
6. Available Quantity: Quantity available for the product.
7. Measurement Unit: Unit used to measure the quantity (e.g., pieces or meters).
8. Product Availability: Product availability selection.
9. Product Image: Image associated with the product.

Scope Note: The nine fields above are confirmed as fields in the Add Product form based on the provided screenshots. The screenshots and team clarifications do not explicitly confirm that every one of these fields must be repeated in the received price request details view. This document records the available product data without assuming an unconfirmed display rule.

5. Exporter User Flow

The documented user flow for viewing received price requests is:

1. Exporter logs in.
2. Exporter opens the Dashboard.
3. Exporter opens Received Price Requests.
4. Exporter selects a request to view its details.

6. Access Restrictions

- An Exporter can view received price requests associated with their own products.
- Unrelated users must not be able to access those requests.

These access rules are taken from the parent story's acceptance criteria. This task documents the requirement; it does not implement or test authorization.

7. Interface Observations

The current Exporter Dashboard includes a Recent RFQs section. The observed list displays:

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

Observation Notes:

- The interface displays Last Updated, which represents the last update information shown in the observed view. It should not be treated as the Request Creation Date because these are different data fields.
- Request Creation Date, Delivery Location, and Requested Delivery Date are team-confirmed documentation requirements, but they were not visible in the screenshots reviewed during this task.
- The interface labels the displayed request identifier as RFQ ID. The documentation retains Request ID as the required field name and does not assume an unconfirmed relationship between the two labels.

8. Definition of Done Checklist

- Required price request information is documented.
- Product data fields from the Add Product form are documented.
- Exporter user flow is documented.

9. Scope Boundary

This task is documentation only. It does not include:

- Implementing the received price requests page.
- Submitting an individual price request.
- Adding or editing a product.
- Comparing offers.
- Accepting, rejecting, or closing requests.
- Implementing or testing access-control logic.
