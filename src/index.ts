#!/usr/bin/env node

import { readFileSync } from 'node:fs'
import process from 'node:process'
import { Command, Option } from 'commander'
import type { CreateOptions } from './core/prompts.ts'
import { createProject } from './commands/index.ts'
import { FRAMEWORKS, MICRO_FRONTEND_ENGINES, PACKAGE_MANAGERS, UI_LIBRARIES } from './constants/index.ts'
import { FEATURE_OPTIONS, ROUTER_ALIASES } from './core/prompts.ts'

const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const program = new Command()
  .name('create-app')
  .description('创建 Vite 项目')
  .version(version)

const create = program.command('create').description('创建 Vite 项目')
for (const command of [program, create]) {
  command
    .argument('[project-name]', '项目名称')
    .allowExcessArguments(false)
    .addOption(new Option('--framework <framework>', '框架').choices(FRAMEWORKS))
    .addOption(new Option('--ui <library>', 'UI 组件库').choices([...new Set(Object.values(UI_LIBRARIES).flat())]))
    .addOption(new Option('--router <mode>', '路由模式').choices(Object.keys(ROUTER_ALIASES)))
    .addOption(new Option('--package-manager <manager>', '包管理器').choices(PACKAGE_MANAGERS))
    .option('--description <text>', '项目描述')
    .option('--author <text>', '项目作者')
    .option('--preset <slug>', '使用展厅模板预设并接受默认值')
    .option('-y, --yes', '使用默认配置，跳过问答')
    .option('--dry-run', '只预览配置和模板顺序，跳过问答和写入')

  for (const { key, name } of FEATURE_OPTIONS) {
    if (key === 'micro') {
      command.addOption(new Option('--micro <engine>', '微前端引擎').choices(MICRO_FRONTEND_ENGINES))
    }
    else {
      command.option(`--${key}`, `启用${name}`)
    }
    command.option(`--no-${key}`, `关闭${name}`)
  }

  command
    .option('--git', '初始化 Git（已有工作树时跳过）')
    .option('--no-git', '跳过 Git 初始化')
    .option('--install', '安装依赖')
    .option('--no-install', '跳过依赖安装')
    .addHelpText('after', '\n示例\n  create-app my-app --yes\n  create-app demo --framework react --ui none --no-store --dry-run')
    .action(async (name?: string) => createProject(name, command.optsWithGlobals<CreateOptions>()))
}

// Commander 的正反开关共享一个选项值。显式冲突时拒绝创建，避免后一个参数静默覆盖前一个。
const specified = new Map<string, string>()
for (const option of program.options) {
  program.on(`option:${option.name()}`, () => {
    const key = option.attributeName()
    const previous = specified.get(key)
    if (previous && previous !== option.name()) {
      throw new Error(`参数冲突，不能同时使用 --${previous} 和 --${option.name()}`)
    }
    specified.set(key, option.name())
  })
}

program.parseAsync().catch((error: unknown) => {
  if (error instanceof Error && ['ExitPromptError', 'AbortPromptError'].includes(error.name)) {
    console.log('已取消创建项目。')
    process.exitCode = 130
  }
  else {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
})
