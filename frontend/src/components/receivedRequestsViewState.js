export function getReceivedRequestsViewState({ isLoading, errorMessage, requests }) {
  if (isLoading) return 'loading'
  if (errorMessage) return 'error'
  if (!requests.length) return 'empty'
  return 'list'
}
