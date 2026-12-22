import type { RouteObject } from 'react-router-dom'
import { Navigate } from 'react-router-dom'
import pageRoutes from '~react-pages'

export const routes: RouteObject[] = [
  { index: true, element: <Navigate to="/home" replace /> },
  ...pageRoutes,
]
