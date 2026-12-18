import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router'
import { ToastProvider } from './components/Toast'
import { introReady } from './lib/intro'
import { justSignedOut, useSignedIn } from './lib/session'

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

/** Opens the preloader once the first page has rendered. */
function IntroReady() {
  useEffect(() => { void introReady() }, [])
  return null
}

/** Every page but the login needs a session; remember where they were headed. */
function Private() {
  const loc = useLocation()
  if (useSignedIn()) return <Outlet />
  return <Navigate to="/login" replace state={justSignedOut() ? null : { from: loc.pathname + loc.search }} />
}

function LoginRoute() {
  const from = (useLocation().state as { from?: string } | null)?.from
  return useSignedIn() ? <Navigate to={from ?? '/'} replace /> : <Login />
}

export default function App() {
  return (
    <ToastProvider>
      <Suspense fallback={<div style={{ minHeight: '100vh', background: 'var(--c-f2f2f2)' }} />}>
        <Routes>
          <Route path="/login" element={<LoginRoute />} />
          <Route element={<Private />}>
            <Route path="/" element={<Overview />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/orders/analytics" element={<OrderAnalytics />} />
            <Route path="/products" element={<Products />} />
            <Route path="/products/:slug" element={<ProductEdit />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/marketing" element={<Marketing />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
        <IntroReady />
      </Suspense>
    </ToastProvider>
  )
}
