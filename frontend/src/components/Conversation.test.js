import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let server
let MessageAttachment

before(async () => {
  server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
  ;({ MessageAttachment } = await server.ssrLoadModule('/src/components/Conversation.jsx'))
})

after(async () => {
  await server?.close()
})

test('renders image and PDF attachments using their backend fields', () => {
  const image = renderToStaticMarkup(createElement(MessageAttachment, {
    attachment: { id: 1, file_name: 'photo.png', file_type: 'image/png', url: '/photo.png' },
  }))
  const pdf = renderToStaticMarkup(createElement(MessageAttachment, {
    attachment: { id: 2, file_name: 'offer.pdf', file_type: 'application/pdf', url: '/offer.pdf' },
  }))

  assert.match(image, /<img[^>]*src="\/photo\.png"[^>]*alt="photo\.png"/)
  assert.match(pdf, /href="\/offer\.pdf"/)
  assert.match(pdf, /offer\.pdf \(PDF\)/)
  assert.match(pdf, /If unavailable, refresh messages\./)
})

test('shows an unavailable attachment without a broken or unsafe link', () => {
  for (const url of [null, 'javascript:alert(1)']) {
    const markup = renderToStaticMarkup(createElement(MessageAttachment, {
      attachment: { id: 3, file_name: 'missing.pdf', file_type: 'application/pdf', url },
    }))
    assert.match(markup, /missing\.pdf \(unavailable; refresh messages to try again\)/)
    assert.doesNotMatch(markup, /<a |<img /)
  }
})
