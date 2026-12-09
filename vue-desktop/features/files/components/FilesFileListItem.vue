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
} from '../utils/fileItemActions'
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

const displayName = computed(() => props.file.name)

const iconClasses = computed(() =>
  fileItem.value ? fileItem.value.extension.toLowerCase() : props.file.extension.toLowerCase(),
)

const iconAction = computed(() => (fileItem.value ? getFileIconAction(fileItem.value) : ''))

const primaryAction = computed(() => (fileItem.value ? getFilePrimaryAction(fileItem.value) : ''))

const secondaryAction = computed(() =>
  fileItem.value ? getFileSecondaryAction(fileItem.value) : '',
)

const downloadTooltip = computed(() =>
  getFileDownloadTooltip(displayName.value, props.file.sizeLabel),
)

const imageTooltip = computed(() =>
  iconAction.value === 'download' ? downloadTooltip.value : '',
)

const primaryActionTooltip = computed(() =>
  primaryAction.value === 'download' ? downloadTooltip.value : '',
)

const secondaryActionTooltip = computed(() =>
  secondaryAction.value === 'download' ? downloadTooltip.value : '',
)

const showEncrypted = computed(
  () => !isUpload.value && (props.file as FileFileItem).isSecure,
)

const showRowActions = computed(() => {
  if (!fileItem.value) {
    return false
  }

  return primaryAction.value !== '' || secondaryAction.value !== ''
})

const showDataRow = computed(() => !isUpload.value)

const itemClasses = computed(() => ({
  selected: props.selected,
  checked: props.checked,
  deleted: props.deleted,
  published:
    !isUpload.value &&
    props.allowPublicLink &&
    (props.file as FileFileItem).isPublished,
  aslink: !isUpload.value && (props.file as FileFileItem).isLink,
  incomplete: isUpload.value && !(props.file as FileUploadItem).uploaded,
  fail: isUpload.value && (props.file as FileUploadItem).uploadError,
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

  if (primaryAction.value === 'download') {
    onDownloadClick(event)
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

function onCancelUploadClick(event: MouseEvent): void {
  event.stopPropagation()

  if (isUpload.value) {
    emit('cancelUpload', (props.file as FileUploadItem).uploadUid)
  }
}
</script>

<template>
  <div
    class="item file"
    data-test-id="files-item"
    :class="itemClasses"
    @click="emit('click', $event)"
  >
    <div class="item_content dragHandle" @pointerdown="onDragHandlePointerDown">
      <div
        v-tooltip="imageTooltip"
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
        <span
          v-if="!isUpload && (file as FileFileItem).sharedWithMe"
          class="file_shared_with_me_icon"
        ></span>
      </div>

      <div class="name">
        <div>{{ displayName }}</div>
        <div v-if="showDataRow" class="data">
          <span>{{ file.sizeLabel }}</span>
          |
          <span>{{ (file as FileFileItem).lastModifiedLabel }}</span>
        </div>
      </div>

      <div class="file_states">
        <span
          v-if="showEncrypted && fileItem"
          class="file_encrypted_icon"
          @click="onSecureIconClick(fileItem, $event)"
        ></span>
        <span
          v-if="!isUpload && (file as FileFileItem).sharedWithOthers"
          class="file_shared_icon"
          @click="onFileShareIconClick"
        ></span>
        <span
          v-if="allowPublicLink && !isUpload && (file as FileFileItem).isPublished"
          class="file_published_icon"
          @click="onShareIconClick"
        ></span>
        <span
          v-if="allowFavorites && !isUpload"
          class="file_favorite_icon"
          :class="{ favorite_set: isFavorite }"
          @click="onFavoriteClick"
        ></span>
      </div>

      <div class="spacer"></div>

      <span v-if="isUpload && (file as FileUploadItem).visibleProgress" class="progress">
        <span>{{ t('COREWEBCLIENT/LABEL_UPLOADING_PERCENT', { PERCENT: String((file as FileUploadItem).progressPercent) }) }}</span>
        <a
          v-if="!(file as FileUploadItem).uploaded"
          href="javascript: void(0)"
          @click="onCancelUploadClick"
        >
          {{ t('COREWEBCLIENT/ACTION_CANCEL') }}
        </a>
      </span>

      <div class="actions">
        <span
          v-if="isUpload && (file as FileUploadItem).statusText"
          class="status_text"
          :class="{ error: (file as FileUploadItem).uploadError }"
        >
          {{ (file as FileUploadItem).statusText }}
        </span>
        <div v-if="showRowActions && fileItem">
          <a
            v-if="primaryAction !== ''"
            v-tooltip="primaryActionTooltip"
            href="javascript: void(0)"
            @click="onPrimaryActionClick"
          >
            {{ t(getFileActionLabel(primaryAction)) }}
          </a>
          <a
            v-if="secondaryAction !== ''"
            v-tooltip="secondaryActionTooltip"
            href="javascript: void(0)"
            @click="onSecondaryActionClick"
          >
            {{ t(getFileActionLabel(secondaryAction)) }}
          </a>
        </div>
      </div>

      <div class="clearfix"></div>
    </div>
  </div>
</template>
