/// <reference types="vite/client" />

import { symlink } from 'node:fs/promises'
import path from 'node:path'
import { afterAll, afterEach, beforeAll, describe, expect, expectTypeOf, it, vi } from 'vitest'
import { cleanupTempDir, createTempDir } from '@test/test-utils'
import { resolveConfigMatrixPreset } from '@/core/configMatrix'
import { generateProject } from '@/generators/project'

import type { ExampleItem } from '../../../templates/common/base/src/apis'

describe('生成模板的 Axios 请求', () => {
  let targetDir: string

  beforeAll(async () => {
    targetDir = await createTempDir('vite-cli-request-')
    await generateProject({
      ...resolveConfigMatrixPreset('v1-vue-element-plus-standard-pages-pnpm-i0-s0-e0-h0'),
      targetDir,
      projectName: 'example',
      description: '',
      author: '',
    })
    // 复用公共模板已安装的 Axios，测试无需访问网络。
    const modules = new URL('../../../templates/common/base/node_modules', import.meta.url)
    await symlink(modules, path.join(targetDir, 'node_modules'), 'junction')
  })

  afterAll(() => cleanupTempDir(targetDir))

  function loadApi(): Promise<typeof import('../../../templates/common/base/src/apis')> {
    return import(path.join(targetDir, 'src/apis/index.ts'))
  }

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it('通过 Axios 适配器验证扁平分页参数和原生响应', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://example.test/api')
    vi.stubEnv('VITE_TIMEOUT', '4200')
    const { getExampleList, request } = await loadApi()
    const items = [{ id: 1, name: 'demo' }]
    request.defaults.adapter = async (config) => {
      expect(config.method).toBe('get')
      expect(config.timeout).toBe(4200)
      expect(request.getUri(config)).toBe('https://example.test/api/example/list?page=1&pageSize=20')
      return { config, data: items, headers: {}, status: 200, statusText: 'OK' }
    }

    const response = await getExampleList({ page: 1, pageSize: 20 })
    expectTypeOf(response.data).toEqualTypeOf<ExampleItem[]>()
    expect(response.status).toBe(200)
    expect(response.data).toEqual(items)
  })

  it('将适配器错误原样交给调用方处理', async () => {
    const { getExampleList, request } = await loadApi()
    const error = new Error('Network Error')
    request.defaults.adapter = async () => {
      throw error
    }

    await expect(getExampleList({ page: 2, pageSize: 10 })).rejects.toBe(error)
  })

  it.each([undefined, '', 'NaN', 'Infinity', '-1', '0'])('缺失或无效超时 %s 回退到 30 秒', async (timeout) => {
    vi.stubEnv('VITE_TIMEOUT', timeout)
    const { request } = await loadApi()
    expect(request.defaults.timeout).toBe(30_000)
  })
})
