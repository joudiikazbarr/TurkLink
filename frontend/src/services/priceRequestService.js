import { getCsrfToken } from './authService.js'
import { receivedPriceRequestFixtures } from '../data/receivedPriceRequests.js'

export class PriceRequestApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'PriceRequestApiError'
    this.status = status
  }
}

const SUBMIT_TIMEOUT_MS = 15000

export async function submitPriceRequest({ product_id, quantity, target_price, message }) {
  const csrfToken = getCsrfToken()
  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  }

  if (csrfToken) headers['X-CSRFToken'] = csrfToken

  const body = { product_id, quantity }
  if (target_price !== undefined) body.target_price = target_price
  if (message !== undefined) body.message = message

  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), SUBMIT_TIMEOUT_MS)
  let response
  let data
  try {
    response = await fetch('/api/v1/price-requests/', {
      method: 'POST',
      credentials: 'include',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    })
    data = await response.json().catch(() => null)
  } catch {
    throw new PriceRequestApiError(
      controller.signal.aborted
        ? 'The request timed out. It may already have reached the server, so check before submitting again.'
        : 'Could not reach the server. Check your connection and try again.',
      0,
    )
  } finally {
    window.clearTimeout(timeoutId)
  }

  if (response.status !== 201) {
    let message = 'The price request could not be submitted. Please try again.'
    if (typeof data?.detail === 'string' && data.detail.trim()) {
      const isAuthenticationError = response.status === 401

        || (response.status === 403 && data.detail === 'Authentication credentials were not provided.')

      message = isAuthenticationError

        ? 'Your session has expired. Please sign in again.'

        : data.detail

    } else if (response.status === 400) {
      const fieldErrors = data && typeof data === 'object'
        ? Object.entries(data).flatMap(([field, value]) => {
          const messages = Array.isArray(value) ? value : [value]
          return messages
            .filter((item) => typeof item === 'string' && item.trim())
            .map((item) => `${field}: ${item}`)
        })
        : []
      message = fieldErrors.join(' ') || 'Please check your input and try again.'
    } else if (response.status === 401) {
      message = 'Your session has expired. Please sign in again.'
    } else if (response.status === 403) {
      message = 'You do not have permission to submit price requests.'
    }
    throw new PriceRequestApiError(message, response.status)
  }

  return data
}

/**
 * @typedef {import('../types/priceRequest.js').ReceivedPriceRequest} ReceivedPriceRequest
 */

/**
 * Lists received requests using the temporary frontend fixture adapter.
 * TODO: Replace this adapter with the agreed authenticated backend endpoint
 * and map its response to the ReceivedPriceRequest view model. The endpoint
 * and response shape are not yet defined by the backend implementation.
 *
 * @returns {Promise<ReceivedPriceRequest[]>}
 */
export async function listReceivedPriceRequests() {
  // Simulate network latency so the loading state is visible in the prototype.
  await new Promise((resolve) => window.setTimeout(resolve, 300))
  return receivedPriceRequestFixtures.map((request) => ({ ...request }))
}

/**
 * Maps the anticipated backend snake_case fields to the frontend view model.
 * The API call is not enabled; confirm the response contract with Backend
 * before using this mapper with live data.
 *
 * @param {Object} request
 * @returns {ReceivedPriceRequest}
 */
export function mapPriceRequest(request) {
  return {
    id: request.id,
    productName: request.product_name,
    productCategory: request.product_category,
    importerName: request.importer_name,
    quantity: request.quantity,
    requestedAt: request.requested_at,
    targetPrice: request.target_price,
    message: request.message,
    status: request.status,
  }
}

// TODO: Connect the real GET /api/v1/price-requests/received/ call here once
// Backend confirms the endpoint and response fields. Keep credentials included
// and map each response record with mapPriceRequest; do not replace the mock
// adapter before that contract is agreed.
