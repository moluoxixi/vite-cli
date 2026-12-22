import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { execa } from 'execa'
import fs from 'fs-extra'
import { expect, it } from 'vitest'
import { resolveConfigMatrixPreset } from '@/core/configMatrix'
import { verifyGeneratedContract } from '@test/generated-contract'
import { cleanupTempDir, createTempDir } from '@test/test-utils'

const root = fileURLToPath(new URL('../..', import.meta.url))

it('在仓库外安装实际 pnpm 包并验证 CLI、模板和入口', async () => {
  const cwd = await createTempDir('vite-cli-pack-')
  try {
    const { name, version, engines } = await fs.readJson(path.join(root, 'package.json'))
    await execa('pnpm', ['pack', '--pack-destination', cwd], { cwd: root })
    const archives = (await fs.readdir(cwd)).filter(file => file.endsWith('.tgz'))
    expect(archives).toHaveLength(1)
    await fs.writeJson(path.join(cwd, 'package.json'), { private: true })
    await execa('npm', ['install', '--prefer-offline', '--ignore-scripts', '--no-audit', '--no-fund', path.join(cwd, archives[0]!)], { cwd })

    const installedDir = path.join(cwd, 'node_modules', name)
    const pkg = await fs.readJson(path.join(installedDir, 'package.json'))
    expect(pkg.version).toBe(version)
    expect(pkg.engines).toEqual(engines)
    expect(JSON.stringify(pkg.dependencies)).not.toContain('catalog:')
    const contents = await fs.readdir(installedDir, { recursive: true, encoding: 'utf8' })
    const paths = contents.map(file => file.split(path.sep).join('/'))
    expect(paths).toContain('README.en.md')
    expect(paths).toContain('templates/common/base/.env')
    expect(paths).toContain('templates/common/features/husky/.husky/install.mjs')
    expect(paths).toContain('templates/common/features/lint-staged/.husky/pre-commit')
    expect(paths).toContain('dist/index.js')
    expect(paths.filter(file => /^(?:ai|__test__|gallery|src|scripts)(?:\/|$)/.test(file))).toEqual([])
    expect(paths.filter(file => /(?:^|\/)(?:\.cursor|\.gitmodules|AGENTS\.md|\.trellis|ant-design-vue|\.husky\/_)(?:\/|$)/.test(file))).toEqual([])
    expect(paths.filter(file => file.startsWith('templates/') && file.includes('/node_modules'))).toEqual([])

    const cli = path.join(cwd, 'node_modules', '.bin', 'create-app')
    const run = (...args: string[]) => execa(cli, args, { cwd })
    expect((await run('--version')).stdout).toBe(version)
    await run('demo', '--dry-run')
    expect(await fs.pathExists(path.join(cwd, 'demo'))).toBe(false)
    for (const slug of [
      'v1-vue-element-plus-qiankun-pages-yarn-i1-s1-e1-h1',
      'v2-react-none-standard-manual-npm-i0-s0-e0-h0-m0-t0',
    ]) {
      const preset = resolveConfigMatrixPreset(slug)
      const projectName = `app-${preset.framework}`
      const targetDir = path.join(cwd, projectName)
      await run(projectName, '--preset', slug, '--yes', '--no-git', '--no-install')
      verifyGeneratedContract({ ...preset, projectName, description: 'A Vite project', author: '', targetDir })
      expect((await fs.readJson(path.join(targetDir, 'package.json'))).engines).toEqual(engines)
      await expect(run(projectName, '--yes', '--no-install', '--no-git')).rejects.toThrow('不为空')
    }
  }
  finally {
    await cleanupTempDir(cwd)
  }
}, 0)
