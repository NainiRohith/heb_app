import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import Login from './components/Login'
import Dashboard from './components/Dashboard'
import Inventory from './components/Inventory'
import Sales from './components/Sales'
import SpaceManagement from './components/SpaceManagement'
import Forecasting from './components/Forecasting'
import Analytics from './components/Analytics'
import DataImport from './components/DataImport'
import Navbar from './components/Navbar'
import './App.css'

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    // Clear any old cached data from previous app
    const appVersion = localStorage.getItem('app_version')
    if (appVersion !== 'heb-inventory-v1') {
      localStorage.clear()
      localStorage.setItem('app_version', 'heb-inventory-v1')
    }
    
    const token = localStorage.getItem('token')
    const userData = localStorage.getItem('user')
    if (token && userData) {
      setIsAuthenticated(true)
      setUser(JSON.parse(userData))
    }
  }, [])

  const handleLogin = (token: string, userData: any) => {
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(userData))
    setIsAuthenticated(true)
    setUser(userData)
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setIsAuthenticated(false)
    setUser(null)
  }

  return (
    <Router>
      <div className="App">
        {isAuthenticated && <Navbar user={user} onLogout={handleLogout} />}
        <Routes>
          <Route 
            path="/login" 
            element={
              isAuthenticated ? <Navigate to="/dashboard" /> : <Login onLogin={handleLogin} />
            } 
          />
          <Route 
            path="/dashboard" 
            element={
              isAuthenticated ? <Dashboard /> : <Navigate to="/login" />
            } 
          />
          <Route 
            path="/inventory" 
            element={
              isAuthenticated ? <Inventory /> : <Navigate to="/login" />
            } 
          />
          <Route 
            path="/sales" 
            element={
              isAuthenticated ? <Sales /> : <Navigate to="/login" />
            } 
          />
          <Route 
            path="/space" 
            element={
              isAuthenticated ? <SpaceManagement /> : <Navigate to="/login" />
            } 
          />
          <Route 
            path="/forecasting" 
            element={
              isAuthenticated ? <Forecasting /> : <Navigate to="/login" />
            } 
          />
          <Route 
            path="/analytics" 
            element={
              isAuthenticated ? <Analytics /> : <Navigate to="/login" />
            } 
          />
          <Route 
            path="/import" 
            element={
              isAuthenticated ? <DataImport /> : <Navigate to="/login" />
            } 
          />
          <Route path="/" element={<Navigate to={isAuthenticated ? "/dashboard" : "/login"} />} />
        </Routes>
      </div>
    </Router>
  )
}

export default App

