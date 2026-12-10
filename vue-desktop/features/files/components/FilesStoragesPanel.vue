<script setup lang="ts">
import { computed } from 'vue'

import AppLeftPanel from '@/commons/components/AppLeftPanel.vue'
import AppPanelBottom from '@/commons/components/AppPanelBottom.vue'
import { t } from '@/commons/i18n/i18n'
import { isOAuthIntegrationTabAvailable } from '@/features/oauth-integrations/composables/useOAuthIntegrationSettingsForm'

import { injectFilesDragDrop } from '../composables/filesDragDropContext'
import { injectFilesListPanel } from '../composables/filesListPanelContext'
import { injectFilesRoute } from '../composables/filesRouteContext'
import { useFilesStorages } from '../composables/useFilesStorages'
import { FILE_STORAGE_TYPE } from '../config/fileStorageTypes'
import type { FileStorage } from '../types/fileStorage'
import type { FilesDropZoneData } from '../types/filesDragDrop'

import FilesDropTitle from './FilesDropTitle.vue'
import FilesStoragesToolbar from './FilesStoragesToolbar.vue'

const props = withDefaults(
  defineProps<{
    showToolbar?: boolean
  }>(),
  {
    showToolbar: true,
  },
)

const { visibleStorages } = useFilesStorages()
const { selectedStorage, navigateToStorage } = injectFilesRoute()
const { showQuotaBar, showQuotaBarTextAsTooltip, quotaState, pickerMode } = injectFilesListPanel()
const dragDrop = injectFilesDragDrop()

const showStoragesToolbar = computed(() => props.showToolbar && !pickerMode)

const middleBarClass = computed(() => ({
  quota_visible: quotaState.value.proc >= 0,
  quota_has_text_below: !showQuotaBarTextAsTooltip.value,
}))

const showExternalStorageHint = computed(() => {
  const hasGoogle = isOAuthIntegrationTabAvailable('Google')
  const hasDropbox = isOAuthIntegrationTabAvailable('Dropbox')
  const hasGoogleStorage = visibleStorages.value.some(
    (storage) => storage.type === FILE_STORAGE_TYPE.GoogleDrive,
  )
  const hasDropboxStorage = visibleStorages.value.some(
    (storage) => storage.type === FILE_STORAGE_TYPE.Dropbox,
  )

  return (hasGoogle && !hasGoogleStorage) || (hasDropbox && !hasDropboxStorage)
})

function isStorageSelected(storageType: string): boolean {
  return selectedStorage.value === storageType
}

function onStorageClick(storageType: string): void {
  navigateToStorage(storageType)
}

function getStorageZone(storage: FileStorage): FilesDropZoneData {
  return {
    type: 'storage',
    storageType: storage.type,
    path: '',
  }
}

function isStorageDropDisabled(storage: FileStorage): boolean {
  return dragDrop?.canStorageAcceptDrop(storage) === false
}
</script>

<template>
  <AppLeftPanel
    left-panel-class="storages_panel"
    data-splitter="storages"
    :middle-bar-class="middleBarClass"
  >
    <template v-if="showStoragesToolbar" #actions>
      <FilesStoragesToolbar />
    </template>

    <template #list>
      <div class="items_list collapsible">
        <div v-if="!pickerMode && showExternalStorageHint" class="item storage_hint">
          <span class="hint">
            {{
              t(
                'FILESWEBCLIENT/INFO_CONNECT_EXTERNAL_STORAGE_IN_SETTINGS',
                undefined,
                'Connect Google Drive or Dropbox in Settings to add external storages.',
              )
            }}
          </span>
        </div>
        <div
          v-for="storage in visibleStorages"
          :key="storage.type"
          data-test-id="files-storage-item"
          class="item canSelect"
          :class="{ selected: isStorageSelected(storage.type) }"
          @click="onStorageClick(storage.type)"
        >
          <FilesDropTitle
            as="a"
            class="title"
            href="javascript: void(0);"
            :zone-data="getStorageZone(storage)"
            :disabled="isStorageDropDisabled(storage)"
            @click.prevent
          >
            <span class="name">
              <span class="icon" :class="`type${storage.type}`"></span>
              <span class="text">{{ storage.displayName }}</span>
            </span>
          </FilesDropTitle>
        </div>
      </div>
    </template>

    <template v-if="!pickerMode" #bottom>
      <AppPanelBottom>
        <span
          v-if="showQuotaBar && quotaState.proc >= 0"
          class="volumer"
          v-tooltip="showQuotaBarTextAsTooltip ? quotaState.description : undefined"
        >
          <span class="volumer_container">
            <span class="used" :style="{ width: `${quotaState.proc}%` }"></span>
          </span>
          <span v-if="!showQuotaBarTextAsTooltip">{{ quotaState.description }}</span>
        </span>
      </AppPanelBottom>
    </template>
  </AppLeftPanel>
</template>
