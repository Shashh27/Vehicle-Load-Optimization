import { useState, useEffect } from 'react'
import { Radio, Checkbox, InputNumber, Button, Table, Spin, message, Card, Typography, Tag } from 'antd'
import { ThunderboltOutlined, ArrowLeftOutlined } from '@ant-design/icons'
import axios from 'axios'
import TruckViewer from '../components/Viewer'

const API_BASE_URL = 'http://10.1.1.13:8000'

const OptimizePage = () => {
  const [vehicles, setVehicles] = useState([])
  const [products, setProducts] = useState([])
  const [selectedVehicle, setSelectedVehicle] = useState(null)
  const [selectedProducts, setSelectedProducts] = useState([])
  const [productQuantities, setProductQuantities] = useState({})
  const [loading, setLoading] = useState(false)
  const [optimizing, setOptimizing] = useState(false)
  const [optimizationResult, setOptimizationResult] = useState(null)
  const [showResultsView, setShowResultsView] = useState(false)

  // Fetch vehicles and products on component mount
  useEffect(() => {
    fetchVehicles()
    fetchProducts()
  }, [])

  const fetchVehicles = async () => {
    setLoading(true)
    try {
      const response = await axios.get(`${API_BASE_URL}/vehicles/`)
      // Add key property for Ant Design Table
      const vehiclesWithKey = response.data.map(vehicle => ({
        ...vehicle,
        key: vehicle.id
      }))
      setVehicles(vehiclesWithKey)
    } catch (error) {
      message.error('Failed to fetch vehicles: ' + (error.response?.data?.detail || error.message))
      console.error('Error fetching vehicles:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchProducts = async () => {
    setLoading(true)
    try {
      const response = await axios.get(`${API_BASE_URL}/products/`)
      // Add key property for Ant Design Table
      const productsWithKey = response.data.map(product => ({
        ...product,
        key: product.id
      }))
      setProducts(productsWithKey)
    } catch (error) {
      message.error('Failed to fetch products: ' + (error.response?.data?.detail || error.message))
      console.error('Error fetching products:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleVehicleChange = (vehicleId) => {
    setSelectedVehicle(vehicleId)
  }

  const handleProductChange = (productId, checked) => {
    if (checked) {
      setSelectedProducts([...selectedProducts, productId])
      // Initialize quantity to 1 if not set
      if (!productQuantities[productId]) {
        setProductQuantities({
          ...productQuantities,
          [productId]: 1
        })
      }
    } else {
      setSelectedProducts(selectedProducts.filter(id => id !== productId))
      // Remove quantity when product is unchecked
      const newQuantities = { ...productQuantities }
      delete newQuantities[productId]
      setProductQuantities(newQuantities)
    }
  }

  const handleSelectAll = (checked) => {
    if (checked) {
      const allProductIds = products.map(p => p.id)
      setSelectedProducts(allProductIds)
      // Initialize quantities for all products
      const newQuantities = { ...productQuantities }
      allProductIds.forEach(id => {
        if (!newQuantities[id]) {
          newQuantities[id] = 1
        }
      })
      setProductQuantities(newQuantities)
    } else {
      setSelectedProducts([])
      setProductQuantities({})
    }
  }

  const isAllSelected = products.length > 0 && selectedProducts.length === products.length
  const isIndeterminate = selectedProducts.length > 0 && selectedProducts.length < products.length

  const handleQuantityChange = (productId, value) => {
    setProductQuantities({
      ...productQuantities,
      [productId]: value || 1
    })
  }

  const handleOptimize = async () => {
    if (!selectedVehicle) {
      message.warning('Please select a vehicle')
      return
    }

    if (selectedProducts.length === 0) {
      message.warning('Please select at least one product')
      return
    }

    // Validate that all selected products have quantities
    const missingQuantities = selectedProducts.filter(id => !productQuantities[id] || productQuantities[id] < 1)
    if (missingQuantities.length > 0) {
      message.warning('Please enter valid quantities for all selected products')
      return
    }

    // Get selected vehicle and products data
    const vehicle = vehicles.find(v => v.id === selectedVehicle)
    const selectedProductsData = selectedProducts.map(productId => {
      const product = products.find(p => p.id === productId)
      return {
        name: product.name,
        weight: parseFloat(product.weight),
        length: parseFloat(product.length),
        breadth: parseFloat(product.breadth),
        height: parseFloat(product.height),
        quantity: productQuantities[productId]
      }
    })

    // Prepare optimization data in API format
    const optimizationData = {
      vehicle: {
        name: vehicle.name,
        weight: parseFloat(vehicle.weight),
        length: parseFloat(vehicle.length),
        breadth: parseFloat(vehicle.breadth),
        height: parseFloat(vehicle.height)
      },
      products: selectedProductsData
    }

    setOptimizing(true)
    try {
      const response = await axios.post(`${API_BASE_URL}/api/optimize`, optimizationData, {
        headers: {
          'Content-Type': 'application/json',
          'accept': 'application/json'
        }
      })

      // Transform API response to Viewer format
      const vehicleDimensions = [
        parseFloat(vehicle.length) * 1000, // Convert m to mm
        parseFloat(vehicle.breadth) * 1000,
        parseFloat(vehicle.height) * 1000
      ]

      // Transform packed_items to Viewer format
      // API returns dimensions and position in meters (same as input), convert to mm
      const packedItems = response.data.packed_items.map(item => ({
        product: item.product_name,
        position: item.position.map(p => p * 1000), // Convert m to mm
        dimensions: item.dimensions.map(d => d * 1000), // Convert m to mm
        weight: item.weight
      }))

      setOptimizationResult({
        vehicle: {
          dimensions: vehicleDimensions
        },
        packedItems: packedItems,
        utilization: response.data.utilization,
        summary: response.data.summary,
        elapsedTime: response.data.elapsed_time
      })

      setShowResultsView(true)
      message.success('Optimization completed successfully!')
    } catch (error) {
      message.error('Failed to optimize: ' + (error.response?.data?.detail || error.message))
      console.error('Error optimizing:', error)
      setOptimizationResult(null)
    } finally {
      setOptimizing(false)
    }
  }

  // Vehicle table columns
  const vehicleColumns = [
    {
      title: 'Select',
      key: 'select',
      width: 100,
      render: (_, record) => (
        <Radio
          checked={selectedVehicle === record.id}
          onChange={() => handleVehicleChange(record.id)}
        />
      ),
    },
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      sorter: (a, b) => a.id - b.id,
      width: 80,
    },
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      sorter: (a, b) => a.name?.localeCompare(b.name || '') || 0,
    },
    {
      title: 'Weight (kg)',
      dataIndex: 'weight',
      key: 'weight',
      sorter: (a, b) => parseFloat(a.weight || 0) - parseFloat(b.weight || 0),
    },
    {
      title: 'Length (m)',
      dataIndex: 'length',
      key: 'length',
      sorter: (a, b) => parseFloat(a.length || 0) - parseFloat(b.length || 0),
    },
    {
      title: 'Breadth (m)',
      dataIndex: 'breadth',
      key: 'breadth',
      sorter: (a, b) => parseFloat(a.breadth || 0) - parseFloat(b.breadth || 0),
    },
    {
      title: 'Height (m)',
      dataIndex: 'height',
      key: 'height',
      sorter: (a, b) => parseFloat(a.height || 0) - parseFloat(b.height || 0),
    },
  ]

  // Product table columns
  const productColumns = [
    {
      title: 'Select',
      key: 'select',
      width: 100,
      render: (_, record) => (
        <Checkbox
          checked={selectedProducts.includes(record.id)}
          onChange={(e) => handleProductChange(record.id, e.target.checked)}
        />
      ),
    },
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      sorter: (a, b) => a.id - b.id,
      width: 80,
    },
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      sorter: (a, b) => a.name?.localeCompare(b.name || '') || 0,
    },
    {
      title: 'Weight (kg)',
      dataIndex: 'weight',
      key: 'weight',
      sorter: (a, b) => parseFloat(a.weight || 0) - parseFloat(b.weight || 0),
    },
    {
      title: 'Length (m)',
      dataIndex: 'length',
      key: 'length',
      sorter: (a, b) => parseFloat(a.length || 0) - parseFloat(b.length || 0),
    },
    {
      title: 'Breadth (m)',
      dataIndex: 'breadth',
      key: 'breadth',
      sorter: (a, b) => parseFloat(a.breadth || 0) - parseFloat(b.breadth || 0),
    },
    {
      title: 'Height (m)',
      dataIndex: 'height',
      key: 'height',
      sorter: (a, b) => parseFloat(a.height || 0) - parseFloat(b.height || 0),
    },
    {
      title: 'Quantity',
      key: 'quantity',
      width: 150,
      render: (_, record) => {
        const isSelected = selectedProducts.includes(record.id)
        if (!isSelected) {
          return <span className="text-gray-400">-</span>
        }
        return (
          <InputNumber
            min={1}
            value={productQuantities[record.id] || 1}
            onChange={(value) => handleQuantityChange(record.id, value)}
            className="w-full"
            size="middle"
            precision={0}
            placeholder="Qty"
          />
        )
      },
    },
  ]

  // Show results view
  if (showResultsView && optimizationResult) {
    return (
      <div className="w-full">
        <div className="flex justify-between items-center mb-6">
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => setShowResultsView(false)}
            size="large"
            className="mb-4"
          >
            Back to Optimize
          </Button>
        </div>

        {/* Summary Card */}
        <Card className="mb-6" title="Optimization Summary">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>Summary</Typography.Text>
              <div style={{ marginTop: 8 }}>
                <Typography.Text strong style={{ fontSize: 16 }}>
                  {optimizationResult.summary}
                </Typography.Text>
              </div>
            </div>
            <div>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>Space Utilization</Typography.Text>
              <div style={{ marginTop: 8 }}>
                <Tag 
                  color={optimizationResult.utilization.space_utilization_percent >= 80 ? 'success' : 
                         optimizationResult.utilization.space_utilization_percent >= 60 ? 'warning' : 'error'}
                  style={{ fontSize: 16, padding: '4px 12px' }}
                >
                  {optimizationResult.utilization.space_utilization_percent}%
                </Tag>
              </div>
            </div>
            <div>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>Weight Utilization</Typography.Text>
              <div style={{ marginTop: 8 }}>
                <Tag 
                  color={optimizationResult.utilization.weight_utilization_percent >= 80 ? 'success' : 
                         optimizationResult.utilization.weight_utilization_percent >= 60 ? 'warning' : 'error'}
                  style={{ fontSize: 16, padding: '4px 12px' }}
                >
                  {optimizationResult.utilization.weight_utilization_percent}%
                </Tag>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
            <div>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>Items Packed</Typography.Text>
              <div style={{ marginTop: 4 }}>
                <Typography.Text strong>{optimizationResult.utilization.items_packed}</Typography.Text>
                <Typography.Text type="secondary"> / {optimizationResult.utilization.total_items_requested}</Typography.Text>
              </div>
            </div>
            <div>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>Occupied Volume</Typography.Text>
              <div style={{ marginTop: 4 }}>
                <Typography.Text strong>
                  {(optimizationResult.utilization.occupied_volume / 1000000).toFixed(2)} m³
                </Typography.Text>
              </div>
            </div>
            <div>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>Remaining Volume</Typography.Text>
              <div style={{ marginTop: 4 }}>
                <Typography.Text strong>
                  {(optimizationResult.utilization.remaining_volume / 1000000).toFixed(2)} m³
                </Typography.Text>
              </div>
            </div>
            <div>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>Elapsed Time</Typography.Text>
              <div style={{ marginTop: 4 }}>
                <Typography.Text strong>
                  {optimizationResult.elapsedTime.toFixed(3)}s
                </Typography.Text>
              </div>
            </div>
          </div>
        </Card>

        {/* Viewer */}
        <div style={{ height: 'calc(100vh - 300px)', minHeight: '600px' }}>
          <TruckViewer 
            vehicle={optimizationResult.vehicle}
            packedItems={optimizationResult.packedItems}
          />
        </div>
      </div>
    )
  }

  // Show optimize form/tables
  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Optimize</h1>
      </div>

      <Spin spinning={loading}>
        {/* Vehicles Table */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-700">Vehicles</h2>
          </div>
          <Table
            columns={vehicleColumns}
            dataSource={vehicles}
            pagination={{ pageSize: 10 }}
            className="mt-4"
            scroll={{ x: 'max-content' }}
            rowClassName={(record) => 
              selectedVehicle === record.id ? 'bg-blue-50' : ''
            }
          />
        </div>

        {/* Products Table */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-700">Products</h2>
            <Checkbox
              checked={isAllSelected}
              indeterminate={isIndeterminate}
              onChange={(e) => handleSelectAll(e.target.checked)}
              className="font-semibold"
            >
              Select All
            </Checkbox>
          </div>
          <Table
            columns={productColumns}
            dataSource={products}
            pagination={{ pageSize: 10 }}
            className="mt-4"
            scroll={{ x: 'max-content' }}
            rowClassName={(record) => 
              selectedProducts.includes(record.id) ? 'bg-blue-50' : ''
            }
          />
        </div>

        {/* Optimize Button */}
        <div className="flex justify-end mt-6">
          <Button
            type="primary"
            size="large"
            icon={<ThunderboltOutlined />}
            onClick={handleOptimize}
            loading={optimizing}
            className="bg-purple-600 hover:bg-purple-700 h-12 px-8 text-lg"
          >
            Optimize
          </Button>
        </div>
      </Spin>
    </div>
  )
}

export default OptimizePage

