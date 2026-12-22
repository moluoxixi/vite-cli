import fs from 'node:fs'
import path from 'node:path'

import type { normalizeProjectConfig } from './projectConfig.ts'
import { getTemplatesDir } from '../utils/file.ts'

export type NormalizedProjectConfig = ReturnType<typeof normalizeProjectConfig>

/**
 * 文件、package.json、Atom、CLI 预览共用这一份有序计划。
 * 基础层和选中的正式功能必须存在，只有微前端的增量覆盖是可选的。
 */
export function resolveTemplateLayers(config: NormalizedProjectConfig): string[] {
  const root = getTemplatesDir()
  const { framework, uiLibrary, microFrontendEngine } = config
  const common: string[] = (['tailwind', 'i18n', 'sentry', 'eslint', 'husky'] as const).filter(key => config[key])
  if (config.husky && config.eslint) {
    common.push('lint-staged')
  }
  const features: string[] = (['pinia', 'zustand', 'manualRoutes', 'pageRoutes', 'i18n', 'sentry', 'eslint'] as const)
    .filter(key => config[key])
  if (uiLibrary !== 'none') {
    features.push(uiLibrary)
  }

  const layers = [
    'common/base',
    `${framework}/base`,
    ...common.map(feature => `common/features/${feature}`),
    ...features.map(feature => `${framework}/features/${feature}`),
  ]

  if (microFrontendEngine) {
    const runtime = `${framework}/micro-frontends/${microFrontendEngine}`
    layers.push(`${runtime}/base`)
    for (const feature of features) {
      const layer = `${runtime}/features/${feature}`
      if (fs.existsSync(path.join(root, layer, 'package.json'))) {
        layers.push(layer)
      }
    }
  }

  for (const layer of layers) {
    if (!fs.lstatSync(path.join(root, layer), { throwIfNoEntry: false })?.isDirectory()) {
      throw new Error(`缺少模板目录: ${layer}`)
    }
  }
  return layers
}
