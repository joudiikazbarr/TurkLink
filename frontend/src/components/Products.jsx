feature/dashboard-branding
import { useEffect, useState } from 'react'
import { productsData } from '../data/productsData.js'
import { getProducts } from '../services/productService.js'
import Button from './ui/Button.jsx'
import Card from './ui/Card.jsx'
import ProductDetails from './ProductDetails.jsx'
import ProductDetailsLoader from './ProductDetailsLoader.jsx'
import ProductImage from './ProductImage.jsx'
import Alert from './ui/Alert.jsx'
import Spinner from './ui/Spinner.jsx'
import ProductUpdate from './ProductUpdate.jsx'

function Products({ userName, role }) {
  const isImporter = role === 'Importer'
  const [products, setProducts] = useState(isImporter ? [] : productsData)
  const [isLoadingProducts, setIsLoadingProducts] = useState(isImporter)
  const [productsError, setProductsError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [selectedProductId, setSelectedProductId] = useState(null)
  const [selectedProductIds, setSelectedProductIds] = useState([])
  const [showComparison, setShowComparison] = useState(false)
  const [showAddProductForm, setShowAddProductForm] = useState(false)
  const [productAddedNotice, setProductAddedNotice] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [countryFilter, setCountryFilter] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const selectedProduct = products.find((product) => product.id === selectedProductId)

  useEffect(() => {
    if (!isImporter) return undefined

    let cancelled = false

    getProducts()
      .then((data) => {
        if (!cancelled) setProducts(data)
      })
      .catch((error) => {
        if (!cancelled) setProductsError(error.message)
      })
      .finally(() => {
        if (!cancelled) setIsLoadingProducts(false)
      })

    return () => {
      cancelled = true
    }
  }, [isImporter, loadAttempt])

  const comparedProducts = products.filter((product) => (
    selectedProductIds.includes(product.id)
  ))
  const categories = [...new Set(products.map((product) => product.category).filter(Boolean))]
  const countries = [...new Set(products.map((product) => product.exporterCountry).filter(Boolean))]
  const filteredProducts = products.filter((product) => {
    const query = searchQuery.trim().toLowerCase()
    const matchesSearch = !query || [product.name, product.description, product.exporterName]
      .some((value) => String(value || '').toLowerCase().includes(query))
    const matchesCategory = !categoryFilter || product.category === categoryFilter
    const matchesCountry = !countryFilter || product.exporterCountry === countryFilter
    const price = Number(product.price)
    const matchesMinPrice = minPrice === '' || price >= Number(minPrice)
    const matchesMaxPrice = maxPrice === '' || price <= Number(maxPrice)
    return matchesSearch && matchesCategory && matchesCountry && matchesMinPrice && matchesMaxPrice
  })
  const hasActiveFilters = Boolean(
    searchQuery || categoryFilter || countryFilter || minPrice !== '' || maxPrice !== ''
  )

  function clearFilters() {
    setSearchQuery('')
    setCategoryFilter('')
    setCountryFilter('')
    setMinPrice('')
    setMaxPrice('')
  }

  function retryLoadProducts() {
    setProductsError('')
    setIsLoadingProducts(true)
    setLoadAttempt((count) => count + 1)
  }

  function openAddProductForm() {
    setProductAddedNotice('')
    setShowAddProductForm(true)
  }

  function toggleProductComparison(productId) {
    setSelectedProductIds((currentIds) => (
      currentIds.includes(productId)
        ? currentIds.filter((id) => id !== productId)
        : [...currentIds, productId]
    ))
  }

  function removeComparedProduct(productId) {
    setSelectedProductIds((currentIds) => currentIds.filter((id) => id !== productId))

    if (comparedProducts.length <= 2) {
      setShowComparison(false)
    }
  }

  if (isImporter && selectedProduct) {
    return (
      <ProductDetailsLoader
        productId={selectedProduct.id}
        userName={userName}
        onBack={() => setSelectedProductId(null)}
      />
    )
  }

  if (selectedProduct) {
    return (
      <ProductDetails
        product={selectedProduct}
        userName={userName}
        onBack={() => setSelectedProductId(null)}
      />
    )
  }

  return (
    <section className="products-page">
      <style>{`
        .products-page {
          min-height: 100%;
          padding: 32px;
          background: #f6f7fb;
          color: #182230;
          font-family: Arial, sans-serif;
          container: products-page / inline-size;
        }
        .products-page__header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
          margin-bottom: 24px;
          padding-bottom: 22px;
          border-bottom: 1px solid #e8ebf0;
        }
        .products-page__eyebrow {
          margin: 0 0 9px;
          color: #c6283d;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .12em;
          text-transform: uppercase;
        }
        .products-page__title {
          margin: 0;
          color: #172433;
          font-size: clamp(26px, 3vw, 32px);
          line-height: 1.15;
          letter-spacing: -.035em;
        }
        .products-page__summary {
          max-width: 560px;
          margin: 10px 0 0;
          color: #667085;
          font-size: 14px;
          line-height: 1.6;
        }
        .products-page__count {
          flex: 0 0 auto;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          min-height: 40px;
          padding: 0 13px;
          border: 1px solid #e3e7ed;
          border-radius: 10px;
          background: #fff;
          color: #475467;
          font-size: 12px;
          font-weight: 600;
          white-space: nowrap;
        }
        .products-page__count-value {
          color: #a51d35;
          font-size: 15px;
          font-weight: 700;
        }
        .products-page__header-actions {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          flex-wrap: wrap;
          gap: 9px;
        }
        .products-page__compare-button {
          min-width: 132px;
          border-color: #e0e4eb;
          box-shadow: 0 1px 2px rgba(16, 24, 40, .04);
        }
        .products-page__compare-button:not(:disabled):hover {
          border-color: #c6283d;
          background: #fff7f8;
          color: #a51d35;
        }
        .products-page__added-notice {
          margin: 0 0 18px;
          padding: 13px 16px;
          border: 1px solid #a6f4c5;
          border-radius: 10px;
          background: #ecfdf3;
          color: #067647;
          font-size: 13px;
          line-height: 1.5;
        }
        .products-page__load-error {
          display: grid;
          gap: 12px;
          margin: 24px 0;
        }
        .products-page__filters {
          display: grid;
          grid-template-columns: minmax(0, 2fr) repeat(2, minmax(0, 1fr)) repeat(2, minmax(0, .8fr)) minmax(0, .9fr);
          align-items: end;
          gap: 14px;
          margin-bottom: 14px;
          padding: 18px;
          border: 1px solid #e5e9f0;
          border-radius: 14px;
          background: #fff;
          box-shadow: 0 3px 12px rgba(16, 24, 40, .035);
        }
        .products-page__filters > * {
          min-width: 0;
        }
        .products-page__filter-field {
          display: grid;
          min-width: 0;
          gap: 8px;
        }
        .products-page__filter-field label {
          color: #344054;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: .01em;
        }
        .products-page__filter-field input,
        .products-page__filter-field select {
          width: 100%;
          min-width: 0;
          height: 44px;
          padding: 0 12px;
          border: 1px solid #d9dee7;
          border-radius: 9px;
          background: #fff;
          color: #182230;
          font: inherit;
          font-size: 13px;
          transition: border-color .16s ease, box-shadow .16s ease;
        }
        .products-page__filter-field input:focus,
        .products-page__filter-field select:focus {
          border-color: #c6283d;
          outline: none;
          box-shadow: 0 0 0 3px rgba(198, 40, 61, .12);
        }
        .products-page__filter-field input::placeholder {
          color: #98a2b3;
        }
        .products-page__clear-filters {
          width: 100%;
          min-width: 0;
          min-height: 44px;
          border-color: #e0e4eb;
          border-radius: 9px;
          padding: 0 10px;
          white-space: nowrap;
        }
        .products-page__clear-filters:not(:disabled):hover {
          border-color: #c6283d;
          background: #fff7f8;
          color: #a51d35;
        }
        .products-page__filter-meta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin: 0 2px 16px;
          color: #667085;
          font-size: 12px;
        }
        .products-page__results-count strong {
          color: #344054;
          font-weight: 700;
        }
        .products-page__filter-status {
          padding: 5px 9px;
          border: 1px solid #f4d1d7;
          border-radius: 999px;
          background: #fff5f6;
          color: #a51d35;
          font-size: 11px;
          font-weight: 600;
        }
        .products-page__empty {
          grid-column: 1 / -1;
          display: grid;
          justify-items: center;
          padding: 56px 24px;
          border: 1px dashed #d7dce5;
          border-radius: 14px;
          background: #fff;
          color: #667085;
          text-align: center;
        }
        .products-page__empty-icon {
          position: relative;
          width: 52px;
          height: 52px;
          margin-bottom: 16px;
          border-radius: 16px;
          background: #fff1f3;
        }
        .products-page__empty-icon::before {
          position: absolute;
          top: 14px;
          left: 14px;
          width: 15px;
          height: 15px;
          border: 2px solid #c6283d;
          border-radius: 50%;
          content: '';
        }
        .products-page__empty-icon::after {
          position: absolute;
          top: 31px;
          left: 30px;
          width: 9px;
          height: 2px;
          transform: rotate(45deg);
          border-radius: 2px;
          background: #c6283d;
          content: '';
        }
        .products-page__empty-title {
          margin: 0;
          color: #182230;
          font-size: 17px;
          font-weight: 700;
        }
        .products-page__empty-description {
          margin: 8px 0 18px;
          color: #667085;
          font-size: 13px;
          line-height: 1.6;
        }
        .products-page__grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(min(100%, 270px), 1fr));
          gap: 20px;
        }
        .products-page__card {
          display: flex;
          flex-direction: column;
          overflow: hidden;
          padding: 0;
          border: 1px solid #e5e9f0;
          border-radius: 14px;
          background: #fff;
          box-shadow: 0 2px 8px rgba(16, 24, 40, .035);
          transition: transform .2s ease, box-shadow .2s ease, border-color .2s ease;
        }
        .products-page__card:hover {
          transform: translateY(-3px);
          border-color: #d9dee7;
          box-shadow: 0 12px 28px rgba(16, 24, 40, .09);
        }
        .products-page__image {
          display: block;
          width: 100%;
          aspect-ratio: 16 / 9;
          background: #f2f4f7;
          object-fit: cover;
          transition: transform .25s ease;
        }
        .products-page__card:hover .products-page__image {
          transform: scale(1.025);
        }
        .products-page__body {
          display: flex;
          flex: 1;
          flex-direction: column;
          padding: 19px;
        }
        .products-page__category {
          align-self: flex-start;
          margin: 0 0 11px;
          padding: 6px 9px;
          border: 1px solid #f4d1d7;
          border-radius: 999px;
          background: #fff1f3;
          color: #a51d35;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .01em;
        }
        .products-page__name {
          margin: 0;
          color: #182230;
          font-size: 17px;
          line-height: 1.4;
          letter-spacing: -.015em;
        }
        .products-page__price {
          margin: 13px 0;
          color: #172433;
          font-size: 22px;
          font-weight: 700;
          letter-spacing: -.025em;
        }
        .products-page__price small {
          color: #667085;
          font-size: 12px;
          font-weight: 400;
          letter-spacing: 0;
        }
        .products-page__facts {
          display: grid;
          gap: 10px;
          margin: 0;
          padding: 14px 0;
          border-top: 1px solid #eef0f4;
          border-bottom: 1px solid #eef0f4;
        }
        .products-page__fact {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 14px;
          font-size: 12px;
        }
        .products-page__fact dt { color: #7a8494; }
        .products-page__fact dd {
          margin: 0;
          color: #344054;
          font-weight: 600;
          text-align: right;
        }
        .products-page__selection {
          display: flex;
          align-items: center;
          gap: 8px;
          padding-top: 12px;
          color: #475467;
          font-size: 12px;
          cursor: pointer;
        }
        .products-page__selection input {
          width: 16px;
          height: 16px;
          margin: 0;
          accent-color: #c6283d;
        }
        .products-page__action {
          width: 100%;
          margin-top: auto;
          padding-top: 14px;
        }
        .products-page__action .ui-button { width: 100%; }
        .products-page__comparison-heading {
          display: flex;
          align-items: center;
          gap: 18px;
          margin-bottom: 20px;
        }
        .products-page__comparison-title {
          margin: 0;
          color: #172433;
          font-size: 28px;
          letter-spacing: -.025em;
        }
        .products-page__comparison-card {
          overflow: hidden;
          background: #fff;
        }
        .products-page__comparison-scroll {
          overflow-x: auto;
        }
        .products-page__comparison-table {
          width: 100%;
          min-width: 760px;
          border-collapse: collapse;
          text-align: left;
        }
        .products-page__comparison-table th,
        .products-page__comparison-table td {
          padding: 14px 16px;
          border-bottom: 1px solid #e8ebf0;
          color: #344054;
          font-size: 13px;
          vertical-align: middle;
        }
        .products-page__comparison-table thead th {
          background: #fff7f8;
          color: #172433;
        }
        .products-page__comparison-table thead th:first-child {
          width: 150px;
        }
        .products-page__comparison-table tbody th {
          width: 150px;
          color: #667085;
          font-weight: 600;
        }
        .products-page__comparison-table tr:last-child th,
        .products-page__comparison-table tr:last-child td {
          border-bottom: 0;
        }
        .products-page__comparison-product {
          display: grid;
          gap: 9px;
          justify-items: start;
        }
        .products-page__comparison-product-name {
          font-weight: 700;
          line-height: 1.4;
        }
        .products-page__comparison-image {
          display: block;
          width: 110px;
          height: 72px;
          border-radius: 6px;
          background: #f2f4f7;
          object-fit: cover;
        }
        .products-page__comparison-price {
          color: #a51d35;
          font-weight: 700;
        }
        .products-page__comparison-status {
          color: #475467;
        }
        .products-page__modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          background: rgba(16, 24, 32, .48);
        }
        .products-page__modal {
          width: min(680px, 100%);
          max-height: calc(100vh - 40px);
          overflow-y: auto;
          background: #fff;
        }
        .products-page__modal-title {
          margin: 0 0 8px;
          color: #101820;
          font-size: 22px;
        }
        .products-page__modal-description {
          margin: 0 0 20px;
          color: #667085;
          font-size: 13px;
          line-height: 1.5;
        }
        .products-page__form {
          display: grid;
          gap: 16px;
        }
        .products-page__form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
        }
        .products-page__form-grid > .ui-input,
        .products-page__form-field--wide {
          grid-column: 1 / -1;
        }
        .products-page__form-field {
          display: grid;
          min-width: 0;
          gap: 8px;
        }
        .products-page__form-field label {
          color: #344054;
          font-size: 13px;
          font-weight: 700;
        }
        .products-page__form-field textarea,
        .products-page__form-field select {
          width: 100%;
          min-height: 42px;
          padding: 10px 13px;
          border: 1px solid #d4d4d4;
          border-radius: 8px;
          background: #fff;
          color: #101820;
          font: inherit;
          font-size: 13px;
        }
        .products-page__form-field textarea {
          min-height: 92px;
          resize: vertical;
        }
        .products-page__form-field textarea:focus,
        .products-page__form-field select:focus {
          border-color: #c6283d;
          outline: 2px solid rgba(198, 40, 61, .12);
        }
        .products-page__form-image .ui-input__control {
          min-height: 42px;
          padding: 8px;
        }
        .products-page__form-error {
          margin: 0;
          color: #b42318;
          font-size: 13px;
        }
        .products-page__form-actions {
          display: flex;
          flex-wrap: wrap;
          justify-content: flex-end;
          gap: 10px;
          padding-top: 4px;
        }
        @media (max-width: 600px) {
          .products-page { padding: 22px 16px; }
          .products-page__header {
            align-items: flex-start;
            flex-direction: column;
            gap: 18px;
          }
          .products-page__header-actions {
            width: 100%;
            justify-content: flex-start;
          }
          .products-page__title { font-size: 26px; }
          .products-page__count { min-height: 38px; }
          .products-page__filters { gap: 12px; padding: 14px; }
          .products-page__filter-meta { align-items: flex-start; flex-direction: column; }
          .products-page__grid { grid-template-columns: 1fr; gap: 15px; }
          .products-page__body { padding: 17px; }
          .products-page__empty { padding: 42px 18px; }
          .products-page__image { aspect-ratio: 16 / 9; }
          .products-page__comparison-heading {
            align-items: flex-start;
            flex-direction: column;
          }
          .products-page__comparison-title { font-size: 23px; }
          .products-page__form-grid { grid-template-columns: 1fr; }
          .products-page__form-grid > .ui-input,
          .products-page__form-field--wide { grid-column: auto; }
          .products-page__form-actions { flex-direction: column-reverse; }
          .products-page__form-actions .ui-button { width: 100%; }
        }
        @container products-page (max-width: 1050px) {
          .products-page__filters { grid-template-columns: repeat(3, minmax(0, 1fr)); }
          .products-page__filter-field--search { grid-column: span 2; }
        }
        @container products-page (max-width: 700px) {
          .products-page__filters { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .products-page__filter-field--search { grid-column: 1 / -1; }
          .products-page__filters > .products-page__clear-filters { grid-column: 1 / -1; }
        }
        @container products-page (max-width: 460px) {
          .products-page__filters { grid-template-columns: minmax(0, 1fr); }
          .products-page__filter-field--search { grid-column: auto; }
        }
        @media (max-width: 900px) and (min-width: 601px) {
          .products-page { padding: 26px; }
          .products-page__header { align-items: flex-start; }
        }
        @media (max-width: 430px) {
          .products-page { padding: 20px 13px; }
          .products-page__filters { padding: 13px; }
          .products-page__header-actions { gap: 8px; }
          .products-page__header-actions > .ui-button { flex: 1 1 125px; }
          .products-page__count { flex: 1 1 auto; }
        }
        @media (prefers-reduced-motion: reduce) {
          .products-page__card,
          .products-page__image,
          .products-page__filter-field input,
          .products-page__filter-field select {
            transition: none;
          }
        }
      `}</style>

      {showComparison && comparedProducts.length >= 2 ? (
        <>
          <div className="products-page__comparison-heading">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowComparison(false)}
            >
              Back to Products
            </Button>
            <div>
              <p className="products-page__eyebrow">TurkLink Marketplace</p>
              <h1 className="products-page__comparison-title">Compare Products</h1>
            </div>
          </div>

          <Card
            as="div"
            className="products-page__comparison-card"
            padding="none"
          >
            <div className="products-page__comparison-scroll">
              <table className="products-page__comparison-table">
                <caption className="visually-hidden">Selected product comparison</caption>
                <thead>
                  <tr>
                    <th scope="col">Product details</th>
                    {comparedProducts.map((product, index) => (
                      <th scope="col" key={product.id}>
                        <div className="products-page__comparison-product">
                          <span>Product {index + 1}</span>
                          <Button
                            type="button"
                            variant="outline"
                            size="small"
                            aria-label={`Remove ${product.name} from comparison`}
                            onClick={() => removeComparedProduct(product.id)}
                          >
                            Remove
                          </Button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Image</th>
                    {comparedProducts.map((product) => (
                      <td key={product.id}>
                        <img
                          className="products-page__comparison-image"
                          src={product.image}
                          alt={product.name}
                        />
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Product name</th>
                    {comparedProducts.map((product) => (
                      <td key={product.id}>{product.name}</td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Category</th>
                    {comparedProducts.map((product) => (
                      <td key={product.id}>{product.category}</td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Price</th>
                    {comparedProducts.map((product) => {
                      const formattedPrice = new Intl.NumberFormat('en-US', {
                        style: 'currency',
                        currency: product.currency,
                      }).format(product.price)

                      return (
                        <td className="products-page__comparison-price" key={product.id}>
                          {formattedPrice} {product.currency}
                        </td>
                      )
                    })}
                  </tr>
                  <tr>
                    <th scope="row">Available quantity</th>
                    {comparedProducts.map((product) => (
                      <td key={product.id}>
                        {product.availableQuantity.toLocaleString('en-US')}
                        {product.measurementUnit ? ` ${product.measurementUnit}` : ''}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Availability</th>
                    {comparedProducts.map((product) => (
                      <td className="products-page__comparison-status" key={product.id}>
                        {product.availability || 'Not specified'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Exporter</th>
                    {comparedProducts.map((product) => (
                      <td key={product.id}>{product.exporterName}</td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Exporter country</th>
                    {comparedProducts.map((product) => (
                      <td key={product.id}>{product.exporterCountry}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>
        </>
      ) : (
        <>
          <header className="products-page__header">
            <div>
              <p className="products-page__eyebrow">TurkLink Marketplace</p>
              <h1 className="products-page__title">Explore products</h1>
              <p className="products-page__summary">Compare quality offers from verified Turkish exporters across the TurkLink marketplace.</p>
            </div>
            <div className="products-page__header-actions">
              <span className="products-page__count">
                <span className="products-page__count-value">{products.length}</span>
                <span>{products.length === 1 ? 'product' : 'products'}</span>
              </span>
              {role === 'Exporter' && (
                <Button
                  type="button"
                  variant="primary"
                  onClick={openAddProductForm}
                >
                  Add Product
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                className="products-page__compare-button"
                disabled={selectedProductIds.length < 2}
                onClick={() => setShowComparison(true)}
              >
                Compare <span>({selectedProductIds.length})</span>
              </Button>
            </div>
          </header>

          {productAddedNotice && (
            <p className="products-page__added-notice" role="status">
              {productAddedNotice}
            </p>
          )}

          {isImporter && isLoadingProducts && (
            <Spinner label="Loading products" />
          )}

          {isImporter && !isLoadingProducts && productsError && (
            <div className="products-page__load-error">
              <Alert variant="error">{productsError}</Alert>
              <Button type="button" variant="primary" onClick={retryLoadProducts}>
                Try again
              </Button>
            </div>
          )}

          {isImporter && !isLoadingProducts && !productsError && products.length === 0 && (
            <p className="products-page__empty" role="status">
              No products are available right now.
            </p>
          )}

          {(!isImporter || (!isLoadingProducts && !productsError && products.length > 0)) && (
            <>
          <section className="products-page__filters" aria-label="Search and filter products">
            <div className="products-page__filter-field products-page__filter-field--search">
              <label htmlFor="products-search">Search products</label>
              <input
                id="products-search"
                type="search"
                placeholder="Search by product, description, or exporter..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </div>
            <div className="products-page__filter-field">
              <label htmlFor="products-category-filter">Category</label>
              <select id="products-category-filter" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
                <option value="">All categories</option>
                {categories.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
            </div>
            <div className="products-page__filter-field">
              <label htmlFor="products-country-filter">Country</label>
              <select id="products-country-filter" value={countryFilter} onChange={(event) => setCountryFilter(event.target.value)}>
                <option value="">All countries</option>
                {countries.map((country) => <option key={country} value={country}>{country}</option>)}
              </select>
            </div>
            <div className="products-page__filter-field">
              <label htmlFor="products-min-price">Min price (USD)</label>
              <input id="products-min-price" type="number" min="0" placeholder="Min" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} />
            </div>
            <div className="products-page__filter-field">
              <label htmlFor="products-max-price">Max price (USD)</label>
              <input id="products-max-price" type="number" min="0" placeholder="Max" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} />
            </div>
            <Button type="button" variant="outline" className="products-page__clear-filters" disabled={!hasActiveFilters} onClick={clearFilters}>Clear filters</Button>
          </section>
          <p className="products-page__filter-meta" aria-live="polite">
            <span className="products-page__results-count">
              Showing <strong>{filteredProducts.length}</strong> of <strong>{products.length}</strong> products
            </span>
            {hasActiveFilters && <span className="products-page__filter-status">Filters are active</span>}
          </p>

          <section className="products-page__grid" aria-label="Available products">
            {filteredProducts.length > 0 ? filteredProducts.map((product) => {
              const formattedPrice = new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: product.currency,
              }).format(product.price)
              const isSelectedForComparison = selectedProductIds.includes(product.id)

              return (
                <Card
                  as="article"
                  key={product.id}
                  className="products-page__card"
                  padding="none"
                >
                  <ProductImage className="products-page__image" src={product.image} alt={product.name} />
                  <div className="products-page__body">
                    <p className="products-page__category">{product.category}</p>
                    <h2 className="products-page__name">{product.name}</h2>
                    <p className="products-page__price">
                      {formattedPrice} <small>{product.currency}</small>
                    </p>

                    <dl className="products-page__facts">
                      <div className="products-page__fact">
                        <dt>Available quantity</dt>
                        <dd>
                          {product.availableQuantity.toLocaleString('en-US')}
                          {product.measurementUnit ? ` ${product.measurementUnit}` : ''}
                        </dd>
                      </div>
                      <div className="products-page__fact">
                        <dt>Exporter</dt>
                        <dd>{product.exporterName}</dd>
                      </div>
                      <div className="products-page__fact">
                        <dt>Country</dt>
                        <dd>{product.exporterCountry}</dd>
                      </div>
                      {product.availability && (
                        <div className="products-page__fact">
                          <dt>Availability</dt>
                          <dd>{product.availability}</dd>
                        </div>
                      )}
                    </dl>

                    <label className="products-page__selection">
                      <input
                        type="checkbox"
                        checked={isSelectedForComparison}
                        aria-label={`Select ${product.name} for comparison`}
                        onChange={() => toggleProductComparison(product.id)}
                      />
                      <span>
                        {isSelectedForComparison ? 'Selected for comparison' : 'Add to compare'}
                      </span>
                    </label>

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
            }) : (
              <div className="products-page__empty">
                <span className="products-page__empty-icon" aria-hidden="true" />
                <h2 className="products-page__empty-title">No products found</h2>
                <p className="products-page__empty-description">Try adjusting your search or filters to find matching products.</p>
                <Button type="button" variant="outline" className="products-page__clear-filters" onClick={clearFilters}>Clear filters</Button>
              </div>
            )}
          </section>
            </>
          )}
        </>
      )}

      {showAddProductForm && (
        <ProductUpdate
          onClose={() => setShowAddProductForm(false)}
          onSuccess={setProductAddedNotice}
        />
      )}
    </section>
  )
}

export default Products
=======
import { useEffect, useState } from 'react'
import { productsData } from '../data/productsData.js'
import { createProduct, getProducts } from '../services/productService.js'
import Button from './ui/Button.jsx'
import Card from './ui/Card.jsx'
import Input from './ui/Input.jsx'
import ProductDetails from './ProductDetails.jsx'
import ProductDetailsLoader from './ProductDetailsLoader.jsx'
import ProductImage from './ProductImage.jsx'
import Alert from './ui/Alert.jsx'
import Spinner from './ui/Spinner.jsx'

const MAX_PRODUCT_IMAGE_SIZE = 5 * 1024 * 1024
const ALLOWED_PRODUCT_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
])

function Products({ userName, role }) {
  // Importers browse products stored in the database. The exporter view
  // keeps its demo data until product creation is connected to the API.
  const isImporter = role === 'Importer'
  const [products, setProducts] = useState(isImporter ? [] : productsData)
  const [isLoadingProducts, setIsLoadingProducts] = useState(isImporter)
  const [productsError, setProductsError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [selectedProductId, setSelectedProductId] = useState(null)
  const [selectedProductIds, setSelectedProductIds] = useState([])
  const [showComparison, setShowComparison] = useState(false)
  const [showAddProductForm, setShowAddProductForm] = useState(false)
  const [isAddingProduct, setIsAddingProduct] = useState(false)
  const [addProductError, setAddProductError] = useState('')
  const [productAddedNotice, setProductAddedNotice] = useState('')
  const selectedProduct = products.find((product) => product.id === selectedProductId)

  useEffect(() => {
    if (!isImporter) return undefined

    let cancelled = false

    getProducts()
      .then((data) => {
        if (!cancelled) setProducts(data)
      })
      .catch((error) => {
        if (!cancelled) setProductsError(error.message)
      })
      .finally(() => {
        if (!cancelled) setIsLoadingProducts(false)
      })

    return () => {
      cancelled = true
    }
  }, [isImporter, loadAttempt])

  function retryLoadProducts() {
    setProductsError('')
    setIsLoadingProducts(true)
    setLoadAttempt((count) => count + 1)
  }
  const comparedProducts = products.filter((product) => (
    selectedProductIds.includes(product.id)
  ))

  async function handleAddProductSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
    const imageFile = formData.get('productImage')
    const requiredFields = [
      ['name', 'Product Name'],
      ['description', 'Description'],
      ['category', 'Category'],
      ['price', 'Price'],
      ['currency', 'Currency'],
      ['availableQuantity', 'Available Quantity'],
      ['measurementUnit', 'Measurement Unit'],
      ['availability', 'Product Availability'],
    ]
    const price = Number(formData.get('price'))
    const availableQuantity = Number(formData.get('availableQuantity'))
    const currency = String(formData.get('currency') || '').trim()
    const availability = String(formData.get('availability') || '')
    const categoryId = Number(formData.get('category'))

    const missingField = requiredFields.find(([field]) => (
      !String(formData.get(field) || '').trim()
    ))

    if (missingField) {
      setAddProductError(`${missingField[1]} is required.`)
      return
    }

    if (currency !== 'USD') {
      setAddProductError('Currency must be USD.')
      return
    }

    if (!Number.isFinite(price) || price <= 0) {
      setAddProductError('Price must be a valid number greater than 0.')
      return
    }

    if (!Number.isFinite(availableQuantity) || availableQuantity <= 0) {
      setAddProductError('Available Quantity must be a valid number greater than 0.')
      return
    }

    if (!Number.isInteger(availableQuantity)) {
      setAddProductError('Available Quantity must be a positive integer.')
      return
    }

    if (![1, 2, 3].includes(categoryId)) {
      setAddProductError('Select a valid product category.')
      return
    }

    if (!['Available', 'Unavailable'].includes(availability)) {
      setAddProductError('Product Availability must be Available or Unavailable.')
      return
    }

    if (!(imageFile instanceof File) || imageFile.size === 0) {
      setAddProductError('Choose a product image before submitting.')
      return
    }

    if (!ALLOWED_PRODUCT_IMAGE_TYPES.has(imageFile.type)) {
      setAddProductError('Product Image must be a JPG, PNG, or WebP file.')
      return
    }

    if (imageFile.size > MAX_PRODUCT_IMAGE_SIZE) {
      setAddProductError('Product Image must be 5 MB or smaller.')
      return
    }

    setAddProductError('')
    setIsAddingProduct(true)

    try {
      const responseBody = await createProduct({
        name: String(formData.get('name') || '').trim(),
        description: String(formData.get('description') || '').trim(),
        categoryId,
        price: String(formData.get('price') || '').trim(),
        availableQuantity,
        measurementUnit: String(formData.get('measurementUnit') || '').trim(),
        availability,
        image: imageFile,
      })

      setProductAddedNotice(
        typeof responseBody?.message === 'string'
          ? responseBody.message
          : 'Product added successfully.',
      )
      setShowAddProductForm(false)
      form.reset()
    } catch (error) {
      setAddProductError(
        error instanceof Error
          ? error.message
          : 'The product could not be added because of a server error. Please try again.',
      )
    } finally {
      setIsAddingProduct(false)
    }
  }

  function openAddProductForm() {
    setAddProductError('')
    setProductAddedNotice('')
    setShowAddProductForm(true)
  }

  function toggleProductComparison(productId) {
    setSelectedProductIds((currentIds) => (
      currentIds.includes(productId)
        ? currentIds.filter((id) => id !== productId)
        : [...currentIds, productId]
    ))
  }

  function removeComparedProduct(productId) {
    setSelectedProductIds((currentIds) => currentIds.filter((id) => id !== productId))

    if (comparedProducts.length <= 2) {
      setShowComparison(false)
    }
  }

  if (isImporter && selectedProduct) {
    return (
      <ProductDetailsLoader
        productId={selectedProduct.id}
        userName={userName}
        onBack={() => setSelectedProductId(null)}
      />
    )
  }

  if (selectedProduct) {
    return (
      <ProductDetails
        product={selectedProduct}
        userName={userName}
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
        .products-page__header-actions {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .products-page__added-notice {
          margin: 0 0 18px;
          padding: 12px 14px;
          border: 1px solid #a6f4c5;
          border-radius: 8px;
          background: #ecfdf3;
          color: #067647;
          font-size: 13px;
          line-height: 1.5;
        }
        .products-page__load-error {
          display: grid;
          gap: 12px;
          justify-items: start;
        }
        .products-page__empty {
          margin: 0;
          color: #667085;
          font-size: 14px;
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
        .products-page__selection {
          display: flex;
          align-items: center;
          gap: 8px;
          padding-top: 12px;
          color: #475467;
          font-size: 12px;
          cursor: pointer;
        }
        .products-page__selection input {
          width: 16px;
          height: 16px;
          margin: 0;
          accent-color: #c6283d;
        }
        .products-page__action {
          width: 100%;
          margin-top: auto;
          padding-top: 14px;
        }
        .products-page__action .ui-button { width: 100%; }
        .products-page__comparison-heading {
          display: flex;
          align-items: center;
          gap: 18px;
          margin-bottom: 20px;
        }
        .products-page__comparison-title {
          margin: 0;
          color: #101820;
          font-size: 26px;
        }
        .products-page__comparison-card {
          overflow: hidden;
          background: #fff;
        }
        .products-page__comparison-scroll {
          overflow-x: auto;
        }
        .products-page__comparison-table {
          width: 100%;
          min-width: 760px;
          border-collapse: collapse;
          text-align: left;
        }
        .products-page__comparison-table th,
        .products-page__comparison-table td {
          padding: 14px 16px;
          border-bottom: 1px solid #eaecf0;
          color: #344054;
          font-size: 13px;
          vertical-align: middle;
        }
        .products-page__comparison-table thead th {
          background: #fff8f9;
          color: #101820;
        }
        .products-page__comparison-table thead th:first-child {
          width: 150px;
        }
        .products-page__comparison-table tbody th {
          width: 150px;
          color: #667085;
          font-weight: 600;
        }
        .products-page__comparison-table tr:last-child th,
        .products-page__comparison-table tr:last-child td {
          border-bottom: 0;
        }
        .products-page__comparison-product {
          display: grid;
          gap: 9px;
          justify-items: start;
        }
        .products-page__comparison-product-name {
          font-weight: 700;
          line-height: 1.4;
        }
        .products-page__comparison-image {
          display: block;
          width: 110px;
          height: 72px;
          border-radius: 6px;
          background: #f2f4f7;
          object-fit: cover;
        }
        .products-page__comparison-price {
          color: #a51d35;
          font-weight: 700;
        }
        .products-page__comparison-status {
          color: #475467;
        }
        .products-page__modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          background: rgba(16, 24, 32, .48);
        }
        .products-page__modal {
          width: min(680px, 100%);
          max-height: calc(100vh - 40px);
          overflow-y: auto;
          background: #fff;
        }
        .products-page__modal-title {
          margin: 0 0 8px;
          color: #101820;
          font-size: 22px;
        }
        .products-page__modal-description {
          margin: 0 0 20px;
          color: #667085;
          font-size: 13px;
          line-height: 1.5;
        }
        .products-page__form {
          display: grid;
          gap: 16px;
        }
        .products-page__form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
        }
        .products-page__form-grid > .ui-input,
        .products-page__form-field--wide {
          grid-column: 1 / -1;
        }
        .products-page__form-field {
          display: grid;
          min-width: 0;
          gap: 8px;
        }
        .products-page__form-field label {
          color: #344054;
          font-size: 13px;
          font-weight: 700;
        }
        .products-page__form-field textarea,
        .products-page__form-field select {
          width: 100%;
          min-height: 42px;
          padding: 10px 13px;
          border: 1px solid #d4d4d4;
          border-radius: 8px;
          background: #fff;
          color: #101820;
          font: inherit;
          font-size: 13px;
        }
        .products-page__form-field textarea {
          min-height: 92px;
          resize: vertical;
        }
        .products-page__form-field textarea:focus,
        .products-page__form-field select:focus {
          border-color: #c6283d;
          outline: 2px solid rgba(198, 40, 61, .12);
        }
        .products-page__form-image .ui-input__control {
          min-height: 42px;
          padding: 8px;
        }
        .products-page__form-error {
          margin: 0;
          color: #b42318;
          font-size: 13px;
        }
        .products-page__form-actions {
          display: flex;
          flex-wrap: wrap;
          justify-content: flex-end;
          gap: 10px;
          padding-top: 4px;
        }
        @media (max-width: 600px) {
          .products-page { padding: 20px 14px; }
          .products-page__header {
            align-items: flex-start;
            flex-direction: column;
          }
          .products-page__header-actions {
            width: 100%;
            justify-content: space-between;
          }
          .products-page__title { font-size: 23px; }
          .products-page__grid { grid-template-columns: 1fr; gap: 14px; }
          .products-page__image { aspect-ratio: 16 / 9; }
          .products-page__comparison-heading {
            align-items: flex-start;
            flex-direction: column;
          }
          .products-page__comparison-title { font-size: 23px; }
          .products-page__form-grid { grid-template-columns: 1fr; }
          .products-page__form-grid > .ui-input,
          .products-page__form-field--wide { grid-column: auto; }
          .products-page__form-actions { flex-direction: column-reverse; }
          .products-page__form-actions .ui-button { width: 100%; }
        }
      `}</style>

      {showComparison && comparedProducts.length >= 2 ? (
        <>
          <div className="products-page__comparison-heading">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowComparison(false)}
            >
              Back to Products
            </Button>
            <div>
              <p className="products-page__eyebrow">TurkLink Marketplace</p>
              <h1 className="products-page__comparison-title">Compare Products</h1>
            </div>
          </div>

          <Card
            as="div"
            className="products-page__comparison-card"
            padding="none"
          >
            <div className="products-page__comparison-scroll">
              <table className="products-page__comparison-table">
                <caption className="visually-hidden">Selected product comparison</caption>
                <thead>
                  <tr>
                    <th scope="col">Product details</th>
                    {comparedProducts.map((product, index) => (
                      <th scope="col" key={product.id}>
                        <div className="products-page__comparison-product">
                          <span>Product {index + 1}</span>
                          <Button
                            type="button"
                            variant="outline"
                            size="small"
                            aria-label={`Remove ${product.name} from comparison`}
                            onClick={() => removeComparedProduct(product.id)}
                          >
                            Remove
                          </Button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Image</th>
                    {comparedProducts.map((product) => (
                      <td key={product.id}>
                        <ProductImage
                          className="products-page__comparison-image"
                          src={product.image}
                          alt={product.name}
                        />
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Product name</th>
                    {comparedProducts.map((product) => (
                      <td key={product.id}>{product.name}</td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Category</th>
                    {comparedProducts.map((product) => (
                      <td key={product.id}>{product.category}</td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Price</th>
                    {comparedProducts.map((product) => {
                      const formattedPrice = new Intl.NumberFormat('en-US', {
                        style: 'currency',
                        currency: product.currency,
                      }).format(product.price)

                      return (
                        <td className="products-page__comparison-price" key={product.id}>
                          {formattedPrice} {product.currency}
                        </td>
                      )
                    })}
                  </tr>
                  <tr>
                    <th scope="row">Available quantity</th>
                    {comparedProducts.map((product) => (
                      <td key={product.id}>
                        {product.availableQuantity.toLocaleString('en-US')}
                        {product.measurementUnit ? ` ${product.measurementUnit}` : ''}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Availability</th>
                    {comparedProducts.map((product) => (
                      <td className="products-page__comparison-status" key={product.id}>
                        {product.availability || 'Not specified'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Exporter</th>
                    {comparedProducts.map((product) => (
                      <td key={product.id}>{product.exporterName}</td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Exporter country</th>
                    {comparedProducts.map((product) => (
                      <td key={product.id}>{product.exporterCountry}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>
        </>
      ) : (
        <>
          <header className="products-page__header">
            <div>
              <p className="products-page__eyebrow">TurkLink Marketplace</p>
              <h1 className="products-page__title">Products</h1>
              <p className="products-page__summary">Explore products from verified Turkish exporters.</p>
            </div>
            <div className="products-page__header-actions">
              <span className="products-page__count">
                {products.length} {products.length === 1 ? 'product' : 'products'}
              </span>
              {role === 'Exporter' && (
                <Button
                  type="button"
                  variant="primary"
                  onClick={openAddProductForm}
                >
                  Add Product
                </Button>
              )}
              <Button
                type="button"
                variant="primary"
                disabled={selectedProductIds.length < 2}
                onClick={() => setShowComparison(true)}
              >
                Compare ({selectedProductIds.length})
              </Button>
            </div>
          </header>

          {productAddedNotice && (
            <p className="products-page__added-notice" role="status">
              {productAddedNotice}
            </p>
          )}

          {isImporter && isLoadingProducts && (
            <Spinner label="Loading products" />
          )}

          {isImporter && !isLoadingProducts && productsError && (
            <div className="products-page__load-error">
              <Alert variant="error">{productsError}</Alert>
              <Button type="button" variant="primary" onClick={retryLoadProducts}>
                Try again
              </Button>
            </div>
          )}

          {isImporter && !isLoadingProducts && !productsError && products.length === 0 && (
            <p className="products-page__empty" role="status">
              No products are available right now.
            </p>
          )}

          <section className="products-page__grid" aria-label="Available products">
            {products.map((product) => {
              const formattedPrice = new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: product.currency,
              }).format(product.price)
              const isSelectedForComparison = selectedProductIds.includes(product.id)

              return (
                <Card
                  as="article"
                  key={product.id}
                  className="products-page__card"
                  padding="none"
                >
                  <ProductImage className="products-page__image" src={product.image} alt={product.name} />
                  <div className="products-page__body">
                    <p className="products-page__category">{product.category}</p>
                    <h2 className="products-page__name">{product.name}</h2>
                    <p className="products-page__price">
                      {formattedPrice} <small>{product.currency}</small>
                    </p>

                    <dl className="products-page__facts">
                      <div className="products-page__fact">
                        <dt>Available quantity</dt>
                        <dd>
                          {product.availableQuantity.toLocaleString('en-US')}
                          {product.measurementUnit ? ` ${product.measurementUnit}` : ''}
                        </dd>
                      </div>
                      <div className="products-page__fact">
                        <dt>Exporter</dt>
                        <dd>{product.exporterName}</dd>
                      </div>
                      <div className="products-page__fact">
                        <dt>Country</dt>
                        <dd>{product.exporterCountry}</dd>
                      </div>
                      {product.availability && (
                        <div className="products-page__fact">
                          <dt>Availability</dt>
                          <dd>{product.availability}</dd>
                        </div>
                      )}
                    </dl>

                    <label className="products-page__selection">
                      <input
                        type="checkbox"
                        checked={isSelectedForComparison}
                        aria-label={`Select ${product.name} for comparison`}
                        onChange={() => toggleProductComparison(product.id)}
                      />
                      <span>
                        {isSelectedForComparison ? 'Selected for comparison' : 'Add to compare'}
                      </span>
                    </label>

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
        </>
      )}

      {showAddProductForm && (
        <div
          className="products-page__modal-backdrop"
          role="presentation"
          onMouseDown={() => {
            if (!isAddingProduct) {
              setShowAddProductForm(false)
            }
          }}
        >
          <Card
            as="form"
            className="products-page__modal"
            padding="large"
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-product-title"
            onMouseDown={(event) => event.stopPropagation()}
            onSubmit={handleAddProductSubmit}
          >
            <h2 className="products-page__modal-title" id="add-product-title">
              Add Product
            </h2>
            <p className="products-page__modal-description">
              Add a product to your TurkLink catalog.
            </p>

            <div className="products-page__form">
              <div className="products-page__form-grid">
                <Input
                  id="add-product-name"
                  name="name"
                  label="Product Name"
                  required
                />
                <div className="products-page__form-field">
                  <label htmlFor="add-product-category">Category</label>
                  <select
                    id="add-product-category"
                    name="category"
                    defaultValue=""
                    required
                  >
                    <option value="" disabled>Select category</option>
                    <option value="1">Textiles &amp; Fabrics</option>
                    <option value="2">Packaging &amp; Materials</option>
                    <option value="3">Industrial Parts &amp; Components</option>
                  </select>
                </div>
                <div className="products-page__form-field products-page__form-field--wide">
                  <label htmlFor="add-product-description">Description</label>
                  <textarea
                    id="add-product-description"
                    name="description"
                    required
                    rows={3}
                  />
                </div>
                <Input
                  id="add-product-price"
                  name="price"
                  label="Price"
                  type="number"
                  step="any"
                  required
                />
                <Input
                  id="add-product-currency"
                  name="currency"
                  label="Currency"
                  type="text"
                  value="USD"
                  readOnly
                />
                <Input
                  id="add-product-quantity"
                  name="availableQuantity"
                  label="Available Quantity"
                  type="number"
                  step="1"
                  min="1"
                  required
                />
                <Input
                  id="add-product-unit"
                  name="measurementUnit"
                  label="Measurement Unit"
                  placeholder="e.g. pieces or meters"
                  required
                />
                <div className="products-page__form-field">
                  <label htmlFor="add-product-availability">Product Availability</label>
                  <select
                    id="add-product-availability"
                    name="availability"
                    defaultValue=""
                    required
                  >
                    <option value="" disabled>Select availability</option>
                    <option value="Available">Available</option>
                    <option value="Unavailable">Unavailable</option>
                  </select>
                </div>
                <Input
                  className="products-page__form-image"
                  id="add-product-image"
                  name="productImage"
                  label="Product Image"
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  required
                />
              </div>

              {addProductError && (
                <p className="products-page__form-error" role="alert">
                  {addProductError}
                </p>
              )}

              <div className="products-page__form-actions">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isAddingProduct}
                  onClick={() => setShowAddProductForm(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  loading={isAddingProduct}
                >
                  {isAddingProduct ? 'Adding Product...' : 'Add Product'}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </section>
  )
}

export default Products
 main
