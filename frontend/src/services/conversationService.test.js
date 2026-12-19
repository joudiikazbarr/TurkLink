import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'

import {
  ConversationApiError,
  getConversationMessages,
  sendConversationMessage,
  startConversation,
} from './conversationService.js'

const originalFetch = globalThis.fetch
const originalDocument = globalThis.document

function mockResponse(status, data) {
  return {
    status,
    ok: status >= 200 && status < 300,
    json: async () => data,
  }
}

beforeEach(() => {
  globalThis.document = { cookie: '' }
})

afterEach(() => {
  globalThis.fetch = originalFetch
  globalThis.document = originalDocument
})

test('starts a conversation with a product ID and CSRF header', async () => {
  globalThis.document.cookie = 'theme=dark; csrftoken=csrf%2Ftoken%3D'
  const created = { id: 12 }
  let request
  globalThis.fetch = async (url, options) => {
    request = { url, options }
    return mockResponse(201, created)
  }

  assert.deepEqual(await startConversation({ productId: 7 }), created)
  assert.equal(request.url, '/api/v1/conversations/')
  assert.equal(request.options.method, 'POST')
  assert.equal(request.options.credentials, 'include')
  assert.equal(request.options.headers.Accept, 'application/json')
  assert.equal(request.options.headers['Content-Type'], 'application/json')
  assert.equal(request.options.headers['X-CSRFToken'], 'csrf/token=')
  assert.deepEqual(JSON.parse(request.options.body), { product_id: 7 })
})

test('starts a conversation with an exporter ID', async () => {
  let request
  globalThis.fetch = async (url, options) => {
    request = { url, options }
    return mockResponse(200, { id: 12 })
  }

  await startConversation({ exporterId: 9 })
  assert.equal(request.options.credentials, 'include')
  assert.equal(request.options.headers['X-CSRFToken'], undefined)
  assert.deepEqual(JSON.parse(request.options.body), { exporter_id: 9 })
})

test('rejects missing or both conversation identifiers before making a request', async () => {
  let requested = false
  globalThis.fetch = async () => {
    requested = true
  }

  await assert.rejects(
    startConversation(),
    (error) => error instanceof TypeError
      && error.message === 'Provide exactly one of productId or exporterId.',
  )
  await assert.rejects(
    startConversation({ productId: 7, exporterId: 9 }),
    (error) => error instanceof TypeError
      && error.message === 'Provide exactly one of productId or exporterId.',
  )
  assert.equal(requested, false)
})

test('gets conversation messages', async () => {
  const messages = [{ id: 1, message_text: 'Hello' }]
  let request
  globalThis.fetch = async (url, options) => {
    request = { url, options }
    return mockResponse(200, messages)
  }

  assert.deepEqual(await getConversationMessages(12), messages)
  assert.equal(request.url, '/api/v1/conversations/12/messages/')
  assert.equal(request.options.method, 'GET')
  assert.equal(request.options.credentials, 'include')
  assert.equal(request.options.headers.Accept, 'application/json')
})

test('trims a numeric conversation ID before constructing message URLs', async () => {
  let request
  globalThis.fetch = async (url, options) => {
    request = { url, options }
    return mockResponse(200, [])
  }

  await getConversationMessages(' 12 ')
  assert.equal(request.url, '/api/v1/conversations/12/messages/')
})

test('validates conversation IDs before getting messages', async () => {
  let requested = false
  globalThis.fetch = async () => {
    requested = true
  }

  await assert.rejects(
    getConversationMessages('not-an-id'),
    (error) => error instanceof ConversationApiError
      && error.status === 400
      && error.message === 'Invalid conversation ID.',
  )
  assert.equal(requested, false)
})

test('rejects unsafe numeric conversation IDs before making a request', async () => {
  let requested = false
  globalThis.fetch = async () => {
    requested = true
  }

  await assert.rejects(
    getConversationMessages(Number.MAX_SAFE_INTEGER + 1),
    (error) => error instanceof ConversationApiError
      && error.status === 400
      && error.message === 'Invalid conversation ID.',
  )
  await assert.rejects(
    getConversationMessages('9007199254740992'),
    (error) => error instanceof ConversationApiError
      && error.status === 400
      && error.message === 'Invalid conversation ID.',
  )
  assert.equal(requested, false)
})

test('sends a trimmed message with the exact body and CSRF header', async () => {
  globalThis.document.cookie = 'theme=dark; csrftoken=csrf%2Ftoken%3D'
  const created = { id: 44, message_text: 'Hello' }
  let request
  globalThis.fetch = async (url, options) => {
    request = { url, options }
    return mockResponse(201, created)
  }

  assert.deepEqual(await sendConversationMessage(' 12 ', '  Hello  '), created)
  assert.equal(request.url, '/api/v1/conversations/12/messages/')
  assert.equal(request.options.method, 'POST')
  assert.equal(request.options.credentials, 'include')
  assert.equal(request.options.headers.Accept, 'application/json')
  assert.equal(request.options.headers['Content-Type'], 'application/json')
  assert.equal(request.options.headers['X-CSRFToken'], 'csrf/token=')
  assert.deepEqual(JSON.parse(request.options.body), { message_text: 'Hello' })
})

test('rejects an empty message before making a request', async () => {
  let requested = false
  globalThis.fetch = async () => {
    requested = true
  }

  await assert.rejects(
    sendConversationMessage(12, '   '),
    (error) => error instanceof ConversationApiError
      && error.status === 400
      && error.message === 'Message text cannot be empty.',
  )
  assert.equal(requested, false)
})

test('maps conversation 401 and 403 errors', async () => {
  globalThis.fetch = async () => mockResponse(401, { detail: 'Unauthorized' })
  await assert.rejects(
    getConversationMessages(12),
    (error) => error.status === 401
      && error.message === 'Your session has expired. Please sign in again.',
  )

  globalThis.fetch = async () => mockResponse(403, { detail: 'Forbidden' })
  await assert.rejects(
    getConversationMessages(12),
    (error) => error.status === 403
      && error.message === 'You do not have permission to view conversation messages.',
  )
})

test('maps network failures', async () => {
  globalThis.fetch = async () => {
    throw new Error('offline')
  }

  await assert.rejects(
    sendConversationMessage(12, 'Hello'),
    (error) => error.status === 0
      && error.message === 'Could not reach the server. Check your connection and try again.',
  )
})
