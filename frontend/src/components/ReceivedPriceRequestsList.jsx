import Button from './ui/Button.jsx'
import ProductImage from './ProductImage.jsx'

/**
 * @param {{
 *   requests: import('../types/priceRequest.js').ReceivedPriceRequest[],
 *   selectedRequestId: string|null,
 *   onSelect: (id: string) => void,
 * }} props
 */
function ReceivedPriceRequestsList({ requests, selectedRequestId, onSelect }) {
  return (
    <section className="received-requests-list" aria-labelledby="received-requests-list-title">
      <div className="received-requests-list__heading">
        <h2 id="received-requests-list-title">Requests</h2>
        <span>{requests.length}</span>
      </div>

      <div className="received-requests-list__table-wrap">
        <table className="received-requests-list__table">
          <caption className="visually-hidden">Received price requests</caption>
          <thead>
            <tr>
              <th scope="col">Product</th>
              <th scope="col">Importer</th>
              <th scope="col">Quantity</th>
              <th scope="col">Received</th>
              <th scope="col"><span className="visually-hidden">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {requests.map((request) => (
              <tr
                key={request.id}
                className={selectedRequestId === request.id ? 'is-selected' : ''}
              >
                <td>
                  <div className="received-requests-list__product">
                    <ProductImage
                      src={request.productImage}
                      alt={request.productName}
                      className="received-requests-list__thumbnail"
                    />
                    <strong>{request.productName}</strong>
                    {request.productCategory && <span>{request.productCategory}</span>}
                    <small>{request.id}</small>
                  </div>
                </td>
                <td>
                  <div className="received-requests-list__importer">
                    <strong>{request.importerName}</strong>
                    {request.importerCompany && <span>{request.importerCompany}</span>}
                  </div>
                </td>
                <td>{request.quantity}</td>
                <td>
                  <div className="received-requests-list__date-status">
                    <span>{formatRequestDate(request.requestedAt)}</span>
                    {request.status && (
                      <span className={`received-requests-list__status received-requests-list__status--${request.status.toLowerCase()}`}>
                        {request.status}
                      </span>
                    )}
                  </div>
                </td>
                <td>
                  <Button
                    type="button"
                    variant="outline"
                    size="small"
                    aria-label={`View request for ${request.productName} from ${request.importerName}`}
                    aria-pressed={selectedRequestId === request.id}
                    onClick={() => onSelect(request.id)}
                  >
                    View
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="received-requests-list__cards" aria-label="Received requests">
        {requests.map((request) => (
          <li key={request.id}>
            <button
              type="button"
              className={`received-requests-list__card ${selectedRequestId === request.id ? 'is-selected' : ''}`}
              aria-pressed={selectedRequestId === request.id}
              onClick={() => onSelect(request.id)}
            >
              <span className="received-requests-list__card-top">
                <strong>{request.productName}</strong>
                <span>{request.id}</span>
              </span>
              <span className="received-requests-list__card-info">
                {request.importerName}
                {request.importerCompany ? ` · ${request.importerCompany}` : ''}
              </span>
              <span className="received-requests-list__card-bottom">
                <span>{request.quantity}</span>
                <span>{formatRequestDate(request.requestedAt)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function formatRequestDate(value) {
  if (!value) return 'Date unavailable'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
  }).format(date)
}

export default ReceivedPriceRequestsList
