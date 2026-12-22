# 03 框架和可选功能

[方案](../plans/standard-scaffold.md) · 框架模板会话 · 与生成器只共享已约定接口

- 负责 `templates/vue` 和 `templates/react`（各自 ESLint 和 React 的冗余 API 类型除外），所有模板的 tsconfig，公共基础包、样式、环境文件、Git 忽略规则、Husky 和 Tailwind 模板。
- 实现独立可选的 UI、状态库与 Tailwind。保留 standard/qiankun、嵌套路由和页面体验。消除状态、样式、业务逻辑与 UI 之间的隐含依赖。移除未用手写公共工具及 loading 指令，保持模板可读。
- 清理子模块、锁文件忽略、无用依赖及重复配置。Sentry 只用环境变量，Pinia 注册通过明确的组合贡献注入一次。
- 验收标准为有无 UI、状态、Tailwind 与 Sentry 交叉生成通过，两个框架都不依赖未选模块，Git Hooks 与 ESLint 可分开使用。

## 落地和复核

两个框架均支持无 UI、无状态库和无 Tailwind。公共与框架 tsconfig 从 90 份合并到 5 份，应用保留 4 份。Sentry 通过官方 SDK 按环境启用，只有构建端读取上传凭据。

集成时进一步移除 React 的递归菜单数据复制、Vue 的路径推断和重复路由类型。Ant Design 原生渲染嵌套菜单，Element Plus 直接显示 Vue Router 的子路由。两种路由模式都使用框架自带的嵌套路由出口。

`__test__/unit/templates/build-env.spec.ts` 验证开发代理和 Sentry 条件。真实浏览器覆盖独立路由、qiankun 挂载与卸载。构建冒烟检查精简与完整项目。
