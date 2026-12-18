import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'

import {
  PriceRequestApiError,
  getReceivedPriceRequests,
  submitPriceRequest,
} from './priceRequestService.js'

const originalFetch = globalThis.fetch
const originalDocument = globalThis.document
const originalWindow = globalThis.window

function mockResponse(status, data) {
  return {
    status,
    ok: status >= 200 && status < 300,
    json: async () => data,
  }
}

beforeEach(() => {
  globalThis.document = { cookie: '' }
  globalThis.window = {
    setTimeout,
    clearTimeout,
  }
})

afterEach(() => {
  globalThis.fetch = originalFetch
  globalThis.document = originalDocument
  globalThis.window = originalWindow
})

test('returns data for HTTP 201 success', async () => {
  const responseData = { id: 42, status: 'pending' }
  let request
  globalThis.fetch = async (url, options) => {
    request = { url, options }
    return mockResponse(201, responseData)
  }

  const result = await submitPriceRequest({
    product_id: 7,
    quantity: 3,
    target_price: 25,
    message: 'Please quote',
  })

  assert.deepEqual(result, responseData)
  assert.equal(request.url, '/api/v1/price-requests/')
  assert.equal(request.options.method, 'POST')
  assert.equal(request.options.credentials, 'include')
})

test('maps HTTP 400 field validation errors', async () => {
  globalThis.fetch = async () => mockResponse(400, {
    quantity: ['This field must be greater than zero.'],
    product_id: 'Invalid product.',
  })

  await assert.rejects(
    submitPriceRequest({ product_id: 7, quantity: 0 }),
    (error) => error instanceof PriceRequestApiError
      && error.status === 400
      && error.message.includes('quantity: This field must be greater than zero.')
      && error.message.includes('product_id: Invalid product.'),
  )
})

test('maps HTTP 403 permission errors', async () => {
  globalThis.fetch = async () => mockResponse(403, {
    detail: 'You do not have permission to submit price requests.',
  })

  await assert.rejects(
    submitPriceRequest({ product_id: 7, quantity: 3 }),
    (error) => error instanceof PriceRequestApiError
      && error.status === 403
      && error.message === 'You do not have permission to submit price requests.',
  )
})

test('reports an expired session for 401 and 403 authentication responses', async () => {
  globalThis.fetch = async () => mockResponse(401, { detail: 'Authentication credentials were not provided.' })

  await assert.rejects(
    submitPriceRequest({ product_id: 7, quantity: 3 }),
    (error) => error.status === 401
      && error.message === 'Your session has expired. Please sign in again.',
  )

  globalThis.fetch = async () => mockResponse(403, {
    detail: 'Authentication credentials were not provided.',
  })

  await assert.rejects(
    submitPriceRequest({ product_id: 7, quantity: 3 }),
    (error) => error.status === 403
      && error.message === 'Your session has expired. Please sign in again.',
  )
})

test('adds the CSRF token header and omits it when no cookie exists', async () => {
  globalThis.document.cookie = 'theme=dark; csrftoken=csrf%2Ftoken%3D'
  let firstOptions
  globalThis.fetch = async (_url, options) => {
    firstOptions = options
    return mockResponse(201, {})
  }

  await submitPriceRequest({ product_id: 7, quantity: 3 })
  assert.equal(firstOptions.headers['X-CSRFToken'], 'csrf/token=')

  globalThis.document.cookie = ''
  let secondOptions
  globalThis.fetch = async (_url, options) => {
    secondOptions = options
    return mockResponse(201, {})
  }

  await submitPriceRequest({ product_id: 7, quantity: 3 })
  assert.equal(secondOptions.headers['X-CSRFToken'], undefined)
})

test('maps network failures to a status-zero API error', async () => {
  globalThis.fetch = async () => {
    throw new Error('connection reset')
  }

  await assert.rejects(
    submitPriceRequest({ product_id: 7, quantity: 3 }),
    (error) => error instanceof PriceRequestApiError
      && error.status === 0
      && error.message === 'Could not reach the server. Check your connection and try again.',
  )
})

test('aborts after 15 seconds and reports timeout', async () => {
  let timeoutDelay
  let abortCallback
  globalThis.window = {
    setTimeout(callback, delay) {
      timeoutDelay = delay
      abortCallback = callback
      return 1
    },
    clearTimeout() {},
  }

  globalThis.fetch = async (_url, options) => {
    abortCallback()
    assert.equal(options.signal.aborted, true)
    throw new Error('aborted')
  }

  await assert.rejects(
    submitPriceRequest({ product_id: 7, quantity: 3 }),
    (error) => error.status === 0
      && error.message.includes('timed out'),
  )
  assert.equal(timeoutDelay, 15000)
})

test('does not automatically retry failed requests', async () => {
  let fetchCount = 0
  globalThis.fetch = async () => {
    fetchCount += 1
    throw new Error('offline')
  }

  await assert.rejects(
    submitPriceRequest({ product_id: 7, quantity: 3 }),
  )
  assert.equal(fetchCount, 1)
})

test('loads received price requests from the unpaginated backend list', async () => {
  let request
  globalThis.fetch = async (url, options) => {
    request = { url, options }
    // Shape returned by GET /api/v1/price-requests/received/ on main.
    return mockResponse(200, [{
      id: 12,
      product_id: 7,
      product_name: 'Cotton Fabric',
      product_category: 'Textiles & Fabrics',
      importer_name: 'Aylin Demir',
      quantity: 3000,
      target_price: '4.20',
      message: 'Please quote',
      requested_at: '2026-12-12T10:30:00Z',
      status: 'pending',
    }])
  }

  const result = await getReceivedPriceRequests()

  assert.equal(request.url, '/api/v1/price-requests/received/')
  assert.equal(request.options.method, 'GET')
  assert.equal(request.options.credentials, 'include')
  assert.deepEqual(result.requests, [{
    id: 12,
    productName: 'Cotton Fabric',
    productCategory: 'Textiles & Fabrics',
    productImage: null,
    importerName: 'Aylin Demir',
    quantity: 3000,
    requestedAt: '2026-12-12T10:30:00Z',
    targetPrice: '4.20',
    status: 'pending',
  }])
})

test('does not map importer company, email or the request message', async () => {
  globalThis.fetch = async () => mockResponse(200, [{
    id: 8,
    product_name: 'Fabric',
    importer_name: 'Emre Kaya',
    importer_company: 'Northstar',
    importer_email: 'emre@example.com',
    message: 'Hello',
    quantity: 500,
    status: 'offers_received',
  }])

  const result = await getReceivedPriceRequests()
  const [mapped] = result.requests

  assert.equal(mapped.importerName, 'Emre Kaya')
  assert.equal(mapped.status, 'offers_received')
  for (const field of ['importerCompany', 'importerEmail', 'message']) {
    assert.equal(field in mapped, false, `${field} must not be mapped`)
  }
  assert.equal(JSON.stringify(result).includes('Northstar'), false)
  assert.equal(JSON.stringify(result).includes('emre@example.com'), false)
  assert.equal(JSON.stringify(result).includes('Hello'), false)
})

test('returns an empty result for an empty received requests array', async () => {
  globalThis.fetch = async () => mockResponse(200, [])

  const result = await getReceivedPriceRequests()

  assert.deepEqual(result.requests, [])
})

test('maps received requests 401 and 403 responses', async () => {
  globalThis.fetch = async () => mockResponse(401, { detail: 'Unauthorized' })
  await assert.rejects(
    getReceivedPriceRequests(),
    (error) => error instanceof PriceRequestApiError
      && error.status === 401
      && error.message === 'Your session has expired. Please sign in again.',
  )

  globalThis.fetch = async () => mockResponse(403, { detail: 'Forbidden' })
  await assert.rejects(
    getReceivedPriceRequests(),
    (error) => error instanceof PriceRequestApiError
      && error.status === 403
      && error.message === 'You do not have permission to view received price requests.',
  )
})

test('maps received requests network failures', async () => {
  globalThis.fetch = async () => {
    throw new Error('offline')
  }

  await assert.rejects(
    getReceivedPriceRequests(),
    (error) => error instanceof PriceRequestApiError
      && error.status === 0
      && error.message === 'Could not reach the server. Check your connection and try again.',
  )
})
