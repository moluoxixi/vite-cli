import type { TemplateGalleryEntry } from '@cli/core/templateGallery'
import type { GalleryFeature, GalleryFilterOptions, GalleryFilters } from '@/types'

import { BOOLEAN_FEATURES } from '@cli/core/capabilities'

export const FEATURE_LABELS: Record<GalleryFeature, string> = {
  store: '状态管理',
  tailwind: 'Tailwind',
  i18n: 'i18n',
  sentry: 'Sentry',
  eslint: 'ESLint',
  husky: 'Husky',
}

const LABELS: Record<string, string> = {
  'vue': 'Vue 3',
  'react': 'React',
  'element-plus': 'Element Plus',
  'ant-design': 'Ant Design',
  'none': '无组件库',
  'standard': 'Standard',
  'qiankun': 'qiankun',
  'pageRoutes': '文件系统路由',
  'manualRoutes': '手动路由',
  'yarn': 'Yarn',
}

export function displayLabel(value: string): string {
  return LABELS[value] || value
}

function featureEnabled(entry: TemplateGalleryEntry, key: GalleryFeature): boolean {
  // v1 清单没有这两个字段，生成的应用都包含状态库和 Tailwind。
  return entry.config[key] ?? (key === 'store' || key === 'tailwind')
}

export function featureLabels(entry: TemplateGalleryEntry): string[] {
  return BOOLEAN_FEATURES.filter(key => featureEnabled(entry, key)).map((key) => {
    if (key === 'store') {
      return entry.config.framework === 'vue' ? 'Pinia' : 'Zustand'
    }
    return FEATURE_LABELS[key]
  })
}

export function getEntryRuntime(entry: TemplateGalleryEntry): string {
  return entry.config.microFrontend
    ? entry.config.microFrontendEngine || 'micro-frontend'
    : 'standard'
}

export function filterGalleryEntries(
  entries: TemplateGalleryEntry[],
  filters: GalleryFilters,
): TemplateGalleryEntry[] {
  const search = filters.search.trim().toLowerCase()
  return entries.filter(entry =>
    (!filters.framework || entry.config.framework === filters.framework)
    && (!filters.uiLibrary || entry.config.uiLibrary === filters.uiLibrary)
    && (!filters.runtime || getEntryRuntime(entry) === filters.runtime)
    && (!filters.routeMode || entry.config.routeMode === filters.routeMode)
    && (!filters.packageManager || entry.config.packageManager === filters.packageManager)
    && BOOLEAN_FEATURES.every(key => filters[key] === 'all' || featureEnabled(entry, key) === (filters[key] === 'on'))
    && (!search || [
      entry.name,
      entry.slug,
      displayLabel(entry.config.framework),
      displayLabel(entry.config.uiLibrary),
      ...featureLabels(entry),
    ].some(text => text.toLowerCase().includes(search))),
  )
}

export function createGalleryFilterOptions(entries: TemplateGalleryEntry[]): GalleryFilterOptions {
  return {
    frameworks: unique(entries.map(entry => entry.config.framework)),
    uiLibraries: unique(entries.map(entry => entry.config.uiLibrary)),
    runtimes: unique(entries.map(getEntryRuntime)),
    routeModes: unique(entries.map(entry => entry.config.routeMode)),
    packageManagers: unique(entries.map(entry => entry.config.packageManager)),
  }
}

export function createArtifactUrl(relativePath: string, baseUrl: string): string {
  return new URL(relativePath, baseUrl).href
}

export function createStackBlitzLaunchUrl(entry: TemplateGalleryEntry, baseUrl: string): string {
  const launchUrl = new URL('stackblitz.html', baseUrl)
  launchUrl.searchParams.set('project', entry.urls.stackblitz)
  launchUrl.searchParams.set('openFile', entry.config.framework === 'vue' ? 'src/App.vue' : 'src/App.tsx')
  return launchUrl.href
}

export function formatBytes(value: number): string {
  if (value === 0) {
    return '待构建'
  }
  if (value < 1024 * 1024) {
    return `${Math.max(1, Math.round(value / 1024))} KB`
  }
  return `${(value / 1024 / 1024).toFixed(1)} MB`
}

function unique(values: string[]): string[] {
  return Array.from(new Set(values)).sort((left, right) => left.localeCompare(right))
}
