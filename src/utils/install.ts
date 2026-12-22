import type { PackageManagerType } from '../types/index.ts'

import { execFile, spawn } from 'node:child_process'
import process from 'node:process'
import { promisify } from 'node:util'
import { setTimeout as delay } from 'node:timers/promises'

import { PACKAGE_MANAGERS } from '../constants/index.ts'
import { validatePath } from './file.ts'

const execFileAsync = promisify(execFile)

export async function installDependencies(
  packageManager: PackageManagerType,
  cwd: string,
  retries = 0,
): Promise<void> {
  if (!PACKAGE_MANAGERS.includes(packageManager)) {
    throw new Error(`不支持的包管理器: ${packageManager}`)
  }
  validatePath(cwd)

  for (let attempt = 0; ; attempt++) {
    try {
      await new Promise<void>((resolve, reject) => {
        // Windows 上的包管理器通常为 .cmd 文件。命令与参数均来自固定白名单。
        const child = spawn(packageManager, ['install'], {
          cwd,
          stdio: 'inherit',
          shell: process.platform === 'win32',
        })
        child.on('error', reject)
        child.on('close', (code, signal) => {
          if (code === 0) {
            resolve()
          }
          else {
            reject(new Error(signal ? `收到信号 ${signal}` : `退出码 ${code}`))
          }
        })
      })
      return
    }
    catch (error) {
      if (attempt >= retries) {
        const reason = error instanceof Error ? error.message : String(error)
        throw new Error(`依赖安装失败 (${packageManager}): ${reason}`, { cause: error })
      }
      await delay(1000 * (attempt + 1))
    }
  }
}

/** 仅初始化独立的工作树。Git 可识别父仓库和通过 .git 文件链接的工作树。 */
export async function initGit(cwd: string): Promise<'existing' | 'initialized'> {
  validatePath(cwd)
  try {
    await execFileAsync('git', ['rev-parse', '--git-dir'], {
      cwd,
      env: { ...process.env, LC_ALL: 'C' },
    })
    return 'existing'
  }
  catch (error) {
    // 仅接受常规的“未找到父仓库”。例如 GIT_DIR 指向无效路径时不可在该路径初始化。
    if (!(error instanceof Error && 'stderr' in error && /^fatal: not a git repository(?: \(|\s*$)/.test(String(error.stderr)))) {
      throw error
    }
  }

  await execFileAsync('git', ['init'], { cwd })
  return 'initialized'
}
