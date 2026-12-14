 feature/dashboard-branding
import { useEffect, useState } from 'react'
import { getProductDetails } from '../services/productService.js'
import Alert from './ui/Alert.jsx'
import Button from './ui/Button.jsx'
import Spinner from './ui/Spinner.jsx'
import ProductDetails from './ProductDetails.jsx'

function ProductDetailsLoader({ productId, userName, onBack }) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState(null)

  useEffect(() => {
    let cancelled = false

    getProductDetails(productId)
      .then((product) => {
        if (!cancelled) setResult({ productId, attempt, product, error: null })
      })
      .catch((error) => {
        if (!cancelled) setResult({ productId, attempt, product: null, error })
      })

    return () => {
      cancelled = true
    }
  }, [productId, attempt])

  const current = result?.productId === productId && result?.attempt === attempt
    ? result
    : null

  if (current?.product) {
    return (
      <ProductDetails
        product={current.product}
        userName={userName}
        onBack={onBack}
      />
    )
  }

  const error = current?.error

  return (
    <section className="product-details-loader" aria-live="polite">
      <style>{`
        .product-details-loader {
          display: grid;
          gap: 16px;
          justify-items: start;
          min-height: 100%;
          padding: 28px;
          background: #f8f9fb;
        }
        .product-details-loader__actions {
          display: flex;
          gap: 10px;
        }
      `}</style>

      {error ? (
        <>
          <Alert variant="error">
            {error.status === 404
              ? 'This product is no longer available.'
              : error.message}
          </Alert>
          <div className="product-details-loader__actions">
            <Button type="button" variant="outline" onClick={onBack}>
              Back to Products
            </Button>
            {error.status !== 404 && (
              <Button
                type="button"
                variant="primary"
                onClick={() => setAttempt((count) => count + 1)}
              >
                Try again
              </Button>
            )}
          </div>
        </>
      ) : (
        <Spinner label="Loading product details" />
      )}
    </section>
  )
}

export default ProductDetailsLoader
=======
import { useEffect, useState } from 'react'
import ProductDetails from './ProductDetails.jsx'
import Alert from './ui/Alert.jsx'
import Button from './ui/Button.jsx'
import Spinner from './ui/Spinner.jsx'
import { getProductDetails } from '../services/productService.js'

// Loads one product and its exporter profile from the database (through
// the product details API), then shows the existing ProductDetails page.
function ProductDetailsLoader({ productId, userName, onBack }) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState(null)

  useEffect(() => {
    let cancelled = false

    getProductDetails(productId)
      .then((product) => {
        if (!cancelled) setResult({ productId, attempt, product, error: null })
      })
      .catch((error) => {
        if (!cancelled) setResult({ productId, attempt, product: null, error })
      })

    return () => {
      cancelled = true
    }
  }, [productId, attempt])

  // Ignore a result that belongs to another product or an earlier attempt.
  const current = result?.productId === productId && result?.attempt === attempt
    ? result
    : null

  if (current?.product) {
    return (
      <ProductDetails
        product={current.product}
        userName={userName}
        onBack={onBack}
      />
    )
  }

  const error = current?.error

  return (
    <section className="product-details-loader" aria-live="polite">
      <style>{`
        .product-details-loader {
          display: grid;
          gap: 16px;
          justify-items: start;
          min-height: 100%;
          padding: 28px;
          background: #f8f9fb;
        }
        .product-details-loader__actions {
          display: flex;
          gap: 10px;
        }
      `}</style>

      {error ? (
        <>
          <Alert variant="error">
            {error.status === 404
              ? 'This product is no longer available.'
              : error.message}
          </Alert>
          <div className="product-details-loader__actions">
            <Button type="button" variant="outline" onClick={onBack}>
              Back to Products
            </Button>
            {error.status !== 404 && (
              <Button
                type="button"
                variant="primary"
                onClick={() => setAttempt((count) => count + 1)}
              >
                Try again
              </Button>
            )}
          </div>
        </>
      ) : (
        <Spinner label="Loading product details" />
      )}
    </section>
  )
}

export default ProductDetailsLoader
 main
