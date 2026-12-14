import { useState } from 'react'
import { createProduct } from '../services/productService.js'
import Button from './ui/Button.jsx'
import Card from './ui/Card.jsx'
import Input from './ui/Input.jsx'

const MAX_PRODUCT_IMAGE_SIZE = 5 * 1024 * 1024
const ALLOWED_PRODUCT_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
])

function ProductUpdate({ onClose, onSuccess }) {
  const [isAddingProduct, setIsAddingProduct] = useState(false)
  const [addProductError, setAddProductError] = useState('')

  async function handleSubmit(event) {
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

      onSuccess(
        typeof responseBody?.message === 'string'
          ? responseBody.message
          : 'Product added successfully.',
      )
      form.reset()
      onClose()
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

  return (
    <div
      className="products-page__modal-backdrop"
      role="presentation"
      onMouseDown={() => {
        if (!isAddingProduct) onClose()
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
        onSubmit={handleSubmit}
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
              onClick={onClose}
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
  )
}

export default ProductUpdate
