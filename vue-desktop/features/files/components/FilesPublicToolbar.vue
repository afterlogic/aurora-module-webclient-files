<script setup lang="ts">
import { t } from '@/commons/i18n/i18n'

import { injectFilesListPanel } from '../composables/filesListPanelContext'
import { useFilesToolbarActions } from '../composables/useFilesToolbarActions'

const listPanel = injectFilesListPanel()
const { isDownloadAllowed, executeDownload } = useFilesToolbarActions(listPanel)
</script>

<template>
  <div class="toolbar">
    <span class="content">
      <span
        class="item download"
        data-test-id="files-view-download"
        :class="{ disabled: !isDownloadAllowed }"
        v-tooltip="'COREWEBCLIENT/ACTION_DOWNLOAD_FILE'"
        @click="executeDownload"
      >
        <span class="icon"></span>
        <span class="text">{{ t('COREWEBCLIENT/ACTION_DOWNLOAD_FILE') }}</span>
      </span>
    </span>
  </div>
</template>
