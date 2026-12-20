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

export async function sendConversationAttachments(
  conversationId,
  files,
  messageText = '',
) {
  const normalizedConversationId = normalizeConversationId(conversationId)

  if (!Array.isArray(files) || files.length === 0) {
    throw new ConversationApiError(
      'Select at least one attachment.',
      400,
    )
  }

  const trimmedMessage = trimMessageText(messageText)

  if (getMessageLength(trimmedMessage) > MESSAGE_MAX_LENGTH) {
    throw new ConversationApiError(
      `Messages can be at most ${MESSAGE_MAX_LENGTH} characters.`,
      400,
    )
  }

  const formData = new FormData()

  if (trimmedMessage) {
    formData.append('message_text', trimmedMessage)
  }

  files.forEach((file) => {
    formData.append('file', file)
  })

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
    let message = 'The attachments could not be sent. Please try again.'

    if (response.status === 401) {
      message = 'Your session has expired. Please sign in again.'
    } else if (response.status === 403) {
      const detail = getDetailMessage(data)
      message = detail === 'Authentication credentials were not provided.'
        ? 'Your session has expired. Please sign in again.'
        : 'You do not have permission to send attachments in this conversation.'
    } else if (response.status === 400) {
      const detail = getDetailMessage(data)
      const fileError = Array.isArray(data?.file)
        ? data.file.join(' ')
        : null

      message = detail || fileError
        || 'Please check your attachments and try again.'
    } else {
      const detail = getDetailMessage(data)
      if (detail) message = detail
    }

    throw new ConversationApiError(message, response.status)
  }

  return data
}
