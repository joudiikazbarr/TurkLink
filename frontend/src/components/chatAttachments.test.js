import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  ATTACHMENT_PREVIEW_NOTE,
  ALLOWED_ATTACHMENTS_TEXT,
  DOCUMENT_ACCEPT,
  IMAGE_ACCEPT,
  MAX_ATTACHMENT_SIZE,
  formatAttachmentSize,
  getAttachmentUrl,
  saveAttachmentPreview,
  updateAttachment,
  validateAttachment,
} from './chatAttachments.js'

// Product Owner decision (JN-80): only PDF, JPG/JPEG and PNG, up to 5 MB.
const IMAGE_ERROR = 'Unsupported file type. Images must be JPG, JPEG or PNG.'
const FILE_ERROR = 'Unsupported file type. Files must be PDF.'

test('the file pickers only offer the approved types', () => {
  assert.equal(IMAGE_ACCEPT, '.jpg,.jpeg,.png')
  assert.equal(DOCUMENT_ACCEPT, '.pdf')
  assert.equal(ALLOWED_ATTACHMENTS_TEXT, 'PDF, JPG, JPEG or PNG; up to 5 MB per file.')
})

test('accepts PDF, JPG, JPEG and PNG, including upper-case extensions and files without a browser MIME type', () => {
  assert.equal(validateAttachment({ name: 'photo.jpg', type: 'image/jpeg', size: 1024 }, 'image'), '')
  assert.equal(validateAttachment({ name: 'photo.JPEG', type: 'image/jpeg', size: 1024 }, 'image'), '')
  assert.equal(validateAttachment({ name: 'chart.png', type: 'image/png', size: 1024 }, 'image'), '')
  assert.equal(validateAttachment({ name: 'offer.pdf', type: 'application/pdf', size: 1024 }, 'document'), '')
  assert.equal(validateAttachment({ name: 'offer.PDF', type: '', size: 1024 }, 'document'), '')
})

test('rejects every other format', () => {
  for (const name of ['photo.webp', 'photo.gif', 'photo.bmp', 'photo.svg', 'photo.heic']) {
    assert.equal(validateAttachment({ name, type: '', size: 1 }, 'image'), IMAGE_ERROR, name)
  }
  for (const name of ['notes.txt', 'offer.doc', 'offer.docx', 'prices.xls', 'prices.xlsx', 'script.exe', 'archive.zip', 'noextension']) {
    assert.equal(validateAttachment({ name, type: '', size: 1 }, 'document'), FILE_ERROR, name)
  }
})

test('rejects an approved type selected with the wrong picker', () => {
  assert.equal(validateAttachment({ name: 'offer.pdf', type: 'application/pdf', size: 1 }, 'image'), IMAGE_ERROR)
  assert.equal(validateAttachment({ name: 'photo.png', type: 'image/png', size: 1 }, 'document'), FILE_ERROR)
})

test('rejects a file whose MIME type does not match its extension', () => {
  assert.equal(validateAttachment({ name: 'photo.png', type: 'image/jpeg', size: 1 }, 'image'), IMAGE_ERROR)
  assert.equal(validateAttachment({ name: 'offer.pdf', type: 'text/plain', size: 1 }, 'document'), FILE_ERROR)
})

test('enforces the 5 MB limit and rejects empty files', () => {
  assert.equal(MAX_ATTACHMENT_SIZE, 5 * 1024 * 1024)
  assert.equal(validateAttachment({ name: 'big.pdf', type: 'application/pdf', size: MAX_ATTACHMENT_SIZE }, 'document'), '')
  assert.equal(validateAttachment({ name: 'big.pdf', type: 'application/pdf', size: MAX_ATTACHMENT_SIZE + 1 }, 'document'), 'File exceeds the 5 MB limit.')
  assert.equal(validateAttachment({ name: 'big.png', type: 'image/png', size: MAX_ATTACHMENT_SIZE + 1 }, 'image'), 'File exceeds the 5 MB limit.')
  assert.equal(validateAttachment({ name: 'empty.png', type: 'image/png', size: 0 }, 'image'), 'File is empty.')
})

test('formats attachment sizes for display', () => {
  assert.equal(formatAttachmentSize(512), '512 B')
  assert.equal(formatAttachmentSize(1024), '1.0 KB')
  assert.equal(formatAttachmentSize(1024 * 1024), '1.0 MB')
})

test('only exposes usable HTTP attachment URLs', () => {
  assert.equal(getAttachmentUrl(' https://example.com/image.png '), 'https://example.com/image.png')
  assert.equal(getAttachmentUrl('/media/offer.pdf'), '/media/offer.pdf')
  for (const value of [null, '', '  ', 'javascript:alert(1)', 'data:text/html,test', 'https://']) {
    assert.equal(getAttachmentUrl(value), '')
  }
})

test('saves one file per call and returns a composer patch, not a message', async () => {
  const calls = []
  const preview = { id: 3, conversation_id: 12, file_name: 'offer.pdf', url: null }
  const upload = async (...args) => {
    calls.push(args)
    return preview
  }
  const file = new File(['pdf'], 'offer.pdf', { type: 'application/pdf' })

  const patch = await saveAttachmentPreview(upload, '12', file)

  assert.deepEqual(calls, [['12', file]])
  assert.deepEqual(patch, { status: 'saved', preview, error: '' })
  assert.equal('message_text' in patch, false)
  assert.equal('text' in patch, false)
})

test('reports a failed preview save without throwing', async () => {
  const file = new File(['pdf'], 'offer.pdf', { type: 'application/pdf' })

  assert.deepEqual(
    await saveAttachmentPreview(async () => { throw new Error('File is empty.') }, '12', file),
    { status: 'failed', preview: null, error: 'File is empty.' },
  )
  assert.deepEqual(
    await saveAttachmentPreview(async () => { throw 'boom' }, '12', file),
    { status: 'failed', preview: null, error: 'The file could not be saved. Please try again.' },
  )

  let called = false
  const result = await saveAttachmentPreview(async () => { called = true }, null, file)
  assert.equal(called, false)
  assert.equal(result.status, 'failed')
  assert.match(result.error, /valid ID/)
})

test('updates only the matching composer attachment', () => {
  const items = [{ id: 1, status: 'saving' }, { id: 2, status: 'saving' }]
  const updated = updateAttachment(items, 2, { status: 'saved' })

  assert.deepEqual(updated, [{ id: 1, status: 'saving' }, { id: 2, status: 'saved' }])
  assert.deepEqual(items[1], { id: 2, status: 'saving' })
  assert.deepEqual(updateAttachment(items, 99, { status: 'saved' }), items)
})

test('describes attachments accurately as private, saved previews', () => {
  assert.match(ATTACHMENT_PREVIEW_NOTE, /previews only/)
  assert.match(ATTACHMENT_PREVIEW_NOTE, /saved privately/)
  assert.match(ATTACHMENT_PREVIEW_NOTE, /never sent/)
  assert.doesNotMatch(ATTACHMENT_PREVIEW_NOTE, /not be (sent or )?saved/)
})
