import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'

import { AuthError, login, register } from './authService.js'

const originalFetch = globalThis.fetch
const originalDocument = globalThis.document

function captureRequest(status, data) {
  const calls = []
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options })
    return {
      status,
      ok: status >= 200 && status < 300,
      json: async () => data,
    }
  }
  return calls
}

async function registrationError(data, status = 400) {
  captureRequest(status, data)
  try {
    await register({
      fullName: 'Test Exporter',
      companyName: 'ABC Trading Company',
      email: 'exporter@example.com',
      password: 'secret-password',
      role: 'Exporter',
    })
  } catch (error) {
    return error
  }
  throw new Error('register() did not throw')
}

beforeEach(() => {
  globalThis.document = { cookie: 'csrftoken=abc123' }
})

afterEach(() => {
  globalThis.fetch = originalFetch
  globalThis.document = originalDocument
})

test('registers an Exporter with company_name and the exact request', async () => {
  const calls = captureRequest(201, { email: 'exporter@example.com', role: 'exporter' })

  const result = await register({
    fullName: 'Test Exporter',
    companyName: 'ABC Trading Company',
    email: 'exporter@example.com',
    password: 'secret-password',
    role: 'Exporter',
  })

  assert.deepEqual(result, { email: 'exporter@example.com', role: 'exporter' })
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, '/api/v1/auth/register/')
  assert.equal(calls[0].options.method, 'POST')
  assert.equal(calls[0].options.credentials, 'include')
  assert.equal(calls[0].options.headers['Content-Type'], 'application/json')
  assert.equal(calls[0].options.headers['X-CSRFToken'], 'abc123')
  assert.deepEqual(JSON.parse(calls[0].options.body), {
    full_name: 'Test Exporter',
    email: 'exporter@example.com',
    password: 'secret-password',
    role: 'exporter',
    company_name: 'ABC Trading Company',
  })
})

test('registers an Importer without company_name, even when one is passed', async () => {
  const calls = captureRequest(201, { email: 'importer@example.com', role: 'importer' })

  await register({
    fullName: 'Test Importer',
    companyName: 'Left over from the Exporter form',
    email: 'importer@example.com',
    password: 'secret-password',
    role: 'Importer',
  })

  assert.deepEqual(JSON.parse(calls[0].options.body), {
    full_name: 'Test Importer',
    email: 'importer@example.com',
    password: 'secret-password',
    role: 'importer',
  })
})

test('maps company_name and full_name errors to their form fields', async () => {
  const error = await registrationError({
    full_name: ['Ensure this field has no more than 100 characters.'],
    company_name: ['Company name is required for exporters.'],
  })

  assert.ok(error instanceof AuthError)
  assert.equal(error.status, 400)
  assert.deepEqual(error.fieldErrors, {
    fullName: 'Ensure this field has no more than 100 characters.',
    companyName: 'Company name is required for exporters.',
  })
  assert.equal(error.generalMessage, '')
  assert.equal(error.message, 'Ensure this field has no more than 100 characters.')
})

test('keeps a duplicate email error visible alongside field errors', async () => {
  const error = await registrationError({
    email: ['An account with this email already exists.'],
    company_name: ['Ensure this field has no more than 150 characters.'],
  })

  assert.deepEqual(error.fieldErrors, {
    companyName: 'Ensure this field has no more than 150 characters.',
  })
  assert.equal(error.generalMessage, 'An account with this email already exists.')
  assert.equal(error.message, 'An account with this email already exists.')
})

test('reports a duplicate email on its own as a general error', async () => {
  const error = await registrationError({
    email: ['An account with this email already exists.'],
  })

  assert.deepEqual(error.fieldErrors, {})
  assert.equal(error.generalMessage, 'An account with this email already exists.')
  assert.equal(error.message, 'An account with this email already exists.')
})

test('accepts a field error given as a plain string', async () => {
  const error = await registrationError({ company_name: 'Company name is required for exporters.' })

  assert.deepEqual(error.fieldErrors, {
    companyName: 'Company name is required for exporters.',
  })
})

test('reports detail errors, such as a CSRF failure, as general errors', async () => {
  const error = await registrationError({ detail: 'CSRF Failed: CSRF token missing.' }, 403)

  assert.equal(error.status, 403)
  assert.deepEqual(error.fieldErrors, {})
  assert.equal(error.generalMessage, 'CSRF Failed: CSRF token missing.')
})

test('falls back to a generic message when the error has no known field', async () => {
  const error = await registrationError({}, 500)

  assert.deepEqual(error.fieldErrors, {})
  assert.equal(error.message, 'Something went wrong. Please try again.')
  assert.equal(error.generalMessage, 'Something went wrong. Please try again.')
})

test('login request is unchanged and sends no registration fields', async () => {
  const calls = captureRequest(200, { email: 'exporter@example.com', role: 'exporter' })

  await login({
    email: 'exporter@example.com',
    password: 'secret-password',
    role: 'Exporter',
    rememberMe: true,
  })

  assert.equal(calls[0].url, '/api/v1/auth/login/')
  assert.deepEqual(JSON.parse(calls[0].options.body), {
    email: 'exporter@example.com',
    password: 'secret-password',
    role: 'exporter',
    remember_me: true,
  })
})
