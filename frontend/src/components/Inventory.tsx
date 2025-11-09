import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import axios from 'axios'
import { Package, Plus, Search, AlertCircle } from 'lucide-react'
import './Inventory.css'

interface Product {
  id: number
  name: string
  sku: string
  category: string
  unit_price: number
  reorder_point: number
}

interface InventoryItem {
  id: number
  product_id: number
  quantity: number
  location: string
  timestamp: string
  product?: Product
}

const Inventory = () => {
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [newInventory, setNewInventory] = useState({
    product_id: '',
    quantity: '',
    location: '',
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [inventoryRes, productsRes] = await Promise.all([
        axios.get('http://localhost:8001/api/inventory'),
        axios.get('http://localhost:8001/api/products'),
      ])
      setInventory(inventoryRes.data)
      setProducts(productsRes.data)
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAddInventory = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await axios.post('http://localhost:8001/api/inventory', {
        product_id: parseInt(newInventory.product_id),
        quantity: parseInt(newInventory.quantity),
        location: newInventory.location,
      })
      setShowAddModal(false)
      setNewInventory({ product_id: '', quantity: '', location: '' })
      fetchData()
    } catch (error) {
      console.error('Error adding inventory:', error)
    }
  }

  const filteredInventory = inventory.filter((item) => {
    const product = products.find((p) => p.id === item.product_id)
    return (
      product?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product?.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.location.toLowerCase().includes(searchTerm.toLowerCase())
    )
  })

  if (loading) {
    return <div className="loading-spinner" />
  }

  return (
    <div className="inventory-container">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="inventory-header"
      >
        <div>
          <h1>Inventory Management</h1>
          <p>Track and manage product inventory levels</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowAddModal(true)}
          className="add-button glossy-button"
        >
          <Plus size={20} />
          Add Inventory
        </motion.button>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="search-bar glossy-card"
      >
        <Search className="search-icon" />
        <input
          type="text"
          placeholder="Search by product name, SKU, or location..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
      </motion.div>

      <div className="inventory-grid">
        {filteredInventory.map((item, index) => {
          const product = products.find((p) => p.id === item.product_id)
          const isLowStock = product && item.quantity < product.reorder_point
          
          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.05 }}
              whileHover={{ scale: 1.02, y: -5 }}
              className={`inventory-card glossy-card ${isLowStock ? 'low-stock' : ''}`}
            >
              <div className="inventory-card-header">
                <Package className="card-icon" />
                {isLowStock && (
                  <motion.div
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    className="alert-badge"
                  >
                    <AlertCircle size={16} />
                  </motion.div>
                )}
              </div>
              <div className="inventory-card-content">
                <h3>{product?.name || 'Unknown Product'}</h3>
                <p className="sku">SKU: {product?.sku || 'N/A'}</p>
                <div className="inventory-details">
                  <div className="detail-item">
                    <span className="detail-label">Quantity</span>
                    <span className="detail-value">{item.quantity}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Location</span>
                    <span className="detail-value">{item.location}</span>
                  </div>
                  {product && (
                    <div className="detail-item">
                      <span className="detail-label">Reorder Point</span>
                      <span className="detail-value">{product.reorder_point}</span>
                    </div>
                  )}
                </div>
                {isLowStock && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="low-stock-warning"
                  >
                    Low stock! Reorder needed.
                  </motion.div>
                )}
              </div>
            </motion.div>
          )
        })}
      </div>

      {showAddModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="modal-overlay"
          onClick={() => setShowAddModal(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="modal-content glossy-card"
            onClick={(e) => e.stopPropagation()}
          >
            <h2>Add Inventory</h2>
            <form onSubmit={handleAddInventory}>
              <div className="form-group">
                <label>Product</label>
                <select
                  value={newInventory.product_id}
                  onChange={(e) => setNewInventory({ ...newInventory, product_id: e.target.value })}
                  required
                  className="glossy-input"
                >
                  <option value="">Select a product</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} ({product.sku})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Quantity</label>
                <input
                  type="number"
                  value={newInventory.quantity}
                  onChange={(e) => setNewInventory({ ...newInventory, quantity: e.target.value })}
                  required
                  className="glossy-input"
                />
              </div>
              <div className="form-group">
                <label>Location</label>
                <input
                  type="text"
                  value={newInventory.location}
                  onChange={(e) => setNewInventory({ ...newInventory, location: e.target.value })}
                  placeholder="e.g., Shelf A1, Backroom Zone 1"
                  required
                  className="glossy-input"
                />
              </div>
              <div className="form-actions">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="cancel-button"
                >
                  Cancel
                </button>
                <button type="submit" className="glossy-button">
                  Add Inventory
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </div>
  )
}

export default Inventory

