import React, { useEffect, useMemo, useState } from 'react'
import { Boxes, Package, Plus, Star, TrendingUp } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { deleteProduct, getProducts } from '../api/products'
import ConfirmDialog from '../components/common/ConfirmDialog'
import Pagination from '../components/common/Pagination'
import { LoadingScreen } from '../components/common/Spinner'
import ProductFilters from '../components/product/ProductFilters'
import ProductGrid from '../components/product/ProductGrid'
import useDebounce from '../hooks/useDebounce'
import { filterTeamProducts } from '../components/dashboard/dashboardData'

const PAGE_SIZE = 8

const firstDefined = (...values) =>
  values.find((value) => value !== undefined && value !== null && value !== '')

const getProductsFromResponse = (response) =>
  Array.isArray(response?.data?.products)
    ? response.data.products
    : Array.isArray(response?.data)
      ? response.data
      : []

const normalizeProduct = (product) => ({
  ...product,
  id: firstDefined(product?._id, product?.id),
  name: firstDefined(product?.name, product?.title, 'Unnamed product'),
  description: firstDefined(product?.shortDescription, product?.description, ''),
  price: Number(firstDefined(product?.price, 0)),
  stock: Number(firstDefined(product?.stock, product?.quantity, 0)),
  category: firstDefined(product?.category, 'Uncategorized'),
  subcategory: firstDefined(product?.subcategory, ''),
  tags: Array.isArray(product?.tags) ? product.tags : [],
  featured: Boolean(firstDefined(product?.featured, false)),
  images: Array.isArray(product?.images) ? product.images : [],
  createdAt: firstDefined(product?.createdAt, product?.created_at, null),
})

export default function ProductsListPage() {
  const navigate = useNavigate()
  const [products, setProducts] = useState([])
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [stock, setStock] = useState('all')
  const [featured, setFeatured] = useState('all')
  const [sort, setSort] = useState('newest')
  const [showFilters, setShowFilters] = useState(false)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const debouncedQuery = useDebounce(query, 500)

  const fetchProducts = async () => {
    setLoading(true)
    setError('')
    try {
      // Wire to productsApi - send search param, fallback to client filtering
      const params = debouncedQuery ? { search: debouncedQuery } : {}
      const response = await getProducts(params)
      setProducts(filterTeamProducts(getProductsFromResponse(response)).map(normalizeProduct))
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load products.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchProducts() }, [])
  useEffect(() => {
    const refresh = () => fetchProducts()
    window.addEventListener('products-refresh', refresh)
    return () => window.removeEventListener('products-refresh', refresh)
  }, [])

  // Reset to first page on any filter/sort/search change
  useEffect(() => { setPage(1) }, [debouncedQuery, category, stock, featured, sort])

  const categories = useMemo(
    () => [...new Set(products.map((product) => product.category))].sort(),
    [products]
  )

  const filteredProducts = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase()
    const filtered = products.filter((product) => {
      const searchable = `${product.name} ${product.category} ${product.subcategory} ${product.sku || ''}`.toLowerCase()
      if (q && !searchable.includes(q)) return false
      if (category !== 'all' && product.category !== category) return false
      if (stock === 'in' && product.stock <= 0) return false
      if (stock === 'out' && product.stock > 0) return false
      if (featured === 'yes' && !product.featured) return false
      if (featured === 'no' && product.featured) return false
      return true
    })

    const sorted = [...filtered]
    switch (sort) {
      case 'price-asc':
        sorted.sort((a, b) => a.price - b.price)
        break
      case 'price-desc':
        sorted.sort((a, b) => b.price - a.price)
        break
      case 'name-asc':
        sorted.sort((a, b) => a.name.localeCompare(b.name))
        break
      case 'name-desc':
        sorted.sort((a, b) => b.name.localeCompare(a.name))
        break
      case 'newest':
      default:
        sorted.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
        break
    }
    return sorted
  }, [products, debouncedQuery, category, stock, featured, sort])

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE))
  const visibleProducts = filteredProducts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const clearFilters = () => {
    setQuery('')
    setCategory('all')
    setStock('all')
    setFeatured('all')
    setSort('newest')
  }

  const removeProduct = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteProduct(deleteTarget.id)
      setProducts((current) => current.filter((product) => product.id !== deleteTarget.id))
      setDeleteTarget(null)
      toast.success('Product deleted successfully.')
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || 'Unable to delete this product.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="products-page">
      <section className="products-header">
        <div className="products-header-copy">
          <div className="products-header-icon"><Package size={25} /></div>
          <div>
            <p className="eyebrow">PRODUCT DASHBOARD</p>
            <h1>Products</h1>
            <p>Manage your store products, track inventory and boost your sales.</p>
          </div>
        </div>
        <button className="add-product-button" type="button" onClick={() => navigate('/dashboard/products/add')}>
          <Plus size={20} /> Add Product
        </button>
      </section>

      {loading ? (
        <LoadingScreen text="Loading products..." />
      ) : error ? (
        <div className="products-state products-error">
          <p>{error}</p>
          <button type="button" onClick={fetchProducts}>Try Again</button>
        </div>
      ) : (
        <>
          <section className="product-stats-grid">
            <article><span><Boxes size={21} /></span><div><strong>{products.length}</strong><small>Total</small></div></article>
            <article><span><Star size={21} /></span><div><strong>{products.filter((p) => p.featured).length}</strong><small>Featured</small></div></article>
            <article><span><TrendingUp size={21} /></span><div><strong>{products.filter((p) => p.stock > 0).length}</strong><small>In Stock</small></div></article>
            <article><span><Boxes size={21} /></span><div><strong>{products.filter((p) => p.stock <= 0).length}</strong><small>Out of Stock</small></div></article>
          </section>

          <ProductFilters
            query={query}
            onQueryChange={setQuery}
            category={category}
            onCategoryChange={setCategory}
            categories={categories}
            stock={stock}
            onStockChange={setStock}
            featured={featured}
            onFeaturedChange={setFeatured}
            sort={sort}
            onSortChange={setSort}
            showFilters={showFilters}
            onToggleFilters={() => setShowFilters((v) => !v)}
          />

          <ProductGrid
            products={visibleProducts}
            onDelete={setDeleteTarget}
            onClearFilters={clearFilters}
          />

          {filteredProducts.length > 0 && (
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={(next) => {
                if (next >= 1 && next <= totalPages) setPage(next)
              }}
            />
          )}
        </>
      )}

      {deleteTarget && (
        <ConfirmDialog
          isOpen
          title="Delete product"
          message={`Are you sure you want to delete ${deleteTarget.name}?`}
          confirmText="Delete"
          loading={deleting}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={removeProduct}
        />
      )}
    </div>
  )
}