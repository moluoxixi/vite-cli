import process from 'node:process'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { collectProjectConfig } from '@/core/prompts'
import { detectPackageManager } from '@/utils/npmConfig'

const { prompt } = vi.hoisted(() => ({ prompt: vi.fn() }))
vi.mock('inquirer', () => ({ default: { prompt } }))
const restore: (() => void)[] = []

function setTerminal(isTTY: boolean) {
  for (const stream of [process.stdin, process.stdout]) {
    const descriptor = Object.getOwnPropertyDescriptor(stream, 'isTTY')
    Object.defineProperty(stream, 'isTTY', { value: isTTY, configurable: true })
    restore.push(() => {
      if (descriptor) {
        Object.defineProperty(stream, 'isTTY', descriptor)
      }
      else {
        Reflect.deleteProperty(stream, 'isTTY')
      }
    })
  }
}
afterEach(() => {
  prompt.mockReset()
  vi.unstubAllEnvs()
  for (const reset of restore.splice(0)) {
    reset()
  }
})

describe('参数、预设与交互共用的配置', () => {
  it.each([
    ['pnpm/10.8.0 npm/? node/v22', 'pnpm'],
    ['npm/10.9.0 node/v22', 'npm'],
    ['yarn/1.22.22 npm/? node/v22', 'yarn'],
    ['unknown/1 node/v22', 'pnpm'],
  ])('识别 %s 使用 %s', (agent, pm) => {
    expect(detectPackageManager(agent)).toBe(pm)
  })

  it('--yes 使用轻量默认配置，不触发问答', async () => {
    vi.stubEnv('npm_config_user_agent', 'npm/10.9.0 node/v22')
    const plan = await collectProjectConfig(undefined, { yes: true })
    expect(plan).toMatchObject({
      git: true,
      install: true,
      config: {
        projectName: 'my-app',
        framework: 'vue',
        uiLibrary: 'element-plus',
        routeMode: 'pageRoutes',
        pinia: true,
        zustand: false,
        store: true,
        eslint: true,
        tailwind: false,
        husky: false,
        i18n: false,
        sentry: false,
        microFrontend: false,
        packageManager: 'npm',
      },
    })
    expect(prompt).not.toHaveBeenCalled()
  })

  it('预设默认无交互，显式 false 和包管理器优先', async () => {
    const { config } = await collectProjectConfig('override', {
      preset: 'v1-react-ant-design-qiankun-pages-yarn-i1-s1-e1-h1',
      store: false,
      micro: false,
      eslint: false,
      tailwind: false,
      router: 'manual',
      packageManager: 'npm',
    })
    expect(config).toMatchObject({
      projectName: 'override',
      framework: 'react',
      uiLibrary: 'ant-design',
      store: false,
      zustand: false,
      microFrontend: false,
      microFrontendEngine: undefined,
      tailwind: false,
      eslint: false,
      i18n: true,
      sentry: true,
      husky: true,
      routeMode: 'manualRoutes',
      packageManager: 'npm',
    })
    expect(prompt).not.toHaveBeenCalled()
  })

  it('新预设可选择无 UI、无状态和无 Tailwind 的模板', async () => {
    const { config } = await collectProjectConfig('minimal', {
      preset: 'v2-vue-none-standard-manual-pnpm-i0-s0-e0-h0-m0-t0',
    })
    expect(config).toMatchObject({
      uiLibrary: 'none',
      pinia: false,
      store: false,
      tailwind: false,
      manualRoutes: true,
    })
    expect(prompt).not.toHaveBeenCalled()
  })

  it('交互式复选只询问缺失项，单一微前端引擎自动选定', async () => {
    setTerminal(true)
    prompt.mockResolvedValueOnce({ features: ['i18n', 'micro'] })
      .mockResolvedValueOnce({ confirm: false })

    const plan = await collectProjectConfig('spec-interactive', {
      framework: 'react',
      ui: 'none',
      router: 'manual',
      store: false,
      sentry: true,
      packageManager: 'pnpm',
      git: false,
    })
    expect(prompt).toHaveBeenCalledTimes(2)
    const first = prompt.mock.calls[0][0]
    expect(first.type).toBe('checkbox')
    expect(first.choices.map((choice: { value: string }) => choice.value)).toEqual(['eslint', 'tailwind', 'husky', 'i18n', 'micro'])
    expect(first.choices.filter((choice: { checked: boolean }) => choice.checked)).toEqual([expect.objectContaining({ value: 'eslint' })])
    expect(prompt.mock.calls[1][0].message).toContain('安装依赖')
    expect(plan).toMatchObject({
      git: false,
      install: false,
      config: {
        framework: 'react',
        uiLibrary: 'none',
        routeMode: 'manualRoutes',
        i18n: true,
        sentry: true,
        store: false,
        eslint: false,
        husky: false,
        microFrontend: true,
        microFrontendEngine: 'qiankun',
      },
    })
  })

  it('无终端且缺少选项时提示非交互命令', async () => {
    setTerminal(false)
    await expect(collectProjectConfig('example')).rejects.toThrow('npx @moluoxixi/create-app my-app --yes')
    expect(prompt).not.toHaveBeenCalled()
  })

  it.each(['../demo', 'a/b', '.', '', 'node_modules', 'name;echo', 'CON.foo'])('拒绝无效项目名 %j', async (name) => {
    await expect(collectProjectConfig(name, { yes: true })).rejects.toThrow('项目名称')
    expect(prompt).not.toHaveBeenCalled()
  })

  it('拒绝与当前框架不匹配的 UI 以及未发布的引擎', async () => {
    await expect(collectProjectConfig('demo', { framework: 'vue', ui: 'ant-design', yes: true })).rejects.toThrow('UI 组件库')
    await expect(collectProjectConfig('demo', { framework: 'react', micro: 'micro-app', yes: true })).rejects.toThrow('微前端引擎')
    await expect(collectProjectConfig('demo', { preset: 'unknown' })).rejects.toThrow('未知模板预设')
  })
})
