import { useState } from 'react'
import { productsData } from '../data/productsData.js'
import Button from './ui/Button.jsx'
import Card from './ui/Card.jsx'
import ProductDetails from './ProductDetails.jsx'

function Products() {
  const [selectedProductId, setSelectedProductId] = useState(null)
  const selectedProduct = productsData.find((product) => product.id === selectedProductId)

  if (selectedProduct) {
    return (
      <ProductDetails
        product={selectedProduct}
        onBack={() => setSelectedProductId(null)}
      />
    )
  }

  return (
    <section className="products-page">
      <style>{`
        .products-page {
          min-height: 100%;
          padding: 28px;
          background: #f8f9fb;
          color: #101820;
          font-family: Arial, sans-serif;
        }
        .products-page__header {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 22px;
        }
        .products-page__eyebrow {
          margin: 0 0 7px;
          color: #c6283d;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: .08em;
          text-transform: uppercase;
        }
        .products-page__title {
          margin: 0;
          color: #101820;
          font-size: 26px;
          line-height: 1.2;
        }
        .products-page__summary {
          margin: 7px 0 0;
          color: #667085;
          font-size: 13px;
        }
        .products-page__count {
          flex: 0 0 auto;
          padding: 7px 11px;
          border: 1px solid #eaecf0;
          border-radius: 20px;
          background: #fff;
          color: #475467;
          font-size: 12px;
          font-weight: 700;
        }
        .products-page__grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(min(100%, 255px), 1fr));
          gap: 18px;
        }
        .products-page__card {
          display: flex;
          flex-direction: column;
          overflow: hidden;
          padding: 0;
          border-color: #eaecf0;
          background: #fff;
        }
        .products-page__image {
          display: block;
          width: 100%;
          aspect-ratio: 16 / 10;
          background: #f2f4f7;
          object-fit: cover;
        }
        .products-page__body {
          display: flex;
          flex: 1;
          flex-direction: column;
          padding: 17px;
        }
        .products-page__category {
          align-self: flex-start;
          margin: 0 0 9px;
          padding: 5px 8px;
          border-radius: 20px;
          background: #fff1f3;
          color: #a51d35;
          font-size: 10px;
          font-weight: 700;
        }
        .products-page__name {
          margin: 0;
          color: #101820;
          font-size: 16px;
          line-height: 1.35;
        }
        .products-page__price {
          margin: 12px 0;
          color: #101820;
          font-size: 20px;
          font-weight: 700;
        }
        .products-page__price small {
          color: #667085;
          font-size: 11px;
          font-weight: 400;
        }
        .products-page__facts {
          display: grid;
          gap: 9px;
          margin: 0;
          padding: 12px 0;
          border-top: 1px solid #f0f1f3;
          border-bottom: 1px solid #f0f1f3;
        }
        .products-page__fact {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 12px;
          font-size: 12px;
        }
        .products-page__fact dt { color: #667085; }
        .products-page__fact dd {
          margin: 0;
          color: #344054;
          font-weight: 600;
          text-align: right;
        }
        .products-page__action {
          width: 100%;
          margin-top: auto;
          padding-top: 14px;
        }
        .products-page__action .ui-button { width: 100%; }
        @media (max-width: 600px) {
          .products-page { padding: 20px 14px; }
          .products-page__header { align-items: flex-start; }
          .products-page__title { font-size: 23px; }
          .products-page__grid { grid-template-columns: 1fr; gap: 14px; }
          .products-page__image { aspect-ratio: 16 / 9; }
        }
      `}</style>

      <header className="products-page__header">
        <div>
          <p className="products-page__eyebrow">TurkLink Marketplace</p>
          <h1 className="products-page__title">Products</h1>
          <p className="products-page__summary">Explore products from verified Turkish exporters.</p>
        </div>
        <span className="products-page__count">
          {productsData.length} {productsData.length === 1 ? 'product' : 'products'}
        </span>
      </header>

      <section className="products-page__grid" aria-label="Available products">
        {productsData.map((product) => {
          const formattedPrice = new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: product.currency,
          }).format(product.price)

          return (
            <Card
              as="article"
              key={product.id}
              className="products-page__card"
              padding="none"
            >
              <img className="products-page__image" src={product.image} alt={product.name} />
              <div className="products-page__body">
                <p className="products-page__category">{product.category}</p>
                <h2 className="products-page__name">{product.name}</h2>
                <p className="products-page__price">
                  {formattedPrice} <small>{product.currency}</small>
                </p>

                <dl className="products-page__facts">
                  <div className="products-page__fact">
                    <dt>Available quantity</dt>
                    <dd>{product.availableQuantity.toLocaleString('en-US')}</dd>
                  </div>
                  <div className="products-page__fact">
                    <dt>Exporter</dt>
                    <dd>{product.exporterName}</dd>
                  </div>
                  <div className="products-page__fact">
                    <dt>Country</dt>
                    <dd>{product.exporterCountry}</dd>
                  </div>
                </dl>

                <div className="products-page__action">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSelectedProductId(product.id)}
                  >
                    View Details
                  </Button>
                </div>
              </div>
            </Card>
          )
        })}
      </section>
    </section>
  )
}

export default Products
