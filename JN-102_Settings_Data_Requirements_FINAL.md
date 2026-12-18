# JN-102 – Prepare Settings Data Requirements

**Project:** TurkLink B2B Trading Platform  
**Task ID:** JN-102  
**Task Title:** Prepare Settings Data Requirements  
**Parent Story:** JN-100 – Manage User Settings  
**Responsible:** Frontend  
**Task Type:** Documentation Only

---

## 1. Objective

Document the data requirements for accessing account settings, updating agreed account preferences, and saving the updated preferences for the correct user account.

This document is limited to JN-102 and is based only on the requirements and dependency stated in parent story JN-100.

## 2. Required Data and Inputs

### 2.1 User and Account Identification

- **Authenticated User:** The user who has successfully registered or signed in.
- **User/Account ID:** Identifies the account whose settings are being accessed and updated.

The settings and preference updates must be associated with the correct authenticated user account.

### 2.2 Available Account Preferences

- The Settings interface must provide access to the account preferences agreed for the project.
- The current value of each available preference must be identifiable.
- Only agreed account preferences are included in this task.

**Requirement boundary:** The provided JN-100 story does not list individual preference names, data types, or selectable values. These details must follow the settings agreed by the project and must not be invented in this document.

**Current project status (checked against the `main` branch):** No account preferences are currently defined in the project.

| Source | What it currently contains |
|---|---|
| Frontend (`frontend/src/components/Dashboard.jsx`) | A **Settings** item in the sidebar's ACCOUNT group. Selecting it opens the generic placeholder page ("This settings view is ready for your trade workflow." with a Back to Dashboard button). No settings fields, inputs, current values, or Save action exist. |
| Backend API | No settings endpoint is implemented. `API_CONTRACTS.md` §13 defines `GET /api/v1/settings/` and `PATCH /api/v1/settings/` (Should Have) but does not list any setting fields. |
| Database (`profiles` table) | Contains `phone_number` (`varchar(30)`, optional) and `preferred_language` (`varchar(10)`, optional). No document identifies either as an agreed Settings preference. Multi-language Support is excluded from the MVP (`JN-22_UI_Feature_Data_Requirements.md`), so `preferred_language` must not be treated as an agreed preference unless the Product Owner confirms it. |

`JN-22_UI_Feature_Data_Requirements.md` lists "Exact settings included in the MVP" as an open question. Preference names, values, and input types can therefore be documented only after the team agrees on them.

### 2.3 Preference Update Inputs

For an update, the required information is:

- **Preference Identifier:** Identifies the agreed preference selected by the user.
- **Updated Preference Value:** The new value selected or entered for that preference.

## 3. Displayed Information

The account Settings interface must display:

- The account preferences available to the authenticated user.
- The current value of each available preference.
- The updated value after it has been saved successfully.

The displayed settings and saved preference values must belong to the authenticated user's account.

## 4. Required Settings Operations

| Operation | Description |
|---|---|
| Access Account Settings | Allows an authenticated user to open their account settings. |
| View Available Preferences | Displays the agreed preferences available for the account. |
| View Current Values | Shows the current value of each available preference. |
| Update Preference | Allows the user to change an agreed preference. |
| Save Preferences | Saves the updated preference value for the correct account. |
| Display Updated Values | Shows the saved preference value when settings are viewed. |

## 5. User Flow

### Step 1: Register or Sign In

The user registers or signs in to the platform.

### Step 2: Access Account Settings

The authenticated user opens the account Settings interface.

### Step 3: View Available Preferences

The user views the agreed account preferences and their current values.

### Step 4: Update a Preference

The user selects an available preference and provides its updated value.

### Step 5: Save the Updated Preference

The user saves the change. The updated value is associated with the correct authenticated user account.

### Step 6: View the Saved Preference

The user views the account settings and sees the saved preference value.

## 6. Parent Story Acceptance Criteria Alignment

This section maps the JN-102 documentation directly to the three acceptance criteria of JN-100.

| JN-100 Acceptance Criteria | JN-102 Documentation Coverage |
|---|---|
| Users can access account settings. | Sections 2, 3, 4, and 5 document authenticated account identification and access to the Settings interface. |
| Users can update agreed account preferences. | Sections 2.2, 2.3, 4, and 5 document the agreed preferences and the update flow. |
| Updated preferences are saved and associated with the correct account. | Sections 2.1, 3, 4, and 5 document saving updated values and associating them with the authenticated user account. |

## 7. Dependency

Parent story JN-100 identifies the following dependency:

- **Register and Sign In:** Provides the authenticated user identity required to access and update the correct account settings.

## 8. Scope

- JN-102 covers documentation of account settings data requirements only.
- JN-100 is the source of the acceptance criteria and dependency.
- The documented user is referred to as **User**, as stated in the parent story. No additional restriction to Importer or Exporter is introduced.
- Only account preferences agreed for the project are in scope.
- Individual preference names, types, and selectable values are not specified in the provided parent story and must be taken from the project's agreed settings definition.
- No agreed preferences are currently defined in the frontend, backend, or API contract (see Section 2.2), so none are listed in this document.
- No unrelated settings, additional account-management features, or implementation tasks are added.

## 9. Definition of Done

The JN-102 documentation is complete when:

- The required data and inputs for account settings are documented.
- The available agreed preferences and displayed information are documented.
- The preference update and save flow is documented.
- The documentation covers all three acceptance criteria of parent story JN-100.
- The documentation is shared with the project team.

**Final Deliverable:** Settings Data Requirements documentation for JN-102.
