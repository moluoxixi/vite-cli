import fs from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { assertTargetDirAvailable, generateProject } from '@/generators/project'
import type { ProjectConfigType } from '@/types'
import { cleanupTempDir, createTempDir } from '@test/test-utils'

let root: string
let targetDir: string

function createConfig(overrides: Partial<ProjectConfigType> = {}): ProjectConfigType {
  return {
    projectName: 'test-project',
    description: 'Test description',
    author: 'Test Author',
    framework: 'vue',
    uiLibrary: 'none',
    routeMode: 'manualRoutes',
    i18n: false,
    sentry: false,
    eslint: false,
    husky: false,
    store: false,
    tailwind: false,
    microFrontend: false,
    packageManager: 'pnpm',
    targetDir,
    ...overrides,
  }
}

beforeEach(async () => {
  root = await createTempDir()
  targetDir = path.join(root, 'test-project')
})

afterEach(async () => {
  vi.restoreAllMocks()
  await cleanupTempDir(root)
})

describe('generateProject', () => {
  it.each([
    ['npm', 'npm run dev', '10.9.0'],
    ['pnpm', 'pnpm dev', '10.8.0'],
    ['yarn', 'yarn dev', '1.22.22'],
  ] as const)('按 %s 生成可独立使用的最小项目与说明', async (packageManager, dev, version) => {
    fs.mkdirSync(targetDir)
    await generateProject(createConfig({ packageManager }))
    expect(fs.readdirSync(root)).toEqual(['test-project'])
    const pkg = JSON.parse(fs.readFileSync(path.join(targetDir, 'package.json'), 'utf8'))
    expect(pkg).toMatchObject({
      name: 'test-project',
      description: 'Test description',
      author: 'Test Author',
      packageManager: `${packageManager}@${version}`,
    })
    const readme = fs.readFileSync(path.join(targetDir, 'README.md'), 'utf8')
    expect(readme).toContain(dev)
    expect(readme).toContain('src/router/routes.ts')
    expect(readme).toContain(pkg.engines.node)
    expect(readme).not.toMatch(/Pinia|Tailwind|Sentry|qiankun|Husky|eslint|undefined/)
    for (const file of ['.git', 'node_modules', 'src/stores', '.cursor', '.gitmodules', 'ai']) {
      expect(fs.existsSync(path.join(targetDir, file))).toBe(false)
    }
  })

  it('验证配置和路径后才能写入', async () => {
    expect(() => assertTargetDirAvailable('  ')).toThrow('不能为空')
    await expect(generateProject(createConfig({ uiLibrary: 'ant-design' }))).rejects.toThrow('uiLibrary')
    await expect(generateProject(createConfig({ targetDir: `${root}/../outside` }))).rejects.toThrow('不安全')
    expect(fs.readdirSync(root)).toEqual([])
  })

  it('已有文件和仅含隐藏文件的目录保持原样', async () => {
    fs.writeFileSync(targetDir, 'keep')
    await expect(generateProject(createConfig())).rejects.toThrow('不是目录')
    expect(fs.readFileSync(targetDir, 'utf8')).toBe('keep')
    fs.unlinkSync(targetDir)
    fs.mkdirSync(targetDir)
    const marker = path.join(targetDir, '.git')
    fs.writeFileSync(marker, 'keep')
    await expect(generateProject(createConfig())).rejects.toThrow('不为空')
    expect(fs.readdirSync(targetDir)).toEqual(['.git'])
    expect(fs.readFileSync(marker, 'utf8')).toBe('keep')
  })

  it('拒绝指向空目录的符号链接', async () => {
    const destination = path.join(root, 'outside')
    fs.mkdirSync(destination)
    fs.symlinkSync(destination, targetDir, 'junction')
    await expect(generateProject(createConfig())).rejects.toThrow('符号链接')
    expect(fs.readdirSync(destination)).toEqual([])
    expect(fs.lstatSync(targetDir).isSymbolicLink()).toBe(true)
  })

  it('提交前再次检查，保留并发写入的文件', async () => {
    const pending = generateProject(createConfig())
    fs.mkdirSync(targetDir)
    fs.writeFileSync(path.join(targetDir, 'other'), 'keep')
    await expect(pending).rejects.toThrow('不为空')
    expect(fs.readdirSync(root)).toEqual(['test-project'])
    expect(fs.readdirSync(targetDir)).toEqual(['other'])
  })

  it.each([true, false])('写入失败清理临时文件，原空目录存在为 %s', async (exists) => {
    if (exists) {
      fs.mkdirSync(targetDir)
    }
    vi.spyOn(fs, 'renameSync').mockImplementationOnce(() => {
      throw new Error('cannot move')
    })
    await expect(generateProject(createConfig())).rejects.toThrow('cannot move')
    expect(fs.readdirSync(root)).toEqual(exists ? ['test-project'] : [])
    if (exists) {
      expect(fs.readdirSync(targetDir)).toEqual([])
    }
  })
})
