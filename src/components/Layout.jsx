import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Layout as AntLayout, Menu } from 'antd'
import { CarOutlined, ShoppingOutlined, ThunderboltOutlined } from '@ant-design/icons'
import cmtilogo from '../assets/waitro-member-cmti.png'

const { Sider, Content } = AntLayout

const Layout = ({ children }) => {
  const [collapsed, setCollapsed] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  const menuItems = [
    {
      key: '/vehicles',
      icon: <CarOutlined />,
      label: 'Vehicles',
    },
    {
      key: '/products',
      icon: <ShoppingOutlined />,
      label: 'Products',
    },
    {
      key: '/optimize',
      icon: <ThunderboltOutlined />,
      label: 'Optimize',
    },
  ]

  const handleMenuClick = ({ key }) => {
    navigate(key)
  }

  return (
    <AntLayout className="min-h-screen">
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        theme="light"
        className="shadow-lg"
        width={250}
      >
        <div className="h-20 flex items-center justify-center border-b border-gray-200 px-4">
          <img
            src={cmtilogo}
            alt="CMTI logo"
            className={`transition-all duration-200 ${collapsed ? 'h-6' : 'h-10'}`}
          />
        </div>
        <Menu
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={handleMenuClick}
          className="h-full pt-4"
        />
      </Sider>
      <AntLayout className="bg-gray-50">
        <Content className="m-6 bg-white rounded-lg shadow-sm p-6 overflow-auto">
          {children}
        </Content>
      </AntLayout>
    </AntLayout>
  )
}

export default Layout

