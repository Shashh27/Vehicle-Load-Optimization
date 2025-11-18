import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import VehiclesPage from './pages/VehiclesPage'
import ProductsPage from './pages/ProductsPage'
import OptimizePage from './pages/OptimizePage'

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/vehicles" replace />} />
          <Route path="/vehicles" element={<VehiclesPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/optimize" element={<OptimizePage />} />
        </Routes>
      </Layout>
    </Router>
  )
}

export default App

