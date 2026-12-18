import assert from 'node:assert/strict'
import { test } from 'node:test'

import { getReceivedRequestsViewState } from './receivedRequestsViewState.js'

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
