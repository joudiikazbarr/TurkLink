const API_BASE_URL = '/api/v1/auth'

// Read Django's CSRF token from the browser cookies.
export function getCsrfToken() {
  const cookie = document.cookie
    .split('; ')
    .find((row) => row.startsWith('csrftoken='))

  return cookie ? decodeURIComponent(cookie.split('=').slice(1).join('=')) : null
}

// Error carrying the HTTP status, so callers can tell
// "not signed in" (401) apart from other failures.
// fieldErrors maps form fields (fullName, companyName) to backend messages.
// generalMessage is the error that belongs to no field shown with an
// inline error (such as a duplicate email), or '' when there is none.
export class AuthError extends Error {
  constructor(message, status, fieldErrors = {}, generalMessage = message) {
    super(message)
    this.name = 'AuthError'
    this.status = status
    this.fieldErrors = fieldErrors
    this.generalMessage = generalMessage
  }
}

const GENERIC_ERROR = 'Something went wrong. Please try again.'

function firstMessage(value) {
  return Array.isArray(value) ? value[0] : value
}

// Send requests to Django.
async function authRequest(endpoint, options = {}) {
  const csrfToken = getCsrfToken()

  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  }

  if (csrfToken && options.method !== 'GET') {
    headers['X-CSRFToken'] = csrfToken
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
    credentials: 'include',
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    const fieldErrors = {}
    const fullNameError = firstMessage(data.full_name)
    const companyNameError = firstMessage(data.company_name)

    if (fullNameError) fieldErrors.fullName = fullNameError
    if (companyNameError) fieldErrors.companyName = companyNameError

    const hasFieldErrors = Object.keys(fieldErrors).length > 0
    const generalMessage = firstMessage(data.detail)
      || firstMessage(data.non_field_errors)
      || firstMessage(data.email)
      || firstMessage(data.password)
      || firstMessage(data.role)
      || (hasFieldErrors ? '' : GENERIC_ERROR)

    throw new AuthError(
      generalMessage || fullNameError || companyNameError,
      response.status,
      fieldErrors,
      generalMessage
    )
  }

  return data
}

// Register a new account.
export function register({ fullName, companyName, email, password, role }) {
  const normalizedRole = role.toLowerCase()
  const payload = {
    full_name: fullName,
    email,
    password,
    role: normalizedRole,
  }

  if (normalizedRole === 'exporter') {
    payload.company_name = companyName
  }

  return authRequest('/register/', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

// Log in an existing account.
export function login({ email, password, role, rememberMe }) {
  return authRequest('/login/', {
    method: 'POST',
    body: JSON.stringify({
      email,
      password,
      role: role.toLowerCase(),
      remember_me: rememberMe,
    }),
  })
}

// Return the signed-in user ({ email, role, full_name }) if the browser
// holds a valid Django session, or null when signed out. Also makes Django
// set the CSRF cookie needed by the login and logout requests.
export async function getSession() {
  try {
    return await authRequest('/session/', { method: 'GET' })
  } catch (error) {
    if (error.status === 401) return null
    throw error
  }
}

// End the session on the server. A 401 means the session had already ended
// (expired, or signed out in another tab), which counts as success. Any other
// failure (such as a 403 CSRF rejection) is thrown: the session may be alive.
export async function logout() {
  try {
    await authRequest('/logout/', { method: 'POST' })
  } catch (error) {
    if (error.status === 401) return
    throw error
  }
}
