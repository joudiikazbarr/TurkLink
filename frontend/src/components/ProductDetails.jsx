import Button from './ui/Button.jsx'
import Card from './ui/Card.jsx'

function ProductDetails({ product, onBack }) {
  const formattedPrice = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: product.currency,
  }).format(product.price)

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
        @media (max-width: 760px) {
          .product-details-page { padding: 20px 14px; }
          .product-details-page__layout { grid-template-columns: 1fr; gap: 14px; }
          .product-details-page__image { min-height: 220px; max-height: 360px; }
          .product-details-page__information { padding: 20px; }
          .product-details-page__title { font-size: 23px; }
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
          <img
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
              <dd>{product.availableQuantity.toLocaleString('en-US')}</dd>
            </div>
            <div className="product-details-page__fact">
              <dt>Exporter</dt>
              <dd>{product.exporterName}</dd>
            </div>
            <div className="product-details-page__fact">
              <dt>Exporter country</dt>
              <dd>{product.exporterCountry}</dd>
            </div>
          </dl>
        </Card>
      </div>
    </section>
  )
}

export default ProductDetails
