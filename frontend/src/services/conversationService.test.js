import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'

import { ConversationApiError, startConversation } from './conversationService.js'

const originalFetch = globalThis.fetch
const originalDocument = globalThis.document

function mockResponse(status, data) {
  return { status, ok: status >= 200 && status < 300, json: async () => data }
}

beforeEach(() => {
  globalThis.document = { cookie: 'csrftoken=abc123' }
})

afterEach(() => {
  globalThis.fetch = originalFetch
  globalThis.document = originalDocument
})

function captureRequest(status, data) {
  const calls = []
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options })
    return mockResponse(status, data)
  }
  return calls
}

test('starts a conversation from Product Details with product_id', async () => {
  const calls = captureRequest(201, { id: 5, product_id: 7 })

  const result = await startConversation({ productId: 7 })

  assert.deepEqual(result, { id: 5, product_id: 7 })
  assert.equal(calls[0].url, '/api/v1/conversations/')
  assert.equal(calls[0].options.method, 'POST')
  assert.equal(calls[0].options.credentials, 'include')
  assert.equal(calls[0].options.headers['X-CSRFToken'], 'abc123')
  assert.deepEqual(JSON.parse(calls[0].options.body), { product_id: 7 })
})

test('starts a conversation from an Exporter Profile with exporter_id only', async () => {
  const calls = captureRequest(201, { id: 6, product_id: null })

  await startConversation({ exporterId: 12 })

  assert.deepEqual(JSON.parse(calls[0].options.body), { exporter_id: 12 })
})

test('an existing conversation for the pair (200) is returned', async () => {
  captureRequest(200, { id: 5 })
  assert.deepEqual(await startConversation({ exporterId: 12 }), { id: 5 })
})

test('requires exactly one of productId or exporterId', async () => {
  globalThis.fetch = async () => assert.fail('must not call the API')
  await assert.rejects(startConversation({}), TypeError)
  await assert.rejects(startConversation({ productId: 1, exporterId: 2 }), TypeError)
  await assert.rejects(startConversation({ exporterId: null }), TypeError)
})

test('maps backend errors to readable messages', async () => {
  captureRequest(400, { detail: 'Exporter company was not found.' })
  await assert.rejects(startConversation({ exporterId: 3 }), (error) => (
    error instanceof ConversationApiError && error.status === 400
      && error.message === 'Exporter company was not found.'
  ))

  captureRequest(400, { product_id: ['Invalid pk "9" - object does not exist.'] })
  await assert.rejects(startConversation({ productId: 9 }), (error) => (
    error.status === 400 && error.message === 'The conversation could not be started. Please try again.'
  ))

  captureRequest(403, { detail: 'Only importers can start conversations.' })
  await assert.rejects(startConversation({ productId: 1 }), (error) => (
    error.status === 403 && error.message === 'Only importers can start conversations.'
  ))

  captureRequest(403, { detail: 'Authentication credentials were not provided.' })
  await assert.rejects(startConversation({ productId: 1 }), (error) => (
    error.message === 'Your session has expired. Please sign in again.'
  ))
})

test('maps network failures to a status-zero error', async () => {
  globalThis.fetch = async () => { throw new Error('offline') }
  await assert.rejects(startConversation({ productId: 1 }), (error) => (
    error instanceof ConversationApiError && error.status === 0
  ))
})
