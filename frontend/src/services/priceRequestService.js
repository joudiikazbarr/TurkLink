import { getCsrfToken } from './authService.js'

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

export async function getReceivedPriceRequests({ status = '', page = 1 } = {}) {
  const params = new URLSearchParams()
  if (status) params.set('status', status)
  if (page) params.set('page', String(page))

  const query = params.toString()
  const url = `/api/v1/price-requests/received/${query ? `?${query}` : ''}`

  let response
  let data
  try {
    response = await fetch(url, {
      method: 'GET',
      credentials: 'include',
      headers: { Accept: 'application/json' },
    })
    data = await response.json().catch(() => null)
  } catch {
    throw new PriceRequestApiError(
      'Could not reach the server. Check your connection and try again.',
      0,
    )
  }

  if (!response.ok) {
    let message = 'Could not load received price requests. Please try again.'
    if (response.status === 401) {
      message = 'Your session has expired. Please sign in again.'
    } else if (response.status === 403) {
      message = 'You do not have permission to view received price requests.'
    } else if (typeof data?.detail === 'string' && data.detail.trim()) {
      message = data.detail
    }
    throw new PriceRequestApiError(message, response.status)
  }

  const isPaginated = data && !Array.isArray(data) && Array.isArray(data.results)
  const items = isPaginated ? data.results : (Array.isArray(data) ? data : [])

  return {
    requests: items.map(mapPriceRequest),
    count: isPaginated ? (data.count ?? items.length) : items.length,
    next: isPaginated ? data.next : null,
    previous: isPaginated ? data.previous : null,
  }
}

export async function listReceivedPriceRequests(options) {
  const result = await getReceivedPriceRequests(options)
  return result.requests
}

export function mapPriceRequest(request) {
  const product = request.product ?? {}
  const importer = request.importer ?? {}

  return {
    id: request.id,
    productName: product.name ?? request.productName ?? request.product_name ?? '',
    productCategory: product.category ?? request.productCategory ?? request.product_category ?? null,
    productImage: product.image ?? product.image_path ?? request.product_image ?? null,
    importerName: importer.contact_person ?? request.importerName ?? request.importer_name ?? '',
    importerCompany: importer.company_name ?? request.importerCompany ?? request.importer_company ?? '',
    importerEmail: importer.email ?? request.importerEmail ?? request.importer_email ?? '',
    quantity: request.quantity,
    requestedAt: request.created_at ?? request.requestedAt ?? request.requested_at ?? null,
    targetPrice: request.target_price ?? request.targetPrice ?? null,
    message: request.message ?? '',
    status: request.status ?? '',
  }
}
