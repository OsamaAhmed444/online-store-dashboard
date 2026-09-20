import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, ChevronLeft, ChevronRight, Edit3, Eye, Package, SlidersHorizontal, Star, Trash2, X } from 'lucide-react'

const firstDefined = (...values) =>
  values.find((value) => value !== undefined && value !== null && value !== '')

const imageUrl = (image) =>
  typeof image === 'string' ? image : firstDefined(image?.url, image?.secure_url)

const formatCurrency = (value) =>
  `$${Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export default function ProductCard({
  product,
  onDelete,
  onQuickEdit = (item) => window.dispatchEvent(new CustomEvent('quick-edit-product', { detail: item })),
}) {
  const navigate = useNavigate()
  const [imageFailed, setImageFailed] = useState(false)
  const [imageIndex, setImageIndex] = useState(0)

  const images = (product.images || []).map(imageUrl).filter(Boolean)
  const source = images[imageIndex]
  const moveImage = (direction) =>
    setImageIndex((current) => (current + direction + images.length) % images.length)

  return (
    <article className="product-card">
      <div className="product-card-image">
        {source && !imageFailed ? (
          <img
            className="product-image"
            key={source}
            src={source}
            alt={`${product.name} image ${imageIndex + 1}`}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="product-image-placeholder"><Package size={36} /></div>
        )}

        {images.length > 1 && (
          <>
            <button type="button" className="product-carousel-arrow left" onClick={() => moveImage(-1)} aria-label="Previous product image">
              <ChevronLeft size={18} />
            </button>
            <button type="button" className="product-carousel-arrow right" onClick={() => moveImage(1)} aria-label="Next product image">
              <ChevronRight size={18} />
            </button>
            <div className="product-carousel-dots">
              {images.map((image, index) => (
                <button
                  type="button"
                  key={image}
                  className={index === imageIndex ? 'active' : ''}
                  onClick={() => setImageIndex(index)}
                  aria-label={`Show image ${index + 1}`}
                />
              ))}
            </div>
          </>
        )}

        {product.featured && <span className="product-featured"><Star size={13} /> Featured</span>}
        <span className={`product-stock ${product.stock > 0 ? 'in-stock' : 'out-stock'}`}>
          {product.stock > 0 ? `${product.stock} in Stock` : 'Out of Stock'}
        </span>
      </div>

      <div className="product-card-body">
        <h3>{product.name}</h3>
        <p className="product-category">
          {product.category}{product.subcategory ? ` · ${product.subcategory}` : ''}
        </p>
        <p className="product-description">{product.description || 'No description provided.'}</p>
        <strong className="product-price">{formatCurrency(product.price)}</strong>

        <div className="product-card-footer">
          <span className={`product-status ${product.stock > 0 ? 'in-stock' : 'out-stock'}`}>
            {product.stock > 0 ? <Check size={14} /> : <X size={14} />}
            {product.stock > 0 ? 'In Stock' : 'Out of Stock'}
          </span>
          <div className="product-actions">
            <div className="product-primary-actions">
              <button type="button" className="product-view-action" title="View product" aria-label="View product" onClick={() => navigate(`/dashboard/products/${product.id}/view`)}>
                <Eye size={16} />
              </button>
              <button type="button" className="product-edit-action" title="Edit product" aria-label="Edit product" onClick={() => navigate(`/dashboard/products/${product.id}/edit`)}>
                <Edit3 size={16} />
              </button>
              <button type="button" className="product-quick-edit-action" title="Quick edit product" aria-label="Quick edit product" onClick={() => onQuickEdit(product)}>
                <SlidersHorizontal size={16} />
              </button>
            </div>
            <button type="button" className="product-delete-action" title="Delete product" aria-label="Delete product" onClick={() => onDelete(product)}>
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}