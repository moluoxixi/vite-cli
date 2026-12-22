import type { PackageManagerType } from '../types/index.ts'
import process from 'node:process'
import { PACKAGE_MANAGERS } from '../constants/index.ts'

/** 读取调用方的包管理器，不执行外部命令，也不把本机身份写进项目。 */
export function detectPackageManager(userAgent = process.env.npm_config_user_agent): PackageManagerType {
  const name = userAgent?.split('/')[0]
  return PACKAGE_MANAGERS.find(manager => manager === name) ?? 'pnpm'
}
