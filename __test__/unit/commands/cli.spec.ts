import { execFileSync, spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import fs from 'fs-extra'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { cleanupTempDir, createTempDir } from '@test/test-utils'

const tsx = pathToFileURL(createRequire(import.meta.url).resolve('tsx/esm')).href
const entry = fileURLToPath(new URL('../../../src/index.ts', import.meta.url))
let cwd: string

beforeEach(async () => {
  cwd = await createTempDir('vite-cli-command-')
})

afterEach(async () => {
  await cleanupTempDir(cwd)
})

function run(args: string[], withTools = true) {
  const env = { ...process.env, npm_config_user_agent: 'npm/10.9.0 node/v22.14.0' }
  if (!withTools) {
    // 保留平台需要的环境变量，隔离 PATH，保证失败测试不会在开发机实际执行安装。
    for (const key of Object.keys(env)) {
      if (key.toLowerCase() === 'path') {
        Reflect.deleteProperty(env, key)
      }
    }
    Object.assign(env, { PATH: path.join(cwd, 'missing-bin') })
  }
  const result = spawnSync(process.execPath, ['--import', tsx, entry, ...args], {
    cwd,
    env,
    encoding: 'utf8',
    timeout: 30000,
  })
  if (result.error) {
    throw result.error
  }
  return result
}

describe('真实 CLI 入口', () => {
  it('预览显示模板、配置和操作，不写文件或运行 Git 和安装命令', async () => {
    const { status, stdout, stderr } = run([
      'create',
      'preview',
      '--dry-run',
      '--framework',
      'react',
      '--ui',
      'none',
      '--no-store',
      '--no-eslint',
      '--router',
      'manual',
      '--author',
      'Team',
      '--micro',
      'qiankun',
    ], false)
    expect(status, stderr).toBe(0)
    expect(stdout).toContain(path.join(cwd, 'preview'))
    expect(stdout).toContain('Team')
    expect(stdout).toContain('common/base → react/base → react/features/manualRoutes')
    expect(stdout).toContain('react/micro-frontends/qiankun/base')
    expect(stdout).toContain('npm install')
    expect(stdout).toContain('git init')
    expect(stderr).not.toContain('失败')
    expect(await fs.readdir(cwd)).toEqual([])
  })

  it('非交互预设允许显式覆盖和跳过 Git、安装', async () => {
    const { status, stdout, stderr } = run([
      'create',
      'sample',
      '--preset',
      'v1-react-ant-design-qiankun-pages-yarn-i1-s1-e1-h1',
      '--no-git',
      '--no-install',
      '--no-micro',
      '--no-tailwind',
      '--no-store',
      '--ui',
      'none',
      '--package-manager',
      'npm',
      '--author',
      'Team',
      '--description',
      'Test application',
    ], false)
    expect(status, stderr).toBe(0)
    expect(stdout).toContain('npm run dev')
    expect(stdout).not.toContain('npm dev')
    const pkg = await fs.readJson(path.join(cwd, 'sample', 'package.json'))
    expect(pkg).toMatchObject({
      name: 'sample',
      author: 'Team',
      description: 'Test application',
      packageManager: expect.stringMatching(/^npm@/),
    })
    expect(pkg.dependencies).toHaveProperty('react')
    expect(pkg.dependencies).toHaveProperty('react-i18next')
    expect(pkg.dependencies).not.toHaveProperty('zustand')
    expect(pkg.dependencies).not.toHaveProperty('antd')
    expect(pkg.dependencies).not.toHaveProperty('vite-plugin-qiankun')
    expect(pkg.devDependencies).not.toHaveProperty('tailwindcss')
    for (const name of ['.git', '.gitmodules', 'node_modules']) {
      expect(await fs.pathExists(path.join(cwd, 'sample', name))).toBe(false)
    }
  })

  it('已有工作树内跳过 Git，不创建子仓库或改动父仓库索引', async () => {
    execFileSync('git', ['init', '--quiet'], { cwd })
    const { status, stdout, stderr } = run(['inside', '-y', '--no-install'])
    expect(status, stderr).toBe(0)
    expect(stdout).toContain('跳过初始化')
    expect(await fs.pathExists(path.join(cwd, 'inside', '.git'))).toBe(false)
    expect(execFileSync('git', ['ls-files'], { cwd, encoding: 'utf8' })).toBe('')
  })

  it('独立项目默认初始化 Git，无首次提交或远程地址', async () => {
    const { status, stderr } = run(['example-app', '--yes', '--no-install'])
    expect(status, stderr).toBe(0)
    const projectDir = path.join(cwd, 'example-app')
    expect(await fs.pathExists(path.join(projectDir, '.git'))).toBe(true)
    for (const args of [['ls-files'], ['remote'], ['branch', '--list']]) {
      expect(execFileSync('git', args, { cwd: projectDir, encoding: 'utf8' })).toBe('')
    }
  })

  it('缺少 Git 仍继续创建，安装失败保留文件、给出恢复命令且退出非零', async () => {
    const { status, stdout, stderr } = run(['recover', '--yes', '--package-manager', 'npm'], false)
    expect(status, stderr).toBe(1)
    expect(stderr).toContain('Git 初始化失败')
    expect(stderr).toContain('依赖安装失败')
    expect(stderr).toContain('cd recover')
    expect(stderr).toContain('npm install')
    expect(stdout).not.toMatch(/初始化成功|安装成功|npm run dev/)
    expect(await fs.pathExists(path.join(cwd, 'recover', 'package.json'))).toBe(true)
  })

  it('显式提供所有选项无需交互，Git 不可用时给出恢复命令并正常退出', async () => {
    const { status, stdout, stderr } = run([
      'explicit',
      '--framework',
      'react',
      '--ui',
      'none',
      '--router',
      'pages',
      '--no-store',
      '--no-tailwind',
      '--no-husky',
      '--no-sentry',
      '--no-eslint',
      '--no-i18n',
      '--no-micro',
      '--package-manager',
      'yarn',
      '--no-install',
      '--git',
    ], false)
    expect(status, stderr).toBe(0)
    expect(stderr).toContain('git -C explicit init')
    expect(stdout).toContain('yarn install')
    expect(stdout).toContain('yarn dev')
    expect(await fs.pathExists(path.join(cwd, 'explicit', 'package.json'))).toBe(true)
  })

  it('禁止覆盖非空目录，包括显式 --yes', async () => {
    const sentinel = path.join(cwd, 'keep', 'custom.txt')
    await fs.outputFile(sentinel, 'original')
    const result = run(['keep', '--yes', '--no-git', '--no-install'])
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('不为空')
    expect(await fs.readFile(sentinel, 'utf8')).toBe('original')
    expect(await fs.readdir(path.dirname(sentinel))).toEqual(['custom.txt'])
  })

  it.each([
    ['demo', '--store', '--no-store', '--yes'],
    ['create', 'demo', '--no-micro', '--micro', 'qiankun', '--dry-run'],
    ['demo', '--yes', '--framework', 'vue', '--ui', 'ant-design'],
    ['demo', '--preset', 'invalid'],
    ['demo', '--yes', '--package-manager', 'unknown'],
    ['demo', '--dry-run', '--router', 'unknown'],
    ['demo', 'extra', '--yes'],
    ['demo'],
  ])('拒绝冲突、无效或不完整的非交互参数 (%s %s)', async (...args) => {
    const result = run(args, false)
    expect(result.status).toBe(1)
    expect(result.stderr).not.toMatch(/\n\s+at /)
    expect(await fs.readdir(cwd)).toEqual([])
  })
})
