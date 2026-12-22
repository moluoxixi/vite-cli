import { effectScope, nextTick } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'

import { readGalleryPageSize, useGalleryQuery } from '@/composables/useGalleryQuery'

afterEach(() => {
  window.history.replaceState(null, '', '/')
})

describe('gallery query state', () => {
  it('从分享链接恢复新筛选条件并在重置时清理链接', async () => {
    window.history.replaceState(null, '', '/?store=off&tailwind=on&ui=none&eslint=invalid&page=2')
    const scope = effectScope()
    const query = scope.run(() => useGalleryQuery())!
    expect(query.filters).toMatchObject({ store: 'off', tailwind: 'on', uiLibrary: 'none', eslint: 'all' })
    query.filters.tailwind = 'off'
    await nextTick()
    expect(window.location.search).toBe('?ui=none&store=off&tailwind=off')
    query.resetFilters()
    await nextTick()
    expect(window.location.search).toBe('')
    scope.stop()
  })

  it('只接受界面支持的分页大小', () => {
    expect(readGalleryPageSize('10')).toBe(10)
    expect(readGalleryPageSize('50')).toBe(50)
    expect(readGalleryPageSize('25')).toBe(10)
    expect(readGalleryPageSize('9999')).toBe(10)
  })

  it('切换分页大小时返回第一页并同步 URL', async () => {
    window.history.replaceState(null, '', '/?page=10&size=10')
    const scope = effectScope()
    const query = scope.run(() => useGalleryQuery())
    if (!query) {
      throw new Error('查询状态初始化失败')
    }

    query.pageSize.value = 50
    await nextTick()

    expect(query.page.value).toBe(1)
    expect(window.location.search).toBe('?size=50')
    scope.stop()
  })
})
