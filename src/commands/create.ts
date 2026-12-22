import type { CreateOptions, CreationPlan } from '../core/prompts.ts'

import chalk from 'chalk'
import ora from 'ora'
import { resolveTemplateLayers } from '../core/feature.ts'
import { collectProjectConfig, FEATURE_OPTIONS } from '../core/prompts.ts'
import { generateProject } from '../generators/project.ts'
import { initGit, installDependencies } from '../utils/install.ts'

function describeCreation({ config, git, install }: CreationPlan): void {
  const features = FEATURE_OPTIONS
    .filter(({ key }) => key !== 'micro' && config[key])
    .map(option => option.name)

  console.log(chalk.bold('项目配置'))
  console.log(`  目标目录  ${config.targetDir}`)
  console.log(`  项目描述  ${JSON.stringify(config.description)}`)
  console.log(`  项目作者  ${JSON.stringify(config.author)}`)
  console.log(`  框架      ${config.framework}`)
  console.log(`  UI        ${config.uiLibrary}`)
  console.log(`  路由      ${config.routeMode}`)
  console.log(`  运行模式  ${config.microFrontendEngine ?? 'standard'}`)
  console.log(`  附加功能  ${features.join('、') || '无'}`)
  console.log(`  包管理器  ${config.packageManager}`)
  console.log(`  Git       ${git ? '工作树外执行 git init' : '跳过'}`)
  console.log(`  依赖安装  ${install ? `${config.packageManager} install` : '跳过'}`)
}

export async function createProject(projectName?: string, options: CreateOptions = {}): Promise<void> {
  const plan = await collectProjectConfig(projectName, options)
  const { config, git, install } = plan
  describeCreation(plan)
  if (options.dryRun) {
    console.log(`  模板顺序  ${resolveTemplateLayers(config).join(' → ')}`)
    console.log(chalk.blue('预览完成，未写入任何文件。'))
    return
  }

  const spinner = ora('正在生成项目文件').start()
  try {
    await generateProject(config)
    spinner.succeed('项目文件已生成')
  }
  catch (error) {
    spinner.fail('项目生成失败')
    throw error
  }

  if (git) {
    try {
      const status = await initGit(config.targetDir)
      console.log(status === 'existing' ? '已在 Git 仓库中，跳过初始化。' : 'Git 初始化成功。')
    }
    catch (error) {
      const reason = error instanceof Error ? error.message : String(error)
      console.warn(chalk.yellow(
        `Git 初始化失败，项目文件已保留。\n${reason}\n修复 Git 并确认项目位于仓库外后，可执行 git -C ${config.projectName} init`,
      ))
    }
  }

  const { packageManager } = config
  if (install) {
    try {
      await installDependencies(packageManager, config.targetDir)
      console.log(chalk.green('依赖安装成功。'))
    }
    catch (error) {
      const reason = error instanceof Error ? error.message : String(error)
      throw new Error(
        `${reason}\n项目文件已保留，请修复后重试\n  cd ${config.projectName}\n  ${packageManager} install`,
        { cause: error },
      )
    }
  }

  console.log(chalk.bold('下一步'))
  console.log(`  cd ${config.projectName}`)
  if (!install) {
    console.log(`  ${packageManager} install`)
  }
  console.log(`  ${packageManager} ${packageManager === 'npm' ? 'run dev' : 'dev'}`)
}
