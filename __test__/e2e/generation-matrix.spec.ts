import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { createConfigMatrixSlug, generateConfigMatrix, resolveConfigMatrixPreset } from '@/core/configMatrix'
import { normalizeProjectConfig } from '@/core/projectConfig'
import { generateProject } from '@/generators/project'
import { verifyGeneratedContract } from '@test/generated-contract'
import { cleanupTempDir, createTempDir } from '@test/test-utils'

function listFiles(root: string): string[] {
  return fs.readdirSync(root, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => path.relative(root, path.join(entry.parentPath, entry.name)))
    .sort()
}

describe('生成结果可重现', () => {
  for (const framework of ['vue', 'react'] as const) {
    for (const packageManager of ['pnpm', 'npm', 'yarn'] as const) {
      it(`${framework} × ${packageManager} 的全部预设与乱序输入逐文件相同`, async () => {
        const root = await createTempDir('vite-cli-consistency-')
        const left = path.join(root, 'direct')
        const right = path.join(root, 'preset')
        const entries = generateConfigMatrix({ combinations: { frameworks: [framework], packageManagers: [packageManager] } })
        expect(entries).toHaveLength(512)
        try {
          for (const { config } of entries) {
            const slug = createConfigMatrixSlug(config)
            const direct = { ...config, targetDir: left }
            const { projectName, description, author } = config
            const preset = normalizeProjectConfig({
              projectName,
              description,
              author,
              ...resolveConfigMatrixPreset(slug),
              targetDir: right,
            })
            const reversed = Object.fromEntries(Object.entries(preset).reverse()) as typeof preset
            try {
              await generateProject(direct)
              await generateProject(reversed)
              verifyGeneratedContract(direct)
              const files = listFiles(left)
              assert.deepEqual(files, listFiles(right), slug)
              for (const file of files) {
                assert(fs.readFileSync(path.join(left, file)).equals(fs.readFileSync(path.join(right, file))), file)
              }
            }
            catch (error) {
              throw new Error(`生成验证失败 ${slug} — ${String(error)}`, { cause: error })
            }
            fs.rmSync(left, { recursive: true })
            fs.rmSync(right, { recursive: true })
          }
        }
        finally {
          await cleanupTempDir(root)
        }
      }, 0)
    }
  }
})
