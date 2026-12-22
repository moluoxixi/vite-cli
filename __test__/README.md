# 脚手架测试

从仓库根目录执行。建议使用 Node.js 24 LTS，先用仓库指定的 pnpm 安装依赖。浏览器套件需要 Chromium，完整矩阵还需要 npm 10 和 Yarn Classic 1.22.22。

```sh
pnpm install --frozen-lockfile
pnpm --filter @moluoxixi/vite-cli-test exec playwright install chromium
```

也可用 `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` 指向本机可执行的 Chromium。默认使用 Playwright 下载的版本。

## 按验证目的选择命令

| 命令 | 验证范围 |
| --- | --- |
| `pnpm type-check`、`pnpm lint` | CLI、测试、展厅及装配脚本 |
| `pnpm test:unit` | 包括真实 CLI 子进程、预设、生成保护、Axios 请求、Vite 环境、展厅和工作流 |
| `pnpm test:generation` | 全部 3,072 组分别用原始输入和重排后的预设输入生成项目，逐文件比较字节并校验依赖、README 和入口。无需安装生成项目 |
| `pnpm test:pack` | 编译 CLI，实际执行 pnpm pack，临时目录中用 npm 安装压缩包，运行安装后的 create-app 可执行文件 |
| `pnpm test:build-smoke` | 两框架的精简项目，以及两类路由和两种运行模式的代表工程 |
| `pnpm test:e2e` | 包含构建冒烟测试、16 个全功能 pnpm 组合、Git Hooks、本地浏览器及 StackBlitz 文本载荷验证 |
| `pnpm test` | 单元测试和普通 E2E。全量生成、打包测试和完整矩阵有独立命令 |
| `pnpm test:matrix` | 对每个预设分别执行生成、安装、类型检查、ESLint、构建和产物检查 |

浏览器套件验证普通项目的首页、菜单和深层路由，qiankun 宿主内带路径前缀的挂载、卸载和再次挂载，以及还原 StackBlitz 载荷后实际运行的 Vite 项目。Windows 默认跳过 StackBlitz 本地进程验证，可设置 `STACKBLITZ_RUNTIME_FORCE=true` 启用。远端编辑器和 Preview iframe 仍需在真实发布后另行验证。

Git Hooks 测试在一次性临时仓库中确认 Commitlint 拒绝不规范的提交说明，启用 ESLint 时 lint-staged 拒绝语法错误，修正后可正常提交。PR 在 Windows 上额外使用与发布一致的 Node.js LTS 验证这些钩子。CLI 创建项目时不会替用户创建提交。

## 完整矩阵和分片

`src/core/capabilities.ts` 维护可选能力，`src/core/configMatrix.ts` 枚举全部组合。两个框架各有两种 UI 选择、两种路由、两种运行模式、三种包管理器，加上状态库、Tailwind CSS、国际化、Sentry、ESLint、Husky 六个布尔开关，共 `2 × 2 × 2 × 2 × 3 × 2⁶ = 3072` 组。原有 384 组仍使用 v1 标识，其他组合使用 v2。

矩阵为每个项目安装自己的依赖。启用 ESLint 时运行生成项目自带的 `lint:eslint`。关闭时从工作区加载相同框架的社区规则，在生成目录执行检查。Yarn Classic 的安装使用互斥锁。并发运行的 Yarn 命令还会关闭共享 V8 脚本编译缓存，依赖包下载缓存仍然可用。该设置只作用于矩阵的测试进程。

```sh
# 单个组合，用于调试
MATRIX_SHARD_COUNT=3072 MATRIX_SHARD_INDEX=0 pnpm test:matrix

# 与 CI 一致的第一个分片
MATRIX_SHARD_COUNT=12 MATRIX_SHARD_INDEX=0 pnpm test:matrix

# 完整矩阵，需预留较长运行时间
pnpm test:matrix
```

CI 的 12 个分片按矩阵下标取余，编号 0 到 11，各有 256 组。分片数量和下标必须是有效整数。组合顺序可能随能力更新，定位项目优先记录预设标识。

## 展厅制品

设置 `MATRIX_EXPORT_DIR` 后，每个通过检查的组合输出 `entries/<slug>/`。每组都包含独立构建的 `demo/`、保留锁文件的 `source.zip`、`stackblitz.json` 和 `metadata.json`。ZIP 与在线编辑载荷共用源码清单。后者固定用 pnpm 启动，省略锁文件，通过启动命令恢复根环境文件，并为 qiankun 设置独立预览。

```sh
MATRIX_SHARD_COUNT=12 MATRIX_SHARD_INDEX=0 \
  MATRIX_EXPORT_DIR="$PWD/.gallery-shards/template-gallery-shard-0" \
  TEMPLATE_GALLERY_BASE_PATH=/vite-cli/ pnpm test:matrix
```

本地装配前先为 12 个分片分别导出。默认提交标识为 `local`。Pages 从同一次成功发布下载版本文件并设置 `GALLERY_CLI_VERSION_FILE`。本地也可传入确切的 `GALLERY_CLI_VERSION` 测试命令复制，未提供版本时隐藏复制入口。

```sh
pnpm gallery:build
GALLERY_COMMIT=local GALLERY_BASE_PATH=/vite-cli/ pnpm gallery:assemble
```

装配时检查分片编号、所有预设、提交、URL、版本和制品。仅包管理器、ESLint 或 Git Hooks 不同的组合共用一份演示资源，保留原链接、查询参数、路由、独立 ZIP 和 StackBlitz。站点体积默认上限为 900 MiB。

装配使用与输出目录同级的临时目录。所有检查通过后才替换 `.gallery-site/`。用 `GALLERY_OUTPUT_DIR` 指定其他路径时，请选择新目录、空目录或上一次装配生成的站点目录。
