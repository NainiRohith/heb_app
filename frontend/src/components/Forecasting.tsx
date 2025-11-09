import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import axios from 'axios'
import { TrendingUp, Search, RefreshCw } from 'lucide-react'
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
import './Forecasting.css'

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

interface Product {
  id: number
  name: string
  sku: string
}

interface Forecast {
  product_id: number
  forecast_dates: string[]
  forecasted_demand: number[]
  confidence: number
}

const Forecasting = () => {
  const [products, setProducts] = useState<Product[]>([])
  const [selectedProduct, setSelectedProduct] = useState<string>('')
  const [forecast, setForecast] = useState<Forecast | null>(null)
  const [loading, setLoading] = useState(false)
  const [days, setDays] = useState(30)

  useEffect(() => {
    fetchProducts()
  }, [])

  const fetchProducts = async () => {
    try {
      const response = await axios.get('http://localhost:8001/api/products')
      setProducts(response.data)
    } catch (error) {
      console.error('Error fetching products:', error)
    }
  }

  const fetchForecast = async () => {
    if (!selectedProduct) return
    
    setLoading(true)
    try {
      const response = await axios.get(
        `http://localhost:8001/api/forecast/${selectedProduct}?days=${days}`
      )
      setForecast(response.data)
    } catch (error: any) {
      console.error('Error fetching forecast:', error)
      alert(error.response?.data?.detail || 'Error generating forecast')
    } finally {
      setLoading(false)
    }
  }

  const chartData = forecast ? {
    labels: forecast.forecast_dates.map((date) => 
      new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    ),
    datasets: [
      {
        label: 'Forecasted Demand',
        data: forecast.forecasted_demand,
        borderColor: '#7877c6',
        backgroundColor: 'rgba(120, 119, 198, 0.2)',
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
    ],
  } : null

  return (
    <div className="forecasting-container">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="forecasting-header"
      >
        <div>
          <h1>Demand Forecasting</h1>
          <p>AI-powered demand prediction for optimized replenishment</p>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="forecast-controls glossy-card"
      >
        <div className="control-group">
          <label>Select Product</label>
          <div className="select-wrapper">
            <Search className="select-icon" />
            <select
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              className="glossy-input"
            >
              <option value="">Choose a product...</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} ({product.sku})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="control-group">
          <label>Forecast Period (days)</label>
          <input
            type="number"
            min="7"
            max="90"
            value={days}
            onChange={(e) => setDays(parseInt(e.target.value))}
            className="glossy-input"
          />
        </div>

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={fetchForecast}
          disabled={!selectedProduct || loading}
          className="glossy-button forecast-button"
        >
          <RefreshCw className={loading ? 'spinning' : ''} size={20} />
          {loading ? 'Generating Forecast...' : 'Generate Forecast'}
        </motion.button>
      </motion.div>

      {forecast && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="forecast-results"
        >
          <div className="forecast-header-card glossy-card">
            <div className="forecast-info">
              <TrendingUp size={32} className="forecast-icon" />
              <div>
                <h3>Forecast Generated</h3>
                <p>Confidence: {(forecast.confidence * 100).toFixed(0)}%</p>
              </div>
            </div>
            <div className="forecast-stats">
              <div className="forecast-stat">
                <span className="stat-label">Avg Demand</span>
                <span className="stat-value">
                  {Math.round(
                    forecast.forecasted_demand.reduce((a, b) => a + b, 0) /
                      forecast.forecasted_demand.length
                  )}
                </span>
              </div>
              <div className="forecast-stat">
                <span className="stat-label">Peak Demand</span>
                <span className="stat-value">
                  {Math.max(...forecast.forecasted_demand)}
                </span>
              </div>
              <div className="forecast-stat">
                <span className="stat-label">Min Demand</span>
                <span className="stat-value">
                  {Math.min(...forecast.forecasted_demand)}
                </span>
              </div>
            </div>
          </div>

          {chartData && (
            <div className="forecast-chart-container glossy-card">
              <h3>Demand Forecast Trend</h3>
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
                        beginAtZero: true,
                      },
                    },
                  }}
                />
              </div>
            </div>
          )}

          <div className="forecast-table-container glossy-card">
            <h3>Detailed Forecast</h3>
            <div className="forecast-table">
              <div className="table-header">
                <span>Date</span>
                <span>Forecasted Demand</span>
              </div>
              {forecast.forecast_dates.map((date, index) => (
                <motion.div
                  key={date}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 + index * 0.01 }}
                  className="table-row"
                >
                  <span>
                    {new Date(date).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                  <span className="demand-value">
                    {forecast.forecasted_demand[index]} units
                  </span>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {!forecast && !loading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="empty-state glossy-card"
        >
          <TrendingUp size={64} className="empty-icon" />
          <h3>No Forecast Generated</h3>
          <p>Select a product and generate a demand forecast to get started</p>
        </motion.div>
      )}
    </div>
  )
}

export default Forecasting

