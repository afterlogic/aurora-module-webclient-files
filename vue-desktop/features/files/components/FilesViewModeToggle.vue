<script setup lang="ts">
import { t } from '@/commons/i18n/i18n'

defineProps<{
  isListView: boolean
  disabled?: boolean
}>()

const emit = defineEmits<{
  selectGrid: []
  selectList: []
}>()
</script>

<template>
  <span
    class="item item-files-list"
    :class="{ selected: isListView, disabled }"
    :title="t('FILESTABLEVIEWWEBCLIENTPLUGIN/ACTION_USE_LIST_VIEW')"
    @click="!disabled && emit('selectList')"
  >
    <span class="icon"></span>
    <span class="text">{{ t('FILESTABLEVIEWWEBCLIENTPLUGIN/ACTION_USE_LIST_VIEW') }}</span>
  </span>

  <span
    class="item item-files-grid"
    :class="{ selected: !isListView, disabled }"
    :title="t('FILESTABLEVIEWWEBCLIENTPLUGIN/ACTION_USE_GRID_VIEW')"
    @click="!disabled && emit('selectGrid')"
  >
    <span class="icon"></span>
    <span class="text">{{ t('FILESTABLEVIEWWEBCLIENTPLUGIN/ACTION_USE_GRID_VIEW') }}</span>
  </span>
</template>
