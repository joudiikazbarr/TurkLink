# JN-67 – Prepare Messaging Data Requirements and User Flow

## 1. Task Scope

**Parent story:** JN-65 – Send and Receive Text Messages  
**Task:** JN-67 – Prepare Messaging Data Requirements and User Flow  
**Responsible:** Frontend  
**Definition of Done:** Message fields, sender information, and messaging flow are documented.

This document covers only the documentation required by JN-67. It does not implement messaging functionality.

## 2. Observed Interface

The following details were observed in the TurkLink website:

- A product details page provides a **Chat with Exporter** action.
- Selecting it opens a conversation page.
- The conversation page displays the product context: **About Premium Cotton Fabric**.
- The participants section displays:
  - **Samar Ghaleb** – Importer (You)
  - **Anatolia Textiles** – Exporter
- The message composer displays the placeholder **Type a message...** and a **Send** button.
- After sending the test message `Hello`, it appeared in a message bubble labelled **Samar Ghaleb**.
- The page displays this notice: **Demo only: messages are shown on this page and are not delivered or saved.**
- The **Messages** navigation item currently opens a general placeholder page; it does not show a conversation list.

## 3. Messaging Data Requirements

### 3.1 Conversation information

| Field | Purpose | Evidence / status |
|---|---|---|
| Conversation ID | Identifies a conversation uniquely | Required data requirement; not visible in the tested UI |
| Related product | Shows which product the conversation concerns | Observed: Premium Cotton Fabric |
| Participants | Identifies the participants in the conversation | Observed in the Participants section |
| Participant role | Distinguishes Importer and Exporter | Observed |
| Created date/time | Records when the conversation started | Not visible in the tested UI |

### 3.2 Message information

| Field | Purpose | Evidence / status |
|---|---|---|
| Message ID | Identifies each message uniquely | Required data requirement; not visible in the tested UI |
| Conversation ID | Connects the message to its conversation | Required data requirement; not visible in the tested UI |
| Message text | Stores the content written by the participant | Observed through the composer and test message |
| Sender | Identifies who sent the message | Observed: message bubble labelled Samar Ghaleb |
| Sender role | Identifies whether the sender is Importer or Exporter | Participant roles are displayed; role was not shown on the message bubble |
| Sent date/time | Shows when the message was sent | Not visible in the tested UI |

### 3.3 Sender information

The interface currently displays each participant's name and role:

- Importer: Samar Ghaleb
- Exporter: Anatolia Textiles

The message bubble displays the sender name. A separate sender ID and sender role on each message were not visible during the test.

## 4. User Flow

### Start a conversation from a product

1. The user signs in to TurkLink.
2. The user opens **Products**.
3. The user selects a product and opens **View Details**.
4. The user selects **Chat with Exporter**.
5. TurkLink opens the conversation page for that product.
6. The page displays the product context and conversation participants.
7. The user enters text in **Type a message...**.
8. The user selects **Send**.
9. The sent message appears in the conversation with the sender's name.

### Reopen an existing conversation

The parent-story requirement is that participants can reopen a conversation and see previously sent messages. This could not be verified in the current interface: the **Messages** page displays a placeholder rather than a conversation list.

## 5. Test Observations and Limitations

| Check | Result |
|---|---|
| Open a conversation from a product | Observed working |
| Display product context | Observed |
| Display conversation participants and roles | Observed |
| Enter and send a test message | Test message appeared in the conversation |
| Identify the sender | Sender name appeared on the message bubble |
| Deliver messages to the other participant | Not verified; the page states messages are demo-only |
| Save messages | Not working in the current demo; the page states messages are not saved |
| Reopen a conversation and see message history | Not verifiable; Messages currently displays a placeholder |

**Important:** The current UI explicitly states that demo messages are not delivered or saved. Therefore, message delivery and persistence are documented as limitations of the current interface, not as completed functionality.

## 6. Summary

The required message fields, sender information, and the observed user flow from a product to a conversation have been documented. The current interface demonstrates a basic message composer and sender-labelled message bubble, but it does not demonstrate actual message delivery, persistence, or reopening message history.

These observations are provided for JN-67 documentation only. No implementation or changes to the website are included.
