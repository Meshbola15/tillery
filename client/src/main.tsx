import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import './styles/theme.css'
import './styles/global.css'
import './styles/motion.css'
import './styles/responsive.css'
import './styles/navigation.css'
import App from './App.tsx'
import { initSmoothScroll } from './lib/motion'
import 'lenis/dist/lenis.css'

initSmoothScroll()

// HashRouter (/#/orders) so deep links and refreshes work on any static host
// without server-side rewrites.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
)
