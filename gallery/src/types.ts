import type { BOOLEAN_FEATURES } from '@cli/core/capabilities'

export type ToggleFilter = 'all' | 'on' | 'off'
export type GalleryFeature = typeof BOOLEAN_FEATURES[number]

export interface GalleryFilters extends Record<GalleryFeature, ToggleFilter> {
  search: string
  framework: string
  uiLibrary: string
  runtime: string
  routeMode: string
  packageManager: string
}

export interface GalleryFilterOptions {
  frameworks: string[]
  uiLibraries: string[]
  runtimes: string[]
  routeModes: string[]
  packageManagers: string[]
}
