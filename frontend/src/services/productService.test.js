import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'

import { getProducts } from './productService.js'

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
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
