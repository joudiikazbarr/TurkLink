# JN-46 – Prepare Price Request Data Requirements and User Flow

**Project:** TurkLink B2B Trading Platform  
**Jira Task:** JN-46 – Prepare Price Request Data Requirements and User Flow  
**Parent Story (reference only):** JN-44 – Submit an Individual Price Request  
**Task Type:** Documentation  
**Assignee:** Samar Saif Qaid Ghaleb  
**Due Date:** 14 December 2026  
**Jira Status:** Done  
**Definition of Done:** Required inputs and submission flow are documented.

---

## 1. Scope

This document covers the assigned child task JN-46: **Prepare Price Request Data Requirements and User Flow**.

The parent story JN-44 is used only as the requirements reference. Its acceptance criteria state that:

- An Importer can submit a price request for one selected product.
- The request is saved and visible to the relevant Exporter.
- Each product request is independent.

The dependencies listed for the parent story are:

- View Product Details and Exporter Profile.
- Add a Product.

This document describes the data requirements and submission flow needed to support the stated acceptance criteria. It is documentation only and does not implement the price-request feature or add requirements beyond the assigned task and parent-story criteria.

## 2. Requirements Basis

This document is based on:

- JN-46 – Prepare Price Request Data Requirements and User Flow.
- JN-46 Definition of Done: required inputs and submission flow are documented.
- JN-44 – Submit an Individual Price Request, used as the parent-story requirements reference.

## 3. Data Requirements

### 3.1 Required Data Elements

The following data elements are necessary to describe an individual price request under the parent-story acceptance criteria.

| Data Element | Data Type / Representation | Required or Optional | Data Source | Purpose |
|---|---|---|---|---|
| Selected Product | Product reference / identifier | Required | The single product selected by the Importer from the product context | Identifies the one product that the price request concerns. |
| Importer Identity | User or account reference | Required | The signed-in Importer account | Identifies who submitted the request. |
| Relevant Exporter | Exporter or account reference | Required | The Exporter associated with the selected product | Identifies the intended recipient and supports visibility to the relevant Exporter. |
| Price Request Record | Persisted request record associated with the selected product, Importer, and relevant Exporter | Required | Created when the Importer submits the request | Represents the submitted request and allows it to be saved and made visible to the relevant Exporter. |

**Clarification:** The table describes the data associations required by the acceptance criteria. It does not prescribe database column names, a specific identifier format, or additional user-entered form fields.

### 3.2 Selected Product

- Each price request must reference one selected product.
- The selected product provides the context for the request.
- The selected product is also used to identify the relevant Exporter.
- A single request must not combine multiple products.

### 3.3 Importer Identity

- The request must be associated with the Importer who submits it.
- The Importer identity is obtained from the signed-in user context.
- This association identifies the submitting user without requiring an additional identity field to be invented for the form.

### 3.4 Relevant Exporter

- The request must be associated with the Exporter connected to the selected product.
- The relevant Exporter is determined from the selected product context.
- The saved request must be visible to that relevant Exporter, as required by JN-44.

### 3.5 Request Record and Independence

- A submitted price request must be saved as a request record.
- The record must remain associated with its selected product and submitting Importer, and be directed to the relevant Exporter.
- Each product request must be independent.
- A request for another product must be represented as a separate request rather than merged into an existing request for a different product.

### 3.6 Fields Not Specified by the Parent Story

The supplied JN-44 acceptance criteria do not specify additional form fields such as quantity, target price, currency, delivery details, message, or a request-status workflow.

These fields are therefore not defined as required or optional inputs in this document. They must not be treated as requirements for JN-46 based on the available parent-story information.

## 4. Price Request User Flow

### Step 1 – Open the Product Context

1. The Importer accesses a product through the product details page or the relevant Exporter profile.
2. The product context identifies the product for which the Importer intends to submit a price request.

### Step 2 – Select One Product

1. The Importer selects one product.
2. The selected product becomes the subject of the individual price request.
3. Only the selected product is associated with this request.

### Step 3 – Initiate Submission

1. The Importer initiates the price-request submission for the selected product.
2. The application associates the request with the signed-in Importer.
3. The application identifies the relevant Exporter through the selected product.

### Step 4 – Save the Request

1. The application saves the submitted price request as an individual request record.
2. The saved record is associated with the selected product and submitting Importer.
3. The record is associated with the relevant Exporter.

### Step 5 – Make the Request Visible to the Relevant Exporter

1. The saved request is made visible to the Exporter associated with the selected product.
2. The request is associated with the relevant Exporter, not an unrelated Exporter.

### Step 6 – Keep Requests Independent

1. If the Importer submits a request for another product, the application treats it as a separate request.
2. Each request remains associated with its own selected product.
3. A request for one product is not combined with a request for another product.

## 5. Acceptance Criteria Coverage

| JN-44 Parent Story Acceptance Criterion | Documented Coverage |
|---|---|
| An Importer can submit a price request for one selected product. | Sections 3.1–3.2 and User Flow Steps 1–3. |
| The request is saved and visible to the relevant Exporter. | Sections 3.1, 3.4–3.5 and User Flow Steps 4–5. |
| Each product request is independent. | Section 3.5 and User Flow Step 6. |

## 6. Definition of Done Assessment

### Required Inputs

**Status: Completed**

The required data elements are documented with their data type or representation, requirement status, source, and purpose. The documentation is limited to the information supported by the parent-story acceptance criteria.

### Submission Flow

**Status: Completed**

The flow is documented from opening the product context and selecting one product through submission, saving, visibility to the relevant Exporter, and keeping requests independent.

**JN-46 Definition of Done: Completed.**

## 7. Scope Boundary

This task is documentation only. It does not include:

- Implementing the price-request form or submission functionality.
- Defining additional mandatory or optional form fields not specified by the parent story.
- Specifying database column names, API contracts, or a particular storage design.
- Implementing request storage, notifications, or Exporter-side processing.
- Defining a request-status lifecycle.
- Implementing product details, Exporter profiles, or product creation.
- Combining requests for multiple products into one request.

## 8. Conclusion

JN-46 requires the documentation of data requirements and the user flow for an individual price request. Using JN-44 only as the parent-story requirements reference, this document identifies the selected product, submitting Importer, relevant Exporter, and saved request record. It also documents the submission flow and the requirement that each product request remains independent.

The required data elements and submission flow are documented, satisfying the JN-46 Definition of Done without adding functionality or unsupported requirements outside the assigned task.

**Final Documentation Status:** Completed.
