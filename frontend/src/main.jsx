import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

// Initialize performance monitoring and analytics (with error handling)
try {
  import('./utils/analytics')
    .then(({ initAnalytics }) => {
      initAnalytics()
    })
    .catch(error => {
      console.warn('Analytics initialization skipped:', error.message)
    })
} catch (error) {
  console.warn('Analytics module not found')
}

// Ensure fresh updates are loaded immediately without serving stale cached builds
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then(registrations => {
      for (const registration of registrations) {
        registration.unregister().catch(() => {})
      }
    })
    .catch(() => {})

  if ('caches' in window) {
    caches
      .keys()
      .then(keys => {
        for (const key of keys) {
          caches.delete(key).catch(() => {})
        }
      })
      .catch(() => {})
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
