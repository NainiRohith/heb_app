import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import axios from 'axios'
import { 
  ShoppingCart, DollarSign, TrendingUp, Package, 
  Plus, Calendar, BarChart3, AlertCircle, CheckCircle
} from 'lucide-react'
import './Sales.css'

interface Product {
  id: number
  name: string
  sku: string
  category: string
  unit_price: number
}

interface InventoryItem {
  id: number
  product_id: number
  quantity: number
  location: string
  product?: Product
}

interface SaleRecord {
  id: number
  product_id: number
  product_name: string
  quantity_sold: number
  revenue: number
  sale_date: string
  location: string
}

const Sales = () => {
  const [products, setProducts] = useState<Product[]>([])
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [salesHistory, setSalesHistory] = useState<SaleRecord[]>([])
  const [summary, setSummary] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [showSaleModal, setShowSaleModal] = useState(false)
  const [newSale, setNewSale] = useState({
    product_id: '',
    quantity: '',
    location: '',
  })
  const [filterDays, setFilterDays] = useState(7)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  useEffect(() => {
    fetchData()
  }, [filterDays])

  const fetchData = async () => {
    try {
      const [productsRes, inventoryRes, salesRes, summaryRes] = await Promise.all([
        axios.get('http://localhost:8001/api/products'),
        axios.get('http://localhost:8001/api/inventory'),
        axios.get(`http://localhost:8001/api/sales/history?days=${filterDays}`),
        axios.get(`http://localhost:8001/api/sales/summary?days=${filterDays}`),
      ])
      
      setProducts(productsRes.data)
      setInventory(inventoryRes.data)
      setSalesHistory(salesRes.data)
      setSummary(summaryRes.data)
      
      // Enrich inventory with product data
      const enrichedInventory = inventoryRes.data.map((item: InventoryItem) => ({
        ...item,
        product: productsRes.data.find((p: Product) => p.id === item.product_id)
      }))
      setInventory(enrichedInventory)
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleRecordSale = async (e: React.FormEvent) => {
    e.preventDefault()
    setSuccessMessage(null)
    
    try {
      const response = await axios.post('http://localhost:8001/api/sales/record', {
        product_id: parseInt(newSale.product_id),
        quantity_sold: parseInt(newSale.quantity),
        location: newSale.location,
      })
      
      setSuccessMessage(response.data.message)
      setShowSaleModal(false)
      setNewSale({ product_id: '', quantity: '', location: '' })
      
      // Refresh all data
      await fetchData()
      
      // Clear success message after 5 seconds
      setTimeout(() => setSuccessMessage(null), 5000)
    } catch (error: any) {
      alert(error.response?.data?.detail || 'Error recording sale')
    }
  }

  // Get available inventory for selected product
  const getAvailableInventory = () => {
    if (!newSale.product_id || !newSale.location) return null
    
    const item = inventory.find(
      (inv) => inv.product_id === parseInt(newSale.product_id) && inv.location === newSale.location
    )
    return item
  }

  // Get unique locations for selected product
  const getProductLocations = () => {
    if (!newSale.product_id) return []
    
    return inventory
      .filter((inv) => inv.product_id === parseInt(newSale.product_id))
      .map((inv) => inv.location)
      .filter((loc, index, self) => self.indexOf(loc) === index)
  }

  if (loading) {
    return <div className="loading-spinner" />
  }

  return (
    <div className="sales-container">
      {successMessage && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="success-banner"
        >
          <CheckCircle size={20} />
          <span>{successMessage}</span>
        </motion.div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="sales-header"
      >
        <div>
          <h1>Sales Management</h1>
          <p>Record sales and track sales history</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowSaleModal(true)}
          className="record-sale-button glossy-button"
        >
          <Plus size={20} />
          Record Sale
        </motion.button>
      </motion.div>

      {summary && (
        <div className="summary-cards">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="summary-card glossy-card"
          >
            <DollarSign size={32} className="summary-icon" />
            <div className="summary-content">
              <p className="summary-label">Total Revenue ({filterDays}d)</p>
              <h2>${summary.total_revenue.toLocaleString()}</h2>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="summary-card glossy-card"
          >
            <Package size={32} className="summary-icon" />
            <div className="summary-content">
              <p className="summary-label">Units Sold ({filterDays}d)</p>
              <h2>{summary.total_units_sold}</h2>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="summary-card glossy-card"
          >
            <ShoppingCart size={32} className="summary-icon" />
            <div className="summary-content">
              <p className="summary-label">Today's Revenue</p>
              <h2>${summary.today_revenue.toLocaleString()}</h2>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="summary-card glossy-card"
          >
            <TrendingUp size={32} className="summary-icon" />
            <div className="summary-content">
              <p className="summary-label">Today's Units</p>
              <h2>{summary.today_units_sold}</h2>
            </div>
          </motion.div>
        </div>
      )}

      <div className="sales-controls">
        <div className="filter-controls">
          <Calendar size={18} />
          <label>View Last:</label>
          <select
            value={filterDays}
            onChange={(e) => setFilterDays(parseInt(e.target.value))}
            className="filter-select"
          >
            <option value={1}>1 Day</option>
            <option value={7}>7 Days</option>
            <option value={30}>30 Days</option>
            <option value={90}>90 Days</option>
          </select>
        </div>
      </div>

      <div className="sales-content">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="sales-history-section glossy-card"
        >
          <div className="section-header">
            <BarChart3 size={24} />
            <h3>Recent Sales ({filterDays} days)</h3>
          </div>
          
          {salesHistory.length === 0 ? (
            <div className="no-data">
              <ShoppingCart size={48} />
              <p>No sales recorded in the selected period</p>
            </div>
          ) : (
            <div className="sales-table-container">
              <table className="sales-table">
                <thead>
                  <tr>
                    <th>Date & Time</th>
                    <th>Product</th>
                    <th>Location</th>
                    <th>Quantity</th>
                    <th>Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {salesHistory.map((sale, index) => (
                    <motion.tr
                      key={sale.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.5 + index * 0.02 }}
                    >
                      <td>{new Date(sale.sale_date).toLocaleString()}</td>
                      <td className="product-name">{sale.product_name}</td>
                      <td><span className="location-badge">{sale.location}</span></td>
                      <td>{sale.quantity_sold}</td>
                      <td className="revenue">${sale.revenue.toFixed(2)}</td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>

        {summary?.top_products && summary.top_products.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="top-products-section glossy-card"
          >
            <div className="section-header">
              <TrendingUp size={24} />
              <h3>Top Selling Products</h3>
            </div>
            <div className="top-products-list">
              {summary.top_products.map((product: any, index: number) => (
                <motion.div
                  key={product.product_id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.7 + index * 0.1 }}
                  className="top-product-item"
                >
                  <div className="product-rank">#{index + 1}</div>
                  <div className="product-info">
                    <span className="product-name">{product.product_name}</span>
                    <span className="product-sales">{product.units_sold} units sold</span>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </div>

      {showSaleModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="modal-overlay"
          onClick={() => setShowSaleModal(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="modal-content glossy-card"
            onClick={(e) => e.stopPropagation()}
          >
            <h2>Record New Sale</h2>
            <form onSubmit={handleRecordSale}>
              <div className="form-group">
                <label>Product</label>
                <select
                  value={newSale.product_id}
                  onChange={(e) => setNewSale({ ...newSale, product_id: e.target.value, location: '' })}
                  required
                  className="glossy-input"
                >
                  <option value="">Select a product</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} (${product.unit_price.toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Location</label>
                <select
                  value={newSale.location}
                  onChange={(e) => setNewSale({ ...newSale, location: e.target.value })}
                  required
                  className="glossy-input"
                  disabled={!newSale.product_id}
                >
                  <option value="">Select a location</option>
                  {getProductLocations().map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
                {newSale.product_id && getProductLocations().length === 0 && (
                  <p className="form-hint">No inventory available for this product</p>
                )}
              </div>

              <div className="form-group">
                <label>Quantity</label>
                <input
                  type="number"
                  min="1"
                  value={newSale.quantity}
                  onChange={(e) => setNewSale({ ...newSale, quantity: e.target.value })}
                  required
                  className="glossy-input"
                  max={getAvailableInventory()?.quantity || undefined}
                />
                {getAvailableInventory() && (
                  <p className="form-hint">
                    Available: {getAvailableInventory()?.quantity} units
                    {getAvailableInventory()?.product && (
                      <span> • Total: ${((getAvailableInventory()?.quantity || 0) * getAvailableInventory()?.product.unit_price).toFixed(2)}</span>
                    )}
                  </p>
                )}
              </div>

              {newSale.product_id && newSale.location && newSale.quantity && (
                <div className="sale-preview">
                  <div className="preview-item">
                    <span>Product:</span>
                    <span>{products.find(p => p.id === parseInt(newSale.product_id))?.name}</span>
                  </div>
                  <div className="preview-item">
                    <span>Quantity:</span>
                    <span>{newSale.quantity}</span>
                  </div>
                  <div className="preview-item">
                    <span>Unit Price:</span>
                    <span>${products.find(p => p.id === parseInt(newSale.product_id))?.unit_price.toFixed(2)}</span>
                  </div>
                  <div className="preview-item total">
                    <span>Total Revenue:</span>
                    <span>
                      ${(
                        parseInt(newSale.quantity) * 
                        (products.find(p => p.id === parseInt(newSale.product_id))?.unit_price || 0)
                      ).toFixed(2)}
                    </span>
                  </div>
                </div>
              )}

              <div className="form-actions">
                <button
                  type="button"
                  onClick={() => setShowSaleModal(false)}
                  className="cancel-button"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="glossy-button"
                  disabled={
                    !newSale.product_id || 
                    !newSale.location || 
                    !newSale.quantity ||
                    (getAvailableInventory()?.quantity || 0) < parseInt(newSale.quantity || '0')
                  }
                >
                  Record Sale
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </div>
  )
}

export default Sales

