import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  RECEIVED_REQUEST_STATUSES,
  filterRequestsByStatus,
  getReceivedRequestsViewState,
} from './receivedRequestsViewState.js'

test('ReceivedPriceRequestsPage resolves loading state first', () => {
  assert.equal(getReceivedRequestsViewState({
    isLoading: true,
    errorMessage: 'error',
    requests: [],
  }), 'loading')
})

test('ReceivedPriceRequestsPage resolves error state', () => {
  assert.equal(getReceivedRequestsViewState({
    isLoading: false,
    errorMessage: 'Could not load',
    requests: [],
  }), 'error')
})

test('ReceivedPriceRequestsPage resolves empty state', () => {
  assert.equal(getReceivedRequestsViewState({
    isLoading: false,
    errorMessage: '',
    requests: [],
  }), 'empty')
})

test('ReceivedPriceRequestsPage resolves list state', () => {
  assert.equal(getReceivedRequestsViewState({
    isLoading: false,
    errorMessage: '',
    requests: [{ id: 1 }],
  }), 'list')
})

const requestsWithEveryStatus = [
  { id: 1, status: 'pending' },
  { id: 2, status: 'offers_received' },
  { id: 3, status: 'pending_review' },
  { id: 4, status: 'accepted' },
  { id: 5, status: 'closed' },
  { id: 6, status: 'pending' },
]

test('status filter offers exactly the five backend statuses', () => {
  assert.deepEqual(
    RECEIVED_REQUEST_STATUSES.map((option) => option.value),
    ['pending', 'offers_received', 'pending_review', 'accepted', 'closed'],
  )
})

test('an empty status shows every request', () => {
  assert.deepEqual(filterRequestsByStatus(requestsWithEveryStatus, ''), requestsWithEveryStatus)
})

for (const { value } of RECEIVED_REQUEST_STATUSES) {
  test(`status filter "${value}" shows only requests with that status`, () => {
    const filtered = filterRequestsByStatus(requestsWithEveryStatus, value)
    assert.ok(filtered.length > 0)
    assert.ok(filtered.every((request) => request.status === value))
    assert.equal(
      filtered.length,
      requestsWithEveryStatus.filter((request) => request.status === value).length,
    )
  })
}

test('a status with no matching requests resolves to the empty state', () => {
  const filtered = filterRequestsByStatus([{ id: 1, status: 'pending' }], 'closed')
  assert.deepEqual(filtered, [])
  assert.equal(getReceivedRequestsViewState({
    isLoading: false,
    errorMessage: '',
    requests: filtered,
  }), 'empty')
})
