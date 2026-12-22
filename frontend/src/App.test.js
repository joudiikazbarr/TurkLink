// JN-78: the comparison selection and the current page survive a page
// refresh (sessionStorage), and are removed on sign-out and user switch.
// A "refresh" unmounts the app and mounts a new one in the same window:
// all React state is lost and only sessionStorage is kept, as in a browser.
import assert from 'node:assert/strict'
import { after, afterEach, before, beforeEach, test } from 'node:test'
import { JSDOM } from 'jsdom'
import { createServer } from 'vite'

const KEY = 'turklink.workspace'
const originalFetch = globalThis.fetch
const originalWindow = globalThis.window
const originalDocument = globalThis.document
const originalActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT

let dom
let server
let React
let act
let createRoot
let App
let root

const ALICE = { email: 'alice@example.test', role: 'importer', full_name: 'Alice Importer' }
const BOB = { email: 'bob@example.test', role: 'importer', full_name: 'Bob Importer' }
const EXPORTER = { email: 'eve@example.test', role: 'exporter', full_name: 'Eve Exporter' }

const catalogue = [
  { id: 12, name: 'Local boxes', category: 'Packaging', price: '1.00', currency: 'USD', availableQuantity: 5, measurementUnit: 'pcs', availability: 'Available', exporterName: 'Local exporter' },
  { id: 37, name: 'Local cotton', category: 'Textiles', price: '2.00', currency: 'USD', availableQuantity: 10, measurementUnit: 'kg', availability: 'Available', exporterName: 'Another exporter' },
  { id: 50, name: 'Local hemp', category: 'Textiles', price: '3.00', currency: 'USD', availableQuantity: 15, measurementUnit: 'kg', availability: 'Available', exporterName: 'Third exporter' },
]

// A stand-in for the backend: the signed-in user, and every request made.
let backend

function response(status, data) {
  return { status, ok: status >= 200 && status < 300, json: async () => data }
}

// Conversations as GET /api/v1/conversations/ returns them, with the messages
// of each and the unread count the backend keeps for the signed-in user.
function makeChat() {
  return {
    conversations: [
      { id: 7, counterpart_name: 'Anatolia Textiles', counterpart_role: 'exporter', product_id: 12, product_name: 'Local boxes', last_activity_at: '2026-12-20T10:00:00Z', unread_count: 2 },
      { id: 8, counterpart_name: 'Bosphorus Packaging', counterpart_role: 'exporter', product_id: null, product_name: null, last_activity_at: '2026-12-19T10:00:00Z', unread_count: 1 },
    ],
    messages: {
      7: [
        { id: 70, conversation_id: 7, message_text: 'Secret first line', sender_id: 1, sender_name: 'Alice Importer', sender_role: 'importer', sent_at: '2026-12-20T09:00:00Z' },
        { id: 71, conversation_id: 7, message_text: 'Reply one', sender_id: 2, sender_name: 'Anatolia Textiles', sender_role: 'exporter', sent_at: '2026-12-20T09:30:00Z' },
        { id: 72, conversation_id: 7, message_text: 'Reply two', sender_id: 2, sender_name: 'Anatolia Textiles', sender_role: 'exporter', sent_at: '2026-12-20T10:00:00Z' },
      ],
      8: [],
    },
  }
}

function chatResponse(chat, url, method, body) {
  if (url === '/api/v1/conversations/unread-count/') {
    return response(200, { unread_count: chat.conversations.reduce((sum, c) => sum + c.unread_count, 0) })
  }
  if (url === '/api/v1/conversations/' && method === 'GET') return response(200, chat.conversations)
  const match = url.match(/^\/api\/v1\/conversations\/(\d+)\/(messages|read)\/$/)
  if (!match) return null
  const conversation = chat.conversations.find((c) => c.id === Number(match[1]))
  if (!conversation) return response(404, { detail: 'Not found.' })
  if (match[2] === 'messages') return response(200, chat.messages[conversation.id])
  // Every loaded message is read once the newest id is posted.
  const newest = Math.max(...chat.messages[conversation.id].map((m) => m.id))
  if (body.last_read_message_id >= newest) conversation.unread_count = 0
  return response(200, { conversation_id: conversation.id, unread_count: conversation.unread_count })
}

function useBackend({ user = null, logoutStatus = 200, compareStatus = 200, chat = { conversations: [], messages: {} } } = {}) {
  backend = { user, requests: [], chat }
  globalThis.fetch = async (url, options = {}) => {
    const method = options.method || 'GET'
    const body = options.body ? JSON.parse(options.body) : null
    backend.requests.push({ url, method, body })

    if (url === '/api/v1/auth/session/') {
      return backend.user ? response(200, backend.user) : response(401, { detail: 'Not signed in.' })
    }
    if (url === '/api/v1/auth/login/') {
      const users = [ALICE, BOB, EXPORTER]
      backend.user = users.find((item) => item.email === body.email && item.role === body.role) || null
      return backend.user
        ? response(200, { message: 'Login successful.', ...backend.user })
        : response(400, { detail: 'Invalid credentials.' })
    }
    if (url === '/api/v1/auth/logout/') {
      if (logoutStatus === 200) backend.user = null
      return response(logoutStatus, logoutStatus === 200 ? { message: 'Logged out.' } : { detail: 'Error.' })
    }
    if (url.startsWith('/api/v1/conversations/')) {
      const chatReply = chatResponse(backend.chat, url, method, body)
      if (chatReply) return chatReply
    }
    if (url.startsWith('/api/v1/products/compare/')) {
      if (compareStatus !== 200) return response(compareStatus, { detail: 'One or more selected products were not found.' })
      return response(200, body.product_ids.map((id) => ({
        ...catalogue.find((product) => product.id === id),
        name: `Server ${id}`,
        image: null,
      })))
    }
    if (url.startsWith('/api/v1/products/')) return response(200, catalogue)
    throw new Error(`Unexpected request ${method} ${url}`)
  }
}

function comparisonRequests() {
  return backend.requests.filter((request) => request.url.startsWith('/api/v1/products/compare/'))
}

before(async () => {
  dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: 'http://localhost/' })
  globalThis.window = dom.window
  globalThis.document = dom.window.document
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  React = await import('react')
  act = React.act
  ;({ createRoot } = await import('react-dom/client'))
  server = await createServer({ configFile: false, server: { middlewareMode: true }, appType: 'custom' })
  ;({ default: App } = await server.ssrLoadModule('/src/App.jsx'))
})

beforeEach(() => {
  dom.window.sessionStorage.clear()
  dom.window.localStorage.clear()
})

afterEach(async () => {
  await unmount()
  globalThis.fetch = originalFetch
})

after(async () => {
  await server?.close()
  dom?.window.close()
  globalThis.window = originalWindow
  globalThis.document = originalDocument
  globalThis.IS_REACT_ACT_ENVIRONMENT = originalActEnvironment
})

async function unmount() {
  if (root) await act(async () => root.unmount())
  root = null
}

async function settle() {
  // Let pending requests and the timers they start finish.
  for (let i = 0; i < 5; i += 1) {
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)) })
  }
}

async function openApp() {
  root = createRoot(document.getElementById('root'))
  await act(async () => root.render(React.createElement(App)))
  await settle()
}

async function refresh() {
  await unmount()
  await openApp()
}

async function click(element) {
  assert.ok(element, 'element not found')
  await act(async () => element.click())
  await settle()
}

function button(text) {
  return [...document.querySelectorAll('button')].find((item) => item.textContent.trim().startsWith(text))
}

// The label, without the unread count that Messages may add ("Messages, 3 unread").
function navLabel(item) {
  return item?.getAttribute('aria-label').replace(/, \d+ unread$/, '')
}

function navButton(label) {
  return [...document.querySelectorAll('nav[aria-label="Dashboard navigation"] button')]
    .find((item) => navLabel(item) === label)
}

function currentPage() {
  return navLabel(document.querySelector('nav[aria-label="Dashboard navigation"] [aria-current="page"]'))
}

function checkbox(name) {
  return document.querySelector(`input[aria-label="Select ${name} for comparison"]`)
}

function checkedNames() {
  return [...document.querySelectorAll('input[type="checkbox"]:checked')]
    .map((item) => item.getAttribute('aria-label').replace(/^Select | for comparison$/g, ''))
}

function compareLabel() {
  return document.querySelector('.products-page__compare-button')?.textContent.replace(/\s+/g, ' ').trim()
}

function stored() {
  const value = dom.window.sessionStorage.getItem(KEY)
  return value === null ? null : JSON.parse(value)
}

async function fill(label, value) {
  const input = [...document.querySelectorAll('input')].find((item) => (
    item.labels && [...item.labels].some((itemLabel) => itemLabel.textContent.includes(label))
  ))
  assert.ok(input, `no input labelled ${label}`)
  const setValue = Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set
  await act(async () => {
    setValue.call(input, value)
    input.dispatchEvent(new dom.window.Event('input', { bubbles: true }))
  })
}

async function signIn(user, role = 'Importer') {
  await click([...document.querySelectorAll('[role="radio"]')].find((item) => item.textContent === role))
  await fill('Email Address', user.email)
  await fill('Password', 'local-test-pass')
  await click(document.querySelector('button[type="submit"]'))
}

async function signOut() {
  await click(document.querySelector('.profile-button'))
  await click(button('Log out'))
}

async function selectOnProducts(...names) {
  await click(navButton('Products'))
  for (const name of names) await click(checkbox(name))
}

test('the comparison selection and the Products page survive a refresh', async () => {
  useBackend({ user: ALICE })
  await openApp()
  assert.equal(currentPage(), 'Dashboard')

  await selectOnProducts('Local boxes', 'Local hemp')
  assert.equal(compareLabel(), 'Compare (2)')
  assert.deepEqual(stored(), {
    version: 1,
    owner: 'importer:alice@example.test',
    page: 'Products',
    comparison: { productIds: [12, 50], isOpen: false },
  })

  await refresh()
  assert.equal(currentPage(), 'Products')
  assert.deepEqual(checkedNames(), ['Local boxes', 'Local hemp'])
  assert.equal(compareLabel(), 'Compare (2)')
  assert.equal(document.querySelector('table'), null)
  assert.equal(comparisonRequests().length, 0)

  // The restored selection works as before: compare, then remove.
  await click(button('Compare'))
  assert.deepEqual(comparisonRequests().at(-1).body, { product_ids: [12, 50] })
  assert.match(document.querySelector('table').textContent, /Server 12[\s\S]*Server 50/)
})

test('an open comparison is reopened after a refresh with fresh server data', async () => {
  useBackend({ user: ALICE })
  await openApp()
  await selectOnProducts('Local boxes', 'Local cotton', 'Local hemp')
  await click(button('Compare'))
  assert.ok(document.querySelector('table'))
  assert.equal(stored().comparison.isOpen, true)

  await click(document.querySelector('[aria-label="Remove Server 37 from comparison"]'))
  assert.deepEqual(stored().comparison, { productIds: [12, 50], isOpen: true })

  const before = comparisonRequests().length
  await refresh()
  assert.equal(currentPage(), 'Products')
  assert.equal(comparisonRequests().length, before + 1)
  assert.deepEqual(comparisonRequests().at(-1).body, { product_ids: [12, 50] })
  const table = document.querySelector('table')
  assert.ok(table)
  assert.match(table.textContent, /Server 12/)
  assert.doesNotMatch(table.textContent, /Server 37/)

  // Back to Products is remembered too: the next refresh shows the list.
  await click(button('Back to Products'))
  await refresh()
  assert.equal(document.querySelector('table'), null)
  assert.deepEqual(checkedNames(), ['Local boxes', 'Local hemp'])
})

test('the current page survives a refresh for both roles', async () => {
  useBackend({ user: ALICE })
  await openApp()
  await click(navButton('Products'))
  await refresh()
  assert.equal(currentPage(), 'Products')
  assert.match(document.querySelector('main h1').textContent, /Explore products/)

  await click(navButton('Dashboard'))
  await refresh()
  assert.equal(currentPage(), 'Dashboard')

  await signOut()
  await signIn(EXPORTER, 'Exporter')
  await click(navButton('Received Price Requests'))
  await refresh()
  assert.equal(currentPage(), 'Received Price Requests')
})

test('the dashboard shows only MVP features, with no demo content', async () => {
  useBackend({ user: ALICE })
  await openApp()
  const text = document.body.textContent
  for (const removed of ['Find Suppliers', 'Recent RFQs', 'Total RFQs', 'Create RFQ', 'Settings', 'My RFQs', 'Forgot password']) {
    assert.equal(text.includes(removed), false, removed)
  }
  assert.equal(document.querySelector('[aria-label^="Notifications"]'), null)
  assert.equal(document.querySelector('.message-badge, .topbar-count'), null)
  assert.deepEqual(
    [...document.querySelectorAll('nav[aria-label="Dashboard navigation"] button')].map((b) => b.getAttribute('aria-label')),
    ['Dashboard', 'Products', 'Messages'],
  )
  await click(document.querySelector('button[aria-haspopup="menu"]'))
  assert.deepEqual([...document.querySelectorAll('[role="menuitem"]')].map((b) => b.textContent), ['Log out'])
  await click(document.querySelector('button[aria-haspopup="menu"]'))

  // The feature link opens the real page.
  await click([...document.querySelectorAll('.quick-action-card')].find((b) => b.textContent.includes('Products')))
  assert.equal(currentPage(), 'Products')

  await signOut()
  await signIn(EXPORTER, 'Exporter')
  assert.deepEqual(
    [...document.querySelectorAll('nav[aria-label="Dashboard navigation"] button')].map((b) => b.getAttribute('aria-label')),
    ['Dashboard', 'My Products', 'Received Price Requests', 'Messages'],
  )
  assert.equal(document.querySelector('input[aria-label="Search products or suppliers"]'), null)
})

test('a saved page the role cannot open falls back to the Dashboard', async () => {
  dom.window.sessionStorage.setItem(KEY, JSON.stringify({
    version: 1,
    owner: 'exporter:eve@example.test',
    page: 'Products',
    comparison: { productIds: [12, 37], isOpen: true },
  }))
  useBackend({ user: EXPORTER })
  await openApp()
  assert.equal(currentPage(), 'Dashboard')
  assert.equal(comparisonRequests().length, 0)

  dom.window.sessionStorage.setItem(KEY, JSON.stringify({
    version: 1, owner: 'exporter:eve@example.test', page: 'Admin', comparison: { productIds: [], isOpen: false },
  }))
  await refresh()
  assert.equal(currentPage(), 'Dashboard')
})

test('signing out removes the saved data; signing in again starts empty', async () => {
  useBackend({ user: ALICE })
  await openApp()
  await selectOnProducts('Local boxes', 'Local cotton')
  assert.ok(stored())

  await signOut()
  assert.ok(document.querySelector('button[type="submit"]'), 'sign-in page shown')
  assert.equal(stored(), null)

  await signIn(ALICE)
  assert.equal(currentPage(), 'Dashboard')
  await click(navButton('Products'))
  assert.deepEqual(checkedNames(), [])
  assert.equal(compareLabel(), 'Compare (0)')
})

test('a failed sign-out keeps the user signed in with the saved data', async () => {
  useBackend({ user: ALICE, logoutStatus: 500 })
  await openApp()
  await selectOnProducts('Local boxes', 'Local cotton')

  await signOut()
  assert.match(document.body.textContent, /could not sign you out/)
  assert.deepEqual(stored().comparison.productIds, [12, 37])
  await refresh()
  assert.deepEqual(checkedNames(), ['Local boxes', 'Local cotton'])
})

test('after a user switch, the new user never sees the previous selection', async () => {
  useBackend({ user: ALICE })
  await openApp()
  await selectOnProducts('Local boxes', 'Local cotton')
  await click(button('Compare'))

  // Bob signs in in another tab, so this tab's cookie is now Bob's session.
  backend.user = BOB
  const before = comparisonRequests().length
  await refresh()
  assert.match(document.querySelector('.profile-button').textContent, /Bob Importer/)
  assert.equal(currentPage(), 'Dashboard')
  assert.equal(stored().owner, 'importer:bob@example.test')
  assert.deepEqual(stored().comparison, { productIds: [], isOpen: false })

  await click(navButton('Products'))
  assert.deepEqual(checkedNames(), [])
  assert.equal(comparisonRequests().length, before)
})

test('when the session has ended, the saved data is removed', async () => {
  useBackend({ user: ALICE })
  await openApp()
  await selectOnProducts('Local boxes', 'Local cotton')

  backend.user = null
  await refresh()
  assert.ok(document.querySelector('button[type="submit"]'), 'sign-in page shown')
  assert.equal(stored(), null)
})

test('saved products that are no longer available are dropped after a refresh', async () => {
  dom.window.sessionStorage.setItem(KEY, JSON.stringify({
    version: 1,
    owner: 'importer:alice@example.test',
    page: 'Products',
    comparison: { productIds: [12, 99, 37], isOpen: true },
  }))
  useBackend({ user: ALICE })
  await openApp()
  assert.deepEqual(comparisonRequests().map((request) => request.body), [{ product_ids: [12, 37] }])
  assert.ok(document.querySelector('table'))
  assert.deepEqual(stored().comparison, { productIds: [12, 37], isOpen: true })

  dom.window.sessionStorage.setItem(KEY, JSON.stringify({
    version: 1,
    owner: 'importer:alice@example.test',
    page: 'Products',
    comparison: { productIds: [12, 99], isOpen: true },
  }))
  await refresh()
  assert.equal(comparisonRequests().length, 1)
  assert.equal(document.querySelector('table'), null)
  assert.equal(compareLabel(), 'Compare (1)')
  assert.deepEqual(stored().comparison, { productIds: [12], isOpen: false })
})

test('if reopening the comparison fails, the selection is kept with the error', async () => {
  dom.window.sessionStorage.setItem(KEY, JSON.stringify({
    version: 1,
    owner: 'importer:alice@example.test',
    page: 'Products',
    comparison: { productIds: [12, 37], isOpen: true },
  }))
  useBackend({ user: ALICE, compareStatus: 404 })
  await openApp()
  assert.equal(comparisonRequests().length, 1)
  assert.equal(document.querySelector('table'), null)
  assert.ok(document.querySelector('[role="alert"]'))
  assert.deepEqual(checkedNames(), ['Local boxes', 'Local cotton'])
  assert.deepEqual(stored().comparison, { productIds: [12, 37], isOpen: false })
})

test('Messages: real unread counts, the conversation list and marking read', async () => {
  useBackend({ user: ALICE, chat: makeChat() })
  await openApp()

  // The badge is the backend total, not a fixed number.
  assert.equal(navButton('Messages').getAttribute('aria-label'), 'Messages, 3 unread')
  assert.equal(navButton('Messages').querySelector('.message-badge').textContent, '3')

  await click(navButton('Messages'))
  const items = [...document.querySelectorAll('.messages-page__item')]
  assert.deepEqual(items.map((item) => item.querySelector('strong').textContent), ['Anatolia Textiles', 'Bosphorus Packaging'])
  assert.ok(items[0].textContent.includes('Local boxes'))
  assert.ok(items[1].textContent.includes('General conversation'))
  assert.equal(items[0].querySelector('.messages-page__unread').textContent, '2')
  // No message preview in the list (E3).
  assert.equal(document.body.textContent.includes('Secret first line'), false)
  assert.equal(backend.requests.some((r) => r.url.endsWith('/messages/')), false)

  await click(items[0])
  assert.ok(document.body.textContent.includes('Reply two'))
  assert.ok(document.body.textContent.includes('Importer (you)'))
  assert.ok(document.body.textContent.includes('About Local boxes'))
  const read = backend.requests.filter((r) => r.url === '/api/v1/conversations/7/read/')
  assert.deepEqual(read.map((r) => [r.method, r.body]), [['POST', { last_read_message_id: 72 }]])
  assert.equal(navButton('Messages').getAttribute('aria-label'), 'Messages, 1 unread')

  await click(button('Back'))
  const after = [...document.querySelectorAll('.messages-page__item')]
  assert.equal(after[0].querySelector('.messages-page__unread'), null)
  assert.equal(after[1].querySelector('.messages-page__unread').textContent, '1')

  // An empty conversation has nothing to mark read.
  await click(after[1])
  assert.equal(backend.requests.some((r) => r.url === '/api/v1/conversations/8/read/'), false)
  assert.equal(navButton('Messages').getAttribute('aria-label'), 'Messages, 1 unread')
})

test('Messages for an Exporter list importers by name, with Refresh and no badge at zero', async () => {
  const chat = {
    conversations: [
      { id: 9, counterpart_name: 'Ayse Kaya', counterpart_role: 'importer', product_id: 37, product_name: 'Local cotton', last_activity_at: '2026-12-21T10:00:00Z', unread_count: 0 },
    ],
    messages: { 9: [] },
  }
  useBackend({ user: EXPORTER, chat })
  await openApp()
  assert.equal(navButton('Messages').getAttribute('aria-label'), 'Messages')
  assert.equal(document.querySelector('.message-badge'), null)

  await click(navButton('Messages'))
  assert.equal(document.querySelector('.messages-page__item strong').textContent, 'Ayse Kaya')

  chat.conversations[0].unread_count = 4
  const before = backend.requests.length
  await click(button('Refresh'))
  assert.ok(backend.requests.slice(before).some((r) => r.url === '/api/v1/conversations/' && r.method === 'GET'))
  assert.equal(document.querySelector('.messages-page__unread').textContent, '4')
  assert.equal(navButton('Messages').getAttribute('aria-label'), 'Messages, 4 unread')

  await click(document.querySelector('.messages-page__item'))
  assert.ok(document.body.textContent.includes('Exporter (you)'))
  assert.ok(document.body.textContent.includes('Ayse Kaya'))
})

test('Messages shows the error and keeps the badge hidden when loading fails', async () => {
  useBackend({ user: ALICE })
  const fakeFetch = globalThis.fetch
  globalThis.fetch = async (url, options) => (
    url.startsWith('/api/v1/conversations/')
      ? response(500, { detail: 'Server error.' })
      : fakeFetch(url, options)
  )
  await openApp()
  assert.equal(document.querySelector('.message-badge'), null)
  await click(navButton('Messages'))
  assert.ok(document.querySelector('[role="alert"]').textContent.includes('Server error.'))
})
