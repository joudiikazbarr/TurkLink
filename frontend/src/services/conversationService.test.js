import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'

import {
  ConversationApiError,
  getConversations,
  getConversationMessages,
  sendConversationMessage,
  startConversation,
  uploadAttachmentPreview,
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

function captureRequest(status, data) {
  const calls = []
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options })
    return mockResponse(status, data)
  }
  return calls
}

beforeEach(() => {
  globalThis.document = { cookie: 'csrftoken=abc123' }
})

afterEach(() => {
  globalThis.fetch = originalFetch
  globalThis.document = originalDocument
})

test('starts a conversation from Product Details with product_id', async () => {
  const calls = captureRequest(201, { id: 5, product_id: 7 })

  const result = await startConversation({ productId: 7 })

  assert.deepEqual(result, { id: 5, product_id: 7 })
  assert.equal(calls[0].url, '/api/v1/conversations/')
  assert.equal(calls[0].options.method, 'POST')
  assert.equal(calls[0].options.credentials, 'include')
  assert.equal(calls[0].options.headers.Accept, 'application/json')
  assert.equal(calls[0].options.headers['Content-Type'], 'application/json')
  assert.equal(calls[0].options.headers['X-CSRFToken'], 'abc123')
  assert.deepEqual(JSON.parse(calls[0].options.body), { product_id: 7 })
})

test('starts a conversation from an Exporter Profile with exporter_id only', async () => {
  const calls = captureRequest(201, { id: 6, product_id: null })

  await startConversation({ exporterId: 12 })

  assert.deepEqual(JSON.parse(calls[0].options.body), { exporter_id: 12 })
  assert.equal(calls[0].options.credentials, 'include')
  assert.equal(calls[0].options.headers['X-CSRFToken'], 'abc123')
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

test('starts a conversation without a CSRF cookie', async () => {
  globalThis.document.cookie = ''
  const calls = captureRequest(201, { id: 5 })

  await startConversation({ productId: 7 })

  assert.equal(calls[0].options.headers['X-CSRFToken'], undefined)
})

test('maps backend conversation-start errors to readable messages', async () => {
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

test('maps conversation-start network failures to a status-zero error', async () => {
  globalThis.fetch = async () => { throw new Error('offline') }
  await assert.rejects(startConversation({ productId: 1 }), (error) => (
    error instanceof ConversationApiError && error.status === 0
  ))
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

test('uploads exactly one file as a preview without message text', async () => {
  const preview = {
    id: 9,
    conversation_id: 12,
    file_name: 'offer.pdf',
    file_type: 'application/pdf',
    file_size: 3,
    created_at: '2026-12-21T10:00:00Z',
    url: 'https://storage.example/signed/offer.pdf?token=t',
  }
  const calls = captureRequest(201, preview)
  const file = new File(['pdf'], 'offer.pdf', { type: 'application/pdf' })

  assert.deepEqual(await uploadAttachmentPreview(' 12 ', file), preview)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, '/api/v1/conversations/12/attachments/')
  assert.equal(calls[0].options.method, 'POST')
  assert.equal(calls[0].options.credentials, 'include')
  assert.equal(calls[0].options.headers.Accept, 'application/json')
  assert.equal(calls[0].options.headers['X-CSRFToken'], 'abc123')
  assert.equal(calls[0].options.headers['Content-Type'], undefined)

  const body = calls[0].options.body
  assert.ok(body instanceof FormData)
  assert.deepEqual([...body.keys()], ['file'])
  assert.equal(body.getAll('file').length, 1)
  assert.equal(body.get('file').name, 'offer.pdf')
  assert.equal(body.has('message_text'), false)
})

test('rejects a missing or multiple-file preview upload before making a request', async () => {
  const calls = captureRequest(201, {})
  const file = new File(['pdf'], 'offer.pdf', { type: 'application/pdf' })

  for (const value of [undefined, null, [], [file], 'offer.pdf']) {
    await assert.rejects(
      uploadAttachmentPreview(12, value),
      (error) => error instanceof ConversationApiError
        && error.status === 400
        && error.message === 'Select one file to upload.',
    )
  }
  await assert.rejects(uploadAttachmentPreview('abc', file), /Invalid conversation ID/)
  assert.equal(calls.length, 0)
})

test('maps preview upload errors to readable messages', async () => {
  const file = new File(['pdf'], 'offer.pdf', { type: 'application/pdf' })
  const cases = [
    [400, { file: ['File is empty.'] }, 'File is empty.'],
    [400, { file: ['Upload exactly one file per request.'] }, 'Upload exactly one file per request.'],
    [400, null, 'Please check the file and try again.'],
    [401, null, 'Your session has expired. Please sign in again.'],
    [403, { detail: 'Authentication credentials were not provided.' }, 'Your session has expired. Please sign in again.'],
    [403, { detail: 'Only importers or exporters can upload.' }, 'You do not have permission to upload files in this conversation.'],
    [404, { detail: 'Conversation not found.' }, 'This conversation could not be found.'],
    [503, { detail: 'Attachment previews are not available right now. Please try again later.' }, 'Attachment previews are not available right now. Please try again later.'],
    [500, { detail: 'The file could not be saved. Please try again.' }, 'The file could not be saved. Please try again.'],
    [502, null, 'The file could not be saved. Please try again.'],
  ]

  for (const [status, data, expected] of cases) {
    captureRequest(status, data)
    await assert.rejects(
      uploadAttachmentPreview(12, file),
      (error) => error instanceof ConversationApiError
        && error.status === status
        && error.message === expected,
    )
  }

  globalThis.fetch = async () => { throw new TypeError('offline') }
  await assert.rejects(uploadAttachmentPreview(12, file), /Could not reach the server/)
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
  captureRequest(401, { detail: 'Unauthorized' })
  await assert.rejects(
    getConversationMessages(12),
    (error) => error.status === 401
      && error.message === 'Your session has expired. Please sign in again.',
  )

  captureRequest(403, { detail: 'Forbidden' })
  await assert.rejects(
    getConversationMessages(12),
    (error) => error.status === 403
      && error.message === 'You do not have permission to view conversation messages.',
  )
})

test('maps message network failures', async () => {
  globalThis.fetch = async () => {
    throw new Error('offline')
  }

  await assert.rejects(
    sendConversationMessage(12, 'Hello'),
    (error) => error.status === 0
      && error.message === 'Could not reach the server. Check your connection and try again.',
  )
})

test('sends a message of exactly 1024 characters after trimming', async () => {
  const calls = captureRequest(201, { id: 45 })
  const text = 'a'.repeat(1024)

  await sendConversationMessage(12, `  \n ${text} \t `)

  assert.deepEqual(JSON.parse(calls[0].options.body), { message_text: text })
})

test('counts emoji as one character when checking the message limit', async () => {
  const calls = captureRequest(201, { id: 46 })
  const text = '\u{1F600}'.repeat(1024)

  assert.equal(text.length, 2048)
  await sendConversationMessage(12, text)

  assert.equal(calls.length, 1)
})

test('rejects a message over 1024 characters before making a request', async () => {
  let requested = false
  globalThis.fetch = async () => {
    requested = true
  }

  for (const text of ['a'.repeat(1025), '\u{1F600}'.repeat(1025)]) {
    await assert.rejects(
      sendConversationMessage(12, text),
      (error) => error instanceof ConversationApiError
        && error.status === 400
        && error.message === 'Messages can be at most 1024 characters.',
    )
  }
  assert.equal(requested, false)
})

test('shows the server message_text error for a refused message', async () => {
  captureRequest(400, {
    message_text: ['Ensure this field has no more than 1024 characters.'],
  })

  await assert.rejects(
    sendConversationMessage(12, 'Hello'),
    (error) => error.status === 400
      && error.message === 'Ensure this field has no more than 1024 characters.',
  )
})

test('gets the conversations collection', async () => {
  const calls = captureRequest(200, [{ id: 12 }, { id: 13 }])

  assert.deepEqual(await getConversations(), [{ id: 12 }, { id: 13 }])
  assert.equal(calls[0].url, '/api/v1/conversations/')
  assert.equal(calls[0].options.method, 'GET')
})

test('reports that conversation listing is unsupported with an HTTP 405', async () => {
  captureRequest(405, { detail: 'Method "GET" not allowed.' })

  await assert.rejects(
    getConversations(),
    (error) => error.status === 405
      && error.message === 'Conversation listing is not supported by the server yet.',
  )
})

test('trims the message exactly as the server does before sending', async () => {
  const calls = captureRequest(201, { id: 47 })

  await sendConversationMessage(12, '\x1c\x85 Hello\ufeff \x1f')

  assert.deepEqual(JSON.parse(calls[0].options.body), { message_text: 'Hello\ufeff' })
})

test('refuses messages the server would refuse for trimming edge cases', async () => {
  let requested = false
  globalThis.fetch = async () => {
    requested = true
  }

  await assert.rejects(
    sendConversationMessage(12, '\x1c\x1d\x85'),
    (error) => error.status === 400 && error.message === 'Message text cannot be empty.',
  )
  await assert.rejects(
    sendConversationMessage(12, `\ufeff${'a'.repeat(1024)}`),
    (error) => error.status === 400
      && error.message === 'Messages can be at most 1024 characters.',
  )
  assert.equal(requested, false)
})
