<script setup lang="ts">
import { computed } from 'vue'

import { isClientModuleAvailable } from '@/commons/utils/settings'

import FilesFileGridItem from './FilesFileGridItem.vue'
import FilesFileListItem from './FilesFileListItem.vue'
import FilesFolderGridItem from './FilesFolderGridItem.vue'
import FilesFolderListItem from './FilesFolderListItem.vue'
import { injectFilesListPanel } from '../composables/filesListPanelContext'
import { useFilesSettings } from '../composables/useFilesSettings'
import { useFilesShareActions } from '../composables/useFilesShareActions'
import { useFilesTeammateShareActions } from '@/features/shared-files/composables/useFilesTeammateShareActions'
import { useFilesStorages } from '../composables/useFilesStorages'
import { isExternalFileStorage } from '../utils/isExternalFileStorage'
import { useFilesTableviewSettings } from '../composables/useFilesTableviewSettings'
import type { FileFileItem, FileFolderItem } from '../types/fileListItem'

const listPanel = injectFilesListPanel()
const readOnly = computed(() => listPanel.readOnly === true)
const { settings: filesSettings } = useFilesSettings()
const { storages } = useFilesStorages()
const shareActions = useFilesShareActions(listPanel)
const teammateShareActions = useFilesTeammateShareActions(listPanel)
const { settings: tableviewSettings } = useFilesTableviewSettings()

const {
  folders,
  files,
  uploadingFiles,
  listInfoText,
  isSelected,
  isChecked,
  onItemClick,
  onFavoriteClick,
  onFolderClick,
  onFolderDblClick,
  onFileDblClick,
  isFavorite,
  cancelUpload,
  isDeleted,
} = listPanel

const isListView = computed(
  () =>
    isClientModuleAvailable('FilesTableviewWebclientPlugin') &&
    tableviewSettings.value.enableModule,
)

const allowFavoritesEnabled = computed(() => !readOnly.value && filesSettings.value.allowFavorites)

const allowPublicLink = computed(() => {
  if (readOnly.value) {
    return false
  }

  return (
    filesSettings.value.publicLinksEnabled &&
    !isExternalFileStorage(listPanel.selectedStorage.value, storages.value)
  )
})

function onFileClick(file: FileFileItem, event: MouseEvent): void {
  onItemClick(file.selectionKey, event)
}

function handleFileDblClick(file: FileFileItem, event: MouseEvent): void {
  event.preventDefault()
  onFileDblClick(file)
}

function handleFolderDblClick(folder: FileFolderItem, event: MouseEvent): void {
  onFolderDblClick(folder.fullPath, event)
}

function onShareIconClick(item: FileFileItem | FileFolderItem): void {
  void shareActions.openShareIconPopup(item)
}

function onFileShareIconClick(item: FileFileItem | FileFolderItem): void {
  void teammateShareActions.openTeammateSharePopup(item)
}

function onEmptyAreaClick(event: MouseEvent): void {
  const target = event.target

  if (!(target instanceof HTMLElement)) {
    return
  }

  if (target.closest('.item:not(.helper)')) {
    return
  }

  listPanel.clearSelection()
}
</script>

<template>
  <div class="items_list" @click="onEmptyAreaClick">
    <span v-if="listInfoText !== ''" class="list_notification" data-test-id="files-empty">
      <span class="description">{{ listInfoText }}</span>
    </span>

    <div
      class="items_sub_list"
      :class="{
        large: !isListView,
        attachments: !isListView,
        item_list_table_view: isListView,
      }"
    >
      <template v-if="isListView">
        <FilesFolderListItem
          v-for="folder in folders"
          :key="`folder-${folder.fullPath}`"
          :folder="folder"
          :selected="isSelected(folder.selectionKey)"
          :checked="isChecked(folder.selectionKey)"
          :deleted="isDeleted(folder.selectionKey)"
          :allow-public-link="allowPublicLink"
          @click="onFolderClick"
          @dblclick="handleFolderDblClick(folder, $event)"
          @share-icon-click="onShareIconClick(folder)"
          @file-share-icon-click="onFileShareIconClick(folder)"
        />
        <FilesFileListItem
          v-for="file in files"
          :key="`file-${file.fullPath}`"
          :file="file"
          :selected="isSelected(file.selectionKey)"
          :checked="isChecked(file.selectionKey)"
          :deleted="isDeleted(file.selectionKey)"
          :allow-favorites="allowFavoritesEnabled"
          :allow-public-link="allowPublicLink"
          :is-favorite="isFavorite(file)"
          @click="onFileClick(file, $event)"
          @dblclick="handleFileDblClick(file, $event)"
          @favorite-click="onFavoriteClick(file)"
          @share-icon-click="onShareIconClick(file)"
          @file-share-icon-click="onFileShareIconClick(file)"
        />
        <FilesFileListItem
          v-for="upload in uploadingFiles"
          :key="`upload-${upload.uploadUid}`"
          :file="upload"
          :selected="isSelected(upload.selectionKey)"
          :checked="isChecked(upload.selectionKey)"
          @click="onItemClick(upload.selectionKey, $event)"
          @cancel-upload="cancelUpload"
        />
      </template>

      <template v-else>
        <FilesFolderGridItem
          v-for="folder in folders"
          :key="`folder-${folder.fullPath}`"
          :folder="folder"
          :selected="isSelected(folder.selectionKey)"
          :checked="isChecked(folder.selectionKey)"
          :deleted="isDeleted(folder.selectionKey)"
          :allow-public-link="allowPublicLink"
          @click="onFolderClick"
          @dblclick="handleFolderDblClick(folder, $event)"
          @share-icon-click="onShareIconClick(folder)"
          @file-share-icon-click="onFileShareIconClick(folder)"
        />
        <FilesFileGridItem
          v-for="file in files"
          :key="`file-${file.fullPath}`"
          :file="file"
          :selected="isSelected(file.selectionKey)"
          :checked="isChecked(file.selectionKey)"
          :deleted="isDeleted(file.selectionKey)"
          :allow-favorites="allowFavoritesEnabled"
          :allow-public-link="allowPublicLink"
          :is-favorite="isFavorite(file)"
          @click="onFileClick(file, $event)"
          @dblclick="handleFileDblClick(file, $event)"
          @favorite-click="onFavoriteClick(file)"
          @share-icon-click="onShareIconClick(file)"
          @file-share-icon-click="onFileShareIconClick(file)"
        />
        <FilesFileGridItem
          v-for="upload in uploadingFiles"
          :key="`upload-${upload.uploadUid}`"
          :file="upload"
          :selected="isSelected(upload.selectionKey)"
          :checked="isChecked(upload.selectionKey)"
          @click="onItemClick(upload.selectionKey, $event)"
          @cancel-upload="cancelUpload"
        />
        <div class="item helper"></div>
      </template>
    </div>
  </div>
</template>
