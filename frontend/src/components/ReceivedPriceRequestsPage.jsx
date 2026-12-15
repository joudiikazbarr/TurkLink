import { useEffect, useState } from 'react'
import { listReceivedPriceRequests } from '../services/priceRequestService.js'
import PriceRequestDetails from './PriceRequestDetails.jsx'
import ReceivedPriceRequestsList from './ReceivedPriceRequestsList.jsx'
import Alert from './ui/Alert.jsx'
import Button from './ui/Button.jsx'
import Card from './ui/Card.jsx'
import Spinner from './ui/Spinner.jsx'
import './ReceivedPriceRequestsPage.css'

const defaultPriceRequestService = { listReceivedPriceRequests }

/**
 * @param {{
 *   service?: {
 *     listReceivedPriceRequests: () => Promise<import('../types/priceRequest.js').ReceivedPriceRequest[]>
 *   }
 * }} props
 */
function ReceivedPriceRequestsPage({ service = defaultPriceRequestService }) {
  const [requests, setRequests] = useState([])
  const [selectedRequestId, setSelectedRequestId] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)

  function reloadRequests() {
    setIsLoading(true)
    setErrorMessage('')
    setLoadAttempt((attempt) => attempt + 1)
  }

  useEffect(() => {
    let cancelled = false

    service.listReceivedPriceRequests()
      .then((receivedRequests) => {
        if (cancelled) return

        setRequests(receivedRequests)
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
  }, [loadAttempt, service])

  const selectedRequest = requests.find(
    (request) => request.id === selectedRequestId
  )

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

      {isLoading ? (
        <Card className="received-requests-page__state" aria-live="polite">
          <Spinner label="Loading received price requests" />
        </Card>
      ) : errorMessage ? (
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
      ) : requests.length === 0 ? (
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
        </div>
      )}
    </section>
  )
}

export default ReceivedPriceRequestsPage
