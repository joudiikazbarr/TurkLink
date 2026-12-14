 feature/dashboard-branding
import { getCsrfToken } from './authService.js'

const API_BASE_URL = '/api/v1/products'

export class ProductApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ProductApiError'
    this.status = status
  }
}

async function productRequest(path) {
  let response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: { Accept: 'application/json' },
      credentials: 'include',
    })
  } catch {
    throw new ProductApiError(
      'Could not reach the server. Check your connection and try again.',
      0,
    )
  }

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new ProductApiError(
      data.detail || 'Something went wrong. Please try again.',
      response.status,
    )
  }

  return data
}

export function getProducts() {
  return productRequest('/')
}

export function getProductDetails(productId) {
  return productRequest(`/${encodeURIComponent(productId)}/`)
}

export async function createProduct(productData) {
  const formData = new FormData()

  formData.append('name', productData.name)
  formData.append('description', productData.description)
  formData.append('category_id', String(productData.categoryId))
  formData.append('price', productData.price)
  formData.append('currency', 'USD')
  formData.append('available_quantity', String(productData.availableQuantity))
  formData.append('measurement_unit', productData.measurementUnit)
  formData.append('availability', productData.availability)
  formData.append('image', productData.image)

  const csrfToken = getCsrfToken()
  const headers = { Accept: 'application/json' }

  if (csrfToken) {
    headers['X-CSRFToken'] = csrfToken
  }

  let response

  try {
    response = await fetch(`${API_BASE_URL}/`, {
      method: 'POST',
      credentials: 'include',
      headers,
      body: formData,
    })
  } catch {
    throw new Error('The product could not be added because the server is unavailable.')
  }

  let responseBody = null

  try {
    responseBody = await response.json()
  } catch {
    responseBody = null
  }

  if (!response.ok) {
    const error = new ProductApiError(
      getErrorMessage(response.status, responseBody),
      response.status,
    )
    error.responseBody = responseBody
    throw error
  }

  return responseBody
}

function getErrorMessage(status, responseBody) {
  if (typeof responseBody?.detail === 'string' && responseBody.detail.trim()) {
    return responseBody.detail
  }

  if (status === 400) {
    if (typeof responseBody?.message === 'string' && responseBody.message.trim()) {
      return responseBody.message
    }

    if (responseBody && typeof responseBody === 'object') {
      const firstMessage = Object.values(responseBody)
        .flat()
        .find((value) => typeof value === 'string')

      if (firstMessage) return firstMessage
    }

    return 'Please check the product information and try again.'
  }

  if (status === 401) {
    return 'Your session has expired. Please sign in again.'
  }

  if (status === 403) {
    return 'You do not have permission to add products.'
  }

  return 'The product could not be added because of a server error. Please try again.'
}
=======
import { getCsrfToken } from './authService.js'

const API_BASE_URL = '/api/v1/products'

// Error carrying the HTTP status, so the pages can tell "not found" (404)
// apart from other failures.
export class ProductApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ProductApiError'
    this.status = status
  }
}

async function productRequest(path) {
  let response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: { Accept: 'application/json' },
      credentials: 'include',
    })
  } catch {
    throw new ProductApiError(
      'Could not reach the server. Check your connection and try again.',
      0,
    )
  }

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new ProductApiError(
      data.detail || 'Something went wrong. Please try again.',
      response.status,
    )
  }

  return data
}

// Available products, as returned by GET /api/v1/products/ (importers only).
export function getProducts() {
  return productRequest('/')
}

// One product with its exporter profile, from
// GET /api/v1/products/{product_id}/ (importers only).
export function getProductDetails(productId) {
  return productRequest(`/${encodeURIComponent(productId)}/`)
}

// Add a product as the signed-in exporter: POST /api/v1/products/.
// Sent as multipart form data because it includes the image file; the
// field names are the ones ProductCreateSerializer (products/serializers.py)
// expects. Resolves with { message, product } (201).
export async function createProduct(productData) {
  const formData = new FormData()

  formData.append('name', productData.name)
  formData.append('description', productData.description)
  formData.append('category_id', String(productData.categoryId))
  formData.append('price', productData.price)
  formData.append('currency', 'USD')
  formData.append('available_quantity', String(productData.availableQuantity))
  formData.append('measurement_unit', productData.measurementUnit)
  formData.append('availability', productData.availability)
  formData.append('image', productData.image)

  // Django requires the CSRF token on POST requests made with a session.
  // No Content-Type header: the browser sets the multipart boundary.
  const csrfToken = getCsrfToken()
  const headers = { Accept: 'application/json' }

  if (csrfToken) {
    headers['X-CSRFToken'] = csrfToken
  }

  let response

  try {
    response = await fetch(`${API_BASE_URL}/`, {
      method: 'POST',
      credentials: 'include',
      headers,
      body: formData,
    })
  } catch {
    throw new ProductApiError(
      'The product could not be added because the server is unavailable.',
      0,
    )
  }

  const responseBody = await response.json().catch(() => null)

  if (!response.ok) {
    throw new ProductApiError(
      getCreateProductErrorMessage(response.status, responseBody),
      response.status,
    )
  }

  return responseBody
}

function getCreateProductErrorMessage(status, responseBody) {
  if (typeof responseBody?.detail === 'string' && responseBody.detail.trim()) {
    return responseBody.detail
  }

  if (status === 400) {
    // Validation errors come back as { field: ["message", ...] }.
    if (responseBody && typeof responseBody === 'object') {
      const firstMessage = Object.values(responseBody)
        .flat()
        .find((value) => typeof value === 'string')

      if (firstMessage) return firstMessage
    }

    return 'Please check the product information and try again.'
  }

  if (status === 401) {
    return 'Your session has expired. Please sign in again.'
  }

  if (status === 403) {
    return 'You do not have permission to add products.'
  }

  return 'The product could not be added because of a server error. Please try again.'
}
 main
