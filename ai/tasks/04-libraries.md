# 04 请求与代码规范

[方案](../plans/standard-scaffold.md) · 请求与规范会话 · 无运行时上游依赖

- 负责 `templates/common/base/src/apis`、相关业务示例类型及 `templates/*/features/eslint`（tsconfig 除外），新增专门的回归测试。
- 使用 Axios 官方实例与类型，删除 Ajax 继承、路径解释、自定义协议和登录业务假定。分页示例发送扁平参数，响应遵循 Axios 的返回约定。
- 使用成熟的公开 ESLint 配置和匹配的框架插件，去掉生成项目对个人配置包的依赖。检查 npm、pnpm、Yarn 三种环境下的兼容性和独立可用性。
- 使用本地适配器或模拟服务验证实际发出请求，不访问真实接口。验证 Vue 与 React 示例的 ESLint，汇报需要其他任务对齐的模板和依赖。

## 落地和复核

`templates/common/base/src/apis/request.ts` 提供 Axios 实例。分页示例使用普通查询参数并返回原生响应。两个框架分别提供 `eslint.config.mjs`，按需引用公开的 TypeScript、Vue 和 React 插件。

`__test__/unit/templates/request.spec.ts` 检查实际请求、超时和 Axios 错误。生成工程在 npm、pnpm、Yarn Classic 下用自身脚本执行 ESLint。未选 ESLint 时只在测试环境加载对应规则。
