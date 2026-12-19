import { useRef, useState } from 'react'
import Button from './ui/Button.jsx'
import Card from './ui/Card.jsx'
import Conversation from './Conversation.jsx'
import ExporterProfile from './ExporterProfile.jsx'
import Input from './ui/Input.jsx'
import ProductImage from './ProductImage.jsx'
import { submitPriceRequest } from '../services/priceRequestService.js'
import { startConversation } from '../services/conversationService.js'
import { normalizeConversationId } from './conversationViewState.js'

const PRICE_REQUEST_MESSAGE_MAX_LENGTH = 500

function ProductDetails({ product, userName, onBack }) {
  const [showExporterProfile, setShowExporterProfile] = useState(false)
  const [showConversation, setShowConversation] = useState(false)
  const [conversationId, setConversationId] = useState(null)
  const [isOpeningConversation, setIsOpeningConversation] = useState(false)
  const [conversationError, setConversationError] = useState('')
  const openingConversation = useRef(false)
  const [showPriceRequestForm, setShowPriceRequestForm] = useState(false)
  const [priceRequestSubmitted, setPriceRequestSubmitted] = useState(false)
  const [priceRequestValues, setPriceRequestValues] = useState({
    quantity: '',
    targetPrice: '',
    message: '',
  })
  const [priceRequestErrors, setPriceRequestErrors] = useState({})
  const [submittedPriceRequest, setSubmittedPriceRequest] = useState(null)
  const [isSubmittingPriceRequest, setIsSubmittingPriceRequest] = useState(false)
  const [priceRequestSubmissionError, setPriceRequestSubmissionError] = useState('')
  const submittingPriceRequest = useRef(false)
  const formattedPrice = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: product.currency,
  }).format(product.price)
  const canRequestPrice = Number.isSafeInteger(product.id) && product.id >= 1
  const exporterName = product.exporterName || product.exporter?.companyName || 'Exporter'

  async function handlePriceRequestSubmit(event) {
    event.preventDefault()
    if (submittingPriceRequest.current) return

    const errors = {}
    const quantity = Number(priceRequestValues.quantity)
    const targetPrice = priceRequestValues.targetPrice.trim()
    const message = priceRequestValues.message.trim()

    if (!priceRequestValues.quantity.trim()) {
      errors.quantity = 'Enter a quantity greater than zero.'
    } else if (!Number.isSafeInteger(quantity) || quantity < 1) {
      errors.quantity = 'Enter a whole number of at least 1.'
    }

    if (
      targetPrice !== ''
      && (!Number.isFinite(Number(targetPrice)) || Number(targetPrice) < 0)
    ) {
      errors.targetPrice = 'Enter a target price of zero or more, or leave it blank.'
    }

    if (priceRequestValues.message.length > PRICE_REQUEST_MESSAGE_MAX_LENGTH) {
      errors.message = `Message must be ${PRICE_REQUEST_MESSAGE_MAX_LENGTH} characters or fewer.`
    }

    setPriceRequestErrors(errors)
    if (Object.keys(errors).length > 0) return

    if (!canRequestPrice) {
      setPriceRequestSubmissionError('This product does not have a valid product ID. Please select an available product.')
      return
    }

    submittingPriceRequest.current = true
    setIsSubmittingPriceRequest(true)
    setPriceRequestSubmissionError('')

    const request = { product_id: product.id, quantity }
    if (targetPrice !== '') request.target_price = targetPrice
    if (message !== '') request.message = message

    try {
      await submitPriceRequest(request)
      setSubmittedPriceRequest({
        productName: product.name,
        exporterName,
        quantity: priceRequestValues.quantity.trim(),
        targetPrice,
        message,
      })
      setPriceRequestSubmitted(true)
    } catch (error) {
      setPriceRequestSubmissionError(
        error instanceof Error ? error.message : 'The price request could not be submitted. Please try again.',
      )
    } finally {
      submittingPriceRequest.current = false
      setIsSubmittingPriceRequest(false)
    }
  }

  function handlePriceRequestChange(event) {
    const { name, value } = event.target
    setPriceRequestValues((currentValues) => ({
      ...currentValues,
      [name]: value,
    }))
    setPriceRequestErrors((currentErrors) => ({
      ...currentErrors,
      [name]: '',
    }))
  }

  function closePriceRequestForm() {
    if (submittingPriceRequest.current) return
    setShowPriceRequestForm(false)
    setPriceRequestSubmitted(false)
    setPriceRequestValues({ quantity: '', targetPrice: '', message: '' })
    setPriceRequestErrors({})
    setSubmittedPriceRequest(null)
    setPriceRequestSubmissionError('')
  }

  function openPriceRequestForm() {
    if (submittingPriceRequest.current) return
    setPriceRequestSubmitted(false)
    setPriceRequestValues({ quantity: '', targetPrice: '', message: '' })
    setPriceRequestErrors({})
    setSubmittedPriceRequest(null)
    setPriceRequestSubmissionError('')
    setShowPriceRequestForm(true)
  }

  async function openConversation() {
    if (openingConversation.current) return

    setConversationError('')
    if (!Number.isSafeInteger(product.id) || product.id < 1) {
      setConversationError('This product does not have a valid product ID.')
      return
    }

    openingConversation.current = true
    setIsOpeningConversation(true)

    try {
      const conversation = await startConversation({ productId: product.id })
      const returnedConversationId = normalizeConversationId(conversation?.id)

      if (!returnedConversationId) {
        setConversationError('The server did not return a valid conversation ID.')
        return
      }

      setConversationId(returnedConversationId)
      setShowConversation(true)
    } catch (error) {
      setConversationError(
        error instanceof Error
          ? error.message
          : 'The conversation could not be started. Please try again.',
      )
    } finally {
      openingConversation.current = false
      setIsOpeningConversation(false)
    }
  }

  if (showExporterProfile) {
    return (
      <ExporterProfile
        exporter={product.exporter}
        userName={userName}
        onBack={() => setShowExporterProfile(false)}
      />
    )
  }

  if (showConversation) {
    return (
      <Conversation
        exporter={product.exporter}
        importerName={userName}
        productName={product.name}
        conversationId={conversationId}
        currentRole="importer"
        onBack={() => setShowConversation(false)}
      />
    )
  }

  return (
    <section className="product-details-page" aria-labelledby="product-details-title">
      <style>{`
        .product-details-page {
          min-height: 100%;
          padding: 28px;
          background: #f8f9fb;
          color: #101820;
          font-family: Arial, sans-serif;
        }
        .product-details-page__back {
          margin-bottom: 20px;
        }
        .product-details-page__layout {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(320px, .95fr);
          gap: 24px;
          align-items: stretch;
        }
        .product-details-page__image-card {
          overflow: hidden;
          padding: 0;
          background: #fff;
        }
        .product-details-page__image {
          display: block;
          width: 100%;
          height: 100%;
          min-height: 340px;
          max-height: 560px;
          object-fit: cover;
          background: #f2f4f7;
        }
        .product-details-page__information {
          padding: 28px;
          background: #fff;
        }
        .product-details-page__id {
          display: inline-flex;
          margin: 0 0 12px;
          padding: 6px 9px;
          border-radius: 20px;
          background: #fff1f3;
          color: #a51d35;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: .03em;
        }
        .product-details-page__category {
          margin: 0 0 8px;
          color: #667085;
          font-size: 12px;
          font-weight: 600;
        }
        .product-details-page__title {
          margin: 0;
          color: #101820;
          font-size: 28px;
          line-height: 1.25;
        }
        .product-details-page__description {
          margin: 14px 0 22px;
          color: #667085;
          font-size: 14px;
          line-height: 1.65;
        }
        .product-details-page__price {
          margin: 0 0 20px;
          color: #101820;
          font-size: 25px;
          font-weight: 700;
        }
        .product-details-page__price span {
          color: #667085;
          font-size: 13px;
          font-weight: 500;
        }
        .product-details-page__facts {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 0 18px;
          margin: 0;
          border-top: 1px solid #eaecf0;
        }
        .product-details-page__fact {
          min-width: 0;
          padding: 14px 0;
          border-bottom: 1px solid #eaecf0;
        }
        .product-details-page__fact dt {
          margin-bottom: 6px;
          color: #667085;
          font-size: 11px;
        }
        .product-details-page__fact dd {
          margin: 0;
          color: #344054;
          font-size: 13px;
          font-weight: 700;
          overflow-wrap: anywhere;
        }
        .product-details-page__exporter-action {
          margin-top: 10px;
        }
        .product-details-page__price-request {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 22px;
          justify-content: flex-start;
        }
        .product-details-page__notice-backdrop {
          position: fixed;
          inset: 0;
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          background: rgba(16, 24, 32, .48);
        }
        .product-details-page__notice {
          width: min(520px, 100%);
          max-height: calc(100vh - 40px);
          overflow-y: auto;
          padding: 24px;
          border: 1px solid #eaecf0;
          border-radius: 10px;
          background: #fff;
          box-shadow: 0 16px 40px rgba(16, 24, 32, .18);
        }
        .product-details-page__notice-content {
          padding: 0;
          background: transparent;
        }
        .product-details-page__notice h2 {
          margin: 0 0 10px;
          color: #101820;
          font-size: 20px;
        }
        .product-details-page__notice p {
          margin: 0 0 20px;
          color: #667085;
          font-size: 14px;
          line-height: 1.6;
        }
        .product-details-page__notice-context {
          display: grid;
          gap: 8px;
          margin-bottom: 20px;
          padding: 13px;
          border: 1px solid #eaecf0;
          border-radius: 8px;
          background: #f8f9fb;
          color: #344054;
          font-size: 13px;
        }
        .product-details-page__notice-context span {
          color: #667085;
        }
        .product-details-page__notice .ui-input__control[readonly] {
          background: #f8f9fb;
          color: #475467;
        }
        .product-details-page__notice-form {
          display: grid;
          gap: 16px;
        }
        .product-details-page__notice-textarea {
          display: grid;
          gap: 8px;
        }
        .product-details-page__notice-textarea label {
          color: #344054;
          font-size: 13px;
          font-weight: 700;
        }
        .product-details-page__notice-textarea textarea {
          min-height: 96px;
          padding: 11px 13px;
          border: 1px solid #d4d4d4;
          border-radius: 8px;
          background: #fff;
          color: #101820;
          font: inherit;
          font-size: 13px;
          resize: vertical;
        }
        .product-details-page__notice-textarea textarea:focus {
          border-color: #c6283d;
          outline: 2px solid rgba(198, 40, 61, .12);
        }
        .product-details-page__notice-textarea textarea[aria-invalid="true"] {
          border-color: #c6283d;
        }
        .product-details-page__notice-textarea textarea[aria-invalid="true"]:focus {
          outline: 2px solid rgba(198, 40, 61, .12);
        }
        .product-details-page__notice-field-error {
          color: #b42318;
          font-size: 12px;
        }
        .product-details-page__notice-character-count {
          margin: -2px 0 0 !important;
          color: #667085;
          font-size: 11px !important;
          text-align: right;
        }
        .product-details-page__notice-success {
          padding: 14px;
          border: 1px solid #a6f4c5;
          border-radius: 8px;
          background: #ecfdf3;
          color: #067647;
        }
        .product-details-page__notice-summary {
          display: grid;
          gap: 10px;
          margin: 0 0 20px;
        }
        .product-details-page__notice-summary > div {
          display: grid;
          grid-template-columns: minmax(100px, .7fr) minmax(0, 1fr);
          gap: 12px;
          padding-bottom: 9px;
          border-bottom: 1px solid #eaecf0;
          font-size: 13px;
        }
        .product-details-page__notice-summary dt {
          color: #667085;
        }
        .product-details-page__notice-summary dd {
          min-width: 0;
          margin: 0;
          color: #344054;
          font-weight: 700;
          overflow-wrap: anywhere;
          white-space: pre-wrap;
        }
        .product-details-page__notice-actions {
          display: flex;
          gap: 10px;
          justify-content: flex-end;
        }
        @media (max-width: 760px) {
          .product-details-page { padding: 20px 14px; }
          .product-details-page__layout { grid-template-columns: 1fr; gap: 14px; }
          .product-details-page__image { min-height: 220px; max-height: 360px; }
          .product-details-page__information { padding: 20px; }
          .product-details-page__title { font-size: 23px; }
          .product-details-page__price-request .ui-button { flex: 1 1 180px; }
        }
        @media (max-width: 420px) {
          .product-details-page__facts { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="product-details-page__back">
        <Button type="button" variant="outline" onClick={onBack}>
          Back to Products
        </Button>
      </div>

      <div className="product-details-page__layout">
        <Card
          as="div"
          className="product-details-page__image-card"
          padding="none"
        >
          <ProductImage
            className="product-details-page__image"
            src={product.image}
            alt={product.name}
          />
        </Card>

        <Card
          as="article"
          className="product-details-page__information"
          padding="none"
        >
          <p className="product-details-page__id">Product ID: {product.id}</p>
          <p className="product-details-page__category">{product.category}</p>
          <h1 className="product-details-page__title" id="product-details-title">
            {product.name}
          </h1>
          <p className="product-details-page__description">{product.description}</p>
          <p className="product-details-page__price">
            {formattedPrice} <span>{product.currency}</span>
          </p>

          <dl className="product-details-page__facts">
            <div className="product-details-page__fact">
              <dt>Available quantity</dt>
              <dd>
                {product.availableQuantity.toLocaleString('en-US')}
                {product.measurementUnit ? ` ${product.measurementUnit}` : ''}
              </dd>
            </div>
            <div className="product-details-page__fact">
              <dt>Exporter</dt>
              <dd>
                {product.exporterName}
                <div className="product-details-page__exporter-action">
                  <Button
                    type="button"
                    variant="outline"
                    size="small"
                    onClick={() => setShowExporterProfile(true)}
                  >
                    View Exporter Profile
                  </Button>
                </div>
              </dd>
            </div>
            <div className="product-details-page__fact">
              <dt>Exporter country</dt>
              <dd>{product.exporterCountry}</dd>
            </div>
            {product.availability && (
              <div className="product-details-page__fact">
                <dt>Product availability</dt>
                <dd>{product.availability}</dd>
              </div>
            )}
          </dl>

          <div className="product-details-page__price-request">
            <Button
              type="button"
              variant="primary"
              onClick={openPriceRequestForm}
              disabled={!canRequestPrice}
              title={canRequestPrice ? undefined : 'Price requests are only available for saved products.'}
            >
              Request a Price
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={openConversation}
              disabled={isOpeningConversation}
            >
              {isOpeningConversation ? 'Opening conversation...' : 'Chat with Exporter'}
            </Button>
          </div>
          {conversationError && (
            <p className="product-details-page__notice-field-error" role="alert">
              {conversationError}
            </p>
          )}
        </Card>
      </div>

      {showPriceRequestForm && (
        <div
          className="product-details-page__notice-backdrop"
          role="presentation"
          onMouseDown={closePriceRequestForm}
        >
          <Card
            as="form"
            className="product-details-page__notice"
            padding="none"
            role="dialog"
            aria-modal="true"
            aria-labelledby="price-request-title"
            noValidate
            onMouseDown={(event) => event.stopPropagation()}
            onSubmit={handlePriceRequestSubmit}
          >
            <div className="product-details-page__notice-content">
              <h2 id="price-request-title">
                {priceRequestSubmitted ? 'Price Request Submitted' : 'Request a Price'}
              </h2>
              {priceRequestSubmitted ? (
                <>
                  <p className="product-details-page__notice-success" role="status">
                    Your price request has been submitted successfully.
                  </p>
                  <dl className="product-details-page__notice-summary">
                    <div>
                      <dt>Product Name</dt>
                      <dd>{submittedPriceRequest.productName}</dd>
                    </div>
                    <div>
                      <dt>Exporter Name</dt>
                      <dd>{submittedPriceRequest.exporterName}</dd>
                    </div>
                    <div>
                      <dt>Required Quantity</dt>
                      <dd>{submittedPriceRequest.quantity}</dd>
                    </div>
                    {submittedPriceRequest.targetPrice !== '' && (
                      <div>
                        <dt>Target Price</dt>
                        <dd>{submittedPriceRequest.targetPrice}</dd>
                      </div>
                    )}
                    {submittedPriceRequest.message && (
                      <div>
                        <dt>Message</dt>
                        <dd>{submittedPriceRequest.message}</dd>
                      </div>
                    )}
                  </dl>
                  <div className="product-details-page__notice-actions">
                    <Button
                      type="button"
                      variant="primary"
                      onClick={closePriceRequestForm}
                    >
                      Close
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  {priceRequestSubmissionError && (
                    <p className="product-details-page__notice-field-error" role="alert">
                      {priceRequestSubmissionError}
                    </p>
                  )}
                  <div className="product-details-page__notice-context">
                    <Input
                      id="price-request-product-name"
                      label="Product Name"
                      type="text"
                      value={product.name}
                      readOnly
                    />
                    <Input
                      id="price-request-exporter-name"
                      label="Exporter Name"
                      type="text"
                      value={exporterName}
                      readOnly
                    />
                  </div>
                  <div className="product-details-page__notice-form">
                    <Input
                      id="price-request-quantity"
                      label="Required Quantity"
                      type="number"
                      name="quantity"
                      min="1"
                      step="1"
                      value={priceRequestValues.quantity}
                      onChange={handlePriceRequestChange}
                      error={priceRequestErrors.quantity}
                      disabled={isSubmittingPriceRequest}
                      required
                    />
                    <Input
                      id="price-request-target-price"
                      label="Target Price (optional)"
                      type="number"
                      name="targetPrice"
                      min="0"
                      step="any"
                      value={priceRequestValues.targetPrice}
                      onChange={handlePriceRequestChange}
                      error={priceRequestErrors.targetPrice}
                      disabled={isSubmittingPriceRequest}
                    />
                    <div className="product-details-page__notice-textarea">
                      <label htmlFor="price-request-message">
                        Message to Exporter (optional)
                      </label>
                      <textarea
                        id="price-request-message"
                        name="message"
                        value={priceRequestValues.message}
                        onChange={handlePriceRequestChange}
                        maxLength={PRICE_REQUEST_MESSAGE_MAX_LENGTH}
                        aria-invalid={priceRequestErrors.message ? 'true' : undefined}
                        aria-describedby={
                          priceRequestErrors.message
                            ? 'price-request-message-counter price-request-message-error'
                            : 'price-request-message-counter'
                        }
                        placeholder="Add any details about your request."
                        rows={4}
                        disabled={isSubmittingPriceRequest}
                      />
                      {priceRequestErrors.message && (
                        <span
                          className="product-details-page__notice-field-error"
                          id="price-request-message-error"
                          role="alert"
                        >
                          {priceRequestErrors.message}
                        </span>
                      )}
                      <p
                        className="product-details-page__notice-character-count"
                        id="price-request-message-counter"
                        aria-live="polite"
                      >
                        {priceRequestValues.message.length}/{PRICE_REQUEST_MESSAGE_MAX_LENGTH} characters
                      </p>
                    </div>
                    <div className="product-details-page__notice-actions">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={closePriceRequestForm}
                        disabled={isSubmittingPriceRequest}
                      >
                        Cancel
                      </Button>
                      <Button type="submit" variant="primary" disabled={isSubmittingPriceRequest}>
                        {isSubmittingPriceRequest ? 'Submitting...' : 'Submit Request'}
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </Card>
        </div>
      )}
    </section>
  )
}

export default ProductDetails
