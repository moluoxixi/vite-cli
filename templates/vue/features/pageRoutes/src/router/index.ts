import type { RouterOptions } from '@/router/createRouter'
import routes from '~pages'
import { createAppRouter } from '@/router/createRouter'

export default function getRouter(options: RouterOptions = {}) {
  return createAppRouter(routes, options)
}
