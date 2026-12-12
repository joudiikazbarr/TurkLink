import { getCsrfToken } from './authService.js'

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
  const headers = {}

  if (csrfToken) {
    headers['X-CSRFToken'] = csrfToken
  }

  let response

  try {
    response = await fetch('/api/v1/products/', {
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
    const error = new Error(getErrorMessage(response.status, responseBody))
    error.status = response.status
    error.responseBody = responseBody
    throw error
  }

  return responseBody
}

function getErrorMessage(status, responseBody) {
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
