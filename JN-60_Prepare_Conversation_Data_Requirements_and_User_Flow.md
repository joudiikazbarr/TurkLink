# JN-60: Prepare Conversation Data Requirements and User Flow

## 1. Participants

The conversation involves two participants:

-   **Importer:** The user who initiates the conversation. The Importer
    is identified from the currently authenticated user's session. The
    system uses the logged-in user's identity as the Importer
    participant.
-   **Exporter:** The exporter user/account associated with the selected
    product or exporter profile.
    -   **From a Product Details Page:** The system identifies the
        Exporter using the exporter account associated with the selected
        product.
    -   **From an Exporter Profile Page:** The system identifies the
        Exporter using the selected Exporter Profile.

When the conversation is created, it must be linked to the authenticated
Importer and the correct Exporter identified from the entry point.

The Conversation page displays both participants and identifies their
roles.

## 2. Entry Points

The Importer can start a conversation from either of these entry points:

1.  **Product Details Page:** By clicking the **Chat with Exporter**
    button on a product's details page. The Exporter is identified from
    the selected product.
2.  **Exporter Profile Page:** By clicking the **Chat with Exporter**
    button on the exporter's profile. The Exporter is identified from
    the selected profile.

A Price Request is not required before starting or creating the
conversation. The Importer can start the conversation directly from
either entry point.

## 3. Navigation Flow

### Flow A: From Product Details

1.  The Importer signs in to the platform.
2.  The Importer opens the Products page.
3.  The Importer selects a product and opens its Product Details page.
4.  The Importer clicks **Chat with Exporter**.
5.  The system identifies the Importer from the authenticated session.
6.  The system identifies the Exporter associated with the selected
    product.
7.  The system checks whether an existing conversation between the
    authenticated Importer and the selected Exporter already exists.
8.  If an existing conversation is found, the system opens that
    conversation. Otherwise, it creates a new conversation linked to the
    correct participants.
9.  The system opens the Conversation page and displays the correct
    participants and their roles.

### Flow B: From Exporter Profile

1.  The Importer signs in to the platform.
2.  The Importer opens an Exporter Profile.
3.  The Importer clicks **Chat with Exporter**.
4.  The system identifies the Importer from the authenticated session.
5.  The system identifies the Exporter from the selected Exporter
    Profile.
6.  The system checks whether an existing conversation between the
    authenticated Importer and the selected Exporter already exists.
7.  If an existing conversation is found, the system opens that
    conversation. Otherwise, it creates a new conversation linked to the
    correct participants.
8.  The system opens the Conversation page and displays the correct
    participants and their roles.

For both flows, the conversation can be created directly without
submitting a Price Request first.

### Product Owner Decisions

-   **One conversation per Importer-Exporter pair.** Both flows open the
    same conversation for the same Importer and Exporter, whichever
    product or profile they start from.
-   **Unavailable products:** a conversation can be started even when the
    related product is unavailable.
-   **Exporter Profile entry point:** the conversation is started from the
    Exporter Profile with the Exporter's ID alone. No product is
    required. The Exporter Profile data includes `exporterId`, and
    `GET /api/v1/exporters/{exporter_id}/` returns the same profile.
-   **Simultaneous requests (accepted MVP limitation):** no database
    unique constraint is added for the Importer-Exporter pair. Two
    simultaneous first requests for the same pair could therefore create
    two conversations.

## 4. Dependencies

This task depends on:

-   **Register and Sign In:** The Importer must be authenticated so the
    system can identify the correct logged-in user.
-   **Product Details Page:** Required for the product entry point and
    for identifying the Exporter associated with the selected product.
-   **Exporter Profile Page:** Required for the profile entry point and
    for identifying the selected Exporter.

## 5. Scope Note

This document covers participant identification, checking for existing
conversations, conversation creation, entry points, and navigation flow
only.

Sending and receiving messages are outside the scope of this task and
belong to **JN-65 -- Send and Receive Text Messages**.
