import { Suspense } from 'react'
import { createBrowserRouter, createHashRouter } from 'react-router-dom'
import App from '@/App'
import { routes } from './routes'

interface RouterConfig {
  historyMode?: 'hash' | 'history'
  basename?: string
}

export function createRouter(config: RouterConfig = {}) {
  const create = config.historyMode === 'hash' ? createHashRouter : createBrowserRouter
  const basename = config.basename || import.meta.env.BASE_URL
  const loading = <p role="status">正在加载…</p>

  return create([
    {
      path: '/',
      element: <Suspense fallback={loading}><App /></Suspense>,
      hydrateFallbackElement: loading,
      children: routes,
    },
  ], { basename })
}
