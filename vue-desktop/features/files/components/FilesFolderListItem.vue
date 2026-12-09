<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'

import { useFilesDraggableItem } from '../composables/useFilesDraggableItem'
import { useFilesDropZone } from '../composables/useFilesDragDrop'
import type { FileFolderItem } from '../types/fileListItem'
import type { FilesDropZoneData } from '../types/filesDragDrop'

const props = defineProps<{
  folder: FileFolderItem
  selected?: boolean
  checked?: boolean
  deleted?: boolean
  allowPublicLink?: boolean
}>()

const emit = defineEmits<{
  click: [fullPath: string, event: MouseEvent]
  dblclick: [event: MouseEvent]
  shareIconClick: []
  fileShareIconClick: []
}>()

const isIncomplete = computed(
  () => (props.folder.uploadingFilesCount ?? 0) > 0,
)

const progressPercent = computed(() => {
  const uploadingCount = props.folder.uploadingFilesCount ?? 0
  const uploadedCount = props.folder.uploadedFilesCount ?? 0

  if (uploadingCount <= 0) {
    return 0
  }

  return Math.floor((uploadedCount / uploadingCount) * 100)
})

const contentRef = useTemplateRef<HTMLElement>('contentRef')
const { canUseDragHandle, onDragHandlePointerDown } = useFilesDraggableItem(() => props.folder)

const zoneData = computed<FilesDropZoneData>(() => ({
  type: 'folder',
  storageType: props.folder.storageType,
  path: props.folder.fullPath,
}))

const { isDragOver, showReceivedAnim } = useFilesDropZone(contentRef, {
  zoneData,
})

function onShareIconClick(event: MouseEvent): void {
  event.stopPropagation()
  emit('shareIconClick')
}

function onFileShareIconClick(event: MouseEvent): void {
  event.stopPropagation()
  emit('fileShareIconClick')
}
</script>

<template>
  <div
    class="item folder2"
    data-test-id="files-item"
    :class="{
      selected,
      checked,
      deleted,
      published: allowPublicLink && folder.isPublished,
      incomplete: isIncomplete,
    }"
    @click="emit('click', folder.fullPath, $event)"
    @dblclick="emit('dblclick', $event)"
  >
    <div
      ref="contentRef"
      class="item_content dragHandle files-drop-target"
      :class="{
        recivedAnim: showReceivedAnim,
        droppableHover: isDragOver,
      }"
      @pointerdown="onDragHandlePointerDown"
    >
      <div class="image">
        <span class="icon animGoal"></span>
      </div>

      <div class="name fadeout">
        <div>{{ folder.name }}</div>
        <div v-if="folder.lastModifiedLabel" class="data">
          <span>{{ folder.lastModifiedLabel }}</span>
        </div>
        <div v-if="isIncomplete" class="footer">
          <span class="progress">
            <span :style="{ width: `${progressPercent}%` }"></span>
            <span class="progress-percent">{{ progressPercent }}%</span>
          </span>
        </div>
      </div>

      <div class="file_states">
        <span
          v-if="folder.sharedWithOthers"
          class="file_shared_icon"
          @click="onFileShareIconClick"
        ></span>
        <span
          v-if="allowPublicLink && folder.isPublished"
          class="file_published_icon"
          @click="onShareIconClick"
        ></span>
      </div>
      <div class="clearfix"></div>
    </div>
  </div>
</template>
