import fs from 'node:fs'
import path from 'node:path'
import { expect } from 'vitest'
import type { ProjectConfigType } from '@/types'
import type { PackageJson } from '@/types/packageJson'

/** 快速生成矩阵与实际安装矩阵共同执行。所有断言均在安装依赖前检查。 */
export function verifyGeneratedContract(config: ProjectConfigType): void {
  const { framework, targetDir, uiLibrary, store = true, tailwind = true, sentry, eslint, husky, i18n, microFrontend } = config
  const vue = framework === 'vue'
  const read = (file: string) => fs.readFileSync(path.join(targetDir, file), 'utf8')
  const has = (file: string) => fs.existsSync(path.join(targetDir, file))
  const main = read(vue ? 'src/main.ts' : 'src/main.tsx')
  const vite = read('vite.config.ts')
  const readme = read('README.md')
  const manifest = read('package.json')
  const pkg = JSON.parse(manifest) as PackageJson
  const dependencies = pkg.dependencies ?? {}
  const dev = pkg.devDependencies ?? {}
  const scripts = pkg.scripts ?? {}
  const lintStaged = husky && eslint

  expect(manifest).not.toMatch(/catalog:|workspace:|@moluoxixi\/|submodule:|git add|git commit/)
  expect(pkg.name).toBe(config.projectName)
  expect(pkg.packageManager?.split('@')[0]).toBe(config.packageManager)
  const { overrides, resolutions, pnpm } = pkg
  const needsOverrides = husky || microFrontend
  expect(Boolean(overrides)).toBe(needsOverrides && config.packageManager === 'npm')
  expect(Boolean(resolutions)).toBe(needsOverrides && config.packageManager === 'yarn')
  expect(Boolean(pnpm)).toBe(needsOverrides && config.packageManager === 'pnpm')
  const constraints = JSON.stringify(overrides ?? resolutions ?? pnpm ?? {})
  expect(constraints.includes('tmp')).toBe(husky)
  expect(constraints.includes('parse5')).toBe(microFrontend)
  expect(constraints.includes('css-what')).toBe(microFrontend)
  expect(readme).toContain(config.packageManager === 'npm' ? 'npm run dev' : `${config.packageManager} dev`)
  expect(readme).not.toMatch(/undefined|\.cursor|AIRules/i)
  expect(readme.includes('Sentry')).toBe(sentry)
  expect(readme.includes('Tailwind CSS')).toBe(tailwind)
  expect(readme.includes(vue ? 'Pinia' : 'Zustand')).toBe(store)
  expect(readme.includes('qiankun')).toBe(microFrontend)
  expect(readme.includes('lint:eslint')).toBe(eslint)
  expect(readme.includes('Husky')).toBe(husky)
  expect(readme.includes('src/locales')).toBe(i18n)
  expect(readme.includes('vite-plugin-pages')).toBe(config.routeMode === 'pageRoutes')
  expect(readme.includes(`src/pages/guide.${vue ? 'vue' : 'tsx'}`)).toBe(config.routeMode === 'pageRoutes')
  expect(readme.includes('src/layouts/element.vue')).toBe(uiLibrary === 'element-plus')
  expect(readme.includes('menuItems')).toBe(uiLibrary === 'ant-design')
  expect(readme.includes(vue ? 'Element Plus' : 'Ant Design')).toBe(uiLibrary !== 'none')

  const files: Record<string, boolean> = {
    [vue ? 'src/main.tsx' : 'src/main.ts']: false,
    'src/stores': store,
    'src/components/SubMenu.vue': uiLibrary === 'element-plus',
    'src/components/SubMenu': false,
    [`src/pages/guide.${vue ? 'vue' : 'tsx'}`]: true,
    [`src/pages/guide/advanced.${vue ? 'vue' : 'tsx'}`]: true,
    'src/locales': i18n,
    'src/assets/styles/tailwind.css': tailwind,
    'eslint.config.mjs': eslint,
    '.husky/install.mjs': husky,
    '.husky/commit-msg': husky,
    '.husky/pre-commit': lintStaged,
    '.gitignore': true,
    '.env': true,
    '.yarnrc.yml': config.packageManager === 'yarn',
  }
  for (const file of [
    'src/main',
    'vite',
    'atom.mjs',
    'src/apis/ajax',
    'src/utils/common.ts',
    'node_modules',
    'ai',
    'AGENTS.md',
    '.cursor',
    '.cursorignore',
    '.git',
    '.gitmodules',
    '.trellis',
  ]) {
    expect(has(file), file).toBe(false)
  }
  for (const [file, enabled] of Object.entries(files)) {
    expect(has(file), file).toBe(enabled)
  }
  const production: Record<string, boolean> = {
    'axios': true,
    vue,
    'react': !vue,
    'vue-router': vue,
    'react-router-dom': !vue,
    'element-plus': uiLibrary === 'element-plus',
    'antd': uiLibrary === 'ant-design',
    'pinia': vue && store,
    'zustand': !vue && store,
    'vue-i18n': vue && i18n,
    'react-i18next': !vue && i18n,
    '@sentry/vue': vue && sentry,
    '@sentry/react': !vue && sentry,
    'vite-plugin-qiankun': microFrontend,
  }
  const development: Record<string, boolean> = {
    '@vitejs/plugin-vue': vue,
    '@vitejs/plugin-react': !vue,
    'vite-plugin-pages': config.routeMode === 'pageRoutes',
    '@sentry/vite-plugin': sentry,
    'tailwindcss': tailwind,
    '@tailwindcss/postcss': tailwind,
    husky,
    'lint-staged': lintStaged,
    eslint,
    'typescript-eslint': eslint,
    '@eslint/js': eslint,
    'eslint-plugin-vue': vue && eslint,
    'eslint-plugin-react-refresh': !vue && eslint,
    'eslint-plugin-react-hooks': !vue && eslint,
  }
  for (const [name, enabled] of Object.entries(production)) {
    expect(Boolean(dependencies[name]), name).toBe(enabled)
  }
  for (const [name, enabled] of Object.entries(development)) {
    expect(Boolean(dev[name]), name).toBe(enabled)
  }
  for (const unused of ['lodash-es', 'uuid', 'dayjs', 'crypto-js', 'radash', 'sass-loader', 'eslint-plugin-format']) {
    expect(dependencies[unused] ?? dev[unused], unused).toBeUndefined()
  }
  expect(Boolean(scripts['lint:eslint'])).toBe(eslint)
  expect(Boolean(scripts.prepare)).toBe(husky)
  expect(Boolean(pkg['lint-staged'])).toBe(lintStaged)
  expect(Boolean(pkg.postcss)).toBe(tailwind)
  expect(read('src/apis/request.ts')).toContain('axios.create(')
  expect(vite).toContain('import { fileURLToPath, URL } from \'node:url\'')
  expect(vite).not.toMatch(/import F\{|@moluoxixi\//)
  expect(vite.includes('vite-plugin-qiankun')).toBe(microFrontend)
  expect(vite.includes('SENTRY_AUTH_TOKEN')).toBe(sentry)
  expect(main.includes('renderWithQiankun')).toBe(microFrontend)
  expect(main.includes('__POWERED_BY_QIANKUN__')).toBe(microFrontend)
  expect(main.includes('VITE_SENTRY_DSN')).toBe(sentry)
  expect(main.includes('tailwind.css')).toBe(tailwind)
  expect(main.includes('createPinia()')).toBe(vue && store)
  expect(main.match(/createSentryPiniaPlugin\(\)/g) ?? []).toHaveLength(vue && store && sentry ? 1 : 0)
  if (vue && store && sentry) {
    expect(main.indexOf('createSentryPiniaPlugin()')).toBeGreaterThan(main.indexOf('createPinia()'))
    expect(main.indexOf('createSentryPiniaPlugin()')).toBeLessThan(main.indexOf('app.use(store)'))
  }
  if (eslint) {
    const eslintConfig = read('eslint.config.mjs')
    expect(eslintConfig).toContain(vue ? 'eslint-plugin-vue' : 'eslint-plugin-react-hooks')
    expect(eslintConfig).toContain('typescript-eslint')
    expect(eslintConfig).not.toContain('@moluoxixi/')
  }
}
