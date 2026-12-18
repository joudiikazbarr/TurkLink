JN-71 – Test Text Messaging

Project: TurkLink B2B Trading Platform
Jira Task: JN-71 – Test Text Messaging
Parent Story: JN-65 – Send and Receive Text Messages
Test Method: Manual UI Testing
Test Date: 16 December 2026
Accounts Used: Importer and Exporter
Report Status: Testing Performed – Definition of Done Not Met

---

1. Scope

This report documents the manual tests performed for JN-71.

The parent story JN-65 is used as the requirements reference. Its acceptance criteria state that:

- Conversation participants can send and receive text messages.
- Messages are persisted and remain visible when the conversation is reopened.

The Definition of Done for JN-71 covers:

1. Sending
2. Receiving
3. Persistence
4. Participant access

This task focuses on testing the existing messaging interface. No code changes or additional functionality were implemented as part of this testing activity.

2. Test Environment and Setup

- Application: TurkLink web application.
- One Importer account and one Exporter account were used.
- The initial message test was performed using the Importer account.
- The Exporter account was used to inspect the Messages page.
- The Importer account was used again to revisit the same conversation and check whether the message remained visible.

3. Test Results

3.1 Sending

Steps Performed

1. Signed in using the Importer account.
2. Opened the conversation associated with the product context displayed as "About Anatolia Cotton Fabric".
3. Confirmed that the conversation displayed the Importer and Exporter participant cards.
4. Entered the text "merhaba" in the message composer.
5. Selected Send.

Observed Result

- The "merhaba" message appeared as a message bubble labelled "Samar Ghaleb".
- The message composer was cleared after selecting Send.
- The conversation page displayed the following notice:

"Demo only: messages are shown on this page and are not delivered or saved."

Outcome: PARTIALLY VERIFIED – END-TO-END SENDING NOT CONFIRMED

The message appeared locally in the Importer's conversation interface. However, the explicit demo-only notice states that messages are not delivered or saved.

Therefore, the test confirms that the interface displays the message after the Send action, but it does not demonstrate successful delivery to the Exporter.

3.2 Receiving

Steps Performed

1. Signed in using the Exporter account.
2. Opened the Messages navigation item.

Observed Result

- The Messages page displayed a placeholder card stating:

"This messages view is ready for your trade workflow."

- No conversation list or "merhaba" message was displayed.

Outcome: NOT VERIFIED

The Exporter Messages page did not display the test message. Therefore, receiving the message by the Exporter could not be confirmed.

The placeholder page also prevented verification of the same conversation from the Exporter's side.

3.3 Persistence

Steps Performed

1. Returned to the Importer account.
2. Reopened the same conversation after navigating away from it.
3. Checked whether the previously sent "merhaba" message remained visible.

Observed Result

- The previously displayed "merhaba" message was no longer visible.
- The conversation area displayed "Start the conversation with Exporter."
- The message composer was empty.

Outcome: NOT PASSED

The test message was absent when the conversation was reopened. Therefore, message persistence was not demonstrated.

This does not satisfy the JN-65 acceptance criterion requiring messages to remain visible when a conversation is reopened.

3.4 Participant Access

Steps Performed

1. Confirmed that the Importer account could open the conversation page and view the participant section.
2. Signed in using the Exporter account.
3. Opened the Exporter Messages page.

Observed Result

- The Importer could access the conversation page.
- The Exporter could access the Messages navigation page.
- The Exporter Messages page displayed only a placeholder.
- The Exporter could not access the specific conversation or its message history through the tested interface.

Outcome: PARTIALLY VERIFIED

Access to the Importer conversation page and the Exporter Messages page was observed. However, access by both participants to the same specific conversation could not be verified.

Opening the Messages navigation page alone does not prove that the Exporter can access the conversation.

---

4. Definition of Done Assessment

Sending

Status: Partially Verified

The message appeared locally after selecting Send, but actual delivery to the other participant was not demonstrated.

Receiving

Status: Not Verified

The Exporter Messages page displayed a placeholder and did not show the test message.

Persistence

Status: Not Passed

The message was absent after the Importer reopened the conversation.

Participant Access

Status: Partially Verified

The Importer could open the conversation, and the Exporter could open the Messages page. However, access by both participants to the same conversation was not demonstrated.

---

5. Overall Result

JN-71 Definition of Done is not satisfied based on the available test evidence.

The manual tests did not demonstrate end-to-end message delivery, receipt by the Exporter, message persistence, or full access to the same conversation by both participants.

The current interface displayed an explicit demo-only notice stating that messages are not delivered or saved. In addition, the Exporter Messages page displayed a placeholder rather than a conversation list.

These findings indicate that the tested interface does not currently demonstrate the messaging behavior required by JN-65.

No assumptions are made about backend behavior that was not visible or independently verified.

---

6. Test Evidence

The test observations were recorded during the manual UI testing session.

The following evidence was observed:

- The Importer conversation page displayed the participant cards and demo-only notice.
- The "merhaba" message appeared locally after selecting Send.
- The Exporter Messages page displayed a placeholder instead of a conversation list.
- After reopening the conversation as Importer, the previous message was no longer visible.

No screenshots are attached to this report. The results are documented based on the observations made during the test session.

---

7. Limitations

- Test results are based on visible application behavior during the manual UI session.
- No backend logs, database records, or server-side message delivery records were available for inspection.
- A locally displayed message bubble is not considered proof of successful delivery or persistence.
- The Exporter Messages placeholder prevented verification of message receipt and access to the specific conversation.
- No code or application functionality was modified as part of this task.

---

8. Final Status

Task: JN-71 – Test Text Messaging

Testing Performed: Sending, receiving, persistence, and participant access.

Final Assessment: Not Complete – Definition of Done Not Met.

The message display after sending was observed locally, but end-to-end delivery was not confirmed. Receiving was not verified, persistence was not demonstrated, and participant access to the same conversation was only partially verified.

Further verification is required after the messaging functionality is implemented or made available for testing.
