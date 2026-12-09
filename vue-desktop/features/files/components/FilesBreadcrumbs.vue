<script setup lang="ts">
import { computed } from 'vue'

import { t } from '@/commons/i18n/i18n'

import { injectFilesRoute } from '../composables/filesRouteContext'
import type { FilePathBreadcrumb } from '../types/fileListItem'
import type { FilesDropZoneData } from '../types/filesDragDrop'

import FilesDropTitle from './FilesDropTitle.vue'

const props = defineProps<{
  storageDisplayName: string
  breadcrumbs: FilePathBreadcrumb[]
  searchPattern: string
}>()

const emit = defineEmits<{
  storageClick: []
  breadcrumbClick: [fullPath: string]
  clearSearch: []
}>()

const { selectedStorage } = injectFilesRoute()

const storageRootZone = computed<FilesDropZoneData>(() => ({
  type: 'storage-root',
  storageType: selectedStorage.value,
  path: '',
}))

function isLastBreadcrumb(index: number): boolean {
  return index === props.breadcrumbs.length - 1 && props.searchPattern === ''
}

function getBreadcrumbZone(item: FilePathBreadcrumb): FilesDropZoneData {
  return {
    type: 'breadcrumb',
    storageType: item.storageType,
    path: item.fullPath,
  }
}
</script>

<template>
  <span class="files-breadcrumbs">
    <FilesDropTitle
      as="a"
      href="javascript: void(0);"
      data-test-id="files-breadcrumb"
      :zone-data="storageRootZone"
      @click.prevent="emit('storageClick')"
    >
      {{ storageDisplayName }}
    </FilesDropTitle>

    <template v-for="(item, index) in breadcrumbs" :key="`${item.fullPath}-${index}`">
      <span>&raquo;</span>
      <FilesDropTitle
        v-if="!isLastBreadcrumb(index)"
        as="a"
        href="javascript: void(0);"
        data-test-id="files-breadcrumb"
        :zone-data="getBreadcrumbZone(item)"
        @click.prevent="emit('breadcrumbClick', item.fullPath)"
      >
        {{ item.name }}
      </FilesDropTitle>
      <b v-else data-test-id="files-breadcrumb-current">{{ item.name }}</b>
    </template>

    <template v-if="searchPattern !== ''">
      <span>&raquo;</span>
      <b>{{ t('FILESWEBCLIENT/LABEL_SEARCH_RESULTS') }}</b>
      (<a class="text" href="javascript: void(0);" @click.prevent="emit('clearSearch')">
        {{ t('FILESWEBCLIENT/LABEL_SEARCH_CLEAR') }}
      </a>)
    </template>
  </span>
</template>
