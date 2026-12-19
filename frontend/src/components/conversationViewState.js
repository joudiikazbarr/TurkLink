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
