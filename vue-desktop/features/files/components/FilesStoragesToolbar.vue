<script setup lang="ts">
import AppBigSingleDropdownButton from '@/commons/components/AppBigSingleDropdownButton.vue'
import { t } from '@/commons/i18n/i18n'

import { useFilesCreateActions } from '../composables/useFilesCreateActions'

const { fileInputRef, isCreateAllowed, menuItems, onMenuSelect, onFileInputChange } =
  useFilesCreateActions()
</script>

<template>
  <input
    ref="fileInputRef"
    data-test-id="files-upload"
    type="file"
    multiple
    style="display: none"
    @change="onFileInputChange"
  />

  <AppBigSingleDropdownButton
    data-test-id="files-new-menu"
    :label="t('FILESWEBCLIENT/ACTION_NEW_ITEMS')"
    :disabled="!isCreateAllowed"
    :items="menuItems"
    @select="onMenuSelect"
  />
</template>
