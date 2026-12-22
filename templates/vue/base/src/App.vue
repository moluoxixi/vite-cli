<template>
  <nav v-if="showNavigation" aria-label="主导航" class="template-nav">
    <RouterLink to="/home">首页</RouterLink>
    <RouterLink to="/about">关于</RouterLink>
    <RouterLink to="/guide">指南</RouterLink>
    <RouterLink to="/guide/advanced">进阶</RouterLink>
    <RouterLink to="/guide/advanced/topic">三级标题</RouterLink>
  </nav>
  <main class="template-content">
    <RouterView />
  </main>
</template>

<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'
import { showNavigation } from '@/router/createRouter'
</script>
