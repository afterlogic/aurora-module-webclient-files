<script setup lang="ts">
import { computed } from 'vue'

import { useFileDragOutDownload } from '@/commons/composables/useFileDragOutDownload'
import { useFileThumbnail } from '@/commons/composables/useFileThumbnail'
import { useModal } from '@/commons/composables/useModal'
import { t } from '@/commons/i18n/i18n'
import { getFileDownloadTooltip } from '@/commons/utils/fileActionTooltip'
import { isPublicMode } from '@/commons/utils/publicMode'

import { injectFilesListPanel } from '../composables/filesListPanelContext'
import { useFileSecureIcon } from '../composables/useFileSecureIcon'
import { useFilesDraggableItem } from '../composables/useFilesDraggableItem'
import type { FileFileItem, FileUploadItem } from '../types/fileListItem'
import { downloadFileListItem } from '../utils/fileDownload'
import {
  getFileActionLabel,
  getFileIconAction,
  getFilePrimaryAction,
  getFileSecondaryAction,
  shouldShowFileActionButtons,
  shouldShowFileMainAction,
} from '../utils/fileItemActions'
import { getFileDisplayName, getLinkIconClasses, hasHtmlEmbed } from '../utils/fileLinkDisplay'
import {
  executeFilePrimaryAction,
  executeFileSecondaryAction,
} from '../utils/fileViewActions'

const props = defineProps<{
  file: FileFileItem | FileUploadItem
  selected?: boolean
  checked?: boolean
  deleted?: boolean
  allowFavorites?: boolean
  allowPublicLink?: boolean
  isFavorite?: boolean
}>()

const emit = defineEmits<{
  click: [event: MouseEvent]
  favoriteClick: []
  shareIconClick: []
  fileShareIconClick: []
  cancelUpload: [uploadUid: string]
}>()

const modal = useModal()
const listPanel = injectFilesListPanel()
const { onSecureIconClick } = useFileSecureIcon()

const isUpload = computed(() => props.file.kind === 'upload')

const fileItem = computed(() => (isUpload.value ? null : (props.file as FileFileItem)))

const { thumbnailSrc, onThumbnailLoad } = useFileThumbnail({
  thumbnailUrl: () => fileItem.value?.thumbnailUrl ?? '',
  isLink: () => fileItem.value?.isLink ?? false,
  thumbnailExternalUrl: () =>
    fileItem.value?.isLink ? fileItem.value.thumbnailUrl : '',
})

const allFiles = computed(() => listPanel.files.value)

const displayName = computed(() =>
  fileItem.value ? getFileDisplayName(fileItem.value) : props.file.name,
)

const showButtons = computed(() => {
  if (isUpload.value || !fileItem.value) {
    return false
  }

  return shouldShowFileActionButtons(fileItem.value)
})

const showMainAction = computed(() => {
  if (isUpload.value || !fileItem.value) {
    return false
  }

  return shouldShowFileMainAction(fileItem.value)
})

const primaryAction = computed(() => (fileItem.value ? getFilePrimaryAction(fileItem.value) : ''))

const secondaryAction = computed(() =>
  fileItem.value ? getFileSecondaryAction(fileItem.value) : '',
)

const showFavorite = computed(
  () => props.allowFavorites && !isUpload.value,
)

const showPublished = computed(
  () =>
    !isUpload.value &&
    props.allowPublicLink &&
    (props.file as FileFileItem).isPublished,
)

const showSharedWithOthers = computed(
  () => !isUpload.value && (props.file as FileFileItem).sharedWithOthers,
)

const showEncrypted = computed(
  () => !isUpload.value && (props.file as FileFileItem).isSecure,
)

const iconAction = computed(() => (fileItem.value ? getFileIconAction(fileItem.value) : ''))

const showPlayIcon = computed(() => fileItem.value != null && hasHtmlEmbed(fileItem.value))

const iconClasses = computed(() =>
  fileItem.value
    ? getLinkIconClasses(fileItem.value)
    : props.file.extension,
)

const downloadTooltip = computed(() =>
  getFileDownloadTooltip(displayName.value, props.file.sizeLabel),
)

const imageTooltip = computed(() =>
  iconAction.value === 'download' ? downloadTooltip.value : '',
)

const itemClasses = computed(() => ({
  selected: props.selected,
  checked: props.checked,
  deleted: props.deleted,
  published: showPublished.value,
  aslink: !isUpload.value && (props.file as FileFileItem).isLink,
  incomplete: isUpload.value && !(props.file as FileUploadItem).uploaded,
  fail: isUpload.value && (props.file as FileUploadItem).uploadError,
  success: !isUpload.value || (props.file as FileUploadItem).uploaded,
}))

const { allowDragOut, onDragStart: onExternalDragStart } = useFileDragOutDownload({
  fileName: () => displayName.value,
  mimeType: () => fileItem.value?.contentType ?? '',
  downloadUrl: () => fileItem.value?.actions.download ?? '',
  enabled: () => !isUpload.value && !isPublicMode(),
})

const fileForDrag = computed(() => fileItem.value)
const { canUseDragHandle, onDragHandlePointerDown } = useFilesDraggableItem(
  () => fileForDrag.value,
)

function onDownloadClick(event: MouseEvent): void {
  event.stopPropagation()

  if (isUpload.value || !fileItem.value) {
    return
  }

  if (fileItem.value.actions.download !== '') {
    void downloadFileListItem(fileItem.value, modal, fileItem.value.extension === 'eml')
  }
}

function onPrimaryActionClick(event: MouseEvent): void {
  event.stopPropagation()

  if (!fileItem.value || primaryAction.value === '') {
    return
  }

  executeFilePrimaryAction(fileItem.value, primaryAction.value, allFiles.value, modal, listPanel.fileActionHandlers)
}

function onSecondaryActionClick(event: MouseEvent): void {
  event.stopPropagation()

  if (!fileItem.value || secondaryAction.value === '') {
    return
  }

  if (secondaryAction.value === 'download') {
    onDownloadClick(event)
    return
  }

  executeFileSecondaryAction(fileItem.value, secondaryAction.value, allFiles.value, modal, listPanel.fileActionHandlers)
}

function onImageClick(event: MouseEvent): void {
  if (iconAction.value === '' || !fileItem.value) {
    return
  }

  event.stopPropagation()

  if (iconAction.value === 'download') {
    onDownloadClick(event)
    return
  }

  executeFilePrimaryAction(fileItem.value, iconAction.value, allFiles.value, modal, listPanel.fileActionHandlers)
}

function onShareIconClick(event: MouseEvent): void {
  event.stopPropagation()
  emit('shareIconClick')
}

function onFileShareIconClick(event: MouseEvent): void {
  event.stopPropagation()
  emit('fileShareIconClick')
}

function onFavoriteClick(event: MouseEvent): void {
  event.stopPropagation()
  emit('favoriteClick')
}

function onCancelClick(event: MouseEvent): void {
  event.stopPropagation()

  if (isUpload.value) {
    emit('cancelUpload', (props.file as FileUploadItem).uploadUid)
  }
}
</script>

<template>
  <div
    class="item file attachment"
    data-test-id="files-item"
    :class="itemClasses"
    @click="emit('click', $event)"
  >
    <span class="item_content dragHandle" @pointerdown="onDragHandlePointerDown">
      <span
        v-if="isUpload"
        class="cancel"
        v-tooltip="'COREWEBCLIENT/ACTION_CANCEL'"
        @click="onCancelClick"
      ></span>

      <span
        v-tooltip="() => imageTooltip"
        class="image"
        :class="{ has_action: iconAction !== '' }"
        @click="onImageClick"
      >
        <img
          v-if="!isUpload && thumbnailSrc !== ''"
          :src="thumbnailSrc"
          alt=""
          draggable="true"
          @load="onThumbnailLoad"
          @dragstart.stop="onExternalDragStart"
        />
        <span v-else class="icon" :class="iconClasses"></span>
        <span v-if="showPlayIcon" class="icon play"></span>
        <span
          v-if="!isUpload && (file as FileFileItem).sharedWithMe"
          class="file_shared_with_me_icon"
        ></span>
      </span>

      <div v-if="showFavorite || showPublished || showSharedWithOthers || showEncrypted" class="file_states">
        <span
          v-if="showEncrypted && fileItem"
          class="file_encrypted_icon"
          @click="onSecureIconClick(fileItem, $event)"
        ></span>
        <span
          v-if="showSharedWithOthers"
          class="file_shared_icon"
          @click="onFileShareIconClick"
        ></span>
        <span
          v-if="showPublished"
          class="file_published_icon"
          @click="onShareIconClick"
        ></span>
        <span
          v-if="showFavorite"
          class="file_favorite_icon"
          :class="{ favorite_set: isFavorite }"
          @click="onFavoriteClick"
        ></span>
      </div>

      <div class="footer">
        <span
          v-if="isUpload && (file as FileUploadItem).visibleProgress"
          class="progress"
        >
          <span :style="{ width: `${(file as FileUploadItem).progressPercent}%` }"></span>
          <span class="progress-percent">{{ (file as FileUploadItem).progressPercent }}%</span>
        </span>

        <span
          v-if="isUpload && (file as FileUploadItem).statusText"
          class="status_text"
          :class="{ error: (file as FileUploadItem).uploadError }"
        >
          {{ (file as FileUploadItem).statusText }}
        </span>

        <span class="title" :class="{ entire_line: file.sizeLabel === '' }">
          <span class="name">{{ displayName }}</span>
        </span>
      </div>
    </span>

    <span v-if="showMainAction && fileItem && primaryAction !== ''" class="main_action dragHandle" @pointerdown="onDragHandlePointerDown">
      <a
        class="button view"
        href="javascript: void(0)"
        @click="onPrimaryActionClick"
      >
        {{ t(getFileActionLabel(primaryAction)) }}
      </a>
    </span>

    <div v-if="showButtons" class="buttons">
      <a
        v-if="fileItem && secondaryAction !== '' && secondaryAction !== 'download'"
        class="button download"
        href="javascript: void(0)"
        @click="onSecondaryActionClick"
      >
        {{ t(getFileActionLabel(secondaryAction)) }}
      </a>
      <a
        v-else-if="fileItem && (secondaryAction === 'download' || fileItem.actions.download)"
        v-tooltip="() => downloadTooltip"
        class="button download"
        href="javascript: void(0)"
        @click="onDownloadClick"
      >
        {{ t('COREWEBCLIENT/ACTION_DOWNLOAD_FILE') }}
      </a>
      <span v-if="file.sizeLabel" class="size">{{ file.sizeLabel }}</span>
    </div>
  </div>
</template>
