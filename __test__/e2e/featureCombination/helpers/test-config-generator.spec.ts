import { describe, expect, it } from 'vitest'

import { createConfigMatrixSlug, resolveConfigMatrixPreset } from '@/core/configMatrix'
import { normalizeProjectConfig } from '@/core/projectConfig'
import type { ProjectConfigType } from '@/types'
import { generateTestConfigs } from './test-config-generator'

describe('合法组合生成器', () => {
  it('枚举 Vue/React 的全部 3072 个合法组合', () => {
    const configs = generateTestConfigs()

    expect(configs).toHaveLength(3072)
    expect(new Set(configs.map(config => config.name)).size).toBe(3072)
    expect(configs.filter(config => config.config.framework === 'vue')).toHaveLength(1536)
    expect(configs.filter(config => config.config.framework === 'react')).toHaveLength(1536)
    expect(configs.filter(config => config.config.microFrontend)).toHaveLength(1536)
    expect(new Set(configs.map(config => createConfigMatrixSlug(config.config))).size).toBe(3072)

    const legacy = configs.filter(({ config }) => createConfigMatrixSlug(config).startsWith('v1-'))
    expect(legacy).toHaveLength(384)
    for (const testConfig of configs) {
      const slug = createConfigMatrixSlug(testConfig.config)
      const selected = resolveConfigMatrixPreset(slug)
      expect(selected).not.toHaveProperty('targetDir')
      expect(selected).not.toHaveProperty('projectName')
      expect(selected).not.toHaveProperty('author')
      expect(selected).not.toHaveProperty('description')
      expect({ ...testConfig.config, ...selected }).toEqual(testConfig.config)
      expect(createConfigMatrixSlug({ ...testConfig.config, ...selected })).toBe(slug)
      expect(() => normalizeProjectConfig({
        ...testConfig.config,
        targetDir: '/tmp/legal-combination',
      } as ProjectConfigType)).not.toThrow()
    }
  })

  it('只接受合法预设，调用者不能篡改下次的结果', () => {
    const slug = 'v2-vue-none-standard-pages-pnpm-i0-s0-e0-h0-m0-t0'
    const preset = resolveConfigMatrixPreset(slug)
    expect(preset).toMatchObject({ store: false, tailwind: false, uiLibrary: 'none' })
    preset.store = true
    expect(resolveConfigMatrixPreset(slug).store).toBe(false)
    for (const invalid of ['../vue', 'constructor', `${slug} `, slug.replace('none', 'ant-design')]) {
      expect(() => resolveConfigMatrixPreset(invalid)).toThrow('未知模板预设')
    }
  })

  it('minimal 模式保留每个结构组合的全关和全开状态', () => {
    const configs = generateTestConfigs({
      minimal: true,
      combinations: {
        packageManagers: ['pnpm'],
      },
    })

    expect(configs).toHaveLength(32)
    expect(configs.some(config => config.config.i18n && config.config.sentry)).toBe(true)
    expect(configs.some(config => !config.config.i18n && !config.config.sentry)).toBe(true)
  })

  it('为完整能力轴生成稳定的公开 slug', () => {
    const [config] = generateTestConfigs({
      combinations: {
        frameworks: ['react'],
        uiLibraries: { react: ['ant-design'] },
        routeModes: ['manualRoutes'],
        microFrontendEngines: ['qiankun'],
        packageManagers: ['yarn'],
        store: false,
        tailwind: false,
        i18n: false,
        sentry: false,
        eslint: false,
        husky: false,
      },
      defaults: {
        i18n: true,
        sentry: false,
        eslint: true,
        husky: false,
      },
    })

    expect(createConfigMatrixSlug(config!.config))
      .toBe('v1-react-ant-design-standard-manual-yarn-i1-s0-e1-h0')
  })
})
