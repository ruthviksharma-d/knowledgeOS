import React from 'react'
import ReactDOM from 'react-dom/client'
import { Providers } from './app/Providers'
import { AppRouter } from './app/Router'
import { ErrorBoundary } from './app/ErrorBoundary'
import './styles/globals.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <Providers>
        <AppRouter />
      </Providers>
    </ErrorBoundary>
  </React.StrictMode>
)
