# JN-71 -- Test Text Messaging

## 1. Task Information

  -----------------------------------------------------------------------
  Item                                Details
  ----------------------------------- -----------------------------------
  Project                             TurkLink

  Assigned task                       JN-71 -- Test Text Messaging

  Parent story (reference only)       JN-65 -- Send and Receive Text
                                      Messages

  Responsible                         Development Team

  Test date                           16 December 2026

  Test scope                          Sending, receiving, persistence,
                                      and participant access
  -----------------------------------------------------------------------

## 2. Scope

This document records the tests performed for JN-71 only.

The parent story JN-65 was used only to understand the expected
messaging behavior. No parent-story implementation work, code changes,
or additional functionality were performed as part of this testing task.

The Definition of Done for JN-71 requires testing:

1.  Sending
2.  Receiving
3.  Persistence
4.  Participant access

## 3. Test Environment and Setup

-   TurkLink web application.
-   An Importer account and an Exporter account were available.
-   The initial message test was performed from the Importer account.
-   The Exporter account was then used to inspect the Messages page.
-   The same conversation was revisited from the Importer account to
    check whether the message remained visible.

## 4. Test Results

### 4.1 Sending

**Steps performed**

1.  Signed in using the Importer account.
2.  Opened the conversation associated with the product context shown as
    "About Anatolia Cotton Fabric".
3.  Confirmed that the conversation displayed the Importer and Exporter
    participant cards.
4.  Entered the text `merhaba` in the message composer.
5.  Selected **Send**.

**Observed result**

-   The `merhaba` message appeared as a message bubble labelled "Samar
    Ghaleb".
-   The message composer was cleared after sending.
-   The conversation page displayed the notice: "Demo only: messages are
    shown on this page and are not delivered or saved."

**Outcome: PARTIAL / NOT CONFIRMED AS DELIVERED**

The interface displayed the message locally, but the explicit demo
notice states that messages are not delivered or saved. Therefore, this
observation does not establish successful delivery to the other
participant.

### 4.2 Receiving

**Steps performed**

1.  Signed in using the Exporter account.
2.  Opened the **Messages** navigation item.

**Observed result**

-   The Messages page displayed a placeholder card stating: "This
    messages view is ready for your trade workflow."
-   No conversation list or `merhaba` message was displayed.

**Outcome: NOT VERIFIED / NOT PASSED**

The Exporter Messages page did not show the test message. Message
receipt by the Exporter could not be confirmed.

### 4.3 Persistence

**Steps performed**

1.  Returned to the Importer account.
2.  Reopened the same conversation after navigating away from it.

**Observed result**

-   The previously displayed `merhaba` message was no longer visible.
-   The conversation area displayed "Start the conversation with
    Exporter."
-   The message composer was empty.

**Outcome: NOT PASSED**

The test message was not present when the conversation was revisited.
Persistence was not demonstrated by the tested interface.

### 4.4 Participant Access

**Steps performed**

1.  Confirmed that the Importer account could open the conversation page
    and see the participant section.
2.  Signed in using the Exporter account.
3.  Opened the Exporter **Messages** page.

**Observed result**

-   The Importer could access the conversation page.
-   The Exporter could access the Messages navigation page.
-   The Exporter Messages page showed only a placeholder and did not
    provide the specific conversation or its message history.

**Outcome: PARTIALLY VERIFIED / NOT FULLY CONFIRMED**

Access to the Importer conversation page and the Exporter Messages page
was observed. However, access by the Exporter to the same specific
conversation could not be verified.

## 5. Summary Against the Definition of Done

  -----------------------------------------------------------------------
  Definition of Done item Result                  Evidence-based summary
  ----------------------- ----------------------- -----------------------
  Sending                 Partial; delivery not   Message bubble appeared
                          confirmed               for the Importer, while
                                                  the page stated
                                                  messages are not
                                                  delivered or saved.

  Receiving               Not verified            Exporter Messages page
                                                  showed a placeholder
                                                  and no test message.

  Persistence             Not passed              The message was absent
                                                  after the Importer
                                                  revisited the
                                                  conversation.

  Participant access      Partially verified      Importer opened the
                                                  conversation; Exporter
                                                  opened Messages, but
                                                  could not access the
                                                  specific conversation
                                                  in the tested UI.
  -----------------------------------------------------------------------

## 6. Overall Result

**JN-71 Definition of Done is not fully satisfied in the tested
application state.**

The tests did not demonstrate end-to-end message delivery, receipt,
persistence, or full access to the same conversation by both
participants. The current interface displayed an explicit demo-only
notice and the Exporter Messages page displayed a placeholder.

These results describe only what was observed during the tests. No
assumptions are made about backend behavior that was not visible or
independently verified.

## 7. Evidence Captured

The following screenshots were captured during the test session and are
available in the conversation:

  -----------------------------------------------------------------------
  Evidence                            What it shows
  ----------------------------------- -----------------------------------
  Evidence 1 -- Importer conversation Conversation page, participant
                                      cards, existing demo message, and
                                      demo-only notice.

  Evidence 2 -- Importer message      `merhaba` entered in the message
  composed                            composer before sending.

  Evidence 3 -- After selecting Send  `merhaba` displayed as a message
                                      bubble and composer cleared;
                                      demo-only notice remains visible.

  Evidence 4 -- Exporter dashboard    Exporter account successfully
                                      signed in.

  Evidence 5 -- Exporter Messages     Messages placeholder; no
  page                                conversation or test message
                                      displayed.

  Evidence 6 -- Importer conversation Previous `merhaba` message absent;
  reopened                            "Start the conversation with
                                      Exporter" displayed.

  Evidence 7 -- Exporter Messages     Messages placeholder remains; no
  page rechecked                      specific conversation is available
                                      in that view.
  -----------------------------------------------------------------------

## 8. Limitations

-   The test results are based on the visible application behavior and
    screenshots captured during this session.
-   No backend logs, database records, or server-side message delivery
    records were available for inspection.
-   A locally displayed message bubble is not treated as proof of
    delivery or persistence.
-   No code or application functionality was modified as part of this
    task.

## 9. Final Status

**Testing performed:** Sending, receiving, persistence, and participant
access.

**Final assessment:** The required test areas were examined, but the
Definition of Done cannot be marked complete because receiving,
persistence, and full participant access were not demonstrated, and
sending was only observed locally.

**Task:** JN-71 -- Test Text Messaging
