import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import { DataProvider } from './context/DataContext'
import { ToastProvider } from './components/ui'
import { school } from './config'
import './index.css'

document.title = school.name + (school.tagline ? ' — ' + school.tagline : '')
if (school.logo) { const l = document.querySelector("link[rel='icon']") || document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'icon' })); l.href = school.logo }

class ErrorBoundary extends React.Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  render() {
    if (!this.state.error) return this.props.children
    return <div style={{ padding: 32, fontFamily: 'sans-serif' }}><h2>Something went wrong</h2><pre style={{ whiteSpace: 'pre-wrap', color: '#b91c1c' }}>{String(this.state.error?.stack || this.state.error)}</pre><button onClick={() => { localStorage.clear(); location.href = '/' }}>Reset and reload</button></div>
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
    <HashRouter>
      <AuthProvider>
        <ToastProvider>
          <DataProvider>
            <App />
          </DataProvider>
        </ToastProvider>
      </AuthProvider>
    </HashRouter>
    </ErrorBoundary>
  </React.StrictMode>,
)
