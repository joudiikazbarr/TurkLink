import { useEffect, useState } from 'react'
import { getReceivedPriceRequests } from '../services/priceRequestService.js'
import PriceRequestDetails from './PriceRequestDetails.jsx'
import ReceivedPriceRequestsList from './ReceivedPriceRequestsList.jsx'
import Alert from './ui/Alert.jsx'
import Button from './ui/Button.jsx'
import Card from './ui/Card.jsx'
import Spinner from './ui/Spinner.jsx'
import { getReceivedRequestsViewState } from './receivedRequestsViewState.js'
import './ReceivedPriceRequestsPage.css'

const defaultPriceRequestService = { getReceivedPriceRequests }

/**
 * @param {{
 *   service?: {
 *     getReceivedPriceRequests: (options?: { status?: string, page?: number }) => Promise<{
 *       requests: import('../types/priceRequest.js').ReceivedPriceRequest[],
 *       count: number,
 *       next: string|null,
 *       previous: string|null
 *     }>
 *   }
 * }} props
 */
function ReceivedPriceRequestsPage({ service = defaultPriceRequestService }) {
  const [requests, setRequests] = useState([])
  const [selectedRequestId, setSelectedRequestId] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [count, setCount] = useState(0)
  const [nextPage, setNextPage] = useState(null)
  const [previousPage, setPreviousPage] = useState(null)

  function reloadRequests() {
    setIsLoading(true)
    setErrorMessage('')
    setLoadAttempt((attempt) => attempt + 1)
  }

  useEffect(() => {
    let cancelled = false

    service.getReceivedPriceRequests({ status, page })
      .then((result) => {
        if (cancelled) return

        const receivedRequests = result.requests ?? result
        setRequests(receivedRequests)
        setCount(result.count ?? receivedRequests.length)
        setNextPage(result.next ?? null)
        setPreviousPage(result.previous ?? null)
        setSelectedRequestId((currentId) => (
          receivedRequests.some((request) => request.id === currentId)
            ? currentId
            : receivedRequests[0]?.id ?? null
        ))
      })
      .catch(() => {
        if (!cancelled) {
          setErrorMessage(
            'We could not load received price requests. Please try again.'
          )
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [loadAttempt, page, status, service])

  const selectedRequest = requests.find(
    (request) => request.id === selectedRequestId
  )
  const viewState = getReceivedRequestsViewState({
    isLoading,
    errorMessage,
    requests,
  })

  return (
    <section className="received-requests-page" aria-labelledby="received-requests-title">
      <header className="received-requests-page__header">
        <div>
          <p className="received-requests-page__eyebrow">Exporter workspace</p>
          <h1 id="received-requests-title">Received Price Requests</h1>
          <p>Review requests associated with your products.</p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={reloadRequests}
          disabled={isLoading}
        >
          Refresh
        </Button>
      </header>

      <div className="received-requests-page__filters">
        <label htmlFor="received-request-status">Status</label>
        <select
          id="received-request-status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value)
            setPage(1)
          }}
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="responded">Responded</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      {viewState === 'loading' ? (
        <Card className="received-requests-page__state" aria-live="polite">
          <Spinner label="Loading received price requests" />
        </Card>
      ) : viewState === 'error' ? (
        <Card className="received-requests-page__state received-requests-page__state--error">
          <Alert variant="error">{errorMessage}</Alert>
          <Button
            type="button"
            variant="outline"
            onClick={reloadRequests}
          >
            Try again
          </Button>
        </Card>
      ) : viewState === 'empty' ? (
        <Card className="received-requests-page__state received-requests-page__state--empty">
          <span className="received-requests-page__empty-icon" aria-hidden="true">↗</span>
          <h2>No requests yet</h2>
          <p>New price requests for your products will appear here.</p>
        </Card>
      ) : (
        <div className="received-requests-page__content">
          <Card className="received-requests-page__list-card" padding="none">
            <ReceivedPriceRequestsList
              requests={requests}
              selectedRequestId={selectedRequestId}
              onSelect={setSelectedRequestId}
            />
          </Card>
          {selectedRequest && (
            <Card className="received-requests-page__details-card" padding="none">
              <PriceRequestDetails
                request={selectedRequest}
                onClose={() => setSelectedRequestId(null)}
              />
            </Card>
          )}
          {(previousPage || nextPage) && (
            <div className="received-requests-page__pagination" aria-label="Pagination">
              <Button
                type="button"
                variant="outline"
                size="small"
                disabled={!previousPage || isLoading}
                onClick={() => setPage((currentPage) => Math.max(1, currentPage - 1))}
              >
                Previous
              </Button>
              <span>Page {page}{count ? ` · ${count} requests` : ''}</span>
              <Button
                type="button"
                variant="outline"
                size="small"
                disabled={!nextPage || isLoading}
                onClick={() => setPage((currentPage) => currentPage + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

export default ReceivedPriceRequestsPage
