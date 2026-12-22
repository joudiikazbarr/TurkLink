import { getCsrfToken } from './authService.js'
import {
  MESSAGE_MAX_LENGTH,
  getMessageLength,
  trimMessageText,
} from '../components/conversationViewState.js'

export class ConversationApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ConversationApiError'
    this.status = status
  }
}

function normalizeConversationId(conversationId) {
  const isValidNumber = typeof conversationId === 'number'
    && Number.isSafeInteger(conversationId)
    && conversationId > 0
  const trimmedId = typeof conversationId === 'string'
    ? conversationId.trim()
    : ''
  const numericStringId = /^\d+$/.test(trimmedId)
    ? Number(trimmedId)
    : null
  const isValidString = Number.isSafeInteger(numericStringId)
    && numericStringId > 0

  if (!isValidNumber && !isValidString) {
    throw new ConversationApiError('Invalid conversation ID.', 400)
  }

  return isValidString ? String(numericStringId) : String(conversationId)
}

function getDetailMessage(data) {
  return typeof data?.detail === 'string' && data.detail.trim()
    ? data.detail
    : null
}

/**
 * Starts (or reopens) the conversation between the signed-in Importer and an
 * Exporter: POST /api/v1/conversations/ (API_CONTRACTS.md 9.2, JN-60).
 * Send exactly one of productId (Product Details) or exporterId (Exporter
 * Profile). The backend returns 201 for a new conversation and 200 when the
 * Importer-Exporter pair already has one.
 */
export async function startConversation({ productId, exporterId } = {}) {
  const hasProduct = productId !== undefined && productId !== null
  const hasExporter = exporterId !== undefined && exporterId !== null
  if (hasProduct === hasExporter) {
    throw new TypeError('Provide exactly one of productId or exporterId.')
  }

  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  }
  const csrfToken = getCsrfToken()
  if (csrfToken) headers['X-CSRFToken'] = csrfToken

  let response
  let data
  try {
    response = await fetch('/api/v1/conversations/', {
      method: 'POST',
      credentials: 'include',
      headers,
      body: JSON.stringify(
        hasProduct ? { product_id: productId } : { exporter_id: exporterId },
      ),
    })
    data = await response.json().catch(() => null)
  } catch {
    throw new ConversationApiError(
      'Could not reach the server. Check your connection and try again.',
      0,
    )
  }

  if (response.status === 200 || response.status === 201) return data

  let message = 'The conversation could not be started. Please try again.'
  if (response.status === 401
    || (response.status === 403 && data?.detail === 'Authentication credentials were not provided.')) {
    message = 'Your session has expired. Please sign in again.'
  } else if (typeof data?.detail === 'string' && data.detail.trim()) {
    message = data.detail
  } else if (response.status === 403) {
    message = 'You do not have permission to start this conversation.'
  }
  throw new ConversationApiError(message, response.status)
}

export async function getConversationMessages(conversationId) {
  const normalizedConversationId = normalizeConversationId(conversationId)

  let response
  let data
  try {
    response = await fetch(
      `/api/v1/conversations/${normalizedConversationId}/messages/`,
      {
        method: 'GET',
        credentials: 'include',
        headers: { Accept: 'application/json' },
      },
    )
    data = await response.json().catch(() => null)
  } catch {
    throw new ConversationApiError(
      'Could not reach the server. Check your connection and try again.',
      0,
    )
  }

  if (!response.ok) {
    let message = 'Could not load conversation messages. Please try again.'
    if (response.status === 401) {
      message = 'Your session has expired. Please sign in again.'
    } else if (response.status === 403) {
      const detail = getDetailMessage(data)
      message = detail === 'Authentication credentials were not provided.'
        ? 'Your session has expired. Please sign in again.'
        : 'You do not have permission to view conversation messages.'
    } else {
      const detail = getDetailMessage(data)
      if (detail) message = detail
    }
    throw new ConversationApiError(message, response.status)
  }

  return Array.isArray(data) ? data : []
}

export async function sendConversationMessage(conversationId, messageText) {
  const normalizedConversationId = normalizeConversationId(conversationId)

  const trimmedMessage = trimMessageText(messageText)

  if (!trimmedMessage) {
    throw new ConversationApiError('Message text cannot be empty.', 400)
  }

  if (getMessageLength(trimmedMessage) > MESSAGE_MAX_LENGTH) {
    throw new ConversationApiError(
      `Messages can be at most ${MESSAGE_MAX_LENGTH} characters.`,
      400,
    )
  }

  const csrfToken = getCsrfToken()
  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  }

  if (csrfToken) headers['X-CSRFToken'] = csrfToken

  let response
  let data
  try {
    response = await fetch(
      `/api/v1/conversations/${normalizedConversationId}/messages/`,
      {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({ message_text: trimmedMessage }),
      },
    )
    data = await response.json().catch(() => null)
  } catch {
    throw new ConversationApiError(
      'Could not reach the server. Check your connection and try again.',
      0,
    )
  }

  if (!response.ok) {
    let message = 'The message could not be sent. Please try again.'
    if (response.status === 401) {
      message = 'Your session has expired. Please sign in again.'
    } else if (response.status === 403) {
      const detail = getDetailMessage(data)
      message = detail === 'Authentication credentials were not provided.'
        ? 'Your session has expired. Please sign in again.'
        : 'You do not have permission to send messages in this conversation.'
    } else if (response.status === 400) {
      const detail = getDetailMessage(data)
      const fieldError = Array.isArray(data?.message_text)
        && typeof data.message_text[0] === 'string'
        ? data.message_text[0]
        : null
      message = detail || fieldError || 'Please check your message and try again.'
    } else {
      const detail = getDetailMessage(data)
      if (detail) message = detail
    }
    throw new ConversationApiError(message, response.status)
  }

  return data
}

/**
 * Saves one attachment as a private preview:
 * POST /api/v1/conversations/{id}/attachments/ (API_CONTRACTS.md 10, JN-81).
 *
 * Product Owner decision: attachments are preview-only. The backend stores the
 * file privately for the uploader and returns an attachment preview, never a
 * chat message, so the result must not be added to the message history. Send
 * exactly one file per request and no message text; chat messages are still
 * sent separately with sendConversationMessage.
 *
 * Resolves with { id, conversation_id, file_name, file_type, file_size,
 * created_at, url }. `url` is a short-lived signed link (or null) and should
 * not be stored or shared.
 */
export async function uploadAttachmentPreview(conversationId, file) {
  const normalizedConversationId = normalizeConversationId(conversationId)

  if (typeof Blob === 'undefined' || !(file instanceof Blob)) {
    throw new ConversationApiError('Select one file to upload.', 400)
  }

  const formData = new FormData()
  formData.append('file', file)

  const headers = {
    Accept: 'application/json',
  }
  const csrfToken = getCsrfToken()
  if (csrfToken) headers['X-CSRFToken'] = csrfToken

  let response
  let data

  try {
    response = await fetch(
      `/api/v1/conversations/${normalizedConversationId}/attachments/`,
      {
        method: 'POST',
        credentials: 'include',
        headers,
        body: formData,
      },
    )

    data = await response.json().catch(() => null)
  } catch {
    throw new ConversationApiError(
      'Could not reach the server. Check your connection and try again.',
      0,
    )
  }

  if (!response.ok) {
    let message = 'The file could not be saved. Please try again.'

    if (response.status === 401) {
      message = 'Your session has expired. Please sign in again.'
    } else if (response.status === 403) {
      const detail = getDetailMessage(data)
      message = detail === 'Authentication credentials were not provided.'
        ? 'Your session has expired. Please sign in again.'
        : 'You do not have permission to upload files in this conversation.'
    } else if (response.status === 404) {
      message = 'This conversation could not be found.'
    } else if (response.status === 400) {
      const fileError = Array.isArray(data?.file)
        && typeof data.file[0] === 'string'
        ? data.file[0]
        : null
      message = getDetailMessage(data) || fileError
        || 'Please check the file and try again.'
    } else {
      const detail = getDetailMessage(data)
      if (detail) message = detail
    }

    throw new ConversationApiError(message, response.status)
  }

  return data
}

function getReadErrorMessage(response, data, fallback) {
  if (response.status === 401
    || (response.status === 403 && getDetailMessage(data) === 'Authentication credentials were not provided.')) {
    return 'Your session has expired. Please sign in again.'
  }
  if (response.status === 404) return 'This conversation could not be found.'
  return getDetailMessage(data) || fallback
}

async function requestJson(url, options, fallbackMessage) {
  let response
  let data
  try {
    response = await fetch(url, { credentials: 'include', ...options })
    data = await response.json().catch(() => null)
  } catch {
    throw new ConversationApiError(
      'Could not reach the server. Check your connection and try again.',
      0,
    )
  }
  if (!response.ok) {
    throw new ConversationApiError(
      getReadErrorMessage(response, data, fallbackMessage),
      response.status,
    )
  }
  return data
}

/**
 * The signed-in user's conversations, newest activity first:
 * GET /api/v1/conversations/ (API_CONTRACTS.md 9.1, PO decisions E1, E3).
 * Each item: { id, counterpart_name, counterpart_role, product_id,
 * product_name, last_activity_at, unread_count }. No message preview.
 */
export async function listConversations() {
  const data = await requestJson(
    '/api/v1/conversations/',
    { method: 'GET', headers: { Accept: 'application/json' } },
    'Could not load your conversations. Please try again.',
  )
  return Array.isArray(data) ? data : []
}

/**
 * Total unread messages over all the user's conversations, as of now:
 * GET /api/v1/conversations/unread-count/ (API_CONTRACTS.md 9.5, PO N10).
 */
export async function getUnreadCount() {
  const data = await requestJson(
    '/api/v1/conversations/unread-count/',
    { method: 'GET', headers: { Accept: 'application/json' } },
    'Could not load the unread count.',
  )
  const count = Number(data?.unread_count)
  return Number.isSafeInteger(count) && count >= 0 ? count : 0
}

/**
 * Marks the messages up to lastReadMessageId as read for the signed-in user:
 * POST /api/v1/conversations/{id}/read/ (API_CONTRACTS.md 9.6). The marker
 * only moves forward. Resolves with { conversation_id, unread_count }.
 */
export async function markConversationRead(conversationId, lastReadMessageId) {
  const normalizedConversationId = normalizeConversationId(conversationId)
  if (!Number.isSafeInteger(lastReadMessageId) || lastReadMessageId <= 0) {
    throw new ConversationApiError('Invalid message ID.', 400)
  }

  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  }
  const csrfToken = getCsrfToken()
  if (csrfToken) headers['X-CSRFToken'] = csrfToken

  return requestJson(
    `/api/v1/conversations/${normalizedConversationId}/read/`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({ last_read_message_id: lastReadMessageId }),
    },
    'Could not update the unread count.',
  )
}

// Fired after messages are marked read, so the unread badge reloads.
export const UNREAD_CHANGED_EVENT = 'turklink:unread-changed'

export function notifyUnreadChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new window.Event(UNREAD_CHANGED_EVENT))
  }
}
