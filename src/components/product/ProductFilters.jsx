import React from 'react'
import { Search, SlidersHorizontal } from 'lucide-react'

export default function ProductFilters({
  query,
  onQueryChange,
  category,
  onCategoryChange,
  categories = [],
  stock,
  onStockChange,
  featured,
  onFeaturedChange,
  sort,
  onSortChange,
  showFilters,
  onToggleFilters,
}) {
  return (
    <section className="products-search-panel">
      <div className="products-search-row">
        <label className="products-search-input">
          <Search size={20} />
          <input
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search products..."
            aria-label="Search products"
          />
        </label>

        <button
          className="products-filter-button"
          type="button"
          onClick={onToggleFilters}
        >
          <SlidersHorizontal size={18} /> Filters
        </button>

        <label className="products-sort">
          <span className="sr-only">Sort products</span>
          <select value={sort} onChange={(event) => onSortChange(event.target.value)} aria-label="Sort products">
            <option value="newest">Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="name-asc">Name: A to Z</option>
            <option value="name-desc">Name: Z to A</option>
          </select>
        </label>
      </div>

      {showFilters && (
        <div className="products-filters">
          <label>
            Category
            <select value={category} onChange={(event) => onCategoryChange(event.target.value)}>
              <option value="all">All categories</option>
              {categories.map((item) => (
                <option value={item} key={item}>{item}</option>
              ))}
            </select>
          </label>

          <label>
            Stock
            <select value={stock} onChange={(event) => onStockChange(event.target.value)}>
              <option value="all">All stock</option>
              <option value="in">In stock</option>
              <option value="out">Out of stock</option>
            </select>
          </label>

          <label>
            Featured
            <select value={featured} onChange={(event) => onFeaturedChange(event.target.value)}>
              <option value="all">All products</option>
              <option value="yes">Featured</option>
              <option value="no">Not featured</option>
            </select>
          </label>
        </div>
      )}
    </section>
  )
}