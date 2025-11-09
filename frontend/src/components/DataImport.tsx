import { useState } from 'react'
import { motion } from 'framer-motion'
import axios from 'axios'
import { Upload, FileSpreadsheet, CheckCircle, AlertCircle, Download } from 'lucide-react'
import './DataImport.css'

const DataImport = () => {
  const [importType, setImportType] = useState<'products' | 'inventory' | 'sales'>('products')
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0])
      setResult(null)
      setError(null)
    }
  }

  const handleUpload = async () => {
    if (!file) {
      setError('Please select a file')
      return
    }

    setUploading(true)
    setError(null)
    setResult(null)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const endpoint = `http://localhost:8001/api/import/${importType}`
      const response = await axios.post(endpoint, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })

      setResult(response.data)
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Upload failed. Please check your file format.')
    } finally {
      setUploading(false)
    }
  }

  const downloadTemplate = () => {
    let csvContent = ''
    let filename = ''

    if (importType === 'products') {
      filename = 'products_template.csv'
      csvContent = 'name,sku,category,unit_price,reorder_point,optimal_shelf_space\n'
      csvContent += 'Organic Milk - Gallon,HEB-MILK-001,Dairy,4.99,50,12.5\n'
      csvContent += 'Whole Wheat Bread,HEB-BREAD-002,Bakery,2.99,75,8.0\n'
    } else if (importType === 'inventory') {
      filename = 'inventory_template.csv'
      csvContent = 'sku,quantity,location\n'
      csvContent += 'HEB-MILK-001,45,Shelf A1\n'
      csvContent += 'HEB-BREAD-002,120,Shelf B2\n'
    } else if (importType === 'sales') {
      filename = 'sales_template.csv'
      csvContent = 'sku,quantity_sold,sale_date,revenue,location\n'
      csvContent += 'HEB-MILK-001,5,2024-01-15,24.95,Main Store\n'
      csvContent += 'HEB-BREAD-002,3,2024-01-15,8.97,Main Store\n'
    }

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    window.URL.revokeObjectURL(url)
  }

  return (
    <div className="data-import-container">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="import-header"
      >
        <h1>Data Import</h1>
        <p>Import products, inventory, or sales data from CSV or Excel files</p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="import-card glossy-card"
      >
        <div className="import-type-selector">
          <button
            className={importType === 'products' ? 'active' : ''}
            onClick={() => {
              setImportType('products')
              setFile(null)
              setResult(null)
              setError(null)
            }}
          >
            Products
          </button>
          <button
            className={importType === 'inventory' ? 'active' : ''}
            onClick={() => {
              setImportType('inventory')
              setFile(null)
              setResult(null)
              setError(null)
            }}
          >
            Inventory
          </button>
          <button
            className={importType === 'sales' ? 'active' : ''}
            onClick={() => {
              setImportType('sales')
              setFile(null)
              setResult(null)
              setError(null)
            }}
          >
            Sales History
          </button>
        </div>

        <div className="import-info">
          <h3>
            {importType === 'products' && 'Import Products'}
            {importType === 'inventory' && 'Import Inventory'}
            {importType === 'sales' && 'Import Sales History'}
          </h3>
          <p>
            {importType === 'products' &&
              'Upload a CSV or Excel file with columns: name, sku, category, unit_price, reorder_point, optimal_shelf_space'}
            {importType === 'inventory' &&
              'Upload a CSV or Excel file with columns: sku, quantity, location'}
            {importType === 'sales' &&
              'Upload a CSV or Excel file with columns: sku, quantity_sold, sale_date, revenue (optional), location (optional)'}
          </p>
        </div>

        <div className="file-upload-area">
          <input
            type="file"
            id="file-input"
            accept=".csv,.xlsx,.xls"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />
          <label htmlFor="file-input" className="file-input-label">
            <FileSpreadsheet size={32} />
            <div>
              {file ? (
                <span className="file-name">{file.name}</span>
              ) : (
                <>
                  <span>Click to select file</span>
                  <small>CSV or Excel (.csv, .xlsx, .xls)</small>
                </>
              )}
            </div>
          </label>
        </div>

        <div className="import-actions">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={downloadTemplate}
            className="template-button"
          >
            <Download size={18} />
            Download Template
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleUpload}
            disabled={!file || uploading}
            className="upload-button glossy-button"
          >
            <Upload size={18} />
            {uploading ? 'Uploading...' : 'Upload File'}
          </motion.button>
        </div>

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="error-message"
          >
            <AlertCircle size={20} />
            <span>{error}</span>
          </motion.div>
        )}

        {result && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="success-message"
          >
            <CheckCircle size={20} />
            <div>
              <strong>{result.message}</strong>
              {result.errors && result.errors.length > 0 && (
                <div className="import-errors">
                  <p>Errors encountered:</p>
                  <ul>
                    {result.errors.slice(0, 5).map((err: string, idx: number) => (
                      <li key={idx}>{err}</li>
                    ))}
                    {result.errors.length > 5 && (
                      <li>... and {result.errors.length - 5} more errors</li>
                    )}
                  </ul>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="import-tips glossy-card"
      >
        <h3>💡 Tips for Realistic Data</h3>
        <ul>
          <li>
            <strong>Products:</strong> Include realistic SKUs, prices, and shelf space requirements
          </li>
          <li>
            <strong>Inventory:</strong> Match quantities to actual store capacity and sales patterns
          </li>
          <li>
            <strong>Sales:</strong> Include date ranges covering at least 30-90 days for accurate forecasting
          </li>
          <li>
            <strong>Data Sources:</strong> Use real retail data from POS systems, inventory management
            software, or market research
          </li>
          <li>
            <strong>Run Data Generator:</strong> Use <code>python backend/generate_realistic_data.py</code>{' '}
            to create sample sales history with seasonal patterns
          </li>
        </ul>
      </motion.div>
    </div>
  )
}

export default DataImport

