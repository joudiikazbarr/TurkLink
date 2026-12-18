export function getReceivedRequestsViewState({ isLoading, errorMessage, requests }) {
  if (isLoading) return 'loading'
  if (errorMessage) return 'error'
  if (!requests.length) return 'empty'
  return 'list'
}

// The status values allowed by the backend (rfqs_status_check).
export const RECEIVED_REQUEST_STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'offers_received', label: 'Offers Received' },
  { value: 'pending_review', label: 'Pending Review' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'closed', label: 'Closed' },
]

// The received-requests endpoint does not support ?status=, so filtering is
// done locally. An empty status means "All statuses".
export function filterRequestsByStatus(requests, status) {
  if (!status) return requests
  return requests.filter((request) => request.status === status)
}
