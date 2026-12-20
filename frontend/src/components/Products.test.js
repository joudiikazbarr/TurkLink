import assert from 'node:assert/strict'
import { after, afterEach, before, test } from 'node:test'
import { JSDOM } from 'jsdom'
import { createServer } from 'vite'

const originalFetch = globalThis.fetch
const originalWindow = globalThis.window
const originalDocument = globalThis.document
const originalActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT

let dom
let server
let React
let act
let createRoot
let Products
let root

const catalogue = [
  { id: 12, name: 'Local boxes', category: 'Packaging', price: '1.00', currency: 'USD', availableQuantity: 5, measurementUnit: 'pcs', availability: 'Available', exporterName: 'Local exporter' },
  { id: 37, name: 'Local cotton', category: 'Textiles', price: '2.00', currency: 'USD', availableQuantity: 10, measurementUnit: 'kg', availability: 'Available', exporterName: 'Another exporter' },
  { id: 50, name: 'Local hemp', category: 'Textiles', price: '3.00', currency: 'USD', availableQuantity: 15, measurementUnit: 'kg', availability: 'Available', exporterName: 'Third exporter' },
]
const comparison = [
  { id: 12, name: 'Backend boxes', image: null, category: 'Packaging', price: '4.50', currency: 'EUR', availableQuantity: 1000, measurementUnit: 'pcs', availability: 'Available', exporterName: null },
  { id: 37, name: 'Backend cotton', image: 'https://example.test/cotton.jpg', category: 'Textiles', price: '7.00', currency: 'USD', availableQuantity: 20, measurementUnit: 'kg', availability: 'Available', exporterName: 'Backend exporter' },
  { id: 50, name: 'Backend hemp', image: null, category: 'Textiles', price: '8.00', currency: 'USD', availableQuantity: 30, measurementUnit: 'kg', availability: 'Available', exporterName: 'Third exporter' },
]

function response(status, data) {
  return { status, ok: status >= 200 && status < 300, json: async () => data }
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
  ;({ default: Products } = await server.ssrLoadModule('/src/components/Products.jsx'))
})

afterEach(async () => {
  if (root) await act(async () => root.unmount())
  root = null
  globalThis.fetch = originalFetch
})

after(async () => {
  await server?.close()
  dom?.window.close()
  globalThis.window = originalWindow
  globalThis.document = originalDocument
  globalThis.IS_REACT_ACT_ENVIRONMENT = originalActEnvironment
})

async function renderProducts() {
  root = createRoot(document.getElementById('root'))
  await act(async () => root.render(React.createElement(Products, { role: 'Importer' })))
}

async function click(element) {
  assert.ok(element)
  await act(async () => element.click())
}

function button(text) {
  return [...document.querySelectorAll('button')].find((item) => item.textContent.includes(text))
}

async function selectProducts(count) {
  const checkboxes = [...document.querySelectorAll('input[type="checkbox"]')]
  for (const checkbox of checkboxes.slice(0, count)) await click(checkbox)
}

test('compares server records, prevents duplicate submissions, and supports remove and back', async () => {
  let resolveComparison
  const pending = new Promise((resolve) => { resolveComparison = resolve })
  const requests = []
  globalThis.fetch = async (url, options) => {
    requests.push({ url, options })
    if (!url.endsWith('/compare/')) return response(200, catalogue)
    return requests.filter((request) => request.url.endsWith('/compare/')).length === 1
      ? pending
      : response(200, comparison.slice(0, 2))
  }
  await renderProducts()
  await selectProducts(3)
  await act(async () => {
    const compareButton = button('Compare')
    compareButton.click()
    compareButton.click()
  })
  assert.ok(button('Comparing...').disabled)
  assert.ok([...document.querySelectorAll('input[type="checkbox"]')].every((item) => item.disabled))
  await click(button('Comparing...'))
  assert.equal(requests.filter((request) => request.url.endsWith('/compare/')).length, 1)
  assert.deepEqual(JSON.parse(requests.at(-1).options.body), { product_ids: [12, 37, 50] })

  await act(async () => resolveComparison(response(200, comparison)))
  const table = document.querySelector('table')
  assert.ok(table)
  assert.match(table.textContent, /Backend boxes/)
  assert.doesNotMatch(table.textContent, /Local boxes|Exporter country/)
  assert.match(table.textContent, /€4\.50 EUR/)
  assert.match(table.textContent, /1,000 pcs/)
  assert.match(table.textContent, /Not specified/)
  assert.ok(table.querySelector('[aria-label="Backend boxes (image unavailable)"]'))
  assert.equal(table.querySelector('img').getAttribute('src'), 'https://example.test/cotton.jpg')

  await click(table.querySelector('[aria-label="Remove Backend hemp from comparison"]'))
  assert.doesNotMatch(table.textContent, /Backend hemp/)
  await click(button('Back to Products'))
  assert.equal(document.querySelectorAll('input[type="checkbox"]:checked').length, 2)
  await click(button('Compare'))
  assert.deepEqual(JSON.parse(requests.at(-1).options.body), { product_ids: [12, 37] })
  assert.match(document.querySelector('table').textContent, /Backend boxes/)
  assert.doesNotMatch(document.querySelector('table').textContent, /Backend hemp/)
})

test('shows an error, preserves selections, and retries comparison', async () => {
  let attempts = 0
  globalThis.fetch = async (url) => {
    if (!url.endsWith('/compare/')) return response(200, catalogue)
    attempts += 1
    return attempts === 1 ? response(404, { detail: 'Not found.' }) : response(200, comparison.slice(0, 2))
  }
  await renderProducts()
  await selectProducts(2)
  await click(button('Compare'))
  assert.match(document.querySelector('[role="alert"]').textContent, /unavailable or could not be found/)
  assert.equal(document.querySelectorAll('input[type="checkbox"]:checked').length, 2)
  assert.equal(document.querySelector('table'), null)
  await click(button('Compare'))
  assert.equal(attempts, 2)
  assert.match(document.querySelector('table').textContent, /Backend boxes/)
  await click(button('Remove'))
  assert.equal(document.querySelector('table'), null)
  assert.equal(document.querySelectorAll('input[type="checkbox"]:checked').length, 1)
})
