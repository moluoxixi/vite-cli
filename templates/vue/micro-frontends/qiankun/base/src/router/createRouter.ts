import type { RouteRecordRaw } from 'vue-router'
import { qiankunWindow } from 'vite-plugin-qiankun/dist/helper'
import { createRouter, createWebHistory } from 'vue-router'

export const showNavigation = !qiankunWindow.__POWERED_BY_QIANKUN__

export interface RouterOptions extends Record<string, unknown> {
  activeRule?: unknown
  data?: { activeRule?: unknown }
}

export function createAppRouter(routes: RouteRecordRaw[], options: RouterOptions) {
  const rule = options.activeRule ?? options.data?.activeRule
  const base = typeof rule === 'string' && rule.trim()
    ? `/${rule.trim().replace(/^\/+|\/+$/g, '')}`
    : import.meta.env.BASE_URL

  return createRouter({
    history: createWebHistory(base),
    routes: [
      { path: '/', redirect: '/home' },
      ...routes,
    ],
  })
}
