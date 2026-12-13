import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base './' keeps every asset path relative, so the build works from any
// folder on any static host (GitHub Pages project sites, Netlify, S3...).
export default defineConfig({
  base: './',
  plugins: [react()],
})
