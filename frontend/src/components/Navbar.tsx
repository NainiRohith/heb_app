import { Link, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { 
  LayoutDashboard, Package, Boxes, TrendingUp, BarChart3, LogOut, User, Upload, ShoppingCart
} from 'lucide-react'
import './Navbar.css'

interface NavbarProps {
  user: any
  onLogout: () => void
}

const Navbar = ({ user, onLogout }: NavbarProps) => {
  const location = useLocation()

  const navItems = [
    { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/inventory', icon: Package, label: 'Inventory' },
    { path: '/sales', icon: ShoppingCart, label: 'Sales' },
    { path: '/space', icon: Boxes, label: 'Space Management' },
    { path: '/forecasting', icon: TrendingUp, label: 'Forecasting' },
    { path: '/analytics', icon: BarChart3, label: 'Analytics' },
    { path: '/import', icon: Upload, label: 'Data Import' },
  ]

  return (
    <nav className="navbar glossy-card">
      <div className="navbar-brand">
        <motion.div
          whileHover={{ rotate: 360 }}
          transition={{ duration: 0.6 }}
          className="brand-icon"
        >
          <Boxes size={24} />
        </motion.div>
        <span className="brand-text">H-E-B Inventory</span>
      </div>

      <div className="navbar-links">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = location.pathname === item.path
          return (
            <Link key={item.path} to={item.path}>
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className={`nav-item ${isActive ? 'active' : ''}`}
              >
                <Icon size={20} />
                <span>{item.label}</span>
                {isActive && (
                  <motion.div
                    layoutId="activeIndicator"
                    className="active-indicator"
                    initial={false}
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
              </motion.div>
            </Link>
          )
        })}
      </div>

      <div className="navbar-user">
        <div className="user-info">
          <User size={18} />
          <span>{user?.username}</span>
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={onLogout}
          className="logout-button"
        >
          <LogOut size={18} />
        </motion.button>
      </div>
    </nav>
  )
}

export default Navbar


