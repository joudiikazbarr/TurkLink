import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MAX_ATTACHMENT_SIZE, formatAttachmentSize, validateAttachment } from './chatAttachments.js'

test('accepts supported images and documents, including files without a browser MIME type', () => {
  assert.equal(validateAttachment({ name: 'photo.JPG', type: 'image/jpeg', size: MAX_ATTACHMENT_SIZE }, 'image'), '')
  assert.equal(validateAttachment({ name: 'offer.pdf', type: '', size: 1024 }, 'document'), '')
})

test('rejects unsupported, mismatched, empty and oversized files', () => {
  assert.equal(validateAttachment({ name: 'script.exe', type: '', size: 1 }, 'document'), 'Unsupported file type.')
  assert.equal(validateAttachment({ name: 'photo.png', type: 'image/jpeg', size: 1 }, 'image'), 'Unsupported file type.')
  assert.equal(validateAttachment({ name: 'photo.png', type: 'image/png', size: 0 }, 'image'), 'File is empty.')
  assert.equal(validateAttachment({ name: 'offer.pdf', type: 'application/pdf', size: MAX_ATTACHMENT_SIZE + 1 }, 'document'), 'File exceeds the 5 MB limit.')
})

test('formats attachment sizes for display', () => {
  assert.equal(formatAttachmentSize(512), '512 B')
  assert.equal(formatAttachmentSize(1024), '1.0 KB')
  assert.equal(formatAttachmentSize(1024 * 1024), '1.0 MB')
})
