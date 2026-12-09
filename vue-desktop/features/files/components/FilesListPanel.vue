<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import AppCenterPanel from '@/commons/components/AppCenterPanel.vue'
import AppScrollArea from '@/commons/components/AppScrollArea.vue'
import AppSplitPanels from '@/commons/components/AppSplitPanels.vue'
import { isClientModuleAvailable } from '@/commons/utils/settings'

import FilesBreadcrumbs from './FilesBreadcrumbs.vue'
import FilesListItems from './FilesListItems.vue'
import FilesListToolbar from './FilesListToolbar.vue'
import FilesPreviewPane from './FilesPreviewPane.vue'
import FilesPublicToolbar from './FilesPublicToolbar.vue'
import { injectFilesListPanel } from '../composables/filesListPanelContext'
import { useFilesTableviewSettings } from '../composables/useFilesTableviewSettings'

const listPanel = injectFilesListPanel()
const { settings: tableviewSettings } = useFilesTableviewSettings()

const publicLayout = computed(() => listPanel.publicLayout === true)
const readOnly = computed(() => listPanel.readOnly === true)

const {
  storageDisplayName,
  breadcrumbs,
  searchPattern,
  dragActiveVisible,
  folderStatsString,
  currentPath,
  selectedStorage,
  onBreadcrumbStorageClick,
  onBreadcrumbClick,
  onClearSearch,
  onDragEnter,
  onDragLeave,
  onDragOver,
  onDrop,
  firstSelectedFile,
  pickerMode,
} = listPanel

const isTableViewPluginAvailable = computed(() =>
  isClientModuleAvailable('FilesTableviewWebclientPlugin'),
)

const enablePreviewPane = computed(
  () =>
    !pickerMode &&
    !readOnly.value &&
    isTableViewPluginAvailable.value &&
    tableviewSettings.value.enablePreviewPane,
)

const scrollAreaRef = ref<InstanceType<typeof AppScrollArea> | null>(null)

watch([selectedStorage, currentPath, searchPattern], () => {
  scrollAreaRef.value?.scrollToTop()
})
</script>

<template>
  <div v-if="publicLayout" class="panel files">
    <div class="panel_content">
      <FilesPublicToolbar v-if="!pickerMode" />

      <div class="middle_bar">
        <div class="panel_top pathway">
          <FilesBreadcrumbs
            :storage-display-name="storageDisplayName"
            :breadcrumbs="breadcrumbs"
            :search-pattern="searchPattern"
            @storage-click="onBreadcrumbStorageClick"
            @breadcrumb-click="onBreadcrumbClick"
            @clear-search="onClearSearch"
          />
        </div>

        <div class="panel_center unselectable files-panel-center">
          <div id="files_center_panel" data-test-id="files-list" class="files-list-pane">
            <AppScrollArea
              ref="scrollAreaRef"
              scroll-class="unselectable"
              inner-class="files_scroll"
            >
              <FilesListItems />
            </AppScrollArea>
          </div>
        </div>

        <div v-if="folderStatsString !== ''" class="panel_bottom folder_stats">
          {{ folderStatsString }}
        </div>
      </div>
    </div>
  </div>

  <AppCenterPanel v-else :center-panel-class="{ files: true, picker_mode: pickerMode }">
    <template v-if="!pickerMode" #toolbar>
      <FilesListToolbar />
    </template>

    <div class="panel_top pathway">
      <FilesBreadcrumbs
        :storage-display-name="storageDisplayName"
        :breadcrumbs="breadcrumbs"
        :search-pattern="searchPattern"
        @storage-click="onBreadcrumbStorageClick"
        @breadcrumb-click="onBreadcrumbClick"
        @clear-search="onClearSearch"
      />
    </div>

    <div class="panel_center files-panel-center">
      <AppSplitPanels
        v-if="enablePreviewPane"
        storage-prefix="aurora_files_preview_"
        :sizes="[50, 50]"
        panels-class="files-preview-panels"
      >
        <template #panel-1>
          <div
            id="files_center_panel"
            data-test-id="files-list"
            class="files-list-pane"
            @dragenter="onDragEnter"
            @dragleave="onDragLeave"
            @dragover="onDragOver"
            @drop="onDrop"
          >
            <div
              v-if="dragActiveVisible"
              class="uploader_mask active"
            >
              <div class="inner"></div>
            </div>

            <AppScrollArea
              ref="scrollAreaRef"
              scroll-class="unselectable"
              inner-class="files_scroll"
            >
              <FilesListItems />
            </AppScrollArea>
          </div>
        </template>

        <template #panel-2>
          <FilesPreviewPane :file="firstSelectedFile" />
        </template>
      </AppSplitPanels>

      <div
        v-else
        id="files_center_panel"
        data-test-id="files-list"
        class="files-list-pane"
        @dragenter="onDragEnter"
        @dragleave="onDragLeave"
        @dragover="onDragOver"
        @drop="onDrop"
      >
        <div
          v-if="dragActiveVisible"
          class="uploader_mask active"
        >
          <div class="inner"></div>
        </div>

        <AppScrollArea
          ref="scrollAreaRef"
          scroll-class="unselectable"
          inner-class="files_scroll"
        >
          <FilesListItems />
        </AppScrollArea>
      </div>
    </div>

    <div v-if="folderStatsString !== ''" class="panel_bottom folder_stats">
      {{ folderStatsString }}
    </div>
  </AppCenterPanel>
</template>
