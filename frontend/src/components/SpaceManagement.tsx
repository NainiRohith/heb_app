import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import axios from 'axios'
import { Boxes, TrendingUp, TrendingDown, Plus, Package, AlertTriangle, CheckCircle } from 'lucide-react'
import { Line } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js'
import './SpaceManagement.css'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
)

interface SpaceUtilization {
  id: number
  location: string
  total_space: number
  used_space: number
  timestamp: string
}

interface RestockingRecommendation {
  product_id: number
  product_name: string
  sku: string
  location: string
  current_quantity: number
  units_needed: number
  reorder_point: number
  optimal_stock: number
  today_sales: number
  avg_daily_sales: number
  urgency: 'critical' | 'high' | 'medium' | 'low'
  message: string
}

const SpaceManagement = () => {
  const [utilization, setUtilization] = useState<SpaceUtilization[]>([])
  const [summary, setSummary] = useState<any>(null)
  const [recommendations, setRecommendations] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [viewMode, setViewMode] = useState<'restocking' | 'space'>('restocking')
  const [newSpace, setNewSpace] = useState({
    location: '',
    total_space: '',
    used_space: '',
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [utilRes, summaryRes, recommendationsRes] = await Promise.all([
        axios.get('http://localhost:8001/api/space-utilization'),
        axios.get('http://localhost:8001/api/space-utilization/summary'),
        axios.get('http://localhost:8001/api/restocking/recommendations'),
      ])
      setUtilization(utilRes.data)
      setSummary(summaryRes.data)
      setRecommendations(recommendationsRes.data)
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAddSpace = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await axios.post('http://localhost:8001/api/space-utilization', {
        location: newSpace.location,
        total_space: parseFloat(newSpace.total_space),
        used_space: parseFloat(newSpace.used_space),
      })
      setShowAddModal(false)
      setNewSpace({ location: '', total_space: '', used_space: '' })
      fetchData()
    } catch (error) {
      console.error('Error adding space:', error)
    }
  }

  const chartData = {
    labels: utilization.map((u) => u.location),
    datasets: [
      {
        label: 'Used Space (sq ft)',
        data: utilization.map((u) => u.used_space),
        borderColor: '#7877c6',
        backgroundColor: 'rgba(120, 119, 198, 0.2)',
        fill: true,
        tension: 0.4,
      },
      {
        label: 'Total Space (sq ft)',
        data: utilization.map((u) => u.total_space),
        borderColor: '#ff77c6',
        backgroundColor: 'rgba(255, 119, 198, 0.2)',
        fill: true,
        tension: 0.4,
      },
    ],
  }

  if (loading) {
    return <div className="loading-spinner" />
  }

  return (
    <div className="space-container">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-header"
      >
        <div>
          <h1>Space Management</h1>
          <p>Get specific restocking recommendations and monitor space utilization</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setViewMode('restocking')}
            className={`view-toggle ${viewMode === 'restocking' ? 'active' : ''}`}
          >
            <Package size={18} />
            Restocking
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setViewMode('space')}
            className={`view-toggle ${viewMode === 'space' ? 'active' : ''}`}
          >
            <Boxes size={18} />
            Space Metrics
          </motion.button>
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowAddModal(true)}
          className="add-button glossy-button"
        >
          <Plus size={20} />
          Add Location
        </motion.button>
      </motion.div>

      {viewMode === 'restocking' && recommendations && (
        <>
          <div className="summary-cards">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="summary-card glossy-card"
            >
              <AlertTriangle size={32} className="summary-icon" style={{ color: '#ff4d4d' }} />
              <div className="summary-content">
                <p className="summary-label">Critical Items</p>
                <h2>{recommendations.critical_count}</h2>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              className="summary-card glossy-card"
            >
              <Package size={32} className="summary-icon" style={{ color: '#ffaa00' }} />
              <div className="summary-content">
                <p className="summary-label">High Priority</p>
                <h2>{recommendations.high_count}</h2>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="summary-card glossy-card"
            >
              <TrendingUp size={32} className="summary-icon" />
              <div className="summary-content">
                <p className="summary-label">Total Items</p>
                <h2>{recommendations.total_items}</h2>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 }}
              className="summary-card glossy-card"
            >
              <CheckCircle size={32} className="summary-icon" style={{ color: '#4dff4d' }} />
              <div className="summary-content">
                <p className="summary-label">Low Priority</p>
                <h2>{recommendations.low_count}</h2>
              </div>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="restocking-list glossy-card"
          >
            <h3>Restocking Recommendations</h3>
            {recommendations.recommendations.length === 0 ? (
              <div className="no-recommendations">
                <CheckCircle size={48} />
                <p>All items are well-stocked! No restocking needed at this time.</p>
              </div>
            ) : (
              <div className="recommendations-grid">
                {recommendations.recommendations.map((rec: RestockingRecommendation, index: number) => (
                  <motion.div
                    key={`${rec.product_id}-${rec.location}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 + index * 0.05 }}
                    className={`recommendation-card ${rec.urgency}`}
                  >
                    <div className="recommendation-header">
                      <div className="urgency-badge">{rec.urgency}</div>
                      <span className="location-tag">{rec.location}</span>
                    </div>
                    <h4>{rec.product_name}</h4>
                    <p className="recommendation-message">{rec.message}</p>
                    <div className="recommendation-details">
                      <div className="detail-item">
                        <span className="detail-label">Current:</span>
                        <span className="detail-value">{rec.current_quantity} units</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-label">Needed:</span>
                        <span className="detail-value highlight">{rec.units_needed} units</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-label">Today's Sales:</span>
                        <span className="detail-value">{rec.today_sales} units</span>
                      </div>
                      <div className="detail-item">
                        <span className="detail-label">Avg Daily:</span>
                        <span className="detail-value">{rec.avg_daily_sales} units/day</span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        </>
      )}

      {viewMode === 'space' && summary && (
        <div className="summary-cards">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="summary-card glossy-card"
          >
            <Boxes size={32} className="summary-icon" />
            <div className="summary-content">
              <p className="summary-label">Total Space</p>
              <h2>{summary.total_space.toFixed(1)} sq ft</h2>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="summary-card glossy-card"
          >
            <TrendingUp size={32} className="summary-icon" />
            <div className="summary-content">
              <p className="summary-label">Used Space</p>
              <h2>{summary.used_space.toFixed(1)} sq ft</h2>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="summary-card glossy-card"
          >
            <TrendingDown size={32} className="summary-icon" />
            <div className="summary-content">
              <p className="summary-label">Available Space</p>
              <h2>{summary.available_space.toFixed(1)} sq ft</h2>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="summary-card glossy-card"
          >
            <div className="utilization-circle">
              <svg width="80" height="80" viewBox="0 0 80 80">
                <circle
                  cx="40"
                  cy="40"
                  r="36"
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.1)"
                  strokeWidth="8"
                />
                <motion.circle
                  cx="40"
                  cy="40"
                  r="36"
                  fill="none"
                  stroke="#7877c6"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 36}`}
                  initial={{ strokeDashoffset: 2 * Math.PI * 36 }}
                  animate={{
                    strokeDashoffset: 2 * Math.PI * 36 * (1 - summary.utilization_percent / 100),
                  }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  transform="rotate(-90 40 40)"
                />
              </svg>
              <div className="utilization-percent">
                {summary.utilization_percent}%
              </div>
            </div>
            <div className="summary-content">
              <p className="summary-label">Utilization</p>
            </div>
          </motion.div>
        </div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="chart-container glossy-card"
      >
        <h3>Space Utilization by Location</h3>
        <div className="chart-wrapper">
          <Line
            data={chartData}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: {
                  labels: {
                    color: '#ffffff',
                  },
                },
                tooltip: {
                  backgroundColor: 'rgba(0, 0, 0, 0.8)',
                  titleColor: '#ffffff',
                  bodyColor: '#ffffff',
                },
              },
              scales: {
                x: {
                  ticks: { color: '#ffffff' },
                  grid: { color: 'rgba(255, 255, 255, 0.1)' },
                },
                y: {
                  ticks: { color: '#ffffff' },
                  grid: { color: 'rgba(255, 255, 255, 0.1)' },
                },
              },
            }}
          />
        </div>
      </motion.div>

      <div className="locations-grid">
        {utilization.map((item, index) => {
          const utilizationPercent = (item.used_space / item.total_space) * 100
          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 + index * 0.1 }}
              whileHover={{ scale: 1.02, y: -5 }}
              className="location-card glossy-card"
            >
              <h3>{item.location}</h3>
              <div className="location-stats">
                <div className="stat">
                  <span className="stat-label">Used</span>
                  <span className="stat-value">{item.used_space.toFixed(1)} sq ft</span>
                </div>
                <div className="stat">
                  <span className="stat-label">Total</span>
                  <span className="stat-value">{item.total_space.toFixed(1)} sq ft</span>
                </div>
              </div>
              <div className="progress-bar-container">
                <motion.div
                  className="progress-bar"
                  initial={{ width: 0 }}
                  animate={{ width: `${utilizationPercent}%` }}
                  transition={{ duration: 1, delay: 0.6 + index * 0.1 }}
                />
              </div>
              <p className="utilization-text">{utilizationPercent.toFixed(1)}% utilized</p>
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
            <h2>Add Space Location</h2>
            <form onSubmit={handleAddSpace}>
              <div className="form-group">
                <label>Location</label>
                <input
                  type="text"
                  value={newSpace.location}
                  onChange={(e) => setNewSpace({ ...newSpace, location: e.target.value })}
                  placeholder="e.g., Shelf A1, Backroom Zone 1"
                  required
                  className="glossy-input"
                />
              </div>
              <div className="form-group">
                <label>Total Space (sq ft)</label>
                <input
                  type="number"
                  step="0.1"
                  value={newSpace.total_space}
                  onChange={(e) => setNewSpace({ ...newSpace, total_space: e.target.value })}
                  required
                  className="glossy-input"
                />
              </div>
              <div className="form-group">
                <label>Used Space (sq ft)</label>
                <input
                  type="number"
                  step="0.1"
                  value={newSpace.used_space}
                  onChange={(e) => setNewSpace({ ...newSpace, used_space: e.target.value })}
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
                  Add Location
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </div>
  )
}

export default SpaceManagement

