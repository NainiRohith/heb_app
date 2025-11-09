import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import axios from 'axios'
import { 
  Package, AlertTriangle, TrendingUp, DollarSign, 
  Boxes, Activity, ArrowUp, ArrowDown
} from 'lucide-react'
import './Dashboard.css'

const Dashboard = () => {
  const [stats, setStats] = useState<any>(null)
  const [alerts, setAlerts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
    const interval = setInterval(fetchDashboardData, 30000) // Refresh every 30s
    return () => clearInterval(interval)
  }, [])

  const fetchDashboardData = async () => {
    try {
      const [analyticsRes, alertsRes] = await Promise.all([
        axios.get('http://localhost:8001/api/analytics/economic'),
        axios.get('http://localhost:8001/api/inventory/alerts'),
      ])
      setStats(analyticsRes.data)
      setAlerts(alertsRes.data.slice(0, 5))
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const statCards = [
    {
      icon: DollarSign,
      label: 'Inventory Value',
      value: `$${stats?.total_inventory_value?.toLocaleString() || '0'}`,
      change: '+12%',
      trend: 'up',
      color: '#77c6ff',
    },
    {
      icon: Package,
      label: 'Low Stock Items',
      value: stats?.low_stock_items || 0,
      change: '-25%',
      trend: 'down',
      color: '#ff77c6',
    },
    {
      icon: Boxes,
      label: 'Space Utilization',
      value: `${stats?.space_utilization || 0}%`,
      change: '+20%',
      trend: 'up',
      color: '#7877c6',
    },
    {
      icon: TrendingUp,
      label: 'Estimated Savings',
      value: `$${stats?.estimated_savings?.toLocaleString() || '0'}`,
      change: '+15%',
      trend: 'up',
      color: '#4ade80',
    },
  ]

  if (loading) {
    return (
      <div className="dashboard-container">
        <div className="loading-spinner" />
      </div>
    )
  }

  return (
    <div className="dashboard-container">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="dashboard-header"
      >
        <h1>Dashboard Overview</h1>
        <p>Real-time inventory and space management insights</p>
      </motion.div>

      <div className="stats-grid">
        {statCards.map((stat, index) => {
          const Icon = stat.icon
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ scale: 1.02, y: -5 }}
              className="stat-card glossy-card"
            >
              <div className="stat-icon" style={{ color: stat.color }}>
                <Icon size={32} />
              </div>
              <div className="stat-content">
                <p className="stat-label">{stat.label}</p>
                <h2 className="stat-value">{stat.value}</h2>
                <div className={`stat-change ${stat.trend}`}>
                  {stat.trend === 'up' ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
                  <span>{stat.change}</span>
                </div>
              </div>
            </motion.div>
          )
        })}
      </div>

      <div className="dashboard-grid">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="alerts-section glossy-card"
        >
          <div className="section-header">
            <AlertTriangle className="section-icon" />
            <h3>Restock Alerts</h3>
          </div>
          <div className="alerts-list">
            {alerts.length === 0 ? (
              <p className="no-alerts">No alerts at this time</p>
            ) : (
              alerts.map((alert, index) => (
                <motion.div
                  key={alert.product_id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + index * 0.1 }}
                  className={`alert-item ${alert.urgency}`}
                >
                  <div className="alert-content">
                    <p className="alert-product">{alert.product_name}</p>
                    <p className="alert-details">
                      {alert.current_quantity} / {alert.reorder_point} units
                    </p>
                  </div>
                  <div className={`alert-badge ${alert.urgency}`}>
                    {alert.urgency}
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
          className="activity-section glossy-card"
        >
          <div className="section-header">
            <Activity className="section-icon" />
            <h3>Recent Activity</h3>
          </div>
          <div className="activity-list">
            <div className="activity-item">
              <div className="activity-dot" />
              <div className="activity-content">
                <p>Inventory updated for Product #1234</p>
                <span>2 minutes ago</span>
              </div>
            </div>
            <div className="activity-item">
              <div className="activity-dot" />
              <div className="activity-content">
                <p>Space utilization recalculated</p>
                <span>15 minutes ago</span>
              </div>
            </div>
            <div className="activity-item">
              <div className="activity-dot" />
              <div className="activity-content">
                <p>New demand forecast generated</p>
                <span>1 hour ago</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

export default Dashboard

