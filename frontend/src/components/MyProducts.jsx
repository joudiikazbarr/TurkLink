import { useEffect, useRef, useState } from 'react'
import Button from './ui/Button.jsx'
import Card from './ui/Card.jsx'
import Input from './ui/Input.jsx'
import ProductUpdate from './ProductUpdate.jsx'
import { productsData } from '../data/productsData.js'
import {
  deleteProduct,
  getMyProducts,
  updateProduct,
} from '../services/productService.js'

const MAX_PRODUCT_IMAGE_SIZE = 5 * 1024 * 1024
const ALLOWED_PRODUCT_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
])
const PRODUCT_CATEGORY_NAMES = {
  1: 'Textiles & Fabrics',
  2: 'Packaging & Materials',
  3: 'Industrial Parts & Components',
}

// Products saved in the database have numeric ids; the demo products
// (productsData) use text ids such as 'TR-TEX-001' and exist only on this page.
function isDatabaseProduct(product) {
  return Number.isInteger(product?.id)
}

function getCategoryId(product) {
  const categoryId = Number(product?.category_id ?? product?.categoryId)
  if (PRODUCT_CATEGORY_NAMES[categoryId]) return categoryId

  const match = Object.entries(PRODUCT_CATEGORY_NAMES)
    .find(([, name]) => name === product?.category)
  return match ? Number(match[0]) : ''
}

function MyProducts({ products = productsData }) {
  const [productList, setProductList] = useState(() => (
    Array.isArray(products) ? products : []
  ))
  const [editingProduct, setEditingProduct] = useState(null)
  const [deletingProduct, setDeletingProduct] = useState(null)
  const [showAddProductForm, setShowAddProductForm] = useState(false)
  const [editImageFile, setEditImageFile] = useState(null)
  const [editError, setEditError] = useState('')
  const [actionNotice, setActionNotice] = useState('')
  const [isSavingEdit, setIsSavingEdit] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [availabilityFilter, setAvailabilityFilter] = useState('')
  const imageObjectUrls = useRef(new Set())
  const categories = [...new Set(productList.map((product) => product.category).filter(Boolean))]
  const availabilityOptions = [...new Set(
    productList.map((product) => product.availability || 'Not specified')
  )]
  const filteredProducts = productList.filter((product) => {
    const query = searchQuery.trim().toLowerCase()
    const matchesSearch = !query || [product.name, product.description]
      .some((value) => String(value || '').toLowerCase().includes(query))
    const matchesCategory = !categoryFilter || product.category === categoryFilter
    const matchesAvailability = !availabilityFilter
      || (availabilityFilter === 'Not specified'
        ? !product.availability
        : product.availability === availabilityFilter)
    return matchesSearch && matchesCategory && matchesAvailability
  })
  const hasActiveFilters = Boolean(searchQuery || categoryFilter || availabilityFilter)

  useEffect(() => () => {
    imageObjectUrls.current.forEach((url) => URL.revokeObjectURL(url))
  }, [])

  // Load the exporter's real products from the database and show them above
  // the demo products. If loading fails, the demo products stay as they are.
  useEffect(() => {
    let cancelled = false

    getMyProducts()
      .then((data) => {
        if (cancelled || !Array.isArray(data)) return
        const loadedIds = new Set(data.map((product) => product.id))
        setProductList((currentProducts) => [
          ...data,
          ...currentProducts.filter((product) => !loadedIds.has(product.id)),
        ])
      })
      .catch((error) => {
        if (!cancelled) {
          setLoadError(`Your saved products could not be loaded: ${error.message}`)
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  function openEditForm(product) {
    setEditingProduct(product)
    setEditImageFile(null)
    setEditError('')
    setActionNotice('')
  }

  function closeEditForm() {
    if (isSavingEdit) return
    setEditingProduct(null)
    setEditImageFile(null)
    setEditError('')
  }

  function openDeleteConfirmation(product) {
    setDeletingProduct(product)
    setDeleteError('')
    setActionNotice('')
  }

  function closeDeleteConfirmation() {
    if (isDeleting) return
    setDeletingProduct(null)
    setDeleteError('')
  }

  function clearFilters() {
    setSearchQuery('')
    setCategoryFilter('')
    setAvailabilityFilter('')
  }

  function handleProductAdded(message, product, imageFile) {
    if (product && typeof product === 'object' && product.id != null) {
      const responseImage = [product.imageUrl, product.image_url, product.image]
        .find((value) => typeof value === 'string' && value.trim())
      let image = responseImage || null

      if (!image && imageFile instanceof File) {
        image = URL.createObjectURL(imageFile)
        imageObjectUrls.current.add(image)
      }

      const categoryId = product.category_id ?? product.categoryId
      const normalizedProduct = {
        ...product,
        category: typeof product.category === 'string'
          ? product.category
          : PRODUCT_CATEGORY_NAMES[categoryId] || 'Uncategorized',
        availableQuantity: product.availableQuantity ?? product.available_quantity,
        measurementUnit: product.measurementUnit ?? product.measurement_unit,
        availability: product.availability || (
          product.is_available === false ? 'Unavailable' : 'Available'
        ),
        imagePath: product.imagePath ?? product.image_path,
        imageUrl: image,
        image,
      }

      setProductList((currentProducts) => [normalizedProduct, ...currentProducts])
    }
    setActionNotice(message)
  }

  async function confirmDelete() {
    if (!deletingProduct || isDeleting) return

    const deletedName = deletingProduct.name || 'Product'

    if (!isDatabaseProduct(deletingProduct)) {
      // Demo product: it is not in the database, so remove it from this page only.
      setProductList((currentProducts) => currentProducts.filter(
        (product) => product.id !== deletingProduct.id
      ))
      setDeletingProduct(null)
      setActionNotice(
        `"${deletedName}" was removed from this page only. It has not been deleted from the database.`
      )
      return
    }

    const productId = deletingProduct.id
    setIsDeleting(true)
    setDeleteError('')

    let response
    try {
      response = await deleteProduct(productId)
    } catch (error) {
      // Failed: keep the product card exactly as it is.
      setDeleteError(error.message)
      setIsDeleting(false)
      return
    }

    // The backend answers 200 both when it deleted the product and when it
    // kept it as Unavailable because it is linked to price requests (RFQs).
    // Reload the exporter's products to see which of the two happened.
    let savedProduct = null
    let productStillExists = null
    try {
      const myProducts = await getMyProducts()
      savedProduct = Array.isArray(myProducts)
        ? myProducts.find((product) => product.id === productId) || null
        : null
      productStillExists = Boolean(savedProduct)
    } catch {
      productStillExists = null
    }

    if (productStillExists) {
      setProductList((currentProducts) => currentProducts.map((product) => (
        product.id === productId ? savedProduct : product
      )))
    } else if (productStillExists === false) {
      setProductList((currentProducts) => currentProducts.filter(
        (product) => product.id !== productId
      ))
    }

    setIsDeleting(false)
    setDeletingProduct(null)
    setActionNotice(
      productStillExists === null
        ? `${response?.message || 'The product was changed.'} Refresh the page to see its current state.`
        : response?.message || 'Product deleted successfully.'
    )
  }

  async function handleEditSubmit(event) {
    event.preventDefault()
    if (isSavingEdit) return
    const formData = new FormData(event.currentTarget)
    const requiredFields = [
      ['name', 'Product name'],
      ['description', 'Description'],
      ['category', 'Category'],
      ['price', 'Price'],
      ['availableQuantity', 'Available quantity'],
      ['measurementUnit', 'Measurement unit'],
      ['availability', 'Availability'],
    ]
    const missingField = requiredFields.find(([field]) => (
      !String(formData.get(field) || '').trim()
    ))

    if (missingField) {
      setEditError(`${missingField[1]} is required.`)
      return
    }

    const price = Number(formData.get('price'))
    if (!Number.isFinite(price) || price <= 0) {
      setEditError('Price must be a valid number greater than 0.')
      return
    }

    const availableQuantity = Number(formData.get('availableQuantity'))
    if (!Number.isInteger(availableQuantity) || availableQuantity <= 0) {
      setEditError('Available quantity must be a positive integer.')
      return
    }

    const availability = String(formData.get('availability'))
    if (!['Available', 'Unavailable'].includes(availability)) {
      setEditError('Select a valid availability status.')
      return
    }

    const categoryId = Number(formData.get('category'))
    if (!PRODUCT_CATEGORY_NAMES[categoryId]) {
      setEditError('Select a valid product category.')
      return
    }

    if (editImageFile && !ALLOWED_PRODUCT_IMAGE_TYPES.has(editImageFile.type)) {
      setEditError('Product image must be a JPG, PNG, or WebP file.')
      return
    }

    if (editImageFile && editImageFile.size > MAX_PRODUCT_IMAGE_SIZE) {
      setEditError('Product image must be 5 MB or smaller.')
      return
    }

    const changes = {
      name: String(formData.get('name')).trim(),
      description: String(formData.get('description')).trim(),
      categoryId,
      price,
      availableQuantity,
      measurementUnit: String(formData.get('measurementUnit')).trim(),
      availability,
    }

    if (isDatabaseProduct(editingProduct)) {
      const productId = editingProduct.id
      setIsSavingEdit(true)
      setEditError('')

      let response
      try {
        response = await updateProduct(productId, {
          ...changes,
          image: editImageFile,
        })
      } catch (error) {
        // Failed: keep the form open and the product card unchanged.
        setEditError(error.message)
        setIsSavingEdit(false)
        return
      }

      const savedProduct = response?.product
      setProductList((currentProducts) => currentProducts.map((product) => (
        product.id === productId && savedProduct ? savedProduct : product
      )))
      setActionNotice(response?.message || 'Product updated successfully.')
      setIsSavingEdit(false)
      setEditingProduct(null)
      setEditImageFile(null)
      setEditError('')
      return
    }

    // Demo product: it is not in the database, so change it on this page only.
    const image = editImageFile
      ? URL.createObjectURL(editImageFile)
      : editingProduct.image
    if (editImageFile) imageObjectUrls.current.add(image)

    const updatedProduct = {
      ...editingProduct,
      name: changes.name,
      description: changes.description,
      category: PRODUCT_CATEGORY_NAMES[categoryId],
      price,
      availableQuantity,
      measurementUnit: changes.measurementUnit,
      availability,
      image,
    }

    setProductList((currentProducts) => currentProducts.map((product) => (
      product.id === editingProduct.id ? updatedProduct : product
    )))
    setActionNotice('Changes are shown on this page only and have not been saved to the database.')
    closeEditForm()
  }

  return (
    <section className="my-products-page" aria-labelledby="my-products-title">
      <style>{`
        .my-products-page {
          min-height: 100%;
          max-width: 1440px;
          margin: 0 auto;
          padding: clamp(22px, 3vw, 36px);
          background: #f6f7fb;
          color: #182230;
          font-family: Arial, sans-serif;
        }
        .my-products-page__header {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 20px;
          max-width: 980px;
          margin: 0 auto 28px;
          padding-bottom: 24px;
          border-bottom: 1px solid #e8ebf0;
        }
        .my-products-page__header-copy { min-width: 0; }
        .my-products-page__eyebrow {
          margin: 0 0 10px;
          color: #c6283d;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .12em;
          text-transform: uppercase;
        }
        .my-products-page__title {
          margin: 0;
          color: #172433;
          font-size: clamp(28px, 3vw, 34px);
          line-height: 1.15;
          letter-spacing: -.035em;
        }
        .my-products-page__summary {
          max-width: 600px;
          margin: 11px 0 0;
          color: #667085;
          font-size: 14px;
          line-height: 1.6;
        }
        .my-products-page__list {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
          gap: 20px;
          max-width: 980px;
          margin: 0 auto;
        }
        .my-products-page__filters {
          display: grid;
          grid-template-columns: minmax(220px, 2fr) repeat(2, minmax(150px, 1fr)) auto;
          align-items: end;
          gap: 14px;
          max-width: 980px;
          margin: 0 auto 12px;
          padding: 16px;
          border: 1px solid #e5e9f0;
          border-radius: 12px;
          background: #fff;
        }
        .my-products-page__filter-field {
          display: grid;
          min-width: 0;
          gap: 7px;
        }
        .my-products-page__filter-field label {
          color: #475467;
          font-size: 12px;
          font-weight: 700;
        }
        .my-products-page__filter-field input,
        .my-products-page__filter-field select {
          width: 100%;
          min-height: 40px;
          padding: 9px 11px;
          border: 1px solid #d4d8df;
          border-radius: 8px;
          background: #fff;
          color: #182230;
          font: inherit;
          font-size: 13px;
        }
        .my-products-page__filter-meta {
          max-width: 980px;
          margin: 0 auto 16px;
          color: #667085;
          font-size: 12px;
        }
        .my-products-page__card {
          display: flex;
          min-width: 0;
          flex-direction: column;
          overflow: hidden;
          padding: 0;
          border-color: #e5e9f0;
          border-radius: 16px;
          box-shadow: 0 3px 12px rgba(16, 24, 40, .045);
        }
        .my-products-page__image,
        .my-products-page__image-placeholder {
          display: block;
          width: 100%;
          aspect-ratio: 16 / 9;
          background: #f0f2f6;
          object-fit: cover;
        }
        .my-products-page__image-placeholder {
          display: grid;
          place-items: center;
          color: #98a2b3;
          font-size: 13px;
        }
        .my-products-page__card-body {
          display: flex;
          flex: 1;
          flex-direction: column;
          padding: 19px;
        }
        .my-products-page__category {
          align-self: flex-start;
          margin: 0 0 10px;
          padding: 6px 9px;
          border: 1px solid #f4d1d7;
          border-radius: 999px;
          background: #fff5f6;
          color: #a51d35;
          font-size: 11px;
          font-weight: 700;
        }
        .my-products-page__name {
          margin: 0;
          color: #172433;
          font-size: 17px;
          line-height: 1.4;
          overflow-wrap: anywhere;
        }
        .my-products-page__price {
          margin: 12px 0 16px;
          color: #172433;
          font-size: 21px;
          font-weight: 700;
          letter-spacing: -.02em;
        }
        .my-products-page__details {
          display: grid;
          gap: 11px;
          margin: 0;
          padding: 14px 0;
          border-top: 1px solid #edf0f4;
          border-bottom: 1px solid #edf0f4;
        }
        .my-products-page__detail {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 12px;
          font-size: 12px;
        }
        .my-products-page__detail dt {
          flex: 0 0 auto;
          color: #7a8494;
        }
        .my-products-page__detail dd {
          min-width: 0;
          margin: 0;
          color: #344054;
          font-weight: 600;
          text-align: right;
          overflow-wrap: anywhere;
        }
        .my-products-page__status {
          display: inline-flex;
          align-items: center;
          padding: 4px 8px;
          border-radius: 999px;
          background: #f2f4f7;
          color: #475467;
          font-size: 11px;
          font-weight: 700;
        }
        .my-products-page__status--available {
          background: #ecfdf3;
          color: #067647;
        }
        .my-products-page__status--unavailable {
          background: #fff1f3;
          color: #a51d35;
        }
        .my-products-page__actions {
          display: flex;
          gap: 10px;
          margin-top: auto;
          padding-top: 16px;
        }
        .my-products-page__actions .ui-button {
          flex: 1;
          min-width: 0;
        }
        .my-products-page__empty {
          max-width: 980px;
          margin: 0 auto;
          padding: 42px 24px;
          border: 1px dashed #d7dce5;
          border-radius: 14px;
          background: #fff;
          color: #667085;
          text-align: center;
        }
        .my-products-page__empty h2 {
          margin: 0;
          color: #172433;
          font-size: 18px;
        }
        .my-products-page__empty p {
          margin: 9px 0 0;
          font-size: 13px;
          line-height: 1.6;
        }
        .my-products-page__notice {
          max-width: 980px;
          margin: 0 auto 18px;
          padding: 12px 14px;
          border: 1px solid #a6f4c5;
          border-radius: 9px;
          background: #ecfdf3;
          color: #067647;
          font-size: 13px;
          line-height: 1.5;
        }
        .my-products-page__modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          background: rgba(16, 24, 32, .52);
        }
        .my-products-page__modal {
          width: min(680px, 100%);
          max-height: calc(100vh - 40px);
          overflow-y: auto;
          border-radius: 14px;
          background: #fff;
        }
        .my-products-page__confirm {
          width: min(480px, 100%);
        }
        .my-products-page__modal-title {
          margin: 0;
          color: #172433;
          font-size: 22px;
        }
        .my-products-page__modal-description {
          margin: 8px 0 20px;
          color: #667085;
          font-size: 13px;
          line-height: 1.5;
        }
        .my-products-page__confirm-message {
          margin: 0;
          color: #475467;
          font-size: 14px;
          line-height: 1.6;
          overflow-wrap: anywhere;
        }
        .my-products-page__confirm-name {
          color: #172433;
          font-weight: 700;
        }
        .my-products-page__confirm-local-note {
          margin: 14px 0 0;
          padding: 11px 12px;
          border: 1px solid #fedf89;
          border-radius: 8px;
          background: #fffaeb;
          color: #7a4b00;
          font-size: 12px;
          line-height: 1.5;
        }
        .my-products-page__form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
        }
        .my-products-page__form-field {
          display: grid;
          min-width: 0;
          gap: 8px;
        }
        .my-products-page__form-field--wide {
          grid-column: 1 / -1;
        }
        .my-products-page__form-field label {
          color: #344054;
          font-size: 13px;
          font-weight: 700;
        }
        .my-products-page__form-field textarea,
        .my-products-page__form-field select {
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
        .my-products-page__form-field textarea {
          min-height: 96px;
          resize: vertical;
        }
        .my-products-page__form-field textarea:focus,
        .my-products-page__form-field select:focus {
          border-color: #c6283d;
          outline: 2px solid rgba(198, 40, 61, .12);
        }
        .my-products-page__current-image {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
          margin-bottom: 10px;
          color: #667085;
          font-size: 12px;
        }
        .my-products-page__current-image img {
          width: 64px;
          height: 48px;
          border-radius: 7px;
          background: #f0f2f6;
          object-fit: cover;
        }
        .my-products-page__form-error {
          margin: 16px 0 0;
          color: #b42318;
          font-size: 13px;
        }
        .my-products-page__form-actions {
          display: flex;
          flex-wrap: wrap;
          justify-content: flex-end;
          gap: 10px;
          margin-top: 22px;
        }
        @media (max-width: 600px) {
          .my-products-page { padding: 22px 16px; }
          .my-products-page__header {
            align-items: flex-start;
            flex-direction: column;
            margin-bottom: 22px;
            padding-bottom: 20px;
          }
          .my-products-page__header > .ui-button { width: 100%; }
          .my-products-page__filters { grid-template-columns: 1fr 1fr; gap: 12px; }
          .my-products-page__filter-field:first-child { grid-column: 1 / -1; }
          .my-products-page__filters > .ui-button { grid-column: 1 / -1; }
          .my-products-page__list { grid-template-columns: 1fr; gap: 15px; }
          .my-products-page__card-body { padding: 17px; }
          .my-products-page__empty { padding: 34px 18px; }
          .my-products-page__modal-backdrop { padding: 12px; }
          .my-products-page__modal { max-height: calc(100vh - 24px); }
          .my-products-page__modal.ui-card--padding-large { padding: 20px; }
        }
        @media (max-width: 430px) {
          .my-products-page { padding: 20px 13px; }
          .my-products-page__filters { grid-template-columns: 1fr; }
          .my-products-page__filter-field:first-child,
          .my-products-page__filters > .ui-button { grid-column: auto; }
          .my-products-page__actions { gap: 8px; }
          .my-products-page__form-grid { grid-template-columns: 1fr; }
          .my-products-page__form-field--wide { grid-column: auto; }
          .my-products-page__form-actions { flex-direction: column-reverse; }
          .my-products-page__form-actions .ui-button { width: 100%; }
        }
      `}</style>

      <header className="my-products-page__header">
        <div className="my-products-page__header-copy">
          <p className="my-products-page__eyebrow">Exporter workspace</p>
          <h1 className="my-products-page__title" id="my-products-title">My Products</h1>
          <p className="my-products-page__summary">
            Review and manage the products listed by your company.
          </p>
        </div>
        <Button type="button" variant="primary" onClick={() => setShowAddProductForm(true)}>
          Add Product
        </Button>
      </header>

      <section className="my-products-page__filters" aria-label="Search and filter your products">
        <div className="my-products-page__filter-field">
          <label htmlFor="my-products-search">Search products</label>
          <input
            id="my-products-search"
            type="search"
            placeholder="Search by name or description"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </div>
        <div className="my-products-page__filter-field">
          <label htmlFor="my-products-category">Category</label>
          <select
            id="my-products-category"
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((category) => <option value={category} key={category}>{category}</option>)}
          </select>
        </div>
        <div className="my-products-page__filter-field">
          <label htmlFor="my-products-availability">Availability</label>
          <select
            id="my-products-availability"
            value={availabilityFilter}
            onChange={(event) => setAvailabilityFilter(event.target.value)}
          >
            <option value="">All statuses</option>
            {availabilityOptions.map((availability) => (
              <option value={availability} key={availability}>{availability}</option>
            ))}
          </select>
        </div>
        <Button type="button" variant="outline" disabled={!hasActiveFilters} onClick={clearFilters}>
          Clear filters
        </Button>
      </section>
      <p className="my-products-page__filter-meta" aria-live="polite">
        Showing <strong>{filteredProducts.length}</strong> of <strong>{productList.length}</strong> products
      </p>

      {loadError && (
        <p className="my-products-page__form-error" role="alert">
          {loadError}
        </p>
      )}

      {actionNotice && (
        <p className="my-products-page__notice" role="status">
          {actionNotice}
        </p>
      )}

      {filteredProducts.length > 0 ? (
        <div className="my-products-page__list" aria-label="Your products">
          {filteredProducts.map((product) => {
            const price = product.price == null
              ? '—'
              : `${product.price} ${product.currency || ''}`.trim()
            const quantity = product.availableQuantity == null
              ? '—'
              : `${product.availableQuantity} ${product.measurementUnit || ''}`.trim()
            const availability = product.availability || 'Not specified'
            const statusClass = availability === 'Available'
              ? 'my-products-page__status--available'
              : availability === 'Unavailable'
                ? 'my-products-page__status--unavailable'
                : ''

            return (
              <Card
                as="article"
                className="my-products-page__card"
                padding="none"
                key={product.id}
              >
                {product.image ? (
                  <img
                    className="my-products-page__image"
                    src={product.image}
                    alt={product.name ? `${product.name} product` : 'Product'}
                  />
                ) : (
                  <div className="my-products-page__image-placeholder" aria-label="No product image">
                    No image available
                  </div>
                )}
                <div className="my-products-page__card-body">
                  <p className="my-products-page__category">{product.category || 'Uncategorized'}</p>
                  <h2 className="my-products-page__name">{product.name || 'Unnamed product'}</h2>
                  <p className="my-products-page__price">{price}</p>

                  <dl className="my-products-page__details">
                    <div className="my-products-page__detail">
                      <dt>Available quantity</dt>
                      <dd>{quantity}</dd>
                    </div>
                    <div className="my-products-page__detail">
                      <dt>Availability</dt>
                      <dd>
                        <span className={`my-products-page__status ${statusClass}`.trim()}>
                          {availability}
                        </span>
                      </dd>
                    </div>
                  </dl>

                  <div className="my-products-page__actions">
                    <Button
                      type="button"
                      variant="outline"
                      aria-label={`Edit ${product.name || 'product'}`}
                      onClick={() => openEditForm(product)}
                    >
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      aria-label={`Delete ${product.name || 'product'}`}
                      onClick={() => openDeleteConfirmation(product)}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      ) : (
        <Card as="div" className="my-products-page__empty" padding="large">
          <h2>{productList.length === 0 ? 'No products yet' : 'No products found'}</h2>
          <p>
            {productList.length === 0
              ? 'Your listed products will appear here once they are available.'
              : 'Try adjusting your search or filters to find matching products.'}
          </p>
          {hasActiveFilters && (
            <Button type="button" variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
        </Card>
      )}

      {showAddProductForm && (
        <ProductUpdate
          onClose={() => setShowAddProductForm(false)}
          onSuccess={handleProductAdded}
        />
      )}

      {editingProduct && (
        <div
          className="my-products-page__modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeEditForm()
          }}
        >
          <Card
            as="form"
            className="my-products-page__modal"
            padding="large"
            role="dialog"
            aria-modal="true"
            aria-labelledby="my-products-edit-title"
            onMouseDown={(event) => event.stopPropagation()}
            onSubmit={handleEditSubmit}
          >
            <h2 className="my-products-page__modal-title" id="my-products-edit-title">
              Edit product
            </h2>
            <p className="my-products-page__modal-description">
              {isDatabaseProduct(editingProduct)
                ? 'Update the product details. Changes are saved to the database.'
                : 'This is a sample product. Changes are shown on this page only.'}
            </p>

            <div className="my-products-page__form-grid">
              <Input
                id="my-products-edit-name"
                name="name"
                label="Product name"
                defaultValue={editingProduct.name || ''}
                required
              />
              <div className="my-products-page__form-field">
                <label htmlFor="my-products-edit-category">Category</label>
                <select
                  id="my-products-edit-category"
                  name="category"
                  defaultValue={String(getCategoryId(editingProduct))}
                  required
                >
                  <option value="" disabled>Select category</option>
                  {Object.entries(PRODUCT_CATEGORY_NAMES).map(([id, name]) => (
                    <option key={id} value={id}>{name}</option>
                  ))}
                </select>
              </div>
              <div className="my-products-page__form-field my-products-page__form-field--wide">
                <label htmlFor="my-products-edit-description">Description</label>
                <textarea
                  id="my-products-edit-description"
                  name="description"
                  defaultValue={editingProduct.description || ''}
                  required
                  rows={3}
                />
              </div>
              <Input
                id="my-products-edit-price"
                name="price"
                label="Price"
                type="number"
                min="0.01"
                step="any"
                defaultValue={editingProduct.price ?? ''}
                required
              />
              <Input
                id="my-products-edit-quantity"
                name="availableQuantity"
                label="Available quantity"
                type="number"
                min="1"
                step="1"
                defaultValue={editingProduct.availableQuantity ?? ''}
                required
              />
              <Input
                id="my-products-edit-unit"
                name="measurementUnit"
                label="Measurement unit"
                defaultValue={editingProduct.measurementUnit || ''}
                required
              />
              <div className="my-products-page__form-field">
                <label htmlFor="my-products-edit-availability">Availability</label>
                <select
                  id="my-products-edit-availability"
                  name="availability"
                  defaultValue={editingProduct.availability || ''}
                  required
                >
                  <option value="" disabled>Select availability</option>
                  <option value="Available">Available</option>
                  <option value="Unavailable">Unavailable</option>
                </select>
              </div>
              <div className="my-products-page__form-field my-products-page__form-field--wide">
                <label htmlFor="my-products-edit-image">Product image (optional)</label>
                {editingProduct.image && (
                  <div className="my-products-page__current-image">
                    <img src={editingProduct.image} alt="" />
                    <span>Current image</span>
                  </div>
                )}
                <Input
                  id="my-products-edit-image"
                  name="image"
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={(event) => setEditImageFile(event.target.files?.[0] || null)}
                />
              </div>
            </div>

            {editError && (
              <p className="my-products-page__form-error" role="alert">
                {editError}
              </p>
            )}

            <div className="my-products-page__form-actions">
              <Button
                type="button"
                variant="outline"
                onClick={closeEditForm}
                disabled={isSavingEdit}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={isSavingEdit}>
                {isSavingEdit ? 'Saving…' : 'Save Changes'}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {deletingProduct && (
        <div
          className="my-products-page__modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDeleteConfirmation()
          }}
        >
          <Card
            as="section"
            className="my-products-page__modal my-products-page__confirm"
            padding="large"
            role="dialog"
            aria-modal="true"
            aria-labelledby="my-products-delete-title"
            aria-describedby="my-products-delete-description"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <h2 className="my-products-page__modal-title" id="my-products-delete-title">
              Confirm product deletion
            </h2>
            <p className="my-products-page__confirm-message" id="my-products-delete-description">
              Are you sure you want to remove{' '}
              <span className="my-products-page__confirm-name">
                {deletingProduct.name || 'this product'}
              </span>
              ?
            </p>
            <p className="my-products-page__confirm-local-note">
              {isDatabaseProduct(deletingProduct)
                ? 'This deletes the product from the database. A product with price requests is marked as Unavailable instead.'
                : 'This is a sample product. It is removed from this page only.'}
            </p>
            {deleteError && (
              <p className="my-products-page__form-error" role="alert">
                {deleteError}
              </p>
            )}
            <div className="my-products-page__form-actions">
              <Button
                type="button"
                variant="outline"
                onClick={closeDeleteConfirmation}
                disabled={isDeleting}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                onClick={confirmDelete}
                loading={isDeleting}
              >
                {isDeleting ? 'Deleting…' : 'Confirm Delete'}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </section>
  )
}

export default MyProducts
