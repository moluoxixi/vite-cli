import path from 'node:path'
import process from 'node:process'
import compressing from 'compressing'
import { resolveConfig } from 'vite'

const config = await resolveConfig({}, 'build', 'production')
const dist = path.resolve(config.root, config.build.outDir)
const name = path.basename(config.env.VITE_APP_CODE || 'dist') || 'dist'
const zip = path.resolve(process.cwd(), `${name}.zip`)

await compressing.zip.compressDir(dist, zip)
console.log(`项目已打包至 ${zip}`)
