import Button from './ui/Button.jsx'
import ProductImage from './ProductImage.jsx'

/** @param {{request: import('../types/priceRequest.js').ReceivedPriceRequest, onClose: () => void}} props */
function PriceRequestDetails({ request, onClose }) {
  return (
    <aside className="price-request-details" aria-labelledby="price-request-details-title">
      <div className="price-request-details__heading">
        <div>
          <p className="price-request-details__eyebrow">Request details</p>
          <h2 id="price-request-details-title">{request.productName}</h2>
        </div>
        <Button
          type="button"
          variant="outline"
          size="small"
          className="price-request-details__close"
          onClick={onClose}
        >
          Close
        </Button>
      </div>

      <p className="price-request-details__id">{request.id}</p>

      <ProductImage
        src={request.productImage}
        alt={request.productName}
        className="price-request-details__image"
      />

      <dl className="price-request-details__fields">
        <div>
          <dt>Importer</dt>
          <dd>{request.importerName}</dd>
        </div>
        {request.importerCompany && (
          <div>
            <dt>Company</dt>
            <dd>{request.importerCompany}</dd>
          </div>
        )}
        {request.importerEmail && (
          <div>
            <dt>Email</dt>
            <dd>{request.importerEmail}</dd>
          </div>
        )}
        {request.productCategory && (
          <div>
            <dt>Category</dt>
            <dd>{request.productCategory}</dd>
          </div>
        )}
        <div>
          <dt>Quantity</dt>
          <dd>{request.quantity}</dd>
        </div>
        {request.requestedAt && (
          <div>
            <dt>Received</dt>
            <dd>{formatRequestDate(request.requestedAt)}</dd>
          </div>
        )}
        {request.targetPrice && (
          <div>
            <dt>Target price</dt>
            <dd>{request.targetPrice}</dd>
          </div>
        )}
        {request.status && (
          <div>
            <dt>Status</dt>
            <dd><span className="price-request-details__status">{request.status}</span></dd>
          </div>
        )}
      </dl>

      {request.message && (
        <div className="price-request-details__message">
          <h3>Message</h3>
          <p>{request.message}</p>
        </div>
      )}
    </aside>
  )
}

function formatRequestDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export default PriceRequestDetails
