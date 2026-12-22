/**
 * 模板展厅跨层数据契约。
 * full-matrix 导出、Pages 汇总和 gallery 前端共同消费这些字段。
 */

import type { ProjectConfigType } from '../types/index.ts'
import { resolveConfigMatrixPreset } from './configMatrix.ts'

export const TEMPLATE_GALLERY_SCHEMA_VERSION = 1 as const
export const DEFAULT_TEMPLATE_GALLERY_BASE_PATH = '/vite-cli/'
const STACKBLITZ_PACKAGE_MANAGER_NAME = 'pnpm'
const STACKBLITZ_PACKAGE_MANAGER_VERSION = '10.8.0'
export const STACKBLITZ_PACKAGE_MANAGER = `${STACKBLITZ_PACKAGE_MANAGER_NAME}@${STACKBLITZ_PACKAGE_MANAGER_VERSION}`
const STACKBLITZ_ENV_WRITER = `node -e "const fs=require('node:fs');const encoded=fs.readFileSync('.stackblitz-env.b64','utf8').trim();fs.writeFileSync('.env',Buffer.from(encoded,'base64'));fs.unlinkSync('.stackblitz-env.b64')"`
const STACKBLITZ_START_COMMAND_SUFFIX = ` > .stackblitz-env.b64 && ${STACKBLITZ_ENV_WRITER} && ${STACKBLITZ_PACKAGE_MANAGER_NAME} install --no-frozen-lockfile && ${STACKBLITZ_PACKAGE_MANAGER_NAME} run dev`

export function createStackBlitzStartCommand(encodedEnvironment: string): string {
  return `echo ${encodedEnvironment}${STACKBLITZ_START_COMMAND_SUFFIX}`
}

export type TemplateGalleryConfig = Omit<ProjectConfigType, 'targetDir'>

export interface TemplateArtifactUrls {
  demo: string
  download: string
  stackblitz: string
}

export interface TemplateArtifactSizes {
  demo: number
  sourceZip: number
  stackblitz: number
  total: number
}

export interface TemplateGalleryEntry {
  schemaVersion: typeof TEMPLATE_GALLERY_SCHEMA_VERSION
  slug: string
  name: string
  config: TemplateGalleryConfig
  urls: TemplateArtifactUrls
  sizes: TemplateArtifactSizes
  commit: string
}

export interface TemplateGalleryManifest {
  schemaVersion: typeof TEMPLATE_GALLERY_SCHEMA_VERSION
  commit: string
  /** 旧清单不包含发布版本，只提供在线查看和下载。 */
  cliVersion?: string
  generatedAt: string
  count: number
  entries: TemplateGalleryEntry[]
}

/** 只接受具体的 npm 发布版本，禁止版本范围、标签和 shell 参数。 */
export function parseGalleryCliVersion(value: unknown): string {
  if (typeof value !== 'string' || value.length > 256) {
    throw new TypeError('模板展厅 cliVersion 无效')
  }
  const match = value.match(/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([\da-z-]+(?:\.[\da-z-]+)*))?$/i)
  if (!match
    || match.slice(1, 4).some(part => !Number.isSafeInteger(Number(part)))
    || match[4]?.split('.').some(part => /^0\d+$/.test(part))) {
    throw new TypeError('模板展厅 cliVersion 无效')
  }
  return value
}

/** 复制命令前确认标识属于 CLI 的合法预设，且与页面上显示的选项一致。 */
export function createGalleryPresetCommand(entry: TemplateGalleryEntry, cliVersion: string): string {
  const version = parseGalleryCliVersion(cliVersion)
  assertGalleryPreset(entry)
  return `npx @moluoxixi/create-app@${version} my-app --preset ${entry.slug} --yes`
}

/** 命令、展示选项和下载地址必须指向同一预设。旧 v1 清单省略两个新增开关。 */
export function assertGalleryPreset(entry: TemplateGalleryEntry): void {
  const preset = resolveConfigMatrixPreset(entry.slug)
  const config = { store: true, tailwind: true, ...entry.config }
  const keys = Object.keys(preset) as (keyof typeof preset)[]
  if (keys.some(key => config[key] !== preset[key])) {
    throw new TypeError(`展厅组合配置与预设不一致: ${entry.slug}`)
  }
  const urls = createTemplateArtifactUrls(entry.slug)
  if (entry.urls.demo !== urls.demo || entry.urls.download !== urls.download || entry.urls.stackblitz !== urls.stackblitz) {
    throw new TypeError(`展厅组合 URL 契约不一致: ${entry.slug}`)
  }
}

export interface StackBlitzProjectPayload {
  title: string
  description: string
  template: 'node'
  files: Record<string, string>
}

/**
 * 生成相对于 Pages 根目录的制品路径。
 * @param slug 矩阵组合公开标识
 * @returns 三类公开制品路径
 */
export function createTemplateArtifactUrls(slug: string): TemplateArtifactUrls {
  return {
    demo: `demos/${slug}/`,
    download: `downloads/vite-template-${slug}.zip`,
    stackblitz: `stackblitz/${slug}.json`,
  }
}

/**
 * 规范化 GitHub Pages 仓库根路径。
 * @param value 原始 base path
 * @returns 包含首尾斜杠的 base path
 */
export function normalizeTemplateGalleryBasePath(value: string): string {
  const segments = value.split('/').filter(Boolean)
  return segments.length === 0 ? '/' : `/${segments.join('/')}/`
}

/**
 * 生成 VITE_APP_CODE 使用的无首尾斜杠路径。
 * @param slug 矩阵组合公开标识
 * @param basePath Pages 仓库根路径
 * @returns Demo 对应 app code
 */
export function createTemplateDemoAppCode(
  slug: string,
  basePath = DEFAULT_TEMPLATE_GALLERY_BASE_PATH,
): string {
  const normalizedBase = normalizeTemplateGalleryBasePath(basePath)
  return `${normalizedBase.slice(1)}demos/${slug}`.replace(/\/$/, '')
}

/**
 * 校验并解析 Pages 发布的 manifest。
 * @param value fetch 得到的未知 JSON
 * @returns 类型化 manifest
 */
export function parseTemplateGalleryManifest(value: unknown): TemplateGalleryManifest {
  if (!isRecord(value)
    || value.schemaVersion !== TEMPLATE_GALLERY_SCHEMA_VERSION
    || typeof value.commit !== 'string'
    || typeof value.generatedAt !== 'string'
    || typeof value.count !== 'number'
    || !Array.isArray(value.entries)) {
    throw new TypeError('模板展厅 manifest 格式无效')
  }

  if (value.count !== value.entries.length || !value.entries.every(isTemplateGalleryEntry)) {
    throw new TypeError('模板展厅 manifest 条目不完整')
  }
  if (value.cliVersion !== undefined) {
    parseGalleryCliVersion(value.cliVersion)
    const seen = new Set<string>()
    for (const entry of value.entries as TemplateGalleryEntry[]) {
      if (entry.commit !== value.commit || seen.has(entry.slug)) {
        throw new TypeError(`模板展厅条目重复或来源版本不一致: ${entry.slug}`)
      }
      assertGalleryPreset(entry)
      seen.add(entry.slug)
    }
  }
  return value as unknown as TemplateGalleryManifest
}

/**
 * 校验单个 shard 导出的组合 metadata。
 * @param value metadata JSON
 * @returns 类型化展厅条目
 */
export function parseTemplateGalleryEntry(value: unknown): TemplateGalleryEntry {
  if (!isTemplateGalleryEntry(value)) {
    throw new TypeError('模板展厅 metadata 格式无效')
  }
  return value as unknown as TemplateGalleryEntry
}

/**
 * 校验 StackBlitz 懒加载项目数据。
 * @param value fetch 得到的未知 JSON
 * @returns 可交给 StackBlitz SDK 的项目
 */
export function parseStackBlitzProjectPayload(value: unknown): StackBlitzProjectPayload {
  if (!isRecord(value)
    || typeof value.title !== 'string'
    || typeof value.description !== 'string'
    || value.template !== 'node'
    || !isRecord(value.files)
    || !Object.values(value.files).every(file => typeof file === 'string')) {
    throw new TypeError('StackBlitz 项目数据格式无效')
  }
  assertStackBlitzRuntimeContract(value.files as Record<string, string>)
  return value as unknown as StackBlitzProjectPayload
}

function assertStackBlitzRuntimeContract(files: Record<string, string>): void {
  const packageJsonContent = files['package.json']
  const developmentEnv = files['.env.development']
  const productionEnv = files['.env.production']
  const stackblitzConfig = files['.stackblitzrc']
  if (packageJsonContent === undefined
    || developmentEnv === undefined
    || productionEnv === undefined
    || stackblitzConfig === undefined) {
    throw new TypeError('StackBlitz 项目缺少运行配置')
  }

  let packageJson: {
    packageManager?: unknown
    devDependencies?: Record<string, unknown>
    scripts?: Record<string, unknown>
  }
  let config: { installDependencies?: unknown, startCommand?: unknown }
  try {
    packageJson = JSON.parse(packageJsonContent) as typeof packageJson
    config = JSON.parse(stackblitzConfig) as typeof config
  }
  catch (error) {
    throw new TypeError('StackBlitz 项目运行配置无法解析', { cause: error })
  }

  const injectedEnvironment = parseStackBlitzInjectedEnvironment(config.startCommand)
  if (typeof packageJson.scripts?.dev !== 'string'
    || packageJson.packageManager !== STACKBLITZ_PACKAGE_MANAGER
    || config.installDependencies !== false
    || injectedEnvironment === undefined
    || files['.env'] !== undefined
    || typeof packageJson.devDependencies?.sass !== 'string'
    || packageJson.devDependencies['sass-embedded'] !== undefined
    || hasEnvironmentEntry(developmentEnv, 'VITE_APP_CODE')
    || hasEnvironmentEntry(productionEnv, 'VITE_APP_CODE')
    || hasEnvironmentEntry(developmentEnv, 'VITE_APP_TITLE')
    || hasEnvironmentEntry(productionEnv, 'VITE_APP_TITLE')
    || hasEnvironmentEntry(developmentEnv, 'VITE_STANDALONE')
    || hasEnvironmentEntry(productionEnv, 'VITE_STANDALONE')
    || !hasUniqueEnvironmentEntry(injectedEnvironment, 'VITE_APP_CODE', '')
    || !hasNonEmptyEnvironmentEntry(injectedEnvironment, 'VITE_APP_TITLE')) {
    throw new TypeError('StackBlitz 项目运行配置无效')
  }

  const viteConfig = files['vite.config.ts'] || ''
  if (viteConfig.includes('vite-plugin-qiankun')
    && !hasUniqueEnvironmentEntry(injectedEnvironment, 'VITE_STANDALONE', 'true')) {
    throw new TypeError('StackBlitz qiankun 项目未启用独立预览')
  }
}

function parseStackBlitzInjectedEnvironment(value: unknown): string | undefined {
  if (typeof value !== 'string'
    || !value.startsWith('echo ')
    || !value.endsWith(STACKBLITZ_START_COMMAND_SUFFIX)) {
    return undefined
  }
  const encoded = value.slice('echo '.length, -STACKBLITZ_START_COMMAND_SUFFIX.length)
  if (!/^[a-z0-9+/]+={0,2}$/i.test(encoded)) {
    return undefined
  }
  try {
    const binary = atob(encoded)
    const bytes = Uint8Array.from(binary, character => character.charCodeAt(0))
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  }
  catch {
    return undefined
  }
}

function hasEnvironmentEntry(content: string, name: string): boolean {
  return content
    .split(/\r?\n/)
    .some(line => line.startsWith(`${name}=`))
}

function hasUniqueEnvironmentEntry(content: string, name: string, value: string): boolean {
  const entries = content
    .split(/\r?\n/)
    .filter(line => line.startsWith(`${name}=`))
  return entries.length === 1 && entries[0] === `${name}=${value}`
}

function hasNonEmptyEnvironmentEntry(content: string, name: string): boolean {
  const prefix = `${name}=`
  const entries = content
    .split(/\r?\n/)
    .filter(line => line.startsWith(prefix))
  return entries.length === 1 && entries[0]!.slice(prefix.length).trim().length > 0
}

function isTemplateGalleryEntry(value: unknown): boolean {
  if (!isRecord(value)
    || value.schemaVersion !== TEMPLATE_GALLERY_SCHEMA_VERSION
    || typeof value.slug !== 'string'
    || !/^[a-z0-9][a-z0-9-]*$/.test(value.slug)
    || typeof value.name !== 'string'
    || typeof value.commit !== 'string'
    || !isRecord(value.config)
    || (value.config.store !== undefined && typeof value.config.store !== 'boolean')
    || (value.config.tailwind !== undefined && typeof value.config.tailwind !== 'boolean')
    || !isRecord(value.urls)
    || !isRecord(value.sizes)) {
    return false
  }

  return typeof value.urls.demo === 'string'
    && typeof value.urls.download === 'string'
    && typeof value.urls.stackblitz === 'string'
    && isValidSize(value.sizes.demo)
    && isValidSize(value.sizes.sourceZip)
    && isValidSize(value.sizes.stackblitz)
    && isValidSize(value.sizes.total)
    && value.sizes.total === value.sizes.demo + value.sizes.sourceZip + value.sizes.stackblitz
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isValidSize(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}
