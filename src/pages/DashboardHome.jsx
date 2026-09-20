import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BarChart3, Clock3, DollarSign, Package, ShoppingCart, Sparkles, Users } from 'lucide-react'
import { getOrders, getOrdersAdmin } from '../api/orders'
import { getProducts } from '../api/products'
import { getUsers } from '../api/users'
import StatCard from '../components/dashboard/StatCard'
import OrderStatus from '../components/dashboard/OrderStatus'
import TopProducts from '../components/dashboard/TopProducts'
import RecentOrders from '../components/dashboard/RecentOrders'
import RevenueLineChart from '../components/charts/RevenueLineChart'
import TopCategoriesDonut from '../components/charts/TopCategoriesDonut'
import { LoadingScreen } from '../components/common/Spinner'
import ProductGrid from '../components/product/ProductGrid'
import { calculateProductSales, filterTeamOrders, filterTeamProducts, getOrdersFromResponse, getProductsFromResponse, getUsersFromResponse, normalizeOrder, normalizeProduct } from '../components/dashboard/dashboardData'

const emptyDashboard = { orders: [], products: [], cardProducts: [], categoryProducts: [], users: [], topProducts: [] }

const formatCurrency = (value) => `$${Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const firstDefinedLocal = (...values) => values.find((value) => value !== undefined && value !== null && value !== '')

// Full product shape for ProductCard (dashboard normalizeProduct is minimal: id/name/price only)
const normalizeCardProduct = (product) => ({
  ...product,
  id: firstDefinedLocal(product?._id, product?.id, product?.productId),
  name: firstDefinedLocal(product?.name, product?.title, 'Unnamed product'),
  description: firstDefinedLocal(product?.shortDescription, product?.description, ''),
  price: Number(firstDefinedLocal(product?.price, product?.salePrice, 0)),
  stock: Number(firstDefinedLocal(product?.stock, product?.quantity, 0)),
  category: firstDefinedLocal(product?.category, 'Uncategorized'),
  subcategory: firstDefinedLocal(product?.subcategory, ''),
  tags: Array.isArray(product?.tags) ? product.tags : [],
  featured: Boolean(firstDefinedLocal(product?.featured, false)),
  images: Array.isArray(product?.images)
    ? product.images
    : firstDefinedLocal(product?.thumbnail, product?.image)
      ? [firstDefinedLocal(product?.thumbnail, product?.image)]
      : [],
  createdAt: firstDefinedLocal(product?.createdAt, product?.created_at, null),
})

const mergeOrders = (responses) => {
  const unique = new Map()
  responses.flatMap(getOrdersFromResponse).map(normalizeOrder).forEach((order) => {
    if (order.id) unique.set(order.id, order)
  })
  return [...unique.values()]
}

export default function DashboardHome() {
  const navigate = useNavigate()
  const [dashboard, setDashboard] = useState(emptyDashboard)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let mounted = true
    Promise.all([getOrders(), getOrdersAdmin(), getProducts(), getUsers()])
      .then(([dashboardResponse, ordersResponse, productsResponse, usersResponse]) => {
        if (!mounted) return
        const rawProducts = productsResponse.data ? getProductsFromResponse(productsResponse) : []
        const teamProducts = filterTeamProducts(rawProducts)
        const orders = filterTeamOrders(mergeOrders([dashboardResponse, ordersResponse]), rawProducts)
        const products = teamProducts.map(normalizeProduct)
        setDashboard({
          orders,
          products,
          cardProducts: teamProducts.map(normalizeCardProduct),
          categoryProducts: teamProducts,
          users: getUsersFromResponse(usersResponse),
          topProducts: calculateProductSales(orders, products),
        })
      })
      .catch((requestError) => { if (mounted) setError(requestError.response?.data?.message || 'Unable to load dashboard data from the API.') })
      .finally(() => { if (mounted) setLoading(false) })
    return () => { mounted = false }
  }, [])

  const revenue = dashboard.orders.reduce((sum, order) => sum + order.total, 0)
  const currentMonth = new Date().getMonth()
  const currentYear = new Date().getFullYear()
  const monthlyRevenue = dashboard.orders.filter((order) => { const date = new Date(order.date); return date.getMonth() === currentMonth && date.getFullYear() === currentYear }).reduce((sum, order) => sum + order.total, 0)
  const topProduct = dashboard.topProducts[0]
  const stats = [
    { title: 'Total Orders', value: dashboard.orders.length, note: 'All orders to date', icon: ShoppingCart, tone: 'orange' }, { title: 'Pending Orders', value: dashboard.orders.filter((order) => order.status === 'pending').length, note: 'Awaiting action', icon: Clock3, tone: 'orange' }, { title: 'Revenue', value: formatCurrency(revenue), note: 'Total gross revenue', icon: DollarSign, tone: 'red' },
    { title: 'This Month', value: formatCurrency(monthlyRevenue), note: 'Monthly sales target', icon: BarChart3, tone: 'blue' }, { title: 'Top Product', value: topProduct?.name || '—', note: topProduct ? `${topProduct.quantity} sold` : 'No sales data', icon: Sparkles, tone: 'purple' }, { title: 'Users', value: dashboard.users.length, note: 'Registered customers', icon: Users, tone: 'slate' },
  ]

  const featuredProducts = useMemo(() => {
    const featured = dashboard.cardProducts.filter((product) => product.featured)
    const list = featured.length ? featured : dashboard.cardProducts
    return list.slice(0, 8)
  }, [dashboard.cardProducts])

  return (
    <div className="dashboard-page">
      <section className="hero-panel">
        <div className="hero-copy">
          <p className="eyebrow">ADMIN OVERVIEW</p>
          <h1>Real-time commerce health</h1>
          <p>Monitor your store performance with real-time data and insights.</p>
        </div>
        <div className="hero-glow hero-glow-one" />
        <div className="hero-glow hero-glow-two" />
      </section>

      {loading ? (
        <LoadingScreen text="Loading dashboard data..." />
      ) : error ? (
        <div className="dashboard-error">{error}</div>
      ) : (
        <>
          <section className="stats-grid" aria-label="Store statistics">
            {stats.map((stat) => <StatCard key={stat.title} {...stat} />)}
          </section>

          <section aria-label="Featured products">
            <div className="products-header">
              <div className="products-header-copy">
                <div className="products-header-icon"><Package size={25} /></div>
                <div>
                  <p className="eyebrow">STORE HIGHLIGHTS</p>
                  <h2>Featured Products</h2>
                  <p>Top picks from your catalog, managed in Products.</p>
                </div>
              </div>
              <button className="add-product-button" type="button" onClick={() => navigate('/dashboard/products')}>
                View all products
              </button>
            </div>
            <ProductGrid products={featuredProducts} onDelete={() => navigate('/dashboard/products')} />
          </section>

          <div className="dashboard-insights-row">
            <TopCategoriesDonut products={dashboard.categoryProducts} topProducts={dashboard.topProducts} />
            <RevenueLineChart orders={dashboard.orders} />
          </div>
          <div className="dashboard-two-column">
            <OrderStatus orders={dashboard.orders} />
            <TopProducts products={dashboard.topProducts} />
          </div>
          <RecentOrders orders={dashboard.orders} />
        </>
      )}
    </div>
  )
}
