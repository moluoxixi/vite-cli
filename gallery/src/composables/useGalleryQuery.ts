import type { GalleryFilters, ToggleFilter } from '@/types'

import { BOOLEAN_FEATURES } from '@cli/core/capabilities'
import { reactive, ref, watch } from 'vue'

const TOGGLE_VALUES = new Set<ToggleFilter>(['all', 'on', 'off'])
export const GALLERY_PAGE_SIZES = [10, 20, 50] as const

export const DEFAULT_FILTERS: GalleryFilters = {
  search: '',
  framework: '',
  uiLibrary: '',
  runtime: '',
  routeMode: '',
  packageManager: '',
  store: 'all',
  tailwind: 'all',
  i18n: 'all',
  sentry: 'all',
  eslint: 'all',
  husky: 'all',
}

export function useGalleryQuery() {
  const params = new URLSearchParams(window.location.search)
  const filters = reactive<GalleryFilters>({
    ...DEFAULT_FILTERS,
    search: params.get('q') || '',
    framework: params.get('framework') || '',
    uiLibrary: params.get('ui') || '',
    runtime: params.get('runtime') || '',
    routeMode: params.get('route') || '',
    packageManager: params.get('pm') || '',
  })
  for (const key of BOOLEAN_FEATURES) {
    filters[key] = readToggle(params, key)
  }
  const page = ref(readPositiveInteger(params.get('page'), 1))
  const pageSize = ref(readGalleryPageSize(params.get('size')))

  watch(filters, () => {
    page.value = 1
    syncQuery(filters, page.value, pageSize.value)
  }, { deep: true })
  watch(pageSize, () => {
    page.value = 1
  })
  watch([page, pageSize], () => syncQuery(filters, page.value, pageSize.value))

  function resetFilters(): void {
    Object.assign(filters, DEFAULT_FILTERS)
  }

  return { filters, page, pageSize, resetFilters }
}

export function readGalleryPageSize(value: string | null): number {
  const parsed = Number(value)
  return GALLERY_PAGE_SIZES.includes(parsed as typeof GALLERY_PAGE_SIZES[number]) ? parsed : 10
}

function readToggle(params: URLSearchParams, key: string): ToggleFilter {
  const value = params.get(key) as ToggleFilter | null
  return value && TOGGLE_VALUES.has(value) ? value : 'all'
}

function readPositiveInteger(value: string | null, fallback: number): number {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

function syncQuery(filters: GalleryFilters, page: number, pageSize: number): void {
  const params = new URLSearchParams()
  setWhen(params, 'q', filters.search)
  setWhen(params, 'framework', filters.framework)
  setWhen(params, 'ui', filters.uiLibrary)
  setWhen(params, 'runtime', filters.runtime)
  setWhen(params, 'route', filters.routeMode)
  setWhen(params, 'pm', filters.packageManager)
  for (const key of BOOLEAN_FEATURES) {
    setWhen(params, key, filters[key] === 'all' ? '' : filters[key])
  }
  setWhen(params, 'page', page === 1 ? '' : String(page))
  setWhen(params, 'size', pageSize === 10 ? '' : String(pageSize))
  const query = params.toString()
  window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}`)
}

function setWhen(params: URLSearchParams, key: string, value: string): void {
  if (value) {
    params.set(key, value)
  }
}
