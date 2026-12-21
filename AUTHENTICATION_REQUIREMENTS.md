# Authentication Data Requirements and User Flow

**Jira task:** JN-128 — Prepare Authentication Data Requirements and User Flow  
**Parent story:** JN-25 — Register and Sign In as Importer or Exporter  
**Project:** TurkLink

## 1. Purpose and scope

This document records the authentication data fields and user flows relevant to JN-128. It is based on the reviewed frontend files (`src/App.jsx`, `src/App.css`, `src/main.jsx`, and `package.json`) and the acceptance criteria shown in parent story JN-25.

This task is documentation only. It does not implement authentication, change the frontend, or claim that requirements not demonstrated by the reviewed code are already working.

## 2. Authentication data requirements

### 2.1 Registration data

| Data field | Purpose | Evidence in current frontend |
|---|---|---|
| Full Name | Identifies the person registering. | Present in the Sign Up form; required; at most 100 characters after surrounding spaces are removed. |
| Company Name | The Exporter's company. | Shown in the Sign Up form only when Exporter is selected; required for Exporters; at most 150 characters after surrounding spaces are removed. Not shown or sent for Importers. |
| Email Address | User's email address. | Present in both forms; `type="email"` and required. |
| Password | Password supplied by the user during registration. | Present in both forms; `type="password"` and required. |
| Account Role | Identifies the account as Importer or Exporter. | The UI offers both choices; the selected role is held in React state. |

### 2.1.1 Exporter registration (implemented)

The Sign Up form sends `POST /api/v1/auth/register/` (see API_CONTRACTS.md
3.1) with `full_name`, `email`, `password` and `role`, and, for Exporters
only, `company_name`. Full Name and Company Name are trimmed before they
are checked and sent.

- Before sending, the form checks that Full Name is present and at most
  100 characters, and that an Exporter's Company Name is present and at
  most 150 characters. A failed check is shown under the field and
  nothing is sent.
- The backend checks the same rules. Its errors for `full_name` and
  `company_name` are shown under those fields. Any other error, such as
  "An account with this email already exists.", is shown in the form's
  error message, also when field errors are shown at the same time.
- For an Exporter, the backend saves the user, a linked profile and a
  linked company with the Company Name, in one transaction. For an
  Importer, it saves only the user.
- After a successful registration, the form shows "Account created
  successfully. Sign in to continue.", clears Full Name, Company Name
  and Password, keeps the Email Address filled in for signing in, and
  switches to Login.

### 2.2 Sign-in data

| Data field | Purpose | Evidence in current frontend |
|---|---|---|
| Email Address | Identifies the account being accessed. | Present in the Login form; required. |
| Password | Password entered by the user. | Present in the Login form; required. |
| Remember Me | Optional preference shown on the Login form. | Checkbox is present and managed by React state. |

### 2.3 Account roles

The parent story identifies two account roles:

- **Importer**
- **Exporter**

The current frontend displays these choices in the authentication form. However, the reviewed `handleSubmit` function does not save the selected role with the account or retrieve it during login. Role persistence is therefore a requirement to be addressed by the authentication implementation; it is not confirmed by the current code.

## 3. Parent story acceptance criteria

The following requirements are taken from parent story JN-25:

- A user can register and sign in.
- The account role is recorded as Importer or Exporter.
- Invalid credentials show a clear error.
- Protected areas require a valid session.

These are parent-story acceptance criteria. The reviewed frontend code does not demonstrate that all of them are implemented.

## 4. Current frontend behavior observed

Based on `src/App.jsx`:

- The application switches between Login and Sign Up screens.
- Sign Up collects Full Name, Email Address, Password, and an Importer/Exporter selection, and Company Name when Exporter is selected.
- The form inputs are marked as required.
- On Sign Up, the form sends the registration to the backend (see section 2.1.1).
- After registration, the UI displays “Account created successfully. Sign in to continue.” and switches to Login.
- On Login, the current code reads the saved name from `localStorage` (or derives a display name from the email if no saved name exists) and opens the dashboard.
- The current code does not compare the entered password with a stored password or authenticate against a backend.
- The selected account role is not persisted by the reviewed submit handler. The role state starts as `Importer`.
- The current code does not show a clear invalid-credentials error or validate a session before opening the dashboard.
- The `Remember Me` checkbox is displayed and its state is tracked, but the reviewed code does not use that state to persist a login session.

**Important implementation note:** The reviewed behavior is a frontend demonstration, not secure, production-ready authentication. Required form fields do not by themselves establish credential verification, role persistence, or session security.

## 5. User flows

### 5.1 Registration flow — current frontend

1. The user opens the TurkLink authentication page.
2. The user selects **Sign Up**.
3. The user enters Full Name, Email Address, and Password.
4. The user selects **Importer** or **Exporter**. If **Exporter** is selected, the user also enters Company Name.
5. The user submits the form.
6. The frontend checks the fields and sends the registration to the backend, which creates the account (and, for an Exporter, the profile and company).
7. The UI displays a registration confirmation message and returns to the Login view. If the backend refuses the registration, the errors are shown and the form stays on Sign Up.

### 5.2 Login flow — current frontend

1. The user opens the Login view.
2. The user enters Email Address and Password.
3. The user may select **Remember Me**.
4. The user submits the form.
5. The current frontend looks up a saved name using the email-based `localStorage` key, or derives a display name from the email.
6. The current frontend opens the dashboard.

**Current limitation:** The current code does not verify the password. It also does not establish or validate a secure session before opening the dashboard.

### 5.3 Required behavior from parent story

The completed authentication workflow must meet the parent story's acceptance criteria:

1. Users can register and sign in.
2. The account role is recorded as Importer or Exporter.
3. Invalid credentials display a clear error.
4. Protected areas require a valid session.

These requirements should be verified against the eventual authentication implementation. They are not represented as completed functionality in this document.

## 6. Technical evidence reviewed

| File | What it confirms |
|---|---|
| `src/App.jsx` | Authentication form fields, role selection, form submission behavior, and current `localStorage` usage. |
| `src/App.css` | Visual presentation of authentication fields, role options, and Remember Me control. |
| `src/main.jsx` | React application entry point; it does not implement authentication. |
| `package.json` | The listed dependencies include React and React DOM; no authentication or database client dependency is listed. |

## 7. Out of scope

JN-128 is limited to preparing authentication data requirements and user flow documentation. It does not include:

- Implementing or changing Login or Sign Up functionality.
- Integrating a backend authentication provider or database.
- Implementing password storage or password verification.
- Implementing session management or protected-route logic.
- Modifying other team members' files or tasks.

---

**Document status:** Prepared for review against parent story JN-25.
