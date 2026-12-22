<template>
  <template v-for="item in items" :key="item.index">
    <ElSubMenu v-if="item.children?.length" :index="item.index" :teleported="false">
      <template #title>{{ item.label }}</template>
      <SubMenu :routes="item.children" :parent-path="item.index" />
    </ElSubMenu>
    <ElMenuItem v-else :index="item.index">{{ item.label }}</ElMenuItem>
  </template>
</template>

<script setup lang="ts">
import { ElMenuItem, ElSubMenu } from 'element-plus'
import { computed } from 'vue'
import type { RouteRecordRaw } from 'vue-router'

const props = defineProps<{
  routes: readonly RouteRecordRaw[]
  parentPath?: string
}>()

// 直接使用 Vue Router 的层级，Element Plus 的 index 需要完整路径。
const items = computed(() => props.routes.map(({ path, meta, name, children }) => ({
  index: path.startsWith('/') ? path : `${props.parentPath ?? ''}/${path}`,
  label: String(meta?.title ?? name ?? path),
  children,
})))
</script>
