import type { FrameworkType, MicroFrontendEngine, PackageManagerType, UILibraryType } from '../types/index.ts'
import type { NormalizedProjectConfig } from './feature.ts'
import path from 'node:path'
import process from 'node:process'
import inquirer from 'inquirer'

import {
  FRAMEWORK_OPTIONS,
  getMicroFrontendEngineOptions,
  getRouteModeOptions,
  PACKAGE_MANAGER_OPTIONS,
  STATE_MANAGEMENT_MAP,
  UI_LIBRARY_OPTIONS,
} from '../constants/index.ts'
import { assertTargetDirAvailable } from '../generators/project.ts'
import { detectPackageManager } from '../utils/npmConfig.ts'
import { resolveConfigMatrixPreset } from './configMatrix.ts'
import { normalizeProjectConfig } from './projectConfig.ts'

export const ROUTER_ALIASES = { pages: 'pageRoutes', manual: 'manualRoutes' } as const

export const FEATURE_OPTIONS = [
  { key: 'store', name: '状态管理', checked: true },
  { key: 'eslint', name: 'ESLint', checked: true },
  { key: 'tailwind', name: 'Tailwind CSS', checked: false },
  { key: 'husky', name: 'Git Hooks (Husky + Commitlint)', checked: false },
  { key: 'i18n', name: '国际化', checked: false },
  { key: 'sentry', name: 'Sentry', checked: false },
  { key: 'micro', name: '微前端', checked: false },
] as const

type Feature = typeof FEATURE_OPTIONS[number]['key']

export interface CreateOptions extends Partial<Record<Exclude<Feature, 'micro'>, boolean>> {
  framework?: FrameworkType
  ui?: UILibraryType
  router?: keyof typeof ROUTER_ALIASES
  micro?: MicroFrontendEngine | false
  packageManager?: PackageManagerType
  description?: string
  author?: string
  preset?: string
  yes?: boolean
  dryRun?: boolean
  git?: boolean
  install?: boolean
}

export interface CreationPlan {
  config: NormalizedProjectConfig
  git: boolean
  install: boolean
}

function requireTerminal(): void {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error('当前环境无法交互，请提供完整参数或使用 --yes，例如 npx @moluoxixi/create-app my-app --yes --no-install --no-git')
  }
}

function resolveTargetDir(name: string): string {
  if (!/^[a-z0-9][\w-]*(?:\.[\w-]+)*$/i.test(name) || name.length > 214
    || /^(?:node_modules|favicon\.ico)$|^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name)) {
    throw new Error('项目名称须以字母或数字开头，限 214 字符，可包含连字符、下划线和点，不能是路径或系统保留名称')
  }
  const targetDir = path.resolve(name)
  assertTargetDirAvailable(targetDir)
  return targetDir
}

async function promptProjectName(): Promise<string> {
  requireTerminal()
  const { projectName } = await inquirer.prompt<{ projectName: string }>({
    type: 'input',
    name: 'projectName',
    message: '项目名称',
    default: 'my-app',
    validate(input: string) {
      try {
        resolveTargetDir(input.trim())
        return true
      }
      catch (error) {
        return error instanceof Error ? error.message : String(error)
      }
    },
  })
  return projectName.trim()
}

async function selectOption<T extends string>(
  message: string,
  choices: { name: string, value: T }[],
  selected: T | undefined,
  useDefaults: boolean,
  preferred?: T,
): Promise<T> {
  if (!choices.length) {
    throw new Error(`${message}没有可用选项`)
  }
  if (selected !== undefined) {
    if (!choices.some(choice => choice.value === selected)) {
      throw new Error(`${message}不支持 "${selected}"，可用选项为 ${choices.map(choice => choice.value).join(', ')}`)
    }
    return selected
  }
  if (useDefaults || choices.length === 1) {
    return preferred ?? choices[0].value
  }

  requireTerminal()
  const { value } = await inquirer.prompt<{ value: T }>({
    type: 'list',
    name: 'value',
    message,
    choices,
    default: preferred,
  })
  return value
}

async function confirmAction(message: string, value: boolean | undefined, useDefaults: boolean): Promise<boolean> {
  if (value !== undefined || useDefaults) {
    return value ?? true
  }
  requireTerminal()
  const { confirm } = await inquirer.prompt<{ confirm: boolean }>({
    type: 'confirm',
    name: 'confirm',
    message,
    default: true,
  })
  return confirm
}

/** 命令行显式值（包括 false）优先于预设。未作答的选项才进入问答或取默认值。 */
export async function collectProjectConfig(projectName?: string, options: CreateOptions = {}): Promise<CreationPlan> {
  const preset = options.preset === undefined ? undefined : resolveConfigMatrixPreset(options.preset)
  const useDefaults = Boolean(options.yes || options.dryRun || preset)
  const name = projectName ?? (useDefaults ? 'my-app' : await promptProjectName())
  const targetDir = resolveTargetDir(name)

  const framework = await selectOption('框架', FRAMEWORK_OPTIONS, options.framework ?? preset?.framework, useDefaults)
  const uiChoices = UI_LIBRARY_OPTIONS[framework]
  const presetUi = uiChoices.find(item => item.value === preset?.uiLibrary)?.value
  const uiLibrary = await selectOption('UI 组件库', uiChoices, options.ui ?? presetUi, useDefaults)
  const routeMode = await selectOption(
    '路由模式',
    getRouteModeOptions(framework),
    options.router ? ROUTER_ALIASES[options.router] : preset?.routeMode,
    useDefaults,
  )

  const engines = getMicroFrontendEngineOptions(framework)
  const explicit = (key: Feature) => key === 'micro'
    ? (options.micro === undefined ? preset?.microFrontend : Boolean(options.micro))
    : options[key] ?? preset?.[key]

  const choices = FEATURE_OPTIONS
    .filter(({ key }) => explicit(key) === undefined && (key !== 'micro' || engines.length > 0))
    .map(({ name, key, checked }) => ({
      name: key === 'store' ? `${name} (${STATE_MANAGEMENT_MAP[framework]})` : name,
      value: key,
      checked,
    }))

  let answers: Feature[] | undefined
  if (!useDefaults && choices.length) {
    requireTerminal()
    const { features } = await inquirer.prompt<{ features: Feature[] }>({
      type: 'checkbox',
      name: 'features',
      message: '选择附加功能',
      choices,
    })
    answers = features
  }

  const enabled = (key: Feature) => explicit(key) ?? answers?.includes(key)
    ?? FEATURE_OPTIONS.some(feature => feature.key === key && feature.checked)

  const microFrontend = enabled('micro')
  const microFrontendEngine = microFrontend
    ? await selectOption('微前端引擎', engines, options.micro || preset?.microFrontendEngine, useDefaults)
    : undefined
  const packageManager = await selectOption(
    '包管理器',
    PACKAGE_MANAGER_OPTIONS,
    options.packageManager ?? preset?.packageManager,
    useDefaults,
    detectPackageManager(),
  )
  const config = normalizeProjectConfig({
    projectName: name,
    targetDir,
    description: options.description ?? 'A Vite project',
    author: options.author ?? '',
    framework,
    uiLibrary,
    routeMode,
    store: enabled('store'),
    tailwind: enabled('tailwind'),
    i18n: enabled('i18n'),
    sentry: enabled('sentry'),
    eslint: enabled('eslint'),
    husky: enabled('husky'),
    microFrontend,
    microFrontendEngine,
    packageManager,
  })

  return {
    config,
    git: await confirmAction('是否初始化 Git 仓库？', options.git, useDefaults),
    install: await confirmAction('是否安装依赖？', options.install, useDefaults),
  }
}
