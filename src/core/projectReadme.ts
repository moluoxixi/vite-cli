import type { NormalizedProjectConfig } from './feature.ts'
import type { PackageJson } from '../types/packageJson.ts'
import { UI_LIBRARY_OPTIONS } from '../constants/index.ts'

/** 只介绍该项目实际拥有的能力和命令，版本取自已合并的清单。 */
export function createProjectReadme(config: NormalizedProjectConfig, pkg: PackageJson): string {
  const { framework, uiLibrary, packageManager } = config
  const vue = framework === 'vue'
  const extension = vue ? 'ts' : 'tsx'
  const pageExtension = vue ? 'vue' : 'tsx'
  const run = (script: string) => packageManager === 'npm' ? `npm run ${script}` : `${packageManager} ${script}`
  const tools = ['Vite', 'TypeScript', vue ? 'Vue 3' : 'React 18', vue ? 'Vue Router' : 'React Router', 'Axios']
  const directories = [
    `- \`src/main.${extension}\` 创建应用并挂载到页面。`,
    '- `src/apis/request.ts` 创建 Axios 实例，`src/apis/services/example.ts` 演示如何请求分页数据。',
    '- `src/assets` 存放全局样式和静态资源。',
    config.pageRoutes
      ? `- vite-plugin-pages 扫描 \`src/pages\` 生成路由。父页面 \`src/pages/guide.${pageExtension}\` 使用 \`${vue ? 'RouterView' : 'Outlet'}\` 显示 \`src/pages/guide/\` 中的子页面。`
      : `- 在 \`src/pages\` 创建页面后，到 \`src/router/routes.${extension}\` 注册路由。`,
  ]
  if (uiLibrary === 'element-plus') {
    directories.push('- `src/layouts/element.vue` 用路由的 `children` 和 `meta.title` 生成导航菜单。')
  }
  else if (uiLibrary === 'ant-design') {
    directories.push('- 在 `src/App.tsx` 的 `menuItems` 中维护导航，菜单项的 `key` 对应路由路径。')
  }
  else {
    directories.push(`- 在 \`src/App.${pageExtension}\` 中维护导航链接。`)
  }
  if (uiLibrary !== 'none') {
    tools.push(UI_LIBRARY_OPTIONS[framework].find(option => option.value === uiLibrary)!.name)
  }
  if (config.store) {
    tools.push(vue ? 'Pinia' : 'Zustand')
    directories.push('- `src/stores` 提供状态管理示例。')
  }
  if (config.tailwind) {
    tools.push('Tailwind CSS')
  }
  if (config.i18n) {
    tools.push(vue ? 'vue-i18n' : 'react-i18next')
    directories.push('- `src/locales` 注册语言和翻译资源。')
  }

  const sections = [
    `# ${config.projectName}`,
    `本项目使用 ${tools.join('、')}。`,
    '## 开始开发',
    `使用 Node.js \`${pkg.engines?.node}\` 和 \`${pkg.packageManager}\`。首次克隆后在项目根目录运行以下命令。`,
    ['```sh', `${packageManager} install`, run('dev'), '```'].join('\n'),
    '使用终端输出的地址访问应用。建议将安装生成的锁文件提交到版本库。',
    '## 开发目录',
    directories.join('\n'),
    '## 本地配置',
    '在 `.env.local` 覆盖默认值，修改后重启开发服务器。所有 `VITE_` 变量对浏览器可见，请勿放入密钥。',
    [
      '- `VITE_APP_PORT` 设置开发端口，`VITE_APP_TITLE` 设置页面标题。',
      '- `VITE_APP_VERSION` 记录应用版本，发布时与项目版本一同更新。',
      '- `VITE_API_BASE_URL` 设置接口前缀，`VITE_TIMEOUT` 设置请求超时毫秒数，默认 30000。',
      '- 开发时可设置 `API_PROXY_TARGET=http://localhost:8080` 将 `/api` 转发到后端。生产环境需另外配置网关。',
    ].join('\n'),
    '## 检查与部署',
    [
      `- 运行 \`${run('type-check')}\` 检查类型。`,
      ...(config.eslint ? [`- 运行 \`${run('lint:eslint')}\` 检查代码，规则在 \`eslint.config.mjs\` 中。`] : []),
      ...(config.husky ? ['- Git Hooks 使用 Husky 和 Commitlint。若安装依赖时尚未创建 Git 仓库，初始化后重新安装依赖即可启用。'] : []),
      `- 运行 \`${run('build')}\` 生成 \`dist/\`，再用 \`${run('preview')}\` 本地预览。`,
      `- 运行 \`${run('build:zip')}\` 将构建结果打包为 ZIP。`,
    ].join('\n'),
    '使用 `VITE_APP_CODE` 配置部署子路径。例如 `app` 对应 `/app/`，留空部署到根目录。将静态文件部署到对应目录，并让应用内的前端路由回退到该目录的 `index.html`。',
  ]

  if (config.microFrontend) {
    sections.push(
      '## qiankun 接入',
      '在宿主应用中注册子应用，名称与 `VITE_APP_CODE` 一致，挂载时通过 `props.activeRule` 传入路由前缀。需独立调试时，在 `.env.local` 设置 `VITE_STANDALONE=true`。',
    )
  }
  if (config.sentry) {
    sections.push(
      '## Sentry',
      '设置 `VITE_SENTRY_DSN` 后启用错误上报。要在生产构建时上传 source map，请在 CI 环境中设置 `SENTRY_ORG`、`SENTRY_PROJECT` 和 `SENTRY_AUTH_TOKEN`。令牌只供构建使用，请勿提交到仓库。',
    )
  }
  return `${sections.join('\n\n')}\n`
}
