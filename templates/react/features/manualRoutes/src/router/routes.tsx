import type { RouteObject } from 'react-router-dom'

export const routes: RouteObject[] = [
  {
    index: true,
    lazy: async () => ({ Component: (await import('@/pages/home')).default }),
  },
  {
    path: 'about',
    lazy: async () => ({ Component: (await import('@/pages/about')).default }),
  },
  {
    path: 'guide',
    lazy: async () => ({ Component: (await import('@/pages/guide')).default }),
    children: [
      {
        path: 'advanced',
        lazy: async () => ({ Component: (await import('@/pages/guide/advanced')).default }),
        children: [
          {
            path: 'topic',
            lazy: async () => ({ Component: (await import('@/pages/guide/advanced/topic')).default }),
          },
        ],
      },
    ],
  },
]
