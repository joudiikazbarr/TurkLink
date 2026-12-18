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

export function getProducts(filters = {}) {
  const params = new URLSearchParams()
  const allowedScopes = ['all', 'suppliers', 'rfqs']

  if (filters.scope && !allowedScopes.includes(filters.scope)) {
    throw new TypeError('Invalid product search scope.')
  }

  if (filters.search?.trim()) params.set('search', filters.search.trim())
  if (filters.scope) params.set('scope', filters.scope)

  const query = params.toString()
  return productRequest(`/${query ? `?${query}` : ''}`)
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

export function getMyProducts() {
  return productRequest('/my/')
}

// Sends a PATCH or DELETE for one of the signed-in exporter's products.
// Returns the parsed response body; throws ProductApiError on failure.
async function changeProductRequest(method, productId, body, action) {
  const csrfToken = getCsrfToken()
  const headers = { Accept: 'application/json' }

  if (csrfToken) {
    headers['X-CSRFToken'] = csrfToken
  }

  let response

  try {
    response = await fetch(`${API_BASE_URL}/${encodeURIComponent(productId)}/`, {
      method,
      credentials: 'include',
      headers,
      body,
    })
  } catch {
    throw new ProductApiError(
      `The product could not be ${action} because the server is unavailable.`,
      0,
    )
  }

  const responseBody = await response.json().catch(() => null)

  if (!response.ok) {
    throw new ProductApiError(
      getChangeErrorMessage(response.status, responseBody, action),
      response.status,
    )
  }

  return responseBody
}

export function updateProduct(productId, productData) {
  const formData = new FormData()

  formData.append('name', productData.name)
  formData.append('description', productData.description)
  formData.append('category_id', String(productData.categoryId))
  formData.append('price', String(productData.price))
  formData.append('currency', 'USD')
  formData.append('available_quantity', String(productData.availableQuantity))
  formData.append('measurement_unit', productData.measurementUnit)
  formData.append('availability', productData.availability)

  // The image is optional when editing: send it only when a new one was chosen.
  if (productData.image) {
    formData.append('image', productData.image)
  }

  return changeProductRequest('PATCH', productId, formData, 'updated')
}

export function deleteProduct(productId) {
  return changeProductRequest('DELETE', productId, undefined, 'deleted')
}

function getChangeErrorMessage(status, responseBody, action) {
  if (typeof responseBody?.detail === 'string' && responseBody.detail.trim()) {
    return responseBody.detail
  }

  if (status === 400 && responseBody && typeof responseBody === 'object') {
    const firstMessage = Object.values(responseBody)
      .flat()
      .find((value) => typeof value === 'string')

    if (firstMessage) return firstMessage

    return 'Please check the product information and try again.'
  }

  if (status === 401) {
    return 'Your session has expired. Please sign in again.'
  }

  if (status === 403) {
    return 'You do not have permission to change this product.'
  }

  return `The product could not be ${action} because of a server error. Please try again.`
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
