<script setup lang="ts">
import { provide } from 'vue'

import AppLayout from '@/commons/components/AppLayout.vue'

import FilesListPanel from '../components/FilesListPanel.vue'
import { filesListPanelKey } from '../composables/filesListPanelContext'
import { usePublicFilesScreen } from '../composables/usePublicFilesScreen'

const screen = usePublicFilesScreen()

provide(filesListPanelKey, screen)

const screenClass = ['FileStorageLayout', 'public']
</script>

<template>
  <AppLayout :screen-class="screenClass">
    <div class="panels">
      <FilesListPanel />
    </div>
  </AppLayout>
</template>
