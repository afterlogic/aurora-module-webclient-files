<script setup lang="ts">
import { useTemplateRef } from 'vue'

import { useFilesDropZone } from '../composables/useFilesDragDrop'
import type { FilesDropZoneData } from '../types/filesDragDrop'

const props = withDefaults(
  defineProps<{
    zoneData: FilesDropZoneData
    disabled?: boolean
    as?: string
  }>(),
  {
    as: 'span',
  },
)

const targetRef = useTemplateRef<HTMLElement>('targetRef')

const { isDragOver, showReceivedAnim } = useFilesDropZone(targetRef, {
  zoneData: () => props.zoneData,
  disabled: () => props.disabled ?? false,
})
</script>

<template>
  <component
    :is="as"
    ref="targetRef"
    class="files-drop-target"
    :class="{
      recivedAnim: showReceivedAnim,
      droppableHover: isDragOver,
    }"
  >
    <slot />
  </component>
</template>
