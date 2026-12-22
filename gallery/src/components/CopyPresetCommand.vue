<template>
  <ElTooltip :content="`使用 CLI v${cliVersion} 创建 my-app`" placement="top">
    <ElButton
      type="primary"
      plain
      class="w-[106px]! px-2!"
      :icon="copied ? Check : Copy"
      aria-label="复制创建命令"
      @click="copyCommand"
    >
      <span aria-live="polite">{{ copied ? '已复制' : '复制命令' }}</span>
    </ElButton>
  </ElTooltip>

  <ElDialog
    v-if="showManualCopy"
    v-model="showManualCopy"
    title="手动复制创建命令"
    width="min(540px, 92vw)"
    append-to-body
    @opened="commandField?.select()"
  >
    <p class="mb-3">
      浏览器无法写入剪贴板。请复制下方命令，在终端中运行。
    </p>
    <textarea
      ref="commandField"
      aria-label="创建命令"
      readonly
      rows="5"
      class="block w-full resize-y rounded border border-slate-300 bg-slate-50 p-3 font-mono text-sm break-all"
      :value="command"
      @click="commandField?.select()"
    />
  </ElDialog>
</template>

<script setup lang="ts">
import type { TemplateGalleryEntry } from '@cli/core/templateGallery'

import { Check, Copy } from '@lucide/vue'
import { computed, onUnmounted, ref } from 'vue'
import { createGalleryPresetCommand } from '@cli/core/templateGallery'

const props = defineProps<{
  entry: TemplateGalleryEntry
  cliVersion: string
}>()
const command = computed(() => createGalleryPresetCommand(props.entry, props.cliVersion))
const commandField = ref<HTMLTextAreaElement>()
const copied = ref(false)
const showManualCopy = ref(false)
let resetTimer: number | undefined

onUnmounted(() => window.clearTimeout(resetTimer))

async function copyCommand(): Promise<void> {
  try {
    await navigator.clipboard.writeText(command.value)
    copied.value = true
    window.clearTimeout(resetTimer)
    resetTimer = window.setTimeout(() => {
      copied.value = false
    }, 2000)
  }
  catch {
    copied.value = false
    showManualCopy.value = true
  }
}
</script>
