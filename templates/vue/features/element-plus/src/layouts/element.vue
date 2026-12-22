<template>
  <ElConfigProvider :empty-values="[undefined]">
    <ElContainer class="element-layout" direction="vertical">
      <ElHeader v-if="showNavigation" style="--el-header-padding: 0">
        <ElMenu :default-active="route.path" :ellipsis="false" mode="horizontal" router>
          <SubMenu :routes="menuRoutes" />
        </ElMenu>
      </ElHeader>
      <ElMain>
        <RouterView />
      </ElMain>
    </ElContainer>
  </ElConfigProvider>
</template>

<script setup lang="ts">
import { ElConfigProvider, ElContainer, ElHeader, ElMain, ElMenu } from 'element-plus'
import { RouterView, useRoute, useRouter } from 'vue-router'
import SubMenu from '@/components/SubMenu.vue'
import { showNavigation } from '@/router/createRouter'

defineOptions({ name: 'ElementLayout' })

const route = useRoute()
const router = useRouter()
const menuRoutes = router.options.routes.filter(item => !item.redirect)
</script>

<style scoped>
.element-layout {
  min-height: 100%;
}
</style>
