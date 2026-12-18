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

test('loads and normalizes paginated received price requests', async () => {
  let request
  globalThis.fetch = async (url, options) => {
    request = { url, options }
    return mockResponse(200, {
      count: 1,
      next: null,
      previous: null,
      results: [{
        id: 12,
        product: { id: 7, name: 'Cotton Fabric', image: null },
        importer: {
          company_name: 'Marmara Imports',
          contact_person: 'Aylin Demir',
          email: 'aylin@example.com',
        },
        quantity: 3000,
        message: 'Please quote',
        status: 'pending',
        created_at: '2026-12-12T10:30:00Z',
      }],
    })
  }

  const result = await getReceivedPriceRequests({ status: 'pending', page: 2 })

  assert.equal(request.url, '/api/v1/price-requests/received/?status=pending&page=2')
  assert.equal(request.options.credentials, 'include')
  assert.equal(result.count, 1)
  assert.equal(result.requests[0].productName, 'Cotton Fabric')
  assert.equal(result.requests[0].importerCompany, 'Marmara Imports')
  assert.equal(result.requests[0].importerName, 'Aylin Demir')
  assert.equal(result.requests[0].importerEmail, 'aylin@example.com')
  assert.equal(result.requests[0].requestedAt, '2026-12-12T10:30:00Z')
})

test('normalizes a plain-array received price requests response', async () => {
  globalThis.fetch = async () => mockResponse(200, [{
    id: 8,
    product_name: 'Fabric',
    importer_name: 'Emre Kaya',
    importer_company: 'Northstar',
    quantity: 500,
    status: 'responded',
  }])

  const result = await getReceivedPriceRequests()

  assert.equal(result.count, 1)
  assert.equal(result.requests[0].productName, 'Fabric')
  assert.equal(result.requests[0].importerName, 'Emre Kaya')
})

test('returns an empty result for an empty received requests array', async () => {
  globalThis.fetch = async () => mockResponse(200, [])

  const result = await getReceivedPriceRequests()

  assert.deepEqual(result.requests, [])
  assert.equal(result.count, 0)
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
