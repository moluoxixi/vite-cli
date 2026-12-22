import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'

import type { ProjectConfigType } from '../types/index.ts'
import { resolveTemplateLayers } from '../core/feature.ts'
import { normalizeProjectConfig } from '../core/projectConfig.ts'
import { finalizeProjectOutput } from '../core/projectOutput.ts'
import { createProjectReadme } from '../core/projectReadme.ts'
import { renderTemplateLayers, updatePackageJsonMetadata } from '../core/template.ts'
import { getTemplatesDir, validatePath } from '../utils/file.ts'

/** CLI、预览和程序化调用使用同一条规则，禁止覆盖或跟随已有的目录链接。 */
export function assertTargetDirAvailable(targetDir: string): void {
  if (!targetDir?.trim()) {
    throw new Error('目标目录不能为空')
  }
  validatePath(targetDir)
  const target = path.resolve(targetDir)
  const stat = fs.lstatSync(target, { throwIfNoEntry: false })
  if (!stat) {
    return
  }
  if (stat.isSymbolicLink()) {
    throw new Error(`目标目录不能是符号链接: ${target}`)
  }
  if (!stat.isDirectory()) {
    throw new Error(`目标路径已存在且不是目录: ${target}`)
  }
  if (fs.readdirSync(target).length) {
    throw new Error(`目标目录已存在且不为空: ${target}`)
  }
}

/**
 * 在同一文件系统中先生成完整项目。提交目录前再次检查，失败只清理本次的临时目录。
 */
export async function generateProject(input: ProjectConfigType): Promise<void> {
  const config = normalizeProjectConfig(input)
  assertTargetDirAvailable(config.targetDir)
  const target = path.resolve(config.targetDir)
  const layers = resolveTemplateLayers(config)
  const templates = getTemplatesDir()
  const parent = path.dirname(target)
  fs.mkdirSync(parent, { recursive: true })
  const staging = fs.mkdtempSync(path.join(parent, '.create-app-'))
  const output = path.join(staging, 'project')

  try {
    renderTemplateLayers(templates, layers, output)
    const pkg = updatePackageJsonMetadata(
      path.join(output, 'package.json'),
      config.projectName,
      config.description,
      config.author,
      config.packageManager,
    )
    if (!pkg) {
      throw new Error('模板缺少 package.json')
    }
    const directories = layers.map(layer => path.join(templates, layer))
    await finalizeProjectOutput({ ...config, targetDir: output }, directories)
    fs.writeFileSync(path.join(output, 'README.md'), createProjectReadme(config, pkg), { flag: 'wx' })
    if (config.packageManager !== 'yarn') {
      fs.rmSync(path.join(output, '.yarnrc.yml'), { force: true })
    }

    assertTargetDirAvailable(target)
    // Windows 不能直接以 rename 替换已有空目录。rmdir 不递归，永不清空用户文件。
    const existing = fs.lstatSync(target, { throwIfNoEntry: false })
    if (existing) {
      fs.chmodSync(output, existing.mode)
      if (process.platform === 'win32') {
        fs.rmdirSync(target)
      }
    }
    try {
      fs.renameSync(output, target)
    }
    catch (error) {
      if (existing && !fs.existsSync(target)) {
        fs.mkdirSync(target, { mode: existing.mode })
      }
      throw error
    }
  }
  finally {
    fs.rmSync(staging, { recursive: true, force: true })
  }
}
