<script setup lang="ts">
import { computed, toRef } from 'vue'

import AppScrollArea from '@/commons/components/AppScrollArea.vue'
import { t } from '@/commons/i18n/i18n'
import { useEncryptedFilePreview } from '../composables/useEncryptedFilePreview'
import type { FileFileItem } from '../types/fileListItem'
import { getFileDisplayName, getLinkIconClasses } from '../utils/fileLinkDisplay'
import { hasFileViewPreview } from '../utils/fileItemActions'
import {
  isEncryptedImageViewable,
  isImageContentType,
  resolveFilePreviewUrl,
} from '../utils/fileViewSupport'

const props = defineProps<{
  file: FileFileItem | null
}>()

const fileRef = toRef(props, 'file')
const { decryptedImageUrl, isDecrypting } = useEncryptedFilePreview(fileRef)

const hasSelectedFile = computed(() => props.file != null)

const displayName = computed(() => (props.file ? getFileDisplayName(props.file) : ''))

const showPreview = computed(() => hasFileViewPreview(props.file))

const previewUrl = computed(() =>
  props.file ? resolveFilePreviewUrl(props.file) : '',
)

const imagePreviewUrl = computed(() =>
  decryptedImageUrl.value !== '' ? decryptedImageUrl.value : previewUrl.value,
)

const showEncryptedImagePreview = computed(
  () => props.file != null && isEncryptedImageViewable(props.file),
)

const isImagePreview = computed(() => {
  if (decryptedImageUrl.value !== '') {
    return true
  }

  const contentType = props.file?.contentType ?? ''

  return isImageContentType(contentType)
})

const isSecure = computed(() => props.file?.isSecure ?? false)

const iconClasses = computed(() =>
  props.file ? getLinkIconClasses(props.file) : '',
)

const displayLocation = computed(() => {
  if (!props.file) {
    return '/'
  }

  return props.file.path !== '' ? props.file.path : '/'
})
</script>

<template>
  <div id="files_right_panel" class="panel_center file-preview">
    <AppScrollArea scroll-class="scroll-inner">
      <div v-if="hasSelectedFile && file" class="panel_top">
        <div class="title-file-info">
          <div class="file">
            <span class="icon" :class="iconClasses"></span>
          </div>
          <div class="file-name">{{ displayName }}</div>
        </div>

        <div class="preview">
          <div
            v-if="showPreview"
            id="files_view_pane"
            class="panel_center"
          >
            <div
              v-if="showEncryptedImagePreview && !decryptedImageUrl && !isDecrypting"
              class="item key"
            >
              <span class="icon"></span>
            </div>
            <div
              v-else-if="showEncryptedImagePreview && isDecrypting"
              class="item key"
            >
              <span class="icon"></span>
            </div>
            <div v-else-if="isSecure && !showEncryptedImagePreview" class="item key">
              <span class="icon"></span>
            </div>
            <img
              v-else-if="isImagePreview"
              :src="imagePreviewUrl"
              alt=""
            />
            <iframe
              v-else
              class="view_iframe"
              :src="previewUrl"
              title=""
            ></iframe>
          </div>
          <div v-else class="file">
            <span class="icon" :class="iconClasses"></span>
          </div>
        </div>

        <div class="info-title">
          {{ t('FILESTABLEVIEWWEBCLIENTPLUGIN/HEADING_OBJECT_INFORMATION', undefined, 'Object information') }}
        </div>

        <div class="file-info">
          <span class="title">{{ t('FILESTABLEVIEWWEBCLIENTPLUGIN/LABEL_TYPE', undefined, 'Type:') }}</span>
          <div class="data-file">{{ file.storageType }}</div>
        </div>

        <div class="file-info">
          <span class="title">{{ t('FILESTABLEVIEWWEBCLIENTPLUGIN/LABEL_SIZE', undefined, 'Size:') }}</span>
          <div class="data-file">{{ file.sizeLabel }}</div>
        </div>

        <div class="file-info">
          <span class="title">
            {{ t('FILESTABLEVIEWWEBCLIENTPLUGIN/LABEL_MODIFIED', undefined, 'Modified:') }}
          </span>
          <div class="data-file">{{ file.lastModifiedLabel }}</div>
        </div>

        <div class="file-info">
          <span class="title">
            {{ t('FILESTABLEVIEWWEBCLIENTPLUGIN/LABEL_LOCATION', undefined, 'Location:') }}
          </span>
          <div class="data-file">{{ displayLocation }}</div>
        </div>
      </div>
    </AppScrollArea>
  </div>
</template>
