const API_BASE_URL = '/api/v1/auth'

// Read Django's CSRF token from the browser cookies.
function getCSRFToken() {
  const cookie = document.cookie
    .split('; ')
    .find((row) => row.startsWith('csrftoken='))

  return cookie ? decodeURIComponent(cookie.split('=')[1]) : null
}

// Send requests to Django.
async function authRequest(endpoint, options = {}) {
  const csrfToken = getCSRFToken()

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
    throw new Error(
      data.detail ||
      data.non_field_errors?.[0] ||
      data.email?.[0] ||
      data.password?.[0] ||
      data.role?.[0] ||
      'Something went wrong. Please try again.'
    )
  }

  return data
}

// Register a new account.
export function register({ fullName, email, password, role }) {
  return authRequest('/register/', {
    method: 'POST',
    body: JSON.stringify({
      full_name: fullName,
      email,
      password,
      role: role.toLowerCase(),
    }),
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