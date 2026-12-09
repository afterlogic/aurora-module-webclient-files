<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'

import { useModalInstance } from '@/commons/composables/useModalInstance'
import { t } from '@/commons/i18n/i18n'
import { showError } from '@/commons/composables/useReportPanel'
import { resolvePublicAppUrl } from '@/commons/utils/resolvePublicAppUrl'
import {
  isActivityHistoryAvailable,
  useActivityHistoryPopup,
} from '@/features/activity-history/composables/useActivityHistoryPopup'

import { useCreatePublicLinkMutation } from '../queries/createPublicLink.mutation'
import { useDeletePublicLinkMutation } from '../queries/deletePublicLink.mutation'
import { getFileItemApiName } from '../utils/getFileItemApiName'
import type { FileFileItem, FileFolderItem } from '../types/fileListItem'

const props = defineProps<{
  item: FileFileItem | FileFolderItem
}>()

const emit = defineEmits<{
  linkRemoved: []
}>()

const { reject } = useModalInstance()
const { openActivityHistoryPopup } = useActivityHistoryPopup()

const createPublicLinkMutation = useCreatePublicLinkMutation()
const deletePublicLinkMutation = useDeletePublicLinkMutation()

const publicLink = ref('')
const publicLinkInputRef = ref<HTMLInputElement | null>(null)
const isCreating = ref(true)
const isRemoving = ref(false)

const allowShowHistory = computed(() => isActivityHistoryAvailable())

function getResourceId(): string {
  return `${props.item.storageType}${props.item.fullPath}`
}

async function createPublicLink(): Promise<void> {
  isCreating.value = true

  try {
    const linkPath = await createPublicLinkMutation.mutateAsync({
      Type: props.item.storageType,
      Path: props.item.path,
      Name: getFileItemApiName(props.item),
      Size: props.item.kind === 'file' ? props.item.size : 0,
      IsFolder: props.item.kind === 'folder',
    })

    publicLink.value = resolvePublicAppUrl(linkPath)
    await nextTick()
    publicLinkInputRef.value?.focus()
    publicLinkInputRef.value?.select()
  } catch {
    showError(t('FILESWEBCLIENT/ERROR_CREATE_PUBLIC_LINK'))
    reject()
  } finally {
    isCreating.value = false
  }
}

function selectPublicLink(): void {
  publicLinkInputRef.value?.select()
}

async function removePublicLink(): Promise<void> {
  if (isRemoving.value) {
    return
  }

  isRemoving.value = true

  try {
    await deletePublicLinkMutation.mutateAsync({
      Type: props.item.storageType,
      Path: props.item.path,
      Name: getFileItemApiName(props.item),
    })

    emit('linkRemoved')
    reject()
  } catch {
    showError(t('FILESWEBCLIENT/ERROR_DELETE_PUBLIC_LINK'))
  } finally {
    isRemoving.value = false
  }
}

function close(): void {
  reject()
}

function showHistory(): void {
  void openActivityHistoryPopup({
    headingKey: 'FILESWEBCLIENT/HEADING_HISTORY_POPUP',
    resourceType: 'file',
    resourceId: getResourceId(),
  })
}

onMounted(() => {
  void createPublicLink()
})
</script>

<template>
  <div class="fields" data-test-id="files-share-link-dialog">
    <div class="fieldset">
      <div class="row">
        <span class="label">{{ t('FILESWEBCLIENT/LABEL_PUBLIC_LINK') }}</span>
        <input
          ref="publicLinkInputRef"
          v-model="publicLink"
          data-test-id="files-share-link-url"
          class="value input"
          spellcheck="false"
          type="text"
          maxlength="255"
          readonly
          :disabled="isCreating"
          @click="selectPublicLink"
        />
      </div>
    </div>

    <div class="buttons">
      <span
        v-if="allowShowHistory"
        class="button contour_button"
        @click="showHistory"
      >
        {{ t('FILESWEBCLIENT/ACTION_SHOW_HISTORY') }}
      </span>
      <span
        class="button remove"
        data-test-id="files-share-link-remove"
        :class="{ disabled: isRemoving || isCreating }"
        @click="removePublicLink"
      >
        <span v-if="!isRemoving">{{ t('FILESWEBCLIENT/ACTION_REMOVE_PUBLIC_LINK') }}</span>
      </span>
      <span class="button secondary_button" @click="close">
        {{ t('COREWEBCLIENT/ACTION_CLOSE') }}
      </span>
    </div>
  </div>
</template>
