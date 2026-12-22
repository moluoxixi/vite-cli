import path from 'node:path'
import { Buffer } from 'node:buffer'
import { runInNewContext } from 'node:vm'

import fs from 'fs-extra'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type { TemplateGalleryEntry } from '@/core/templateGallery'
import { createStackBlitzStartCommand } from '@/core/templateGallery'
import { assembleGallerySite } from '../../../scripts/gallery/assemble'
import { cleanupTempDir, createTempDir } from '@test/test-utils'

let tempDir: string
let artifactsDir: string
let galleryDistDir: string
let outputDir: string

beforeEach(async () => {
  tempDir = await createTempDir('vite-cli-gallery-assemble-')
  artifactsDir = path.join(tempDir, 'artifacts')
  galleryDistDir = path.join(tempDir, 'gallery-dist')
  outputDir = path.join(tempDir, 'site')
  await fs.outputFile(path.join(galleryDistDir, 'index.html'), '<main>Gallery</main>')
  await fs.outputFile(path.join(galleryDistDir, 'stackblitz.html'), '<main>StackBlitz</main>')
})

afterEach(async () => {
  await cleanupTempDir(tempDir)
})

describe('gallery assembler', () => {
  it('汇总 shard 制品并生成单一 Pages 目录', async () => {
    const slug = 'v1-vue-element-plus-standard-pages-pnpm-i0-s0-e0-h0'
    const metadata = createMetadata(slug)
    await seedEntry(metadata)

    const report = await assembleGallerySite({
      artifactsDir,
      galleryDistDir,
      outputDir,
      commit: 'abc123',
      basePath: '/vite-cli/',
      expectedShards: 1,
      maxSiteBytes: 1024 * 1024,
      expectedSlugs: [slug],
    })

    expect(await fs.pathExists(path.join(outputDir, 'demos', slug, 'index.html'))).toBe(true)
    expect(await fs.pathExists(path.join(outputDir, 'downloads', `vite-template-${slug}.zip`))).toBe(true)
    expect(await fs.pathExists(path.join(outputDir, 'stackblitz', `${slug}.json`))).toBe(true)
    expect(await fs.pathExists(path.join(outputDir, '404.html'))).toBe(true)
    expect(await fs.pathExists(path.join(outputDir, '.nojekyll'))).toBe(true)
    const manifest = await fs.readJson(path.join(outputDir, 'manifest.json'))
    expect(manifest).toMatchObject({ count: 1 })
    expect(manifest).not.toHaveProperty('cliVersion')
    expect(manifest.entries[0].sizes.demo).not.toBe(metadata.sizes.demo)
    expect(manifest.entries[0].sizes.total).toBe(
      manifest.entries[0].sizes.demo
      + manifest.entries[0].sizes.sourceZip
      + manifest.entries[0].sizes.stackblitz,
    )
    expect(await fs.readFile(path.join(outputDir, 'demos', slug, 'index.html'), 'utf-8'))
      .toContain('__gallery_redirect')
    expect(report.total).toBeGreaterThan(0)

    const html = await fs.readFile(path.join(outputDir, '404.html'), 'utf8')
    const script = html.split('<script>')[1]!.split('</script>')[0]!
    const redirects: string[] = []
    for (const pathname of [`/vite-cli/demos/${slug}/account/about`, '/vite-cli/demos/missing/', '/vite-cli/no-page']) {
      runInNewContext(script, {
        location: { pathname, search: '?filter=x', hash: '#profile', replace: (url: string) => redirects.push(url) },
      })
    }
    expect(redirects).toEqual([
      `/vite-cli/demos/${slug}/?__gallery_redirect=account%2Fabout&filter=x#profile`,
      '/vite-cli/',
      '/vite-cli/',
    ])
  })

  it('按运行功能复用演示，保留两份下载、StackBlitz、历史路径和确切版本', async () => {
    const plain = createMetadata('v1-vue-element-plus-standard-pages-pnpm-i0-s0-e0-h0')
    const withChecks = createMetadata('v1-vue-element-plus-standard-pages-npm-i0-s0-e1-h1')
    Object.assign(withChecks.config, { packageManager: 'npm', eslint: true, husky: true })
    await seedEntry(plain)
    await seedEntry(withChecks)
    const options = {
      artifactsDir,
      galleryDistDir,
      outputDir,
      commit: 'abc123',
      cliVersion: '2.1.4',
      basePath: '/vite-cli/',
      expectedShards: 1,
      maxSiteBytes: 1024 * 1024,
      expectedSlugs: [plain.slug, withChecks.slug],
    }
    const report = await assembleGallerySite(options)
    const manifest = await fs.readJson(path.join(outputDir, 'manifest.json'))
    expect(manifest).toMatchObject({ count: 2, cliVersion: '2.1.4' })
    const redirect = await fs.readFile(path.join(outputDir, withChecks.urls.demo, 'index.html'), 'utf8')
    expect(redirect).toContain(`/vite-cli/demos/${plain.slug}/`)
    expect(redirect).toContain('location.search+location.hash')
    expect(await fs.pathExists(path.join(outputDir, plain.urls.demo, 'assets/app.js'))).toBe(true)
    expect(await fs.pathExists(path.join(outputDir, withChecks.urls.demo, 'assets/app.js'))).toBe(false)
    for (const entry of [plain, withChecks]) {
      expect(await fs.pathExists(path.join(outputDir, entry.urls.download))).toBe(true)
      expect(await fs.readJson(path.join(outputDir, entry.urls.stackblitz))).toHaveProperty('title', entry.slug)
    }
    await expect(assembleGallerySite({ ...options, cliVersion: 'latest' })).rejects.toThrow('cliVersion')
    await expect(assembleGallerySite({ ...options, maxSiteBytes: Number.NaN })).rejects.toThrow('大小上限无效')
    await fs.outputFile(path.join(galleryDistDir, 'index.html'), '<main>new gallery</main>')
    await expect(assembleGallerySite({ ...options, maxSiteBytes: report.total - 1 })).rejects.toThrow('超过限制')
    expect(await fs.readFile(path.join(outputDir, 'index.html'), 'utf8')).toBe('<main>Gallery</main>')
    await assembleGallerySite(options)
    expect(await fs.readFile(path.join(outputDir, 'index.html'), 'utf8')).toBe('<main>new gallery</main>')
    const dir = path.join(artifactsDir, 'template-gallery-shard-0', 'entries', withChecks.slug)
    await fs.remove(path.join(dir, 'demo', 'index.html'))
    await expect(assembleGallerySite(options)).rejects.toThrow('缺少制品')
    expect(await fs.readJson(path.join(outputDir, 'manifest.json'))).toMatchObject({ count: 2 })
    expect((await fs.readdir(tempDir)).filter(file => file.startsWith('.gallery-build-'))).toEqual([])
    withChecks.config.husky = false
    await seedEntry(withChecks)
    await expect(assembleGallerySite(options)).rejects.toThrow('配置与预设不一致')
  })

  it('拒绝缺少 shard 的不完整部署', async () => {
    await fs.ensureDir(artifactsDir)
    await fs.ensureDir(galleryDistDir)

    await expect(assembleGallerySite({
      artifactsDir,
      galleryDistDir,
      outputDir,
      commit: 'abc123',
      basePath: '/vite-cli/',
      expectedShards: 1,
      maxSiteBytes: 1024,
      expectedSlugs: [],
    })).rejects.toThrow('shard 数量错误')
  })

  it('拒绝编号错误的分片和非展厅目录，保留已有文件', async () => {
    const slug = 'v1-vue-element-plus-standard-pages-pnpm-i0-s0-e0-h0'
    await seedEntry(createMetadata(slug))
    const options = {
      artifactsDir,
      galleryDistDir,
      outputDir,
      commit: 'abc123',
      basePath: '/vite-cli/',
      expectedShards: 1,
      maxSiteBytes: 1024 * 1024,
      expectedSlugs: [slug],
    }
    await fs.outputFile(path.join(outputDir, 'project.txt'), 'existing')
    await expect(assembleGallerySite(options)).rejects.toThrow('展厅输出路径')
    expect(await fs.readFile(path.join(outputDir, 'project.txt'), 'utf8')).toBe('existing')
    await fs.rename(path.join(artifactsDir, 'template-gallery-shard-0'), path.join(artifactsDir, 'template-gallery-shard-1'))
    await expect(assembleGallerySite({ ...options, outputDir: path.join(tempDir, 'new') })).rejects.toThrow('编号')
  })
})

async function seedEntry(metadata: TemplateGalleryEntry): Promise<void> {
  const { slug } = metadata
  const entryDir = path.join(artifactsDir, 'template-gallery-shard-0', 'entries', slug)
  await fs.outputFile(path.join(entryDir, 'demo', 'index.html'), '<html><head></head><body>Demo</body></html>')
  await fs.outputFile(path.join(entryDir, 'demo', 'assets', 'app.js'), 'console.log("demo")')
  await fs.outputFile(path.join(entryDir, 'source.zip'), 'zip-fixture')
  await fs.outputJson(path.join(entryDir, 'stackblitz.json'), {
    title: slug,
    description: 'fixture',
    template: 'node',
    files: {
      '.env.development': 'VITE_APP_ENV=development\n',
      '.env.production': 'VITE_APP_ENV=production\n',
      '.stackblitzrc': JSON.stringify({
        installDependencies: false,
        startCommand: createStackBlitzStartCommand(
          Buffer.from('VITE_APP_CODE=\nVITE_APP_TITLE=Fixture\n', 'utf-8').toString('base64'),
        ),
      }),
      'package.json': JSON.stringify({
        packageManager: 'pnpm@10.8.0',
        scripts: { dev: 'vite' },
        devDependencies: { sass: '^1.87.0' },
      }),
    },
  })
  await fs.outputJson(path.join(entryDir, 'metadata.json'), metadata)
}

function createMetadata(slug: string): TemplateGalleryEntry {
  return {
    schemaVersion: 1,
    slug,
    name: slug,
    config: {
      projectName: slug,
      description: 'fixture',
      author: 'test',
      framework: 'vue',
      uiLibrary: 'element-plus',
      routeMode: 'pageRoutes',
      i18n: false,
      sentry: false,
      eslint: false,
      husky: false,
      microFrontend: false,
      packageManager: 'pnpm',
    },
    urls: {
      demo: `demos/${slug}/`,
      download: `downloads/vite-template-${slug}.zip`,
      stackblitz: `stackblitz/${slug}.json`,
    },
    sizes: { demo: 10, sourceZip: 10, stackblitz: 10, total: 30 },
    commit: 'abc123',
  }
}
