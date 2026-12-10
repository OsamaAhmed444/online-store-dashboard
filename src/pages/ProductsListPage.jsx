import React, { useEffect, useMemo, useState } from 'react'
import { Boxes, Check, ChevronLeft, ChevronRight, Edit3, Eye, Package, Plus, Search, SlidersHorizontal, Star, Trash2, TrendingUp, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { deleteProduct, getProducts } from '../api/products'
import ConfirmDialog from '../components/common/ConfirmDialog'

const PAGE_SIZE = 8
const firstDefined = (...values) => values.find((value) => value !== undefined && value !== null && value !== '')
const getProductsFromResponse = (response) => Array.isArray(response?.data?.products) ? response.data.products : Array.isArray(response?.data?.data?.products) ? response.data.data.products : Array.isArray(response?.data?.data) ? response.data.data : Array.isArray(response?.data) ? response.data : []
const normalizeProduct = (product) => ({ ...product, id: firstDefined(product?._id, product?.id), name: firstDefined(product?.name, product?.title, 'Unnamed product'), description: firstDefined(product?.shortDescription, product?.description, ''), price: Number(firstDefined(product?.price, 0)), stock: Number(firstDefined(product?.stock, product?.quantity, 0)), category: firstDefined(product?.category, 'Uncategorized'), subcategory: firstDefined(product?.subcategory, ''), tags: Array.isArray(product?.tags) ? product.tags : [], featured: Boolean(firstDefined(product?.featured, false)), images: Array.isArray(product?.images) ? product.images : [] })
const imageUrl = (image) => typeof image === 'string' ? image : firstDefined(image?.url, image?.secure_url)
const formatCurrency = (value) => `$${Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function ProductCard({ product, onDelete, onQuickEdit = (item) => window.dispatchEvent(new CustomEvent('quick-edit-product', { detail: item })) }) {
  const navigate = useNavigate()
  const [imageFailed, setImageFailed] = useState(false)
  const [imageIndex, setImageIndex] = useState(0)
  const images = product.images.map(imageUrl).filter(Boolean)
  const source = images[imageIndex]
  const moveImage = (direction) => setImageIndex((current) => (current + direction + images.length) % images.length)
  return <article className="product-card"><div className="product-card-image">{source && !imageFailed ? <img className="product-image" key={source} src={source} alt={`${product.name} image ${imageIndex + 1}`} onError={() => setImageFailed(true)} /> : <div className="product-image-placeholder"><Package size={36} /></div>}{images.length > 1 && <><button type="button" className="product-carousel-arrow left" onClick={() => moveImage(-1)} aria-label="Previous product image"><ChevronLeft size={18} /></button><button type="button" className="product-carousel-arrow right" onClick={() => moveImage(1)} aria-label="Next product image"><ChevronRight size={18} /></button><div className="product-carousel-dots">{images.map((image, index) => <button type="button" className={index === imageIndex ? 'active' : ''} key={image} onClick={() => setImageIndex(index)} aria-label={`Show image ${index + 1}`} />)}</div></>}{product.featured && <span className="product-featured"><Star size={13} /> Featured</span>}<span className={`product-stock ${product.stock > 0 ? 'in-stock' : 'out-stock'}`}>{product.stock > 0 ? `${product.stock} in Stock` : 'Out of Stock'}</span></div><div className="product-card-body"><h3>{product.name}</h3><p className="product-category">{product.category}{product.subcategory ? ` · ${product.subcategory}` : ''}</p><p className="product-description">{product.description || 'No description provided.'}</p><strong className="product-price">{formatCurrency(product.price)}</strong><div className="product-card-footer"><span className={`product-status ${product.stock > 0 ? 'in-stock' : 'out-stock'}`}>{product.stock > 0 ? <Check size={14} /> : <X size={14} />}{product.stock > 0 ? 'In Stock' : 'Out of Stock'}</span><div className="product-actions"><div className="product-primary-actions"><button type="button" className="product-view-action" title="View product" aria-label="View product" onClick={() => navigate(`/dashboard/products/${product.id}/view`)}><Eye size={16} /></button><button type="button" className="product-edit-action" title="Edit product" aria-label="Edit product" onClick={() => navigate(`/dashboard/products/${product.id}/edit`)}><Edit3 size={16} /></button><button type="button" className="product-quick-edit-action" title="Quick edit product" aria-label="Quick edit product" onClick={() => onQuickEdit(product)}><SlidersHorizontal size={16} /></button></div><button type="button" className="product-delete-action" title="Delete product" aria-label="Delete product" onClick={() => onDelete(product)}><Trash2 size={16} /></button></div></div></div></article>
}

export default function ProductsListPage() {
  const navigate = useNavigate()
  const [products, setProducts] = useState([])
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const fetchProducts = async () => { setLoading(true); setError(''); try { const response = await getProducts(); setProducts(getProductsFromResponse(response).map(normalizeProduct)) } catch (requestError) { setError(requestError.response?.data?.message || 'Unable to load products.') } finally { setLoading(false) } }
  useEffect(() => { fetchProducts() }, [])
  useEffect(() => { const refresh = () => fetchProducts(); window.addEventListener('products-refresh', refresh); return () => window.removeEventListener('products-refresh', refresh) }, [])
  useEffect(() => { setPage(1) }, [query])

  const filteredProducts = useMemo(() => products.filter((product) => {
    if (!query.trim()) return true
    const searchable = `${product.name} ${product.category} ${product.subcategory} ${product.sku || ''}`.toLowerCase()
    return searchable.includes(query.trim().toLowerCase())
  }), [products, query])
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE))
  const visibleProducts = filteredProducts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const removeProduct = async () => { if (!deleteTarget) return; setDeleting(true); try { await deleteProduct(deleteTarget.id); setProducts((current) => current.filter((product) => product.id !== deleteTarget.id)); setDeleteTarget(null); toast.success('Product deleted successfully.') } catch (requestError) { toast.error(requestError.response?.data?.message || 'Unable to delete this product.') } finally { setDeleting(false) } }

  return <div className="products-page"><section className="products-header"><div className="products-header-copy"><div className="products-header-icon"><Package size={25} /></div><div><p className="eyebrow">PRODUCT DASHBOARD</p><h1>Products</h1><p>Manage your store products, track inventory and boost your sales.</p></div></div><button className="add-product-button" type="button" onClick={() => navigate('/dashboard/products/add')}><Plus size={20} /> Add Product</button></section>{loading ? <div className="products-state">Loading products...</div> : error ? <div className="products-state products-error"><p>{error}</p><button type="button" onClick={fetchProducts}>Try Again</button></div> : <><section className="product-stats-grid"><article><span><Boxes size={21} /></span><div><strong>{products.length}</strong><small>Total</small></div></article><article><span><Star size={21} /></span><div><strong>{products.filter((product) => product.featured).length}</strong><small>Featured</small></div></article><article><span><TrendingUp size={21} /></span><div><strong>{products.filter((product) => product.stock > 0).length}</strong><small>In Stock</small></div></article><article><span><Boxes size={21} /></span><div><strong>{products.filter((product) => product.stock <= 0).length}</strong><small>Out of Stock</small></div></article></section><section className="products-search-panel"><div className="products-search-row"><label className="products-search-input"><Search size={20} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products..." aria-label="Search products" /></label>  <button className="products-search-button" type="button" onClick={() => setQuery(query.trim())}><Search size={18} /> Search</button></div></section>{visibleProducts.length ? <><section className="products-grid">{visibleProducts.map((product) => <ProductCard key={product.id} product={product} onDelete={setDeleteTarget} />)}</section><div className="products-pagination"><span>Page {page} of {totalPages}</span><div><button type="button" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>Previous</button><button type="button" disabled={page === totalPages} onClick={() => setPage((value) => value + 1)}>Next</button></div></div></> : <div className="products-state"><p>{query ? 'No products match your search.' : 'No products found.'}</p></div>}</>}{deleteTarget && <ConfirmDialog isOpen title="Delete product" message={`Are you sure you want to delete ${deleteTarget.name}?`} confirmText="Delete" loading={deleting} onCancel={() => setDeleteTarget(null)} onConfirm={removeProduct} />}</div>
}
