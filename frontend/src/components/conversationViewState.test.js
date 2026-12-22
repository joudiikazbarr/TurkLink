import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  MESSAGE_MAX_LENGTH,
  finishConversationRefresh,
  formatMessageTime,
  getConversationViewState,
  getMessageDateTime,
  getMessageDraftError,
  getMessageLength,
  mapConversationMessage,
  mapConversationMessages,
  mergeConversationMessages,
  normalizeConversationId,
  trimMessageText,
  tryStartConversationRefresh,
  markShownMessagesRead,
} from './conversationViewState.js'
import { formatLastActivity, formatUnreadCount } from './messagesViewState.js'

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

test('formats a valid timestamp as a readable local date and time', () => {
  const sentAt = '2026-12-19T15:20:01.743646Z'
  // ICU versions differ in which space they put before AM/PM.
  const format = (options) => formatMessageTime(sentAt, options).replace(/\s/g, ' ')

  assert.equal(
    format({ locale: 'en-GB', timeZone: 'UTC' }),
    '19 Dec 2026, 15:20',
  )
  assert.equal(
    format({ locale: 'en-US', timeZone: 'America/New_York' }),
    'Dec 19, 2026, 10:20 AM',
  )
  assert.equal(
    format({ locale: 'tr-TR', timeZone: 'Europe/Istanbul' }),
    '19 Ara 2026 18:20',
  )
  assert.equal(getMessageDateTime(sentAt), '2026-12-19T15:20:01.743Z')
})

test('uses the browser locale and time zone by default', () => {
  const sentAt = '2026-12-19T15:20:01Z'
  const expected = new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(sentAt))

  assert.equal(formatMessageTime(sentAt), expected)
  assert.notEqual(formatMessageTime(sentAt), sentAt)
})

test('returns no time for missing timestamps', () => {
  for (const value of [null, undefined, '', '   ']) {
    assert.equal(formatMessageTime(value), '')
    assert.equal(getMessageDateTime(value), '')
  }
})

test('returns no time for invalid timestamps', () => {
  for (const value of ['not-a-date', '2026-13-45T99:99:99Z', 12345, {}, []]) {
    assert.equal(formatMessageTime(value), '')
    assert.equal(getMessageDateTime(value), '')
  }
})

test('counts message length after trimming, by Unicode code point', () => {
  assert.equal(MESSAGE_MAX_LENGTH, 1024)
  assert.equal(getMessageLength('  Hello \n'), 5)
  assert.equal(getMessageLength('\u{1F600}'), 1)
  assert.equal(getMessageLength('\u{1F600}'.repeat(1024)), 1024)
  assert.equal(getMessageLength('   '), 0)
  assert.equal(getMessageLength(undefined), 0)
})

test('allows drafts of 1 to 1024 characters only', () => {
  const tooLong = 'Messages can be at most 1024 characters.'

  assert.equal(getMessageDraftError('a'), '')
  assert.equal(getMessageDraftError('a'.repeat(1024)), '')
  assert.equal(getMessageDraftError(`  ${'a'.repeat(1024)}  \n`), '')
  assert.equal(getMessageDraftError('\u{1F600}'.repeat(1024)), '')
  assert.equal(getMessageDraftError('a'.repeat(1025)), tooLong)
  assert.equal(getMessageDraftError('\u{1F600}'.repeat(1025)), tooLong)
  assert.equal(getMessageDraftError(''), 'Enter a message before sending.')
  assert.equal(getMessageDraftError(' \n\t '), 'Enter a message before sending.')
})

// Every character Python 3's str.strip() removes (str.isspace() is true),
// listed from Python 3.13: the server trims messages with str.strip().
const PYTHON_WHITESPACE = [
  0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x1c, 0x1d, 0x1e, 0x1f, 0x20, 0x85, 0xa0,
  0x1680, 0x2000, 0x2001, 0x2002, 0x2003, 0x2004, 0x2005, 0x2006, 0x2007,
  0x2008, 0x2009, 0x200a, 0x2028, 0x2029, 0x202f, 0x205f, 0x3000,
]

test('trims exactly the characters the server trims, across all of Unicode', () => {
  const trimmed = []
  for (let codePoint = 0; codePoint <= 0x10ffff; codePoint += 1) {
    if (codePoint >= 0xd800 && codePoint <= 0xdfff) continue
    if (trimMessageText(String.fromCodePoint(codePoint)) === '') trimmed.push(codePoint)
  }
  assert.deepEqual(trimmed, PYTHON_WHITESPACE)
})

test('trims differently from JavaScript trim() where Python does', () => {
  // Python removes U+001C-U+001F and U+0085; JavaScript's trim() keeps them.
  assert.equal(trimMessageText('\x1c\x1d\x1e\x1f\x85Hi\x85\x1f'), 'Hi')
  // Python keeps U+FEFF (zero-width no-break space); trim() removes it.
  assert.equal(trimMessageText('\ufeffHi\ufeff'), '\ufeffHi\ufeff')
  // Whitespace inside the message is kept.
  assert.equal(trimMessageText(' \u3000Hello\u3000 there\n\t'), 'Hello\u3000 there')
  assert.equal(trimMessageText(undefined), '')
})

test('applies the 1 to 1024 rule to the same edge cases as the server', () => {
  const tooLong = 'Messages can be at most 1024 characters.'
  const empty = 'Enter a message before sending.'
  const a1024 = 'a'.repeat(1024)

  // The server counts U+FEFF, so it can push a message over the limit.
  assert.equal(getMessageLength(`\ufeff${a1024}`), 1025)
  assert.equal(getMessageDraftError(`\ufeff${a1024}`), tooLong)
  assert.equal(getMessageDraftError(`\ufeff${'a'.repeat(1023)}`), '')
  assert.equal(getMessageDraftError('\ufeff'), '')
  // The server removes U+001C-U+001F and U+0085 before counting.
  assert.equal(getMessageLength(`\x1c\x85${a1024}\x1f\u2028`), 1024)
  assert.equal(getMessageDraftError(`\x1c\x85${a1024}\x1f\u2028`), '')
  assert.equal(getMessageDraftError('\x1c\x1d\x1e\x1f\x85'), empty)
  assert.equal(getMessageDraftError('\u00a0\u2000\u3000\u205f'), empty)
  // Combining characters count separately, as in Python.
  assert.equal(getMessageLength('e\u0301'), 2)
  assert.equal(getMessageDraftError('e\u0301'.repeat(512)), '')
  assert.equal(getMessageDraftError(`${'e\u0301'.repeat(512)}x`), tooLong)
})

test('markShownMessagesRead posts the newest id once and reports the change', async () => {
  const calls = []
  let marked = 0
  const marker = { current: 0 }
  const options = {
    markRead: async (...args) => { calls.push(args) },
    onMarked: () => { marked += 1 },
  }

  await markShownMessagesRead('7', [{ id: 3 }, { id: 9 }, { id: 5 }], marker, options)
  // Nothing newer: no second request.
  assert.equal(markShownMessagesRead('7', [{ id: 9 }], marker, options), null)
  // No messages: nothing to mark.
  assert.equal(markShownMessagesRead('8', [], { current: 0 }, options), null)

  assert.deepEqual(calls, [['7', 9]])
  assert.equal(marked, 1)
  assert.equal(marker.current, 9)
})

test('markShownMessagesRead lets a failed request be retried', async () => {
  const marker = { current: 0 }
  let attempts = 0
  const options = { markRead: async () => { attempts += 1; throw new Error('down') } }

  await markShownMessagesRead('7', [{ id: 4 }], marker, options)
  await markShownMessagesRead('7', [{ id: 4 }], marker, options)

  assert.equal(attempts, 2)
  assert.equal(marker.current, 0)
})

test('unread counts and last activity are formatted for the list', () => {
  assert.equal(formatUnreadCount(0), '')
  assert.equal(formatUnreadCount(-1), '')
  assert.equal(formatUnreadCount(null), '')
  assert.equal(formatUnreadCount(7), '7')
  assert.equal(formatUnreadCount(150), '99+')
  assert.equal(formatLastActivity('not a date'), '')
  assert.equal(formatLastActivity(null), '')
  assert.ok(formatLastActivity('2026-12-01T10:00:00Z', new Date('2026-12-22T10:00:00Z')).includes('2026'))
})
