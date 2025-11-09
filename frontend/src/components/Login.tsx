import { useState } from 'react'
import { motion } from 'framer-motion'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import { Store, Lock, User } from 'lucide-react'
import './Login.css'

interface LoginProps {
  onLogin: (token: string, user: any) => void
}

const Login = ({ onLogin }: LoginProps) => {
  const [isRegistering, setIsRegistering] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      if (isRegistering) {
        // Register new user
        await axios.post('http://localhost:8001/api/auth/register', {
          username,
          password,
          role: 'staff',
        })
        setSuccess('Registration successful! You can now login.')
        setIsRegistering(false)
        setPassword('')
      } else {
        // Login
        const response = await axios.post('http://localhost:8001/api/auth/login', {
          username,
          password,
        })
        onLogin(response.data.token, response.data.user)
        navigate('/dashboard')
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || (isRegistering ? 'Registration failed' : 'Login failed'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-container">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="login-card glossy-card"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
          className="logo-container"
        >
          <Store size={64} className="logo-icon" />
        </motion.div>
        
        <h1 className="login-title">H-E-B Inventory System</h1>
        <p className="login-subtitle">
          {isRegistering ? 'Create a new account' : 'Smart Inventory & Space Optimization'}
        </p>

        <div className="auth-toggle">
          <button
            type="button"
            onClick={() => {
              setIsRegistering(false)
              setError('')
              setSuccess('')
            }}
            className={!isRegistering ? 'active' : ''}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setIsRegistering(true)
              setError('')
              setSuccess('')
            }}
            className={isRegistering ? 'active' : ''}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="input-group"
          >
            <User className="input-icon" />
            <input
              type="text"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              className="glossy-input"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="input-group"
          >
            <Lock className="input-icon" />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="glossy-input"
            />
          </motion.div>

          {error && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="error-message"
            >
              {error}
            </motion.div>
          )}

          {success && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="success-message"
            >
              {success}
            </motion.div>
          )}

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="submit"
            disabled={loading}
            className="glossy-button"
          >
            {loading 
              ? (isRegistering ? 'Registering...' : 'Logging in...') 
              : (isRegistering ? 'Register' : 'Login')}
          </motion.button>

          {!isRegistering && (
            <p className="default-credentials">
              Default: <strong>admin</strong> / <strong>admin123</strong>
            </p>
          )}
        </form>
      </motion.div>

      <div className="floating-shapes">
        {[...Array(6)].map((_, i) => (
          <motion.div
            key={i}
            className="floating-shape"
            animate={{
              y: [0, -30, 0],
              x: [0, Math.random() * 20 - 10, 0],
              opacity: [0.3, 0.6, 0.3],
            }}
            transition={{
              duration: 3 + i,
              repeat: Infinity,
              delay: i * 0.5,
            }}
          />
        ))}
      </div>
    </div>
  )
}

export default Login

