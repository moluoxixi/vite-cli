import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { execa } from 'execa'
import fs from 'fs-extra'
import { describe, expect, it } from 'vitest'

import { createConfigMatrixSlug } from '@/core/configMatrix'
import {
  createTemplateDemoAppCode,
  DEFAULT_TEMPLATE_GALLERY_BASE_PATH,
} from '@/core/templateGallery'
import { generateProject } from '@/generators/project'
import type { PackageManagerType, ProjectConfigType } from '@/types'
import {
  cleanupTempDir,
  createTempDir,
} from '@test/test-utils'
import { verifyGeneratedContract } from '@test/generated-contract'
import { exportMatrixArtifacts } from '@test/matrix-artifact-export'
import { generateTestConfigs } from './featureCombination/helpers/test-config-generator'

const ALL_CONFIGS = generateTestConfigs()
const MATRIX_CONFIGS = selectShard(ALL_CONFIGS)
const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const matrixExportRoot = process.env.MATRIX_EXPORT_DIR
const galleryBasePath = process.env.TEMPLATE_GALLERY_BASE_PATH || DEFAULT_TEMPLATE_GALLERY_BASE_PATH

describe.concurrent('全部合法组合可执行矩阵', () => {
  for (const testConfig of MATRIX_CONFIGS) {
    // 完整模板安装与质量检查不设时限，必须等待每个组合给出确定结果。
    it(testConfig.name, async () => {
      const projectDir = await createTempDir(`vite-cli-matrix-${testConfig.config.framework}-`)
      const config: ProjectConfigType = {
        ...testConfig.config,
        targetDir: projectDir,
      }
      const slug = createConfigMatrixSlug(testConfig.config)
      const demoAppCode = matrixExportRoot
        ? createTemplateDemoAppCode(slug, galleryBasePath)
        : undefined

      try {
        await generateProject(config)
        verifyGeneratedContract(config)
        await runChecked(config.packageManager, getInstallArgs(config.packageManager), projectDir, 'install')
        await runScript(config.packageManager, 'type-check', projectDir)

        if (config.eslint) {
          await runScript(config.packageManager, 'lint:eslint', projectDir)
        }
        else {
          await runGeneratedSourceLint(config)
        }

        await runScript(
          config.packageManager,
          'build',
          projectDir,
          demoAppCode ? { VITE_APP_CODE: demoAppCode } : undefined,
        )
        await verifyBuildOutput(projectDir, demoAppCode ? `/${demoAppCode}/` : '/app/')

        if (matrixExportRoot) {
          await exportMatrixArtifacts({
            projectDir,
            exportRoot: matrixExportRoot,
            slug,
            config,
            commit: process.env.GITHUB_SHA || 'local',
          })
        }
      }
      finally {
        await cleanupTempDir(projectDir)
      }
    }, 0)
  }
})

function selectShard<T>(configs: T[]): T[] {
  const shardCount = readPositiveInteger('MATRIX_SHARD_COUNT', 1)
  const shardIndex = readPositiveInteger('MATRIX_SHARD_INDEX', 0, true)

  if (shardIndex >= shardCount) {
    throw new Error(`MATRIX_SHARD_INDEX (${shardIndex}) 必须小于 MATRIX_SHARD_COUNT (${shardCount})`)
  }

  return configs.filter((_, index) => index % shardCount === shardIndex)
}

function readPositiveInteger(name: string, fallback: number, allowZero = false): number {
  const raw = process.env[name]
  if (raw === undefined) {
    return fallback
  }

  const value = Number(raw)
  const minimum = allowZero ? 0 : 1
  if (!Number.isInteger(value) || value < minimum) {
    throw new TypeError(`${name} 必须是大于等于 ${minimum} 的整数，实际为 ${raw}`)
  }
  return value
}

async function verifyBuildOutput(projectDir: string, basePath: string): Promise<void> {
  const distDir = path.join(projectDir, 'dist')
  const indexPath = path.join(distDir, 'index.html')
  expect(await fs.pathExists(indexPath)).toBe(true)
  expect(await fs.readFile(indexPath, 'utf-8')).toContain(`${basePath}assets/`)

  const assetFiles = await fs.readdir(path.join(distDir, 'assets'))
  expect(assetFiles.some(file => /\.(?:css|js)$/.test(file))).toBe(true)
}

// 未选择 ESLint 时，直接从工作区加载相同的框架规则，保持生成产物精简。
async function runGeneratedSourceLint(config: ProjectConfigType): Promise<void> {
  const rules = path.join(repositoryRoot, 'templates', config.framework, 'features/eslint/eslint.config.mjs')
  await runChecked('eslint', ['--config', rules, '.'], config.targetDir, 'shared generated-source lint')
}

function getInstallArgs(packageManager: PackageManagerType): string[] {
  if (packageManager === 'pnpm') {
    return ['install', '--prefer-offline']
  }
  if (packageManager === 'npm') {
    // npm's offline metadata can lag the registry and resolve a valid range
    // to a version that no longer exists. Matrix installs must validate the
    // package-manager path against current registry metadata.
    return ['install', '--prefer-online', '--no-audit', '--no-fund']
  }
  // Yarn Classic 的并行安装会竞争同一全局缓存。只串行化它的安装步骤。
  return ['install', '--prefer-offline', '--mutex', 'network']
}

async function runScript(
  packageManager: PackageManagerType,
  script: string,
  cwd: string,
  env?: NodeJS.ProcessEnv,
): Promise<void> {
  const args = packageManager === 'npm' ? ['run', script] : [script]
  await runChecked(packageManager, args, cwd, script, env)
}

async function runChecked(
  command: string,
  args: string[],
  cwd: string,
  label: string,
  env?: NodeJS.ProcessEnv,
): Promise<void> {
  const result = await execa(command, args, {
    cwd,
    reject: false,
    env: {
      ...process.env,
      ...env,
      // Yarn Classic 在获取安装互斥锁前就会读写共享的脚本缓存。并行测试不复用这份 V8 字节码。
      ...(command === 'yarn' ? { DISABLE_V8_COMPILE_CACHE: '1' } : {}),
      CI: 'true',
    },
  })

  expect(
    result.exitCode,
    `${label} 失败 (${command} ${args.join(' ')})\n${result.stdout}\n${result.stderr}`,
  ).toBe(0)
}
