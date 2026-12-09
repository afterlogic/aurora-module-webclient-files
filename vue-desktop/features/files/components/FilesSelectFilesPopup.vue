<script setup lang="ts">
import { onMounted, provide } from 'vue'

import { useModalInstance } from '@/commons/composables/useModalInstance'
import { t } from '@/commons/i18n/i18n'

import FilesPickerPanels from './FilesPickerPanels.vue'
import { filesListPanelKey } from '../composables/filesListPanelContext'
import { filesRouteKey } from '../composables/filesRouteContext'
import { useFilesEmbeddedRoute } from '../composables/useFilesEmbeddedRoute'
import { useFilesListPanel } from '../composables/useFilesListPanel'
import type { FileFileItem } from '../types/fileListItem'

const { resolve, reject, registerEnterHandler } = useModalInstance()

const embeddedRoute = useFilesEmbeddedRoute()

const listPanel = useFilesListPanel({
  pickerMode: true,
  route: embeddedRoute,
  onPickerSelect: (files: FileFileItem[]) => {
    if (files.length > 0) {
      resolve(files)
    }
  },
})

provide(filesRouteKey, embeddedRoute)
provide(filesListPanelKey, listPanel)

function selectFiles(): void {
  const selectedFiles = listPanel.getSelectedPickerFiles()

  if (selectedFiles.length === 0) {
    return
  }

  resolve(selectedFiles)
}

function close(): void {
  reject()
}

onMounted(() => {
  registerEnterHandler(selectFiles)
})
</script>

<template>
  <FilesPickerPanels />

  <div class="buttons">
    <span class="button" @click="selectFiles">{{ t('COREWEBCLIENT/ACTION_SELECT') }}</span>
    <span class="button secondary_button" @click="close">
      {{ t('COREWEBCLIENT/ACTION_CLOSE') }}
    </span>
  </div>
</template>
