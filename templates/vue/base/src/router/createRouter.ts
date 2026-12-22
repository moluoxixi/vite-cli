import type { RouteRecordRaw } from 'vue-router'
import { createRouter, createWebHistory } from 'vue-router'

export const showNavigation = true

export interface RouterOptions {
  base?: string
}

export function createAppRouter(routes: RouteRecordRaw[], options: RouterOptions) {
  return createRouter({
    history: createWebHistory(options.base || import.meta.env.BASE_URL),
    routes: [
      { path: '/', redirect: '/home' },
      ...routes,
      { path: '/:pathMatch(.*)*', redirect: '/home' },
    ],
  })
}
