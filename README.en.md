# @moluoxixi/create-app

[简体中文](README.md) | **English**

Create a Vue 3 or React 18 application with Vite and TypeScript. Each project includes a router, sample pages, a small Axios client and a README that describes the selected tools. Edit the generated source and Vite configuration directly.

[Explore the template gallery](https://moluoxixi-template.github.io/vite-cli/) · [Source code](https://github.com/moluoxixi/vite-cli)

## Quick start

Node.js 24 LTS is recommended. Supported versions are 22.18+ on the 22.x line and 24 or later. Choose one of the following commands to start the interactive setup.

```sh
npx @moluoxixi/create-app@latest my-app
pnpm dlx @moluoxixi/create-app@latest my-app
```

Preview a small React project, then create it with the same choices.

```sh
npx @moluoxixi/create-app@latest demo --framework react --ui none --no-store --router manual --dry-run
npx @moluoxixi/create-app@latest demo --framework react --ui none --no-store --router manual --yes
cd demo
npm run dev
```

To create a Vue micro frontend with Element Plus, Pinia, Tailwind CSS, internationalization, Sentry, ESLint and Git hooks, run the following commands.

```sh
npx @moluoxixi/create-app@latest dashboard --framework vue --ui element-plus --store --tailwind --i18n --sentry --eslint --husky --micro qiankun --package-manager pnpm --yes
cd dashboard
pnpm dev
```

## Options

Use `create-app [project-name]` or `create-app create [project-name]`. The interactive setup asks only for missing choices. Explicit options override presets, and presets override defaults. Without a terminal, supply `--yes`, a preset or all required answers.

| Option | Choices or behavior | Default for unattended creation |
| --- | --- | --- |
| `--framework` | `vue`, `react` | `vue` |
| `--ui` | `element-plus` for Vue, `ant-design` for React, or `none` | The framework's UI library |
| `--router` | `pages` for vite-plugin-pages, `manual` for an explicit route table | `pages` |
| `--store` | Pinia or Zustand | On |
| `--eslint` | ESLint with TypeScript ESLint and framework plugins | On |
| `--tailwind`, `--i18n`, `--sentry`, `--husky` | Tailwind CSS, translations, error monitoring, Git hooks | Off |
| `--micro qiankun` | Create a qiankun child app. Use `--no-micro` for a standalone app | Standalone |
| `--package-manager` | `pnpm`, `npm`, `yarn` (Classic) | Detected package manager, falling back to pnpm |
| `--git`, `--install` | Initialize Git and install dependencies. Use `--no-git` and `--no-install` independently | On |
| `--author`, `--description` | Set package.json metadata | Empty author, `A Vite project` |
| `--preset <slug>` | Select a built-in combination and skip prompts | None |
| `-y`, `--yes` | Accept defaults. An omitted project name becomes `my-app` | Off |
| `--dry-run` | Show the plan and selected templates without writing a project | Off |

Use `--no-*` to turn off a boolean feature, such as `--no-eslint`. See `--help` for the complete list. The gallery offers versioned commands, demos, source ZIPs and StackBlitz. You can customize a preset with additional flags.

```sh
npx @moluoxixi/create-app@latest demo --preset v1-vue-element-plus-standard-pages-pnpm-i0-s0-e1-h0 --no-tailwind --no-git --no-install
```

Choose a new or empty directory directly under the current directory. The CLI rejects files, symbolic links and non-empty directories. It skips Git initialization inside an existing working tree and leaves staging, commits and remotes to you. If installation fails, the project remains available. The CLI exits with a nonzero status and prints a retry command. Keep the lockfile created by the package manager.

## Generated project

- Vue uses Vue Router. React uses React Router. Register manual routes in `src/router/routes.ts` or `src/router/routes.tsx`. For file-based routing, add pages to `src/pages`.
- `src/apis/request.ts` uses `axios.create`. See `src/apis/services/example.ts` for a paginated request. Add authentication, response mapping and error handling to match your API.
- Use `.env.local` to set `VITE_API_BASE_URL`, `VITE_TIMEOUT` and `VITE_APP_CODE`. Set `API_PROXY_TARGET` to forward development API requests. All `VITE_` variables are visible to the browser.
- Sentry starts reporting errors when `VITE_SENTRY_DSN` is present. Production source map uploads require `SENTRY_ORG`, `SENTRY_PROJECT` and `SENTRY_AUTH_TOKEN`. Keep the token in the build environment.
- The project README lists commands for development, type checking, building, previewing and optional tools. Husky installs hooks only when enabled in a project with its own Git repository.

## Developing the CLI

Use the pnpm version specified by the root `packageManager` field and run these commands from the repository root.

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

`pnpm test:generation` compares the output for all 3,072 presets. `pnpm test:pack` installs the actual npm package outside the repository. The full installation and build matrix, `pnpm test:matrix`, is a longer run. See the [testing guide](__test__/README.md) for shards, browser tests and artifacts.

## License

[MIT](LICENSE.txt)
