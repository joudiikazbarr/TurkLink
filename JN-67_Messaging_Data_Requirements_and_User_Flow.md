JN-67 – Prepare Messaging Data Requirements and User Flow

1. Task Information

- Task ID: JN-67
- Task Title: Prepare Messaging Data Requirements and User Flow
- Responsible: Frontend
- Parent Story: JN-65 – Send and Receive Text Messages

2. Purpose and Scope

Document the data fields required for messaging, the sender information, and the user flow for sending and receiving text messages.

This task is limited to documentation. It does not include implementing messaging functionality.

The documentation is based on the parent story's acceptance criteria:

- Conversation participants can send and receive text messages.
- Messages are persisted and remain visible when the conversation is reopened.

3. Observed Interface

The following details were observed in the current TurkLink website:

- A product details page provides a Chat with Exporter action.
- Selecting this action opens a conversation page.
- The conversation page displays the product context: About Premium Cotton Fabric.
- The Participants section displays:
  - Samar Ghaleb – Importer (You)
  - Anatolia Textiles – Exporter
- The message composer displays the placeholder Type a message... and a Send button.
- After sending the test message "Hello", it appeared in a message bubble labelled Samar Ghaleb.
- The page displays the following notice: Demo only: messages are shown on this page and are not delivered or saved.
- The Messages navigation item currently opens a general placeholder page rather than displaying a conversation list.

4. Messaging Data Requirements

The following fields describe the data needed to support conversations and text messages. Their presence in the current implementation has not been confirmed unless explicitly stated in the interface observations.

4.1 Conversation Information

- Conversation ID: Uniquely identifies each conversation.
- Related Product: Identifies the product associated with the conversation, when the conversation is started from a product.
- Participants: Identifies the Importer and Exporter involved in the conversation.
- Participant Roles: Identifies whether each participant is an Importer or Exporter.
- Conversation Creation Date/Time: Records when the conversation was created.

4.2 Message Information

- Message ID: Uniquely identifies each message.
- Conversation ID: Associates the message with its conversation.
- Message Text: Stores the text written by the participant.
- Sender ID: Identifies the participant who sent the message.
- Sender Name: Identifies the sender by name.
- Sender Role: Identifies whether the sender is an Importer or Exporter.
- Sent Date/Time: Records when the message was sent.

These fields describe the information required to support message identification, sender information, conversation association, and message history. They are data requirements, not confirmation that the current demo implements or stores them.

4.3 Sender Information

The current interface displays the participants' names and roles:

- Importer: Samar Ghaleb
- Exporter: Anatolia Textiles

The message bubble displays the sender's name, as observed with the test message.

A separate sender ID and sender role displayed on each message were not observed in the current interface. The sender role remains a documented data requirement.

5. User Flow

5.1 Sending a Message

1. The user signs in to TurkLink.
2. The user opens Products.
3. The user selects a product and opens View Details.
4. The user selects Chat with Exporter.
5. TurkLink opens the conversation page associated with the product.
6. The page displays the product context and conversation participants.
7. The user enters text in Type a message....
8. The user selects Send.
9. The sent message appears in the conversation with the sender's name.

5.2 Receiving a Message

1. A conversation participant sends a text message.
2. The other participant opens the corresponding conversation.
3. The received message should be displayed in the conversation with its sender information.

Note: This flow describes the expected messaging behavior based on JN-65. Actual message delivery between participants was not verified in the current demo.

5.3 Reopening an Existing Conversation

1. The user opens the Messages section.
2. The user selects an existing conversation.
3. The conversation should display its previous messages.

Note: The parent story requires messages to remain visible when a conversation is reopened. This behavior could not be verified because the current Messages navigation item opens a placeholder page rather than a conversation list.

6. Test Observations and Limitations

6.1 Conversation Interface

- Opening a conversation from a product: Observed.
- Displaying product context: Observed.
- Displaying conversation participants and roles: Observed.

6.2 Message Composer

- Entering text in the message composer: Observed.
- Selecting Send: Observed.
- Displaying the test message in a message bubble: Observed.
- Displaying the sender's name: Observed.

6.3 Message Delivery and Persistence

- Delivering messages to the other participant: Not verified.
- Saving messages: Not working in the current demo, according to the displayed notice.
- Reopening a conversation and viewing previous messages: Not verifiable through the current interface.
- Displaying a conversation list in the Messages section: Not available in the observed interface.

Important: The current interface explicitly states that demo messages are not delivered or saved. Therefore, the observed message bubble does not prove that actual message delivery or persistence is implemented.

7. Definition of Done Checklist

- Required message fields are documented.
- Sender information is documented.
- Messaging user flow is documented.

8. Scope Boundary

This task is documentation only. It does not include:

- Implementing message sending or receiving.
- Implementing message persistence.
- Implementing the conversation list.
- Implementing message notifications.
- Modifying the conversation creation process covered by JN-58.
- Testing or implementing backend messaging functionality.

9. Conclusion

The messaging data requirements, sender information, and expected user flows have been documented based on the JN-65 acceptance criteria and the currently observed interface.

The current interface demonstrates a basic message composer and a sender-labelled message bubble. However, actual message delivery, message persistence, and reopening conversations with previous message history have not been demonstrated.

These limitations are clearly distinguished from the required behavior in JN-65. No implementation or functionality changes are included in this documentation task.
