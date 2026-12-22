// Keeps the signed-in user's workspace view across a page refresh (JN-78).
//
// Stored in sessionStorage, so it belongs to this browser tab and is gone
// when the tab is closed. It holds only:
//   - owner: the role and email of the user it belongs to,
//   - page: the dashboard page that was open,
//   - comparison: the IDs of the products selected for comparison and
//     whether the comparison table was open.
// No product data, prices, image links or session details are stored:
// product information is always loaded again from the server.
//
// The stored data is removed on sign-out, when no one is signed in, and
// when a different user signs in, so one user never sees another user's
// selection.

const STORAGE_KEY = 'turklink.workspace'
const VERSION = 1

function getStorage() {
  try {
    return globalThis.window?.sessionStorage ?? null
  } catch {
    // Storage can be blocked by the browser; the app then works as before.
    return null
  }
}

function emptyWorkspace() {
  return { page: null, comparison: { productIds: [], isOpen: false } }
}

function isProductId(value) {
  return Number.isSafeInteger(value) && value > 0
}

function readStored() {
  const storage = getStorage()
  if (!storage) return null

  try {
    const value = storage.getItem(STORAGE_KEY)
    if (value === null) return null

    const stored = JSON.parse(value)
    if (stored && typeof stored === 'object' && stored.version === VERSION) {
      return stored
    }
  } catch {
    // Unreadable data is dropped below.
  }

  clearWorkspace()
  return null
}

function writeStored(stored) {
  const storage = getStorage()
  if (!storage) return

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(stored))
  } catch {
    // Storage full or blocked: keep working without persistence.
  }
}

// The owner key of a signed-in user: role and email (emails are unique).
export function getWorkspaceOwner(user) {
  const email = typeof user?.email === 'string' ? user.email.trim().toLowerCase() : ''
  const role = typeof user?.role === 'string' ? user.role.trim().toLowerCase() : ''

  return email && role ? `${role}:${email}` : ''
}

export function clearWorkspace() {
  const storage = getStorage()
  if (!storage) return

  try {
    storage.removeItem(STORAGE_KEY)
  } catch {
    // Nothing more can be done if storage is blocked.
  }
}

// Called when a user's session starts: data left by anyone else is removed.
export function claimWorkspace(owner) {
  const stored = readStored()

  if (!owner || (stored && stored.owner !== owner)) clearWorkspace()
}

// The stored workspace of this owner, or an empty one.
export function loadWorkspace(owner) {
  const workspace = emptyWorkspace()
  if (!owner) return workspace

  const stored = readStored()
  if (!stored) return workspace

  if (stored.owner !== owner) {
    clearWorkspace()
    return workspace
  }

  if (typeof stored.page === 'string' && stored.page) workspace.page = stored.page

  const comparison = stored.comparison
  if (comparison && Array.isArray(comparison.productIds)) {
    const productIds = [...new Set(comparison.productIds.filter(isProductId))]
    workspace.comparison = {
      productIds,
      isOpen: comparison.isOpen === true && productIds.length >= 2,
    }
  }

  return workspace
}

function saveWorkspace(owner, changes) {
  if (!owner) return

  const current = loadWorkspace(owner)
  writeStored({
    version: VERSION,
    owner,
    page: current.page,
    comparison: current.comparison,
    ...changes,
  })
}

export function savePage(owner, page) {
  if (typeof page !== 'string' || !page) return
  saveWorkspace(owner, { page })
}

export function saveComparison(owner, productIds, isOpen) {
  const ids = Array.isArray(productIds) ? [...new Set(productIds.filter(isProductId))] : []
  saveWorkspace(owner, {
    comparison: { productIds: ids, isOpen: Boolean(isOpen) && ids.length >= 2 },
  })
}
