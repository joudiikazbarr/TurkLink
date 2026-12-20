import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'

import { compareProducts, getProducts, ProductApiError } from './productService.js'

const originalFetch = globalThis.fetch
const originalDocument = globalThis.document

afterEach(() => {
  globalThis.fetch = originalFetch
  globalThis.document = originalDocument
})

function captureUrls(data = []) {
  const urls = []
  globalThis.fetch = async (url, options) => {
    urls.push({ url, options })
    return { ok: true, status: 200, json: async () => data }
  }
  return urls
}

test('lists products without a query string when there is no search', async () => {
  const calls = captureUrls([{ id: 1 }])
  assert.deepEqual(await getProducts(), [{ id: 1 }])
  assert.equal(calls[0].url, '/api/v1/products/')
  assert.equal(calls[0].options.credentials, 'include')
})

test('sends the trimmed search text and each supported scope', async () => {
  for (const scope of ['all', 'suppliers', 'rfqs']) {
    const calls = captureUrls()
    await getProducts({ search: '  cotton  ', scope })
    assert.equal(calls[0].url, `/api/v1/products/?search=cotton&scope=${scope}`)
  }
})

test('encodes search text safely', async () => {
  const calls = captureUrls()
  await getProducts({ search: 'a&b=c %', scope: 'all' })
  assert.equal(calls[0].url, '/api/v1/products/?search=a%26b%3Dc+%25&scope=all')
})

test('a blank search sends only the scope', async () => {
  const calls = captureUrls()
  await getProducts({ search: '   ', scope: 'suppliers' })
  assert.equal(calls[0].url, '/api/v1/products/?scope=suppliers')
})

test('rejects an unsupported scope without calling the API', () => {
  globalThis.fetch = async () => assert.fail('must not call the API')
  assert.throws(() => getProducts({ search: 'x', scope: 'orders' }), TypeError)
})

test('maps API errors to ProductApiError with the backend detail', async () => {
  globalThis.fetch = async () => ({ ok: false, status: 400, json: async () => ({ detail: 'Bad scope.' }) })
  await assert.rejects(getProducts({ search: 'x', scope: 'all' }), (error) => (
    error.name === 'ProductApiError' && error.status === 400 && error.message === 'Bad scope.'
  ))
})

test('posts selected IDs with credentials and CSRF and returns backend products', async () => {
  globalThis.document = { cookie: 'theme=dark; csrftoken=csrf%2Ftoken' }
  const products = [{ id: 12, image: null, exporterName: null }, { id: 37 }]
  const calls = captureUrls(products)

  assert.deepEqual(await compareProducts([12, 37]), products)
  assert.equal(calls[0].url, '/api/v1/products/compare/')
  assert.equal(calls[0].options.method, 'POST')
  assert.equal(calls[0].options.credentials, 'include')
  assert.equal(calls[0].options.headers.Accept, 'application/json')
  assert.equal(calls[0].options.headers['Content-Type'], 'application/json')
  assert.equal(calls[0].options.headers['X-CSRFToken'], 'csrf/token')
  assert.deepEqual(JSON.parse(calls[0].options.body), { product_ids: [12, 37] })
})

test('omits the CSRF header when the cookie is absent', async () => {
  globalThis.document = { cookie: '' }
  const calls = captureUrls([{ id: 12 }, { id: 37 }])
  await compareProducts([12, 37])
  assert.equal(calls[0].options.headers['X-CSRFToken'], undefined)
})

test('reports comparison errors and unexpected responses', async () => {
  globalThis.document = { cookie: '' }
  for (const [status, message] of [
    [400, /Invalid selection/],
    [401, /signed in as an Importer/],
    [403, /signed in as an Importer/],
    [404, /unavailable or could not be found/],
    [500, /could not be completed/],
  ]) {
    globalThis.fetch = async () => ({ ok: false, status, json: async () => ({ detail: 'Backend error' }) })
    await assert.rejects(compareProducts([12, 37]), (error) => (
      error instanceof ProductApiError && error.status === status && message.test(error.message)
    ))
  }
  globalThis.fetch = async () => { throw new Error('offline') }
  await assert.rejects(compareProducts([12, 37]), (error) => (
    error instanceof ProductApiError && error.status === 0 && /could not be completed/.test(error.message)
  ))
  for (const data of [{}, [], [{ id: 12 }, { id: 12 }], [{ id: 12 }, { id: 99 }]]) {
    captureUrls(data)
    await assert.rejects(compareProducts([12, 37]), /could not be completed/)
  }
})
