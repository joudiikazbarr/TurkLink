import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let server
let Conversation
let AttachmentPreview

before(async () => {
  server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
  ;({ default: Conversation, AttachmentPreview } = await server.ssrLoadModule('/src/components/Conversation.jsx'))
})

after(async () => {
  await server?.close()
})

function renderPreview(patch) {
  const file = new File(['pdf'], 'offer.pdf', { type: 'application/pdf' })
  return renderToStaticMarkup(createElement('ul', null, createElement(AttachmentPreview, {
    attachment: { id: 1, file, kind: 'document', previewUrl: '', ...patch },
    onRemove: () => {},
  })))
}

test('shows a saving preview in the composer and blocks removal until it finishes', () => {
  const markup = renderPreview({ status: 'saving', preview: null, error: '' })

  assert.match(markup, /offer\.pdf/)
  assert.match(markup, /Saving preview privately\.\.\./)
  assert.match(markup, /<button[^>]*aria-label="Remove offer\.pdf"[^>]*disabled=""/)
})

test('shows a saved preview as private and not sent, with a safe link only', () => {
  const saved = renderPreview({
    status: 'saved',
    preview: { id: 7, file_name: 'offer.pdf', url: 'https://storage.example/signed/offer.pdf?token=t' },
    error: '',
  })
  assert.match(saved, /Saved privately \(not sent\)/)
  assert.match(saved, /href="https:\/\/storage\.example\/signed\/offer\.pdf\?token=t"/)
  assert.match(saved, /rel="noopener noreferrer"/)
  assert.doesNotMatch(saved, /disabled=""/)

  for (const url of [null, 'javascript:alert(1)']) {
    const markup = renderPreview({ status: 'saved', preview: { id: 8, url }, error: '' })
    assert.match(markup, /Saved privately \(not sent\)/)
    assert.doesNotMatch(markup, /<a /)
  }
})

test('shows a failed preview save with the backend reason', () => {
  const markup = renderPreview({ status: 'failed', preview: null, error: 'File is empty.' })

  assert.match(markup, /role="alert"[^>]*>Not saved: File is empty\./)
  assert.doesNotMatch(markup, /Saved privately/)
})

test('describes attachments as saved private previews that are never sent', () => {
  const markup = renderToStaticMarkup(createElement(Conversation, {
    exporter: { companyName: 'Acme Export' },
    conversationId: 12,
    onBack: () => {},
  }))

  assert.match(markup, /Attachments are previews only\./)
  assert.match(markup, /saved privately to TurkLink/)
  assert.match(markup, /never sent to or shown to the other participant/)
  assert.doesNotMatch(markup, /will not be sent or saved/)
  // The Send button still sends text only: it is disabled for an empty draft.
  assert.match(markup, /<button[^>]*type="submit"[^>]*disabled=""[^>]*>Send<\/button>/)
})
