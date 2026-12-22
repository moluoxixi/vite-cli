import type { PackageManagerType } from '../types/index.ts'
import type { PackageJson } from '../types/packageJson.ts'

// cz-customizable 和 vite-plugin-qiankun 的依赖树仍要求旧版本。
// 独立项目不会继承仓库的 pnpm-workspace.yaml，需按实际安装工具写入约束。
export function applyDependencyOverrides(pkg: PackageJson, manager: PackageManagerType): void {
  const commitizen = Boolean(pkg.devDependencies?.['cz-customizable'])
  const qiankun = Boolean(pkg.dependencies?.['vite-plugin-qiankun'])
  if (!commitizen && !qiankun) {
    return
  }

  const tmp = '^0.2.6'
  const cssWhat = '^8.1.0'
  const parse5 = '^8.1.1'
  if (manager === 'npm') {
    pkg.overrides = {
      ...(commitizen && { 'external-editor': { tmp } }),
      ...(qiankun && { 'vite-plugin-qiankun': { 'css-what': cssWhat, parse5 } }),
    }
  }
  else if (manager === 'yarn') {
    pkg.resolutions = {
      ...(commitizen && { '**/external-editor/tmp': tmp }),
      ...(qiankun && {
        '**/vite-plugin-qiankun/**/css-what': cssWhat,
        '**/vite-plugin-qiankun/**/parse5': parse5,
      }),
    }
  }
  else {
    pkg.pnpm = {
      overrides: {
        ...(commitizen && { 'external-editor>tmp': tmp }),
        ...(qiankun && { 'css-what@>=2 <8.1.0': cssWhat, 'parse5@7': parse5 }),
      },
    }
  }
}
