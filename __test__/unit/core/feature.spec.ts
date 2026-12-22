import { describe, expect, it } from 'vitest'
import { resolveTemplateLayers } from '@/core/feature'
import { normalizeProjectConfig } from '@/core/projectConfig'
import type { ProjectConfigType } from '@/types'

function layers(overrides: Partial<ProjectConfigType> = {}) {
  return resolveTemplateLayers(normalizeProjectConfig({
    projectName: 'demo',
    description: '',
    author: '',
    targetDir: 'demo',
    framework: 'vue',
    routeMode: 'pageRoutes',
    uiLibrary: 'none',
    packageManager: 'pnpm',
    store: false,
    tailwind: false,
    sentry: false,
    i18n: false,
    husky: false,
    eslint: false,
    microFrontend: false,
    ...overrides,
  }))
}

describe('resolveTemplateLayers', () => {
  it('最小项目仅使用基础层与路由层', () => {
    expect(layers()).toEqual(['common/base', 'vue/base', 'vue/features/pageRoutes'])
    expect(layers({ framework: 'react', routeMode: 'manualRoutes' }))
      .toEqual(['common/base', 'react/base', 'react/features/manualRoutes'])
  })

  it('启用全部功能时按公共、框架、运行时的顺序合并', () => {
    expect(layers({
      husky: true,
      uiLibrary: 'element-plus',
      i18n: true,
      microFrontendEngine: 'qiankun',
      microFrontend: true,
      sentry: true,
      tailwind: true,
      eslint: true,
      store: true,
    })).toEqual([
      'common/base',
      'vue/base',
      'common/features/tailwind',
      'common/features/i18n',
      'common/features/sentry',
      'common/features/eslint',
      'common/features/husky',
      'common/features/lint-staged',
      'vue/features/pinia',
      'vue/features/pageRoutes',
      'vue/features/i18n',
      'vue/features/sentry',
      'vue/features/eslint',
      'vue/features/element-plus',
      'vue/micro-frontends/qiankun/base',
    ])
  })

  it('根据框架派生状态库和 UI，忽略无关属性', () => {
    const extra = { 'unexpectedDir': '../../other', 'element-plus': true }
    expect(layers({ ...extra, framework: 'react', store: true, uiLibrary: 'ant-design', husky: true }))
      .toEqual([
        'common/base',
        'react/base',
        'common/features/husky',
        'react/features/zustand',
        'react/features/pageRoutes',
        'react/features/ant-design',
      ])
  })

  it('单独使用 ESLint 时不依赖 Git Hooks', () => {
    expect(layers({ eslint: true })).toEqual([
      'common/base',
      'vue/base',
      'common/features/eslint',
      'vue/features/pageRoutes',
      'vue/features/eslint',
    ])
  })
})
