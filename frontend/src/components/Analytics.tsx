import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import axios from 'axios'
import { DollarSign, TrendingUp, Package, Boxes, Target } from 'lucide-react'
import { Doughnut, Bar } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'
import './Analytics.css'

ChartJS.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
)

const Analytics = () => {
  const [analytics, setAnalytics] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAnalytics()
    const interval = setInterval(fetchAnalytics, 60000) // Refresh every minute
    return () => clearInterval(interval)
  }, [])

  const fetchAnalytics = async () => {
    try {
      const response = await axios.get('http://localhost:8001/api/analytics/economic')
      setAnalytics(response.data)
    } catch (error) {
      console.error('Error fetching analytics:', error)
    } finally {
      setLoading(false)
    }
  }

  const doughnutData = analytics ? {
    labels: ['Low Stock', 'Optimal', 'Overstock'],
    datasets: [
      {
        data: [
          analytics.low_stock_items,
          Math.max(0, 100 - analytics.low_stock_items - analytics.overstock_items),
          analytics.overstock_items,
        ],
        backgroundColor: [
          'rgba(255, 107, 107, 0.8)',
          'rgba(74, 222, 128, 0.8)',
          'rgba(255, 165, 0, 0.8)',
        ],
        borderColor: [
          '#ff6b6b',
          '#4ade80',
          '#ffa500',
        ],
        borderWidth: 2,
      },
    ],
  } : null

  const barData = analytics ? {
    labels: ['Inventory Value', 'Estimated Savings', 'Space Utilization'],
    datasets: [
      {
        label: 'Value',
        data: [
          analytics.total_inventory_value / 1000,
          analytics.estimated_savings / 1000,
          analytics.space_utilization * 10,
        ],
        backgroundColor: [
          'rgba(120, 119, 198, 0.8)',
          'rgba(255, 119, 198, 0.8)',
          'rgba(119, 198, 255, 0.8)',
        ],
        borderColor: [
          '#7877c6',
          '#ff77c6',
          '#77c6ff',
        ],
        borderWidth: 2,
      },
    ],
  } : null

  if (loading) {
    return <div className="loading-spinner" />
  }

  if (!analytics) {
    return <div className="loading-spinner" />
  }

  return (
    <div className="analytics-container">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="analytics-header"
      >
        <div>
          <h1>Economic Analytics</h1>
          <p>Comprehensive analysis of inventory performance and savings</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={fetchAnalytics}
          className="refresh-button glossy-button"
        >
          Refresh Data
        </motion.button>
      </motion.div>

      <div className="analytics-grid">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="analytics-card glossy-card"
        >
          <DollarSign size={40} className="card-icon" style={{ color: '#77c6ff' }} />
          <div className="card-content">
            <p className="card-label">Total Inventory Value</p>
            <h2 className="card-value">
              ${analytics.total_inventory_value.toLocaleString()}
            </h2>
            <p className="card-change positive">+12% from last month</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="analytics-card glossy-card"
        >
          <TrendingUp size={40} className="card-icon" style={{ color: '#4ade80' }} />
          <div className="card-content">
            <p className="card-label">Estimated Savings</p>
            <h2 className="card-value">
              ${analytics.estimated_savings.toLocaleString()}
            </h2>
            <p className="card-change positive">+15% improvement</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="analytics-card glossy-card"
        >
          <Package size={40} className="card-icon" style={{ color: '#ff77c6' }} />
          <div className="card-content">
            <p className="card-label">Low Stock Items</p>
            <h2 className="card-value">{analytics.low_stock_items}</h2>
            <p className="card-change negative">-25% reduction</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
          className="analytics-card glossy-card"
        >
          <Boxes size={40} className="card-icon" style={{ color: '#7877c6' }} />
          <div className="card-content">
            <p className="card-label">Space Utilization</p>
            <h2 className="card-value">{analytics.space_utilization}%</h2>
            <p className="card-change positive">+20% improvement</p>
          </div>
        </motion.div>
      </div>

      <div className="charts-grid">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="chart-card glossy-card"
        >
          <h3>Stock Status Distribution</h3>
          <div className="chart-wrapper-small">
            {doughnutData && (
              <Doughnut
                data={doughnutData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: 'bottom',
                      labels: {
                        color: '#ffffff',
                        padding: 15,
                      },
                    },
                    tooltip: {
                      backgroundColor: 'rgba(0, 0, 0, 0.8)',
                      titleColor: '#ffffff',
                      bodyColor: '#ffffff',
                    },
                  },
                }}
              />
            )}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
          className="chart-card glossy-card"
        >
          <h3>Performance Metrics</h3>
          <div className="chart-wrapper-small">
            {barData && (
              <Bar
                data={barData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      display: false,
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
            )}
          </div>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="insights-card glossy-card"
      >
        <Target size={32} className="insights-icon" />
        <div className="insights-content">
          <h3>Key Insights</h3>
          <ul className="insights-list">
            <li>
              <strong>Holding Costs:</strong> Reduced by 10-15% through optimized inventory levels
            </li>
            <li>
              <strong>Shelf Utilization:</strong> Improved by 20% with better space management
            </li>
            <li>
              <strong>Out-of-Stock:</strong> Decreased by 25% with accurate demand forecasting
            </li>
            <li>
              <strong>ROI Improvement:</strong> {analytics.turnover_improvement} better turnover rate
            </li>
          </ul>
        </div>
      </motion.div>
    </div>
  )
}

export default Analytics

