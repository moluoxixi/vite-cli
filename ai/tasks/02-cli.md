# 02 命令行、Git 和安装

[方案](../plans/standard-scaffold.md) · 命令行会话 · 与生成器只共享已约定接口

- 负责 `src/index.ts`、`src/commands/`、`src/core/prompts.ts`、`src/utils/install.ts`、`src/utils/npmConfig.ts` 和这部分测试。可新增命令行专用模块。
- 实现参数、预设、单选跳过、复选、默认值、包管理器识别、预览、非交互和取消策略。统一命令入口的错误和退出状态。
- 初始化 Git 只在确有需要时执行，禁用子模块、自动提交和嵌套仓库。两项后续操作可独立跳过，失败输出恢复手段。CLI 不自行清空目录。
- 验收覆盖参数冲突、预览无写入、无 Git、在父仓库内、npm 安装失败、非空目录和非法配置。根元数据和模板文件由其他任务处理。

## 落地和复核

`src/index.ts` 注册两种入口与互斥选项，`src/core/prompts.ts` 只询问缺少的配置。`src/commands/create.ts` 分别处理写入、Git 和安装的结果。项目创建不执行提交，也不配置远端。

`__test__/unit/commands/` 覆盖命令行子进程和问答逻辑，`__test__/unit/utils/install.spec.ts` 覆盖父仓库识别及安装失败。伪终端中取消问答返回 130。
