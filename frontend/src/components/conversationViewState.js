export function normalizeConversationId(conversationId) {
  if (typeof conversationId === 'number') {
    return Number.isSafeInteger(conversationId) && conversationId > 0
      ? conversationId
      : null
  }

  if (typeof conversationId === 'string') {
    const trimmedId = conversationId.trim()
    if (/^\d+$/.test(trimmedId)) {
      const numericId = Number(trimmedId)
      if (Number.isSafeInteger(numericId) && numericId > 0) return numericId
    }
  }

  return null
}

export function mergeConversationMessages(serverMessages, sentMessages) {
  const server = Array.isArray(serverMessages) ? serverMessages : []
  const sent = Array.isArray(sentMessages) ? sentMessages : []

  const merged = [...server]
  const remainingSent = []

  for (const localMessage of sent) {
    const hasLocalId = localMessage.id !== undefined && localMessage.id !== null
    const foundById = hasLocalId
      && server.some((serverMessage) => serverMessage.id === localMessage.id)
    const foundByText = !hasLocalId
      && server.some((serverMessage) => (
        serverMessage.text === localMessage.text
        && serverMessage.senderRole === localMessage.senderRole
      ))

    if (!foundById && !foundByText) {
      merged.push(localMessage)
      remainingSent.push(localMessage)
    }
  }

  return {
    messages: merged,
    remainingSent,
  }
}

export function getConversationViewState({ isLoading, errorMessage, messages }) {
  if (isLoading) return 'loading'
  if (errorMessage) return 'error'
  return messages.length === 0 ? 'empty' : 'list'
}

export function normalizeMessageRole(senderRole) {
  return typeof senderRole === 'string'
    ? senderRole.trim().toLowerCase()
    : ''
}

export function mapConversationMessage(message, currentRole = 'importer') {
  const normalizedRole = normalizeMessageRole(message?.sender_role)
  const currentNormalizedRole = normalizeMessageRole(currentRole)

  return {
    id: message?.id,
    text: typeof message?.message_text === 'string' ? message.message_text : '',
    senderId: message?.sender_id,
    senderName: typeof message?.sender_name === 'string' ? message.sender_name : '',
    senderRole: normalizedRole,
    sentAt: message?.sent_at ?? null,
    sender: normalizedRole === currentNormalizedRole ? 'sender' : 'receiver',
  }
}

export function mapConversationMessages(messages, currentRole = 'importer') {
  return Array.isArray(messages)
    ? messages.map((message) => mapConversationMessage(message, currentRole))
    : []
}

export function tryStartConversationRefresh(refreshingRef) {
  if (refreshingRef.current) return false
  refreshingRef.current = true
  return true
}

export function finishConversationRefresh(refreshingRef) {
  refreshingRef.current = false
}

// Product Owner decision (PR #76): a text message is at most 1024
// characters, counted after surrounding whitespace is removed.
export const MESSAGE_MAX_LENGTH = 1024

// The characters the server trims from a message: Python's str.strip()
// removes exactly the characters for which str.isspace() is true.
// JavaScript's trim() uses a different set: it keeps U+001C-U+001F and
// U+0085, which Python removes, and removes U+FEFF (zero-width no-break
// space), which Python keeps. All of them are single UTF-16 code units.
const SERVER_WHITESPACE = new Set([
  0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x1c, 0x1d, 0x1e, 0x1f, 0x20, 0x85, 0xa0,
  0x1680, 0x2000, 0x2001, 0x2002, 0x2003, 0x2004, 0x2005, 0x2006, 0x2007,
  0x2008, 0x2009, 0x200a, 0x2028, 0x2029, 0x202f, 0x205f, 0x3000,
])

// Removes surrounding whitespace exactly as the server does.
export function trimMessageText(text) {
  if (typeof text !== 'string') return ''
  let start = 0
  let end = text.length
  while (start < end && SERVER_WHITESPACE.has(text.charCodeAt(start))) start += 1
  while (end > start && SERVER_WHITESPACE.has(text.charCodeAt(end - 1))) end -= 1
  return text.slice(start, end)
}

// Counts characters the way the server does: after trimming, by Unicode
// code point (as Python's len() does), so an emoji counts as one
// character. JavaScript's string.length would count many emoji as two.
export function getMessageLength(text) {
  return Array.from(trimMessageText(text)).length
}

// Returns an error message for a draft that cannot be sent, or '' when the
// draft is ready to send.
export function getMessageDraftError(text) {
  const length = getMessageLength(text)
  if (length === 0) return 'Enter a message before sending.'
  if (length > MESSAGE_MAX_LENGTH) {
    return `Messages can be at most ${MESSAGE_MAX_LENGTH} characters.`
  }
  return ''
}

function parseMessageTime(value) {
  if (typeof value !== 'string' || !value.trim()) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

// The message time for display, in the browser's locale and local time
// zone (locale and timeZone can be passed for tests). Missing or invalid
// timestamps return '' so nothing is shown.
export function formatMessageTime(value, { locale, timeZone } = {}) {
  const date = parseMessageTime(value)
  if (!date) return ''

  try {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone,
    }).format(date)
  } catch {
    return ''
  }
}

// The machine-readable value for <time dateTime>, or '' when the timestamp
// is missing or invalid.
export function getMessageDateTime(value) {
  const date = parseMessageTime(value)
  return date ? date.toISOString() : ''
}

// Messages shown on screen are read (PO decision N10). The newest loaded
// message id moves the user's own read marker; a failure only leaves the
// count as it was, so the chat keeps working.
export function markShownMessagesRead(
  conversationId,
  loadedMessages,
  lastMarkedRead,
  { markRead, onMarked },
) {
  const newestId = Array.isArray(loadedMessages)
    ? loadedMessages.reduce(
      (max, message) => (Number.isSafeInteger(message?.id) && message.id > max ? message.id : max),
      0,
    )
    : 0
  if (!conversationId || newestId <= lastMarkedRead.current) return null

  lastMarkedRead.current = newestId
  return markRead(conversationId, newestId)
    .then(() => onMarked?.())
    .catch(() => {
      lastMarkedRead.current = 0
    })
}
