# JN-102 – Prepare Settings Data Requirements

**Project:** TurkLink B2B Trading Platform  
**Task ID:** JN-102  
**Task Title:** Prepare Settings Data Requirements  
**Parent Story:** JN-100 – Manage User Settings  
**Responsible:** Frontend  
**Task Type:** Documentation Only

---

## 1. Product Owner Decision

**Settings is OUT OF SCOPE for the MVP.**

The Product Owner has decided that the Settings feature (parent story JN-100 – Manage User Settings) is not part of the TurkLink MVP. This document records that decision. It does **not** define Settings data requirements for the MVP.

## 2. What This Decision Means

For the MVP:

- **No settings fields** are defined. No account preferences, preference names, data types, or selectable values are specified.
- **No settings functionality** is required. This includes viewing, updating, and saving account preferences.
- **No settings API requirements** are defined. No settings endpoint is required for the MVP.
- **No database changes** are required for Settings.

Any future Settings work needs a new Product Owner decision on scope and the exact settings, and new requirements documentation.

## 3. Current Project Status (for reference)

This section describes what exists on the `main` branch. It does not add requirements.

| Source | What it currently contains |
|---|---|
| Frontend (`frontend/src/components/Dashboard.jsx`) | A **Settings** item in the sidebar's ACCOUNT group. It opens the generic placeholder page ("This settings view is ready for your trade workflow." with a Back to Dashboard button). No settings fields, inputs, or Save action exist. |
| Backend API | No settings endpoint is implemented. |
| `API_CONTRACTS.md` §13 | Lists `GET /api/v1/settings/` and `PATCH /api/v1/settings/` as Should Have, with no setting fields. Under this decision these endpoints are not MVP requirements. |
| `JN-22_UI_Feature_Data_Requirements.md` | Lists "Exact settings included in the MVP" as an open question. This decision answers it: no settings are included in the MVP. |
| Database (`profiles` table) | Contains the optional columns `phone_number` (shown in the Exporter Profile) and `preferred_language` (in the model, not used by any feature). Neither is a Settings preference, and this decision does not change them. Multi-language Support is also excluded from the MVP (`JN-22_UI_Feature_Data_Requirements.md`). |

**Follow-up for the team (not part of this task):**

- `API_CONTRACTS.md` §13 and the open question in `JN-22_UI_Feature_Data_Requirements.md` could be updated to point to this decision.
- The team may also decide whether the placeholder Settings sidebar item should stay in the MVP interface.

This documentation-only task changes neither file nor any application code.

## 4. Parent Story Acceptance Criteria

The acceptance criteria of JN-100 are **deferred** because the feature is out of MVP scope:

| JN-100 Acceptance Criteria | MVP Status |
|---|---|
| Users can access account settings. | Out of MVP scope (Product Owner decision). |
| Users can update agreed account preferences. | Out of MVP scope. No preferences are agreed or defined. |
| Updated preferences are saved and associated with the correct account. | Out of MVP scope. |

## 5. Dependency

Parent story JN-100 identifies **Register and Sign In** as a dependency. Because Settings is out of MVP scope, nothing depends on it for the MVP.

## 6. Scope

- JN-102 records the Product Owner decision that Settings is out of scope for the MVP.
- No settings fields, functionality, or API requirements are introduced.
- No implementation tasks are created by this document.

## 7. Definition of Done

The JN-102 documentation is complete when:

- The Product Owner decision that Settings is out of MVP scope is documented.
- It is clear that no settings fields, functionality, or API requirements apply to the MVP.
- The documentation is shared with the project team.

**Final Deliverable:** JN-102 documentation recording that Settings is out of scope for the MVP.
