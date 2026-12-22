import type { RouterOptions } from '@/router/createRouter'
import { createAppRouter } from '@/router/createRouter'
import { routes } from './routes'

export default function getRouter(options: RouterOptions = {}) {
  return createAppRouter(routes, options)
}
