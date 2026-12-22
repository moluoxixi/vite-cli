# 01 生成器与配置

[方案](../plans/standard-scaffold.md) · 主会话 · 依赖已冻结的配置约定

- 更新 `src/types`、`constants`、`core`（问答除外）、`generators` 和相关测试。实现可选状态、Tailwind、无 UI，检查冗余标记和合法组合。
- 统一模板解析器，供文件复制和 Atom 复用，声明允许覆盖的路径，拒绝未知冲突。重排输入属性不影响输出。进入写入前保护用户文件。
- 定义稳定可逆的预设与矩阵，保留全部旧标识。生成与实际开启能力匹配的 README。处理无 Store 的 Sentry、相对部署和 Vite 配置。
- 验收以旧组合兼容、全部新组合可枚举、同值同输出、无内部文件和错误不清空用户目录为准。

## 落地和复核

`src/core/configMatrix.ts` 保留 384 个 v1 标识，新增 2,688 个 v2 标识。`src/core/feature.ts` 为文件、依赖、入口和预览提供统一顺序。`src/generators/project.ts` 在同级临时目录生成，写入前复核目标。

`pnpm test:generation` 对每个组合生成两份工程，比较文件名和每个字节。单测另外检查模板冲突、用户文件保护、旧配置默认值和 Pinia 插件注册次数。
