import { EventEmitter } from 'node:events'
import path from 'node:path'
import process from 'node:process'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PACKAGE_MANAGERS } from '@/constants'
import type { PackageManagerType } from '@/types'
import { initGit, installDependencies } from '@/utils/install'

const { execFile, spawn } = vi.hoisted(() => ({ execFile: vi.fn(), spawn: vi.fn() }))
vi.mock('node:child_process', () => ({ spawn, execFile }))
vi.mock('node:timers/promises', () => ({ setTimeout: vi.fn() }))

const cwd = path.resolve('my-app')

function installExit(code: number) {
  const child = new EventEmitter()
  queueMicrotask(() => child.emit('close', code))
  return child
}

function gitResult(error: Error | null) {
  execFile.mockImplementationOnce((_git, _args, _options, callback) => callback(error, ''))
}

beforeEach(() => {
  spawn.mockImplementation(() => installExit(0))
})

afterEach(() => {
  vi.resetAllMocks()
})

describe('安装依赖', () => {
  it.each(PACKAGE_MANAGERS)('直接调用 %s install 并透传终端输出', async (pm) => {
    await installDependencies(pm, cwd)
    expect(spawn).toHaveBeenCalledExactlyOnceWith(pm, ['install'], {
      cwd,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    })
  })

  it('拒绝未注册的包管理器', async () => {
    await expect(installDependencies('invalid' as PackageManagerType, cwd)).rejects.toThrow('不支持的包管理器')
    expect(spawn).not.toHaveBeenCalled()
  })

  it.each(['../../../etc', '~/secret'])('拒绝不安全的工作目录 %s', async (dir) => {
    await expect(installDependencies('pnpm', dir)).rejects.toThrow('不安全的路径')
    await expect(initGit(dir)).rejects.toThrow('不安全的路径')
    expect(spawn).not.toHaveBeenCalled()
    expect(execFile).not.toHaveBeenCalled()
  })

  it('重试成功后立即返回', async () => {
    spawn.mockImplementationOnce(() => installExit(1))
    await installDependencies('pnpm', cwd, 2)
    expect(spawn).toHaveBeenCalledTimes(2)
  })

  it('透传子进程退出码和启动失败原因', async () => {
    spawn.mockImplementationOnce(() => installExit(17))
    await expect(installDependencies('npm', cwd)).rejects.toThrow('退出码 17')
    spawn.mockImplementationOnce(() => {
      const child = new EventEmitter()
      queueMicrotask(() => child.emit('error', new Error('spawn npm ENOENT')))
      return child
    })
    await expect(installDependencies('npm', cwd)).rejects.toThrow('spawn npm ENOENT')
  })
})

describe('项目 Git 初始化', () => {
  it('在仓库内仅检查工作树，不创建嵌套仓库', async () => {
    gitResult(null)
    await expect(initGit(cwd)).resolves.toBe('existing')
    expect(execFile).toHaveBeenCalledTimes(1)
    expect(execFile).toHaveBeenCalledWith('git', ['rev-parse', '--git-dir'], expect.objectContaining({ cwd }), expect.any(Function))
  })

  it('独立目录只执行 git init，不暂存、不提交、不配置远程', async () => {
    gitResult(Object.assign(new Error('git rev-parse'), { stderr: 'fatal: not a git repository (or any of the parent directories): .git' }))
    gitResult(null)
    await expect(initGit(cwd)).resolves.toBe('initialized')
    expect(execFile.mock.calls.map(([file, args]) => [file, ...args])).toEqual([
      ['git', 'rev-parse', '--git-dir'],
      ['git', 'init'],
    ])
  })

  it('无法检测工作树时不进行初始化', async () => {
    gitResult(new Error('spawn git ENOENT'))
    await expect(initGit(cwd)).rejects.toThrow('spawn git ENOENT')
    expect(execFile).toHaveBeenCalledTimes(1)
  })

  it('gIT_DIR 指向无效仓库时不在外部路径创建仓库', async () => {
    gitResult(Object.assign(new Error('git rev-parse'), { stderr: 'fatal: not a git repository: \'../external\'' }))
    await expect(initGit(cwd)).rejects.toThrow('git rev-parse')
    expect(execFile).toHaveBeenCalledTimes(1)
  })

  it('git init 写入失败时明确报错', async () => {
    gitResult(Object.assign(new Error('git rev-parse'), { stderr: 'fatal: not a git repository' }))
    gitResult(new Error('permission denied'))
    await expect(initGit(cwd)).rejects.toThrow('permission denied')
  })
})
