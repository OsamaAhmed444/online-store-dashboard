import React from 'react'
import ProductCard from './ProductCard'
import EmptyState from '../common/EmptyState'

export default function ProductGrid({ products = [], onDelete, onClearFilters }) {
  if (!products.length) {
    return (
      <EmptyState
        title="No products found"
        message="No products match your search or filters. Try different keywords or clear filters."
        action={
          onClearFilters ? (
            <button type="button" className="products-filter-button" onClick={onClearFilters}>
              Clear search & filters
            </button>
          ) : null
        }
      />
    )
  }

  return (
    <section className="products-grid">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} onDelete={onDelete} />
      ))}
    </section>
  )
}