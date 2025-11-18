import { useState, useEffect } from 'react'
import { Form, Input, InputNumber, Button, Table, Space, Modal, message, Spin } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import axios from 'axios'

const API_BASE_URL = 'http://10.1.1.13:8000'

const VehiclesPage = () => {
  const [form] = Form.useForm()
  const [vehicles, setVehicles] = useState([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingVehicle, setEditingVehicle] = useState(null)
  const [loading, setLoading] = useState(false)

  // Fetch vehicles on component mount
  useEffect(() => {
    fetchVehicles()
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

  const handleAdd = () => {
    setIsModalOpen(true)
    setEditingVehicle(null)
    form.resetFields()
  }

  const handleEdit = (vehicle) => {
    setEditingVehicle(vehicle)
    // Convert string values to numbers for InputNumber components
    form.setFieldsValue({
      ...vehicle,
      weight: vehicle.weight ? parseFloat(vehicle.weight) : undefined,
      length: vehicle.length ? parseFloat(vehicle.length) : undefined,
      breadth: vehicle.breadth ? parseFloat(vehicle.breadth) : undefined,
      height: vehicle.height ? parseFloat(vehicle.height) : undefined,
    })
    setIsModalOpen(true)
  }

  const handleDelete = (vehicleId) => {
    Modal.confirm({
      title: 'Are you sure you want to delete this vehicle?',
      content: 'This action cannot be undone.',
      okText: 'Yes, Delete',
      okType: 'danger',
      cancelText: 'Cancel',
      onOk: async () => {
        try {
          await axios.delete(`${API_BASE_URL}/vehicles/${vehicleId}`)
          message.success('Vehicle deleted successfully')
          fetchVehicles() // Refresh the list
        } catch (error) {
          message.error('Failed to delete vehicle: ' + (error.response?.data?.detail || error.message))
          console.error('Error deleting vehicle:', error)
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

      if (editingVehicle) {
        // Update existing vehicle
        const response = await axios.put(
          `${API_BASE_URL}/vehicles/${editingVehicle.id}`,
          payload
        )
        message.success('Vehicle updated successfully')
        fetchVehicles() // Refresh the list
      } else {
        // Create new vehicle
        await axios.post(`${API_BASE_URL}/vehicles/`, payload)
        message.success('Vehicle added successfully')
        fetchVehicles() // Refresh the list
      }
      
      setIsModalOpen(false)
      form.resetFields()
      setEditingVehicle(null)
    } catch (error) {
      if (error.errorFields) {
        // Validation error
        console.error('Validation failed:', error)
      } else {
        // API error
        message.error(
          `Failed to ${editingVehicle ? 'update' : 'create'} vehicle: ` + 
          (error.response?.data?.detail || error.message)
        )
        console.error('Error saving vehicle:', error)
      }
    }
  }

  const handleCancel = () => {
    setIsModalOpen(false)
    form.resetFields()
    setEditingVehicle(null)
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
        <h1 className="text-3xl font-bold text-gray-800">Vehicles</h1>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          size="large"
          onClick={handleAdd}
          className="bg-blue-600 hover:bg-blue-700"
        >
          Add Vehicle
        </Button>
      </div>

      <Spin spinning={loading}>
        <Table
          columns={columns}
          dataSource={vehicles}
          pagination={{ pageSize: 10 }}
          className="mt-4"
          scroll={{ x: 'max-content' }}
        />
      </Spin>

      <Modal
        title={editingVehicle ? 'Edit Vehicle' : 'Add Vehicle'}
        open={isModalOpen}
        onOk={handleSubmit}
        onCancel={handleCancel}
        okText={editingVehicle ? 'Update' : 'Add'}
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
            rules={[{ required: true, message: 'Please enter vehicle name' }]}
          >
            <Input placeholder="Enter vehicle name" size="large" />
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

export default VehiclesPage

