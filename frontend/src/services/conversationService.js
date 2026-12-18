import { getCsrfToken } from './authService.js'

export class ConversationApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ConversationApiError'
    this.status = status
  }
}

/**
 * Starts (or reopens) the conversation between the signed-in Importer and an
 * Exporter: POST /api/v1/conversations/ (API_CONTRACTS.md 9.2, JN-60).
 * Send exactly one of productId (Product Details) or exporterId (Exporter
 * Profile). The backend returns 201 for a new conversation and 200 when the
 * Importer-Exporter pair already has one.
 */
export async function startConversation({ productId, exporterId } = {}) {
  const hasProduct = productId !== undefined && productId !== null
  const hasExporter = exporterId !== undefined && exporterId !== null
  if (hasProduct === hasExporter) {
    throw new TypeError('Provide exactly one of productId or exporterId.')
  }

  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  }
  const csrfToken = getCsrfToken()
  if (csrfToken) headers['X-CSRFToken'] = csrfToken

  let response
  let data
  try {
    response = await fetch('/api/v1/conversations/', {
      method: 'POST',
      credentials: 'include',
      headers,
      body: JSON.stringify(hasProduct ? { product_id: productId } : { exporter_id: exporterId }),
    })
    data = await response.json().catch(() => null)
  } catch {
    throw new ConversationApiError(
      'Could not reach the server. Check your connection and try again.',
      0,
    )
  }

  if (response.status === 200 || response.status === 201) return data

  let message = 'The conversation could not be started. Please try again.'
  if (response.status === 401
    || (response.status === 403 && data?.detail === 'Authentication credentials were not provided.')) {
    message = 'Your session has expired. Please sign in again.'
  } else if (typeof data?.detail === 'string' && data.detail.trim()) {
    message = data.detail
  } else if (response.status === 403) {
    message = 'You do not have permission to start this conversation.'
  }
  throw new ConversationApiError(message, response.status)
}
