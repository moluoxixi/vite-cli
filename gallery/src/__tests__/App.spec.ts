import type { TemplateGalleryManifest } from '@cli/core/templateGallery'
import { createTemplateArtifactUrls } from '@cli/core/templateGallery'

import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import App from '@/App.vue'

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  window.history.replaceState(null, '', '/')
})

describe('template gallery app', () => {
  it('旧清单保留三个操作和原有能力，不推测 CLI 版本', async () => {
    const manifest = createManifest()
    const wrapper = await loadApp(manifest)
    const firstEntry = manifest.entries[0]
    if (!firstEntry) {
      throw new Error('测试 manifest 缺少条目')
    }

    expect(wrapper.text()).toContain('1 个已验证组合')
    expect(wrapper.text()).toContain('Vue 3 · Element Plus')
    expect(wrapper.get('article').text()).toContain('Pinia')
    expect(wrapper.get('article').text()).toContain('Tailwind')
    expect(wrapper.text()).not.toContain(firstEntry.slug)
    expect(wrapper.find('[aria-label="打开在线 Demo"]').exists()).toBe(true)
    expect(wrapper.find('[aria-label="下载源码 ZIP"]').exists()).toBe(true)
    expect(wrapper.find('[aria-label="在 StackBlitz 中打开"]').exists()).toBe(true)
    expect(wrapper.find('[aria-label="复制创建命令"]').exists()).toBe(false)
  })

  it('使用已发布的版本复制 v2 无组件库预设并显示成功反馈', async () => {
    const manifest = createManifest()
    const entry = manifest.entries[0]
    const slug = 'v2-vue-none-standard-pages-pnpm-i0-s0-e0-h0-m0-t0'
    entry.slug = slug
    entry.urls = createTemplateArtifactUrls(slug)
    Object.assign(entry.config, { uiLibrary: 'none', store: false, tailwind: false })
    manifest.cliVersion = '2.0.452'
    const clipboard = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    window.history.replaceState(null, '', '/?ui=none&store=off&tailwind=off')
    const wrapper = await loadApp(manifest)
    const article = wrapper.get('article')
    expect(article.text()).toContain('Vue 3 · 无组件库')
    expect(article.text()).not.toContain('Pinia')
    expect(article.text()).not.toContain('Tailwind')
    const button = article.get('[aria-label="复制创建命令"]')
    await button.trigger('click')
    await flushPromises()
    expect(clipboard).toHaveBeenCalledExactlyOnceWith(`npx @moluoxixi/create-app@2.0.452 my-app --preset ${slug} --yes`)
    expect(button.text()).toContain('已复制')
  })

  it('剪贴板拒绝访问时展示可选中的完整命令', async () => {
    const manifest = createManifest()
    manifest.cliVersion = '3.0.0-rc.1'
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'))
    const wrapper = await loadApp(manifest)
    await wrapper.get('[aria-label="复制创建命令"]').trigger('click')
    await flushPromises()
    const field = document.querySelector<HTMLTextAreaElement>('textarea[aria-label="创建命令"]')
    expect(field?.readOnly).toBe(true)
    expect(field?.value).toBe(`npx @moluoxixi/create-app@3.0.0-rc.1 my-app --preset ${manifest.entries[0].slug} --yes`)
    expect(wrapper.text()).not.toContain('已复制')
  })

  it('按页显示清单，切换筛选后回到第一页', async () => {
    const manifest = createManifest()
    const first = manifest.entries[0]
    manifest.entries = Array.from({ length: 24 }, (_, index) => ({ ...first, slug: `legacy-${index}` }))
    manifest.count = manifest.entries.length
    window.history.replaceState(null, '', '/?page=3')
    const wrapper = await loadApp(manifest)
    expect(wrapper.findAll('article')).toHaveLength(4)
    await wrapper.get('input[aria-label="搜索模板名称、框架或组件库"]').setValue('vue')
    expect(wrapper.findAll('article')).toHaveLength(10)
    expect(window.location.search).toBe('?q=vue')
  })
})

async function loadApp(manifest: TemplateGalleryManifest) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: true,
    json: async () => manifest,
  }))
  const wrapper = mount(App, {
    global: {
      // 只隔离每行按钮的悬浮层和无关的筛选下拉框，保留真实按钮、输入框与复制弹窗。
      stubs: { ElTooltip: { template: '<slot />' }, FilterPanel: true },
    },
  })
  await flushPromises()
  return wrapper
}

function createManifest(): TemplateGalleryManifest {
  const slug = 'v1-vue-element-plus-standard-pages-pnpm-i0-s0-e0-h0'
  return {
    schemaVersion: 1,
    commit: 'abcdef123456',
    generatedAt: '2026-08-24T00:00:00.000Z',
    count: 1,
    entries: [{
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
      sizes: { demo: 1, sourceZip: 1, stackblitz: 1, total: 3 },
      commit: 'abcdef123456',
    }],
  }
}
