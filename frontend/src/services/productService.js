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
