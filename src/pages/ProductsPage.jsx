import { useState, useEffect } from 'react'
import { Form, Input, InputNumber, Button, Table, Space, Modal, message, Spin } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import axios from 'axios'

const API_BASE_URL = 'http://10.1.1.13:8000'

const ProductsPage = () => {
  const [form] = Form.useForm()
  const [products, setProducts] = useState([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [loading, setLoading] = useState(false)

  // Fetch products on component mount
  useEffect(() => {
    fetchProducts()
  }, [])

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

  const handleAdd = () => {
    setIsModalOpen(true)
    setEditingProduct(null)
    form.resetFields()
  }

  const handleEdit = (product) => {
    setEditingProduct(product)
    // Convert string values to numbers for InputNumber components
    form.setFieldsValue({
      ...product,
      weight: product.weight ? parseFloat(product.weight) : undefined,
      length: product.length ? parseFloat(product.length) : undefined,
      breadth: product.breadth ? parseFloat(product.breadth) : undefined,
      height: product.height ? parseFloat(product.height) : undefined,
    })
    setIsModalOpen(true)
  }

  const handleDelete = (productId) => {
    Modal.confirm({
      title: 'Are you sure you want to delete this product?',
      content: 'This action cannot be undone.',
      okText: 'Yes, Delete',
      okType: 'danger',
      cancelText: 'Cancel',
      onOk: async () => {
        try {
          await axios.delete(`${API_BASE_URL}/products/${productId}`)
          message.success('Product deleted successfully')
          fetchProducts() // Refresh the list
        } catch (error) {
          message.error('Failed to delete product: ' + (error.response?.data?.detail || error.message))
          console.error('Error deleting product:', error)
        }
      },
    })
  }

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields()
      
      // Convert numbers to strings as API expects strings
      const payload = {
        name: values.name,
        weight: String(values.weight),
        length: String(values.length),
        breadth: String(values.breadth),
        height: String(values.height),
      }

      if (editingProduct) {
        // Update existing product
        await axios.put(
          `${API_BASE_URL}/products/${editingProduct.id}`,
          payload
        )
        message.success('Product updated successfully')
        fetchProducts() // Refresh the list
      } else {
        // Create new product
        await axios.post(`${API_BASE_URL}/products/`, payload)
        message.success('Product added successfully')
        fetchProducts() // Refresh the list
      }
      
      setIsModalOpen(false)
      form.resetFields()
      setEditingProduct(null)
    } catch (error) {
      if (error.errorFields) {
        // Validation error
        console.error('Validation failed:', error)
      } else {
        // API error
        message.error(
          `Failed to ${editingProduct ? 'update' : 'create'} product: ` + 
          (error.response?.data?.detail || error.message)
        )
        console.error('Error saving product:', error)
      }
    }
  }

  const handleCancel = () => {
    setIsModalOpen(false)
    form.resetFields()
    setEditingProduct(null)
  }

  const columns = [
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
      title: 'Actions',
      key: 'actions',
      fixed: 'right',
      render: (_, record) => (
        <Space size="middle">
          <Button
            type="primary"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            Edit
          </Button>
          <Button
            type="primary"
            danger
            icon={<DeleteOutlined />}
            onClick={() => handleDelete(record.id)}
          >
            Delete
          </Button>
        </Space>
      ),
    },
  ]

  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Products</h1>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          size="large"
          onClick={handleAdd}
          className="bg-green-600 hover:bg-green-700"
        >
          Add Product
        </Button>
      </div>

      <Spin spinning={loading}>
        <Table
          columns={columns}
          dataSource={products}
          pagination={{ pageSize: 10 }}
          className="mt-4"
          scroll={{ x: 'max-content' }}
        />
      </Spin>

      <Modal
        title={editingProduct ? 'Edit Product' : 'Add Product'}
        open={isModalOpen}
        onOk={handleSubmit}
        onCancel={handleCancel}
        okText={editingProduct ? 'Update' : 'Add'}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          className="mt-4"
        >
          <Form.Item
            name="name"
            label="Name"
            rules={[{ required: true, message: 'Please enter product name' }]}
          >
            <Input placeholder="Enter product name" size="large" />
          </Form.Item>

          <div className="grid grid-cols-2 gap-4">
            <Form.Item
              name="weight"
              label="Weight (kg)"
              rules={[{ required: true, message: 'Please enter weight' }]}
            >
              <InputNumber
                placeholder="Weight"
                style={{ width: '100%' }}
                size="large"
                min={0}
                step={0.01}
              />
            </Form.Item>

            <Form.Item
              name="length"
              label="Length (m)"
              rules={[{ required: true, message: 'Please enter length' }]}
            >
              <InputNumber
                placeholder="Length"
                style={{ width: '100%' }}
                size="large"
                min={0}
                step={0.01}
              />
            </Form.Item>

            <Form.Item
              name="breadth"
              label="Breadth (m)"
              rules={[{ required: true, message: 'Please enter breadth' }]}
            >
              <InputNumber
                placeholder="Breadth"
                style={{ width: '100%' }}
                size="large"
                min={0}
                step={0.01}
              />
            </Form.Item>

            <Form.Item
              name="height"
              label="Height (m)"
              rules={[{ required: true, message: 'Please enter height' }]}
            >
              <InputNumber
                placeholder="Height"
                style={{ width: '100%' }}
                size="large"
                min={0}
                step={0.01}
              />
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </div>
  )
}

export default ProductsPage

