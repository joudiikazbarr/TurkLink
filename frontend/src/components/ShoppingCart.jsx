import Button from './ui/Button.jsx'
import Card from './ui/Card.jsx'
import ProductImage from './ProductImage.jsx'
import './ShoppingCart.css'

function ShoppingCart({
  items,
  onIncreaseQuantity,
  onDecreaseQuantity,
  onRemoveItem,
  onBrowseProducts,
}) {
  const itemCount = items.reduce((count, item) => count + item.quantity, 0)
  const totals = getCartTotals(items)

  return (
    <section className="shopping-cart-page" aria-labelledby="shopping-cart-title">
      <header className="shopping-cart-page__header">
        <div>
          <p className="shopping-cart-page__eyebrow">Importer workspace</p>
          <h1 id="shopping-cart-title">Shopping Cart</h1>
          <p>Review selected products and adjust quantities.</p>
        </div>
        {items.length > 0 && (
          <span className="shopping-cart-page__item-count">
            {itemCount} {itemCount === 1 ? 'item' : 'items'}
          </span>
        )}
      </header>

      {items.length === 0 ? (
        <Card className="shopping-cart-page__empty" padding="large">
          <span className="shopping-cart-page__empty-icon" aria-hidden="true">□</span>
          <h2>Your cart is empty</h2>
          <p>Add products from the catalog to see them here.</p>
          <Button type="button" variant="primary" onClick={onBrowseProducts}>
            Browse Products
          </Button>
        </Card>
      ) : (
        <div className="shopping-cart-page__layout">
          <Card className="shopping-cart-page__items-card" padding="none">
            <div className="shopping-cart-page__list-heading">
              <h2>Selected Products</h2>
              <span>{items.length} {items.length === 1 ? 'product' : 'products'}</span>
            </div>
            <ul className="shopping-cart-page__items">
              {items.map((item) => {
                const hasPrice = item.price !== null
                  && item.price !== undefined
                  && item.price !== ''
                  && Number.isFinite(Number(item.price))

                return (
                  <li className="shopping-cart-item" key={item.id}>
                    <ProductImage
                      className="shopping-cart-item__image"
                      src={item.image}
                      alt={item.name}
                    />
                    <div className="shopping-cart-item__details">
                      <h3>{item.name}</h3>
                      <p className="shopping-cart-item__price">
                        {hasPrice
                          ? formatAmount(Number(item.price))
                          : 'Price unavailable'}
                        {hasPrice && (
                          <span>{item.currency || 'Currency unavailable'}</span>
                        )}
                      </p>
                    </div>
                    <div className="shopping-cart-item__quantity">
                      <span className="shopping-cart-item__quantity-label">Quantity</span>
                      <div className="shopping-cart-item__quantity-control">
                        <Button
                          type="button"
                          variant="outline"
                          size="small"
                          aria-label={`Decrease quantity of ${item.name}`}
                          disabled={item.quantity <= 1}
                          onClick={() => onDecreaseQuantity(item.id)}
                        >
                          −
                        </Button>
                        <span aria-live="polite">{item.quantity}</span>
                        <Button
                          type="button"
                          variant="outline"
                          size="small"
                          aria-label={`Increase quantity of ${item.name}`}
                          onClick={() => onIncreaseQuantity(item.id)}
                        >
                          +
                        </Button>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="danger"
                      size="small"
                      className="shopping-cart-item__remove"
                      aria-label={`Remove ${item.name} from cart`}
                      onClick={() => onRemoveItem(item.id)}
                    >
                      Remove
                    </Button>
                  </li>
                )
              })}
            </ul>
          </Card>

          <Card className="shopping-cart-summary" padding="none">
            <h2>Cart Summary</h2>
            <dl>
              <div>
                <dt>Total item count</dt>
                <dd>{itemCount}</dd>
              </div>
              {Object.entries(totals.byCurrency).map(([currency, total]) => (
                <div key={currency}>
                  <dt>{Object.keys(totals.byCurrency).length > 1 ? `Total (${currency})` : 'Total price'}</dt>
                  <dd>{formatAmount(total)} {currency}</dd>
                </div>
              ))}
            </dl>
            {totals.unpricedItemCount > 0 && (
              <p className="shopping-cart-summary__note">
                {totals.unpricedItemCount === 1
                  ? 'One item is missing a usable price or currency and is excluded from the total.'
                  : `${totals.unpricedItemCount} items are missing a usable price or currency and are excluded from the total.`}
              </p>
            )}
            <p className="shopping-cart-summary__demo">
              Cart changes are temporary and stay in this page session.
            </p>
          </Card>
        </div>
      )}
    </section>
  )
}

function getCartTotals(items) {
  return items.reduce((totals, item) => {
    const price = Number(item.price)
    const currency = typeof item.currency === 'string' ? item.currency.trim() : ''
    const hasPrice = item.price !== null
      && item.price !== undefined
      && item.price !== ''
      && Number.isFinite(price)

    if (!hasPrice || !currency) {
      totals.unpricedItemCount += 1
      return totals
    }

    totals.byCurrency[currency] = (totals.byCurrency[currency] || 0)
      + price * item.quantity
    return totals
  }, { byCurrency: {}, unpricedItemCount: 0 })
}

function formatAmount(amount) {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

export default ShoppingCart
