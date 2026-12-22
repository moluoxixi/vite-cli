import type { TemplateGalleryEntry, TemplateGalleryManifest } from '@cli/core/templateGallery'
import { describe, expect, it } from 'vitest'

import { createConfigMatrixSlug, generateConfigMatrix } from '@cli/core/configMatrix'
import {
  createGalleryPresetCommand,
  createTemplateArtifactUrls,
  parseGalleryCliVersion,
  parseTemplateGalleryManifest,
} from '@cli/core/templateGallery'

const entries: TemplateGalleryEntry[] = generateConfigMatrix().map(({ config, name }) => {
  const slug = createConfigMatrixSlug(config)
  return {
    schemaVersion: 1,
    slug,
    name,
    config,
    urls: createTemplateArtifactUrls(slug),
    sizes: { demo: 0, sourceZip: 0, stackblitz: 0, total: 0 },
    commit: 'fixture',
  }
})

const manifest: TemplateGalleryManifest = {
  schemaVersion: 1,
  commit: 'fixture',
  generatedAt: '2026-12-22T00:00:00Z',
  cliVersion: '2.0.452',
  count: entries.length,
  entries,
}

describe('gallery manifest', () => {
  it('当前矩阵中的所有标识均可生成可执行的固定版本命令', () => {
    const parsed = parseTemplateGalleryManifest(manifest)
    expect(parsed.count).toBe(3072)
    for (const entry of parsed.entries) {
      expect(createGalleryPresetCommand(entry, parsed.cliVersion!))
        .toBe(`npx @moluoxixi/create-app@2.0.452 my-app --preset ${entry.slug} --yes`)
    }
  })

  it.each(['2.0.452', '2.0.0-rc.1', '0.0.0-canary-20261222'])('接受版本 %s', (version) => {
    expect(parseGalleryCliVersion(version)).toBe(version)
  })

  it.each([
    null,
    42,
    '',
    'latest',
    '2',
    '^2.0.0',
    'v2.0.0',
    '02.0.0',
    '2.0.0-rc.01',
    '2.0.0-',
    '2.0.0-rc..1',
    '2.0.0\n',
    '2.0.0 --help',
    '2.0.0 && echo test',
  ])('拒绝不确定或非法版本 %s', (cliVersion) => {
    expect(() => parseTemplateGalleryManifest({ ...manifest, cliVersion })).toThrow('cliVersion')
  })

  it('拒绝追加命令、不存在的预设和选项不匹配的预设', () => {
    const first = entries[0]
    for (const slug of [`${first.slug} && echo test`, 'v1-unknown', entries[1].slug]) {
      const entry = { ...first, slug }
      expect(() => parseTemplateGalleryManifest({ ...manifest, count: 1, entries: [entry] })).toThrow()
      expect(() => createGalleryPresetCommand(entry, '2.0.452')).toThrow()
    }
  })

  it('同一清单的预设须唯一，且来自同一提交', () => {
    const first = entries[0]
    expect(() => parseTemplateGalleryManifest({ ...manifest, count: 2, entries: [first, first] })).toThrow('重复')
    expect(() => parseTemplateGalleryManifest({ ...manifest, commit: 'older' })).toThrow('来源版本')
  })

  it('拒绝隐式类型转换、矛盾的微前端选项和其他预设的制品链接', () => {
    const first = entries[0]
    for (const invalid of [
      { ...first, config: { ...first.config, i18n: String(Number(first.config.i18n)) } },
      { ...first, config: { ...first.config, microFrontendEngine: 'qiankun' } },
      { ...first, urls: entries[1].urls },
    ]) {
      expect(() => parseTemplateGalleryManifest({ ...manifest, count: 1, entries: [invalid] })).toThrow('不一致')
    }
  })
})
