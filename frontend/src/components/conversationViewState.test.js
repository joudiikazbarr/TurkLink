import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  finishConversationRefresh,
  getConversationViewState,
  mapConversationMessage,
  mapConversationMessages,
  mergeConversationMessages,
  normalizeConversationId,
  tryStartConversationRefresh,
} from './conversationViewState.js'

test('normalizes valid conversation IDs and rejects invalid IDs', () => {
  assert.equal(normalizeConversationId(12), 12)
  assert.equal(normalizeConversationId(' 12 '), 12)
  assert.equal(normalizeConversationId('not-an-id'), null)
  assert.equal(normalizeConversationId(0), null)
  assert.equal(normalizeConversationId(Number.MAX_SAFE_INTEGER + 1), null)
  assert.equal(normalizeConversationId('9007199254740992'), null)
})

test('resolves loading, error, empty, and list conversation states', () => {
  assert.equal(getConversationViewState({
    isLoading: true,
    errorMessage: 'error',
    messages: [],
  }), 'loading')
  assert.equal(getConversationViewState({
    isLoading: false,
    errorMessage: 'Could not load',
    messages: [],
  }), 'error')
  assert.equal(getConversationViewState({
    isLoading: false,
    errorMessage: '',
    messages: [],
  }), 'empty')
  assert.equal(getConversationViewState({
    isLoading: false,
    errorMessage: '',
    messages: [{ id: 1 }],
  }), 'list')
})

test('maps API message fields and distinguishes importer sender role', () => {
  const sentMessage = mapConversationMessage({
    id: 8,
    message_text: 'Hello',
    sender_id: 3,
    sender_name: 'Ayse Demir',
    sender_role: 'importer',
    sent_at: '2026-12-19T12:00:00Z',
  }, 'importer')

  assert.equal(sentMessage.sender, 'sender')
  assert.equal(sentMessage.text, 'Hello')
  assert.equal(sentMessage.senderId, 3)
  assert.equal(sentMessage.senderName, 'Ayse Demir')
  assert.equal(sentMessage.senderRole, 'importer')
  assert.equal(sentMessage.sentAt, '2026-12-19T12:00:00Z')

  const receivedMessage = mapConversationMessage({
    id: 9,
    message_text: 'Welcome',
    sender_role: 'Exporter',
  }, 'Importer')
  assert.equal(receivedMessage.sender, 'receiver')
})

test('refresh updates existing message state from API response fields', () => {
  const messages = mapConversationMessages([
    {
      id: 10,
      message_text: 'First',
      sender_role: 'exporter',
      sender_name: 'Exporter User',
      sent_at: '2026-12-19T13:00:00Z',
    },
  ], 'importer')

  assert.deepEqual(messages, [{
    id: 10,
    text: 'First',
    senderId: undefined,
    senderName: 'Exporter User',
    senderRole: 'exporter',
    sentAt: '2026-12-19T13:00:00Z',
    sender: 'receiver',
  }])
})

test('refresh guard prevents duplicate requests and releases after completion', () => {
  const refreshRef = { current: false }

  assert.equal(tryStartConversationRefresh(refreshRef), true)
  assert.equal(tryStartConversationRefresh(refreshRef), false)

  finishConversationRefresh(refreshRef)
  assert.equal(tryStartConversationRefresh(refreshRef), true)
})

test('merging stale refresh results preserves locally confirmed sends', () => {
  const sentMessage = {
    id: 44,
    text: 'Hello',
    senderId: 3,
    senderName: 'Importer',
    senderRole: 'importer',
    sentAt: null,
    sender: 'sender',
  }

  const staleMerge = mergeConversationMessages([
    {
      id: 43,
      text: 'Previous',
      senderRole: 'exporter',
      sender: 'receiver',
    },
  ], [sentMessage])

  assert.deepEqual(staleMerge.messages.map((message) => message.text), ['Previous', 'Hello'])
  assert.deepEqual(staleMerge.remainingSent, [sentMessage])

  const refreshedMerge = mergeConversationMessages([
    {
      id: 43,
      text: 'Previous',
      senderRole: 'exporter',
      sender: 'receiver',
    },
    sentMessage,
  ], [sentMessage])

  assert.equal(refreshedMerge.messages.length, 2)
  assert.deepEqual(refreshedMerge.remainingSent, [])
})

test('identical older text does not satisfy a locally sent message with an ID', () => {
  const sentMessage = {
    id: 44,
    text: 'Hello',
    senderRole: 'importer',
    sender: 'sender',
  }

  const merge = mergeConversationMessages([
    {
      id: 43,
      text: 'Hello',
      senderRole: 'importer',
      sender: 'sender',
    },
  ], [sentMessage])

  assert.deepEqual(merge.messages.map((message) => message.id), [43, 44])
  assert.deepEqual(merge.remainingSent, [sentMessage])
})
