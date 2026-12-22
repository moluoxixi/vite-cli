# @moluoxixi/create-app

**简体中文** | [English](README.en.md)

创建使用 Vite 和 TypeScript 的 Vue 3 或 React 18 项目。生成的代码可直接修改，项目包含路由、基础页面、Axios 请求示例，以及一份与选项对应的 README。

[浏览模板展厅](https://moluoxixi-template.github.io/vite-cli/) · [查看源码](https://github.com/moluoxixi/vite-cli)

## 快速开始

支持 Node.js 22.18+（22.x）和 24 及以上版本，推荐 24 LTS。选择一种方式启动问答。

```sh
npx @moluoxixi/create-app@latest my-app
pnpm dlx @moluoxixi/create-app@latest my-app
```

如果已经知道需要的功能，可以直接传参。下面先预览一个精简的 React 项目，再用同样的选项创建。

```sh
npx @moluoxixi/create-app@latest demo --framework react --ui none --no-store --router manual --dry-run
npx @moluoxixi/create-app@latest demo --framework react --ui none --no-store --router manual --yes
cd demo
npm run dev
```

以下命令生成 Vue 子应用，启用 Element Plus、Pinia、Tailwind CSS、国际化、Sentry、ESLint 和 Git Hooks。

```sh
npx @moluoxixi/create-app@latest dashboard --framework vue --ui element-plus --store --tailwind --i18n --sentry --eslint --husky --micro qiankun --package-manager pnpm --yes
cd dashboard
pnpm dev
```

## 选项

支持 `create-app [project-name]` 和 `create-app create [project-name]`。交互时只询问尚未指定的内容。显式参数优先于预设，预设优先于默认值。没有交互终端时可用 `--yes`、`--preset` 或完整参数。

| 参数 | 可选值或行为 | 自动选择时的默认值 |
| --- | --- | --- |
| `--framework` | `vue`、`react` | `vue` |
| `--ui` | Vue 选 `element-plus`，React 选 `ant-design`，也可选 `none` | 对应框架的组件库 |
| `--router` | `pages` 由 vite-plugin-pages 扫描，`manual` 手动注册 | `pages` |
| `--store` | Pinia 或 Zustand | 开启 |
| `--eslint` | ESLint、TypeScript ESLint 与框架插件 | 开启 |
| `--tailwind`、`--i18n`、`--sentry`、`--husky` | Tailwind CSS、国际化、错误监控、Git Hooks | 关闭 |
| `--micro qiankun` | 生成 qiankun 子应用，`--no-micro` 独立运行 | 独立运行 |
| `--package-manager` | `pnpm`、`npm`、`yarn`（Classic） | 识别调用工具，无法识别时使用 pnpm |
| `--git`、`--install` | 初始化 Git、安装依赖，分别支持 `--no-git` 和 `--no-install` | 开启 |
| `--author`、`--description` | 写入 package.json | 作者留空，描述为 `A Vite project` |
| `--preset <slug>` | 从内置预设选择配置，跳过问答 | 无 |
| `-y`、`--yes` | 采用缺省值，项目名省略时使用 `my-app` | 关闭 |
| `--dry-run` | 预览配置、模板顺序和后续操作，全程不写入项目 | 关闭 |

每个布尔选项均支持 `--no-*`，例如 `--no-eslint`。使用 `--help` 查看当前版本的完整参数。展厅提供固定版本的创建命令、在线演示、源码 ZIP 和 StackBlitz。可以在预设基础上覆盖单个选项。

```sh
npx @moluoxixi/create-app@latest demo --preset v1-vue-element-plus-standard-pages-pnpm-i0-s0-e1-h0 --no-tailwind --no-git --no-install
```

目标是当前目录下的新目录或空目录，已有文件、符号链接和非空目录都会被拒绝。脚手架在已有 Git 工作树中跳过初始化，不自动暂存、提交或配置远端。安装失败时保留项目并返回非零退出码，进入项目后可按提示重新安装。请保留所选包管理器生成的锁文件。

## 生成的项目

- Vue 使用 Vue Router，React 使用 React Router。手动路由在 `src/router/routes.ts` 或 `src/router/routes.tsx` 中维护。文件路由在 `src/pages` 新建页面。
- `src/apis/request.ts` 使用 `axios.create`，`src/apis/services/example.ts` 演示分页请求。按业务需要配置鉴权、响应转换与错误处理。
- 在 `.env.local` 配置 `VITE_API_BASE_URL`、`VITE_TIMEOUT`、`VITE_APP_CODE` 等变量。开发代理可用 `API_PROXY_TARGET` 指向后端。所有 `VITE_` 变量都对浏览器可见。
- Sentry 在设置 `VITE_SENTRY_DSN` 后上报错误。生产构建上传 source map 还需要 `SENTRY_ORG`、`SENTRY_PROJECT` 和 `SENTRY_AUTH_TOKEN`。只在构建环境提供令牌。
- 项目 README 列出对应的安装、启动、类型检查、构建、预览与可选工具命令。启用 Husky 且当前项目有自己的 Git 仓库时才安装钩子。

## 开发脚手架

使用仓库 `packageManager` 指定的 pnpm 版本。在仓库根目录运行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm audit
pnpm dev demo --dry-run
pnpm type-check
pnpm lint
pnpm test:unit
pnpm test:generation
pnpm test:pack
pnpm --filter @moluoxixi/vite-cli-test exec playwright install chromium
pnpm test:e2e
pnpm gallery:build
```

`pnpm test:generation` 比较全部 3,072 个预设的生成结果。`pnpm test:pack` 在仓库外安装实际 npm 包。完整安装和构建矩阵使用 `pnpm test:matrix`，运行时间较长。分片方式、浏览器和制品验证见[测试说明](__test__/README.md)。

## 许可

[MIT](LICENSE.txt)
