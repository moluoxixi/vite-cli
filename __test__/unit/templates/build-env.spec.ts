import { mkdir, symlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { loadConfigFromFile, loadEnv } from 'vite'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { cleanupTempDir, createTempDir } from '@test/test-utils'
import { resolveConfigMatrixPreset } from '@/core/configMatrix'
import { generateProject } from '@/generators/project'

describe('生成项目的环境配置', () => {
  let targetDir: string

  beforeAll(async () => {
    targetDir = await createTempDir('vite-cli-build-env-')
    await generateProject({
      ...resolveConfigMatrixPreset('v2-vue-none-standard-manual-pnpm-i0-s1-e0-h0-m0-t0'),
      targetDir,
      projectName: 'build-env',
      description: '',
      author: '',
    })

    // 复用模板已安装的官方插件，只解析配置，不执行构建或上传。
    const packages = {
      'vite': 'common/base',
      '@vitejs/plugin-vue': 'vue/base',
      '@sentry/vite-plugin': 'common/features/sentry',
    }
    for (const [name, layer] of Object.entries(packages)) {
      const source = new URL(`../../../templates/${layer}/node_modules/${name}`, import.meta.url)
      const link = path.join(targetDir, 'node_modules', name)
      await mkdir(path.dirname(link), { recursive: true })
      await symlink(source, link, 'junction')
    }
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })
  afterAll(() => cleanupTempDir(targetDir))

  it('开发和生产环境均可在 .env.local 中覆盖接口地址', async () => {
    vi.stubEnv('VITE_API_BASE_URL', undefined)
    await writeFile(path.join(targetDir, '.env.local'), 'VITE_API_BASE_URL=/custom\n')
    for (const mode of ['development', 'production']) {
      expect(loadEnv(mode, targetDir).VITE_API_BASE_URL).toBe('/custom')
    }
  })

  it.each([
    ['development', 'org', 'project', 'token', false],
    ['production', '', 'project', 'token', false],
    ['production', 'org', '', 'token', false],
    ['production', 'org', 'project', '', false],
    ['production', 'org', 'project', 'token', 'hidden'],
  ] as const)('仅在生产构建且 Sentry 凭据完整时生成隐藏的 source map（%s，%s，%s，%s）', async (mode, org, project, token, expected) => {
    vi.stubEnv('SENTRY_ORG', org)
    vi.stubEnv('SENTRY_PROJECT', project)
    vi.stubEnv('SENTRY_AUTH_TOKEN', token)
    const result = await loadConfigFromFile({ mode, command: 'build' }, path.join(targetDir, 'vite.config.ts'))
    expect(result?.config.build?.sourcemap).toBe(expected)
  })
})
