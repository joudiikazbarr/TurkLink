import assert from 'node:assert/strict'
import { after, before, beforeEach, test } from 'node:test'
import { JSDOM } from 'jsdom'

import {
  claimWorkspace,
  clearWorkspace,
  getWorkspaceOwner,
  loadWorkspace,
  saveComparison,
  savePage,
} from './workspaceStorage.js'

const KEY = 'turklink.workspace'
const originalWindow = globalThis.window
let dom

before(() => {
  dom = new JSDOM('', { url: 'http://localhost/' })
  globalThis.window = dom.window
})

beforeEach(() => {
  dom.window.sessionStorage.clear()
  dom.window.localStorage.clear()
})

after(() => {
  dom.window.close()
  globalThis.window = originalWindow
})

const ALICE = getWorkspaceOwner({ email: 'Alice@Example.test ', role: 'importer' })
const BOB = getWorkspaceOwner({ email: 'bob@example.test', role: 'importer' })

test('the owner is the role and the normalized email', () => {
  assert.equal(ALICE, 'importer:alice@example.test')
  assert.equal(getWorkspaceOwner({ email: 'alice@example.test', role: 'Exporter' }), 'exporter:alice@example.test')
  assert.equal(getWorkspaceOwner({ email: '', role: 'importer' }), '')
  assert.equal(getWorkspaceOwner(null), '')
})

test('saves the page and the comparison in sessionStorage only, with no product data', () => {
  savePage(ALICE, 'Products')
  saveComparison(ALICE, [12, 37], true)

  assert.deepEqual(loadWorkspace(ALICE), {
    page: 'Products',
    comparison: { productIds: [12, 37], isOpen: true },
  })
  assert.deepEqual(JSON.parse(dom.window.sessionStorage.getItem(KEY)), {
    version: 1,
    owner: ALICE,
    page: 'Products',
    comparison: { productIds: [12, 37], isOpen: true },
  })
  assert.equal(dom.window.localStorage.length, 0)
})

test('an empty workspace when nothing is saved or no one is signed in', () => {
  const empty = { page: null, comparison: { productIds: [], isOpen: false } }
  assert.deepEqual(loadWorkspace(ALICE), empty)

  savePage('', 'Products')
  saveComparison('', [12, 37], true)
  assert.equal(dom.window.sessionStorage.getItem(KEY), null)
  assert.deepEqual(loadWorkspace(''), empty)
})

test('another user never gets the saved data, and it is removed', () => {
  savePage(ALICE, 'Products')
  saveComparison(ALICE, [12, 37], false)

  assert.deepEqual(loadWorkspace(BOB), { page: null, comparison: { productIds: [], isOpen: false } })
  assert.equal(dom.window.sessionStorage.getItem(KEY), null)
})

test('the same email with the other role is a different user', () => {
  saveComparison(ALICE, [12, 37], false)
  const aliceAsExporter = getWorkspaceOwner({ email: 'alice@example.test', role: 'exporter' })

  assert.deepEqual(loadWorkspace(aliceAsExporter).comparison, { productIds: [], isOpen: false })
})

test('claiming the workspace keeps the same user data and removes anyone else', () => {
  saveComparison(ALICE, [12, 37], false)
  claimWorkspace(ALICE)
  assert.deepEqual(loadWorkspace(ALICE).comparison.productIds, [12, 37])

  claimWorkspace(BOB)
  assert.equal(dom.window.sessionStorage.getItem(KEY), null)

  saveComparison(BOB, [50, 51], false)
  claimWorkspace('')
  assert.equal(dom.window.sessionStorage.getItem(KEY), null)
})

test('clearWorkspace removes the saved data', () => {
  savePage(ALICE, 'Products')
  clearWorkspace()
  assert.equal(dom.window.sessionStorage.getItem(KEY), null)
})

test('invalid or repeated product IDs are dropped, and one product cannot be open', () => {
  saveComparison(ALICE, [12, 12, -1, 0, 1.5, '37', 37, Number.MAX_SAFE_INTEGER + 1], true)
  assert.deepEqual(loadWorkspace(ALICE).comparison, { productIds: [12, 37], isOpen: true })

  saveComparison(ALICE, [12], true)
  assert.deepEqual(loadWorkspace(ALICE).comparison, { productIds: [12], isOpen: false })
})

test('damaged or old data is ignored and removed', () => {
  for (const value of ['not json', 'null', '[]', JSON.stringify({ version: 99, owner: ALICE, page: 'Products' })]) {
    dom.window.sessionStorage.setItem(KEY, value)
    assert.deepEqual(loadWorkspace(ALICE), { page: null, comparison: { productIds: [], isOpen: false } })
    assert.equal(dom.window.sessionStorage.getItem(KEY), null)
  }

  dom.window.sessionStorage.setItem(KEY, JSON.stringify({
    version: 1, owner: ALICE, page: 42, comparison: { productIds: 'x', isOpen: 'yes' },
  }))
  assert.deepEqual(loadWorkspace(ALICE), { page: null, comparison: { productIds: [], isOpen: false } })
})

test('keeps working when the browser blocks storage', () => {
  const blocked = {
    get sessionStorage() { throw new Error('SecurityError') },
  }
  globalThis.window = blocked
  try {
    assert.doesNotThrow(() => {
      savePage(ALICE, 'Products')
      saveComparison(ALICE, [12, 37], true)
      claimWorkspace(BOB)
      clearWorkspace()
    })
    assert.deepEqual(loadWorkspace(ALICE), { page: null, comparison: { productIds: [], isOpen: false } })
  } finally {
    globalThis.window = dom.window
  }
})

test('keeps working when storage is full', () => {
  const storage = dom.window.sessionStorage
  const originalSetItem = Object.getPrototypeOf(storage).setItem
  Object.getPrototypeOf(storage).setItem = () => { throw new Error('QuotaExceededError') }
  try {
    assert.doesNotThrow(() => saveComparison(ALICE, [12, 37], true))
    assert.deepEqual(loadWorkspace(ALICE).comparison, { productIds: [], isOpen: false })
  } finally {
    Object.getPrototypeOf(storage).setItem = originalSetItem
  }
})
