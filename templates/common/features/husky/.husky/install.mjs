import { existsSync } from 'node:fs'
import process from 'node:process'

// 仅对当前项目的仓库安装钩子，避免修改父仓库。
const { CI, HUSKY, NODE_ENV } = process.env
if (existsSync('.git') && (!CI || CI === 'false') && NODE_ENV !== 'production' && HUSKY !== '0') {
  const { default: husky } = await import('husky')
  const message = husky()
  if (message)
    console.warn(message)
}
