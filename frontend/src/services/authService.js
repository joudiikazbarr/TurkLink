export function getCsrfToken() {
  const csrfCookie = document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith('csrftoken='))

  return csrfCookie ? decodeURIComponent(csrfCookie.split('=').slice(1).join('=')) : null
}
