<script setup lang="ts">
import { computed, provide } from 'vue'
import { useRouter } from 'vue-router'

import AppLayout from '@/commons/components/AppLayout.vue'
import AppSplitPanels from '@/commons/components/AppSplitPanels.vue'
import { registerMailWebclientComposeApi } from '@/features/mail-compose/utils/composePublicApi'

import FilesListPanel from '../components/FilesListPanel.vue'
import FilesStoragesPanel from '../components/FilesStoragesPanel.vue'
import { filesDragDropKey } from '../composables/filesDragDropContext'
import { filesListPanelKey } from '../composables/filesListPanelContext'
import { filesRouteKey } from '../composables/filesRouteContext'
import { useFilesDragDrop } from '../composables/useFilesDragDrop'
import { useFilesHotkeys } from '../composables/useFilesHotkeys'
import { useFilesListPanel } from '../composables/useFilesListPanel'
import { useFilesRoute } from '../composables/useFilesRoute'
import { useFilesToolbarActions } from '../composables/useFilesToolbarActions'

const router = useRouter()
registerMailWebclientComposeApi(router)

const filesRoute = useFilesRoute()
const listPanel = useFilesListPanel({ route: filesRoute })
const dragDrop = useFilesDragDrop(listPanel)
const toolbarActions = useFilesToolbarActions(listPanel)

provide(filesRouteKey, filesRoute)
provide(filesListPanelKey, listPanel)
provide(filesDragDropKey, dragDrop)

useFilesHotkeys(listPanel, {
  openSelectedItem: dragDrop.openSelectedItem,
  executeDelete: toolbarActions.executeDelete,
  isDeleteAllowed: () => toolbarActions.isDeleteAllowed.value,
})

const { storageClass } = filesRoute

const screenClass = computed(() => ['FileStorageLayout', 'no-public', storageClass.value])
</script>

<template>
  <AppLayout :screen-class="screenClass">
    <AppSplitPanels storage-prefix="aurora_files_" :sizes="[20, 80]">
      <template #panel-1>
        <FilesStoragesPanel />
      </template>

      <template #panel-2>
        <FilesListPanel />
      </template>
    </AppSplitPanels>
  </AppLayout>
</template>
