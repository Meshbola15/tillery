import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { ToastProvider } from './components/Toast'

const Overview = lazy(() => import('./pages/Overview'))
const Orders = lazy(() => import('./pages/Orders'))
const OrderAnalytics = lazy(() => import('./pages/Analytics'))
const Products = lazy(() => import('./pages/Products'))
const ProductEdit = lazy(() => import('./pages/ProductEdit'))
const Customers = lazy(() => import('./pages/Customers'))
const Marketing = lazy(() => import('./pages/Marketing'))
const Reports = lazy(() => import('./pages/Reports'))
const Settings = lazy(() => import('./pages/Settings'))
const Login = lazy(() => import('./pages/Login'))

export default function App() {
  return (
    <ToastProvider>
      <Suspense fallback={<div style={{ minHeight: '100vh', background: 'var(--c-f2f2f2)' }} />}>
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/orders/analytics" element={<OrderAnalytics />} />
          <Route path="/products" element={<Products />} />
          <Route path="/products/:slug" element={<ProductEdit />} />
          <Route path="/customers" element={<Customers />} />
          <Route path="/marketing" element={<Marketing />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/login" element={<Login />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </ToastProvider>
  )
}
