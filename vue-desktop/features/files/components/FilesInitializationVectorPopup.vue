<script setup lang="ts">
import { computed } from 'vue'

import { useModalInstance } from '@/commons/composables/useModalInstance'
import { useModal } from '@/commons/composables/useModal'
import { showError } from '@/commons/composables/useReportPanel'
import { t } from '@/commons/i18n/i18n'
import { getUserPublicId } from '@/commons/utils/user'
import { useOpenPgp } from '@/features/openpgp/composables/useOpenPgp'

import type { FileFileItem } from '../types/fileListItem'
import { downloadFileListItem } from '../utils/fileDownload'

const props = defineProps<{
  file: FileFileItem
}>()

const { reject } = useModalInstance()
const modal = useModal()
const { decryptAndVerifyMessage, getEncryptionKeyFromArmoredMessage } = useOpenPgp()

const displayName = computed(() => props.file.name)
const initializationVector = computed(() => props.file.initializationVector)
const isOldEncryptionMode = computed(() => props.file.paranoidKey === '')
const showGetAesKey = computed(() => !isOldEncryptionMode.value)

function close(): void {
  reject()
}

function downloadEncrypted(): void {
  void downloadFileListItem(props.file, modal, props.file.extension === 'eml')
}

async function getAesKey(): Promise<void> {
  if (props.file.paranoidKey === '') {
    return
  }

  const encryptionKey = await getEncryptionKeyFromArmoredMessage(props.file.paranoidKey)

  if (!encryptionKey) {
    showError(t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ERROR_SIGNATURE_NOT_VERIFIED'))
    return
  }

  const result = await decryptAndVerifyMessage({
    data: props.file.paranoidKey,
    encryptionKey,
    fromEmail: getUserPublicId(),
  })

  if (result.userCanceled) {
    return
  }

  if (typeof result.result === 'string' && result.result !== '') {
    await modal.alert({
      message: result.result,
      heading: t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/HEADING_IV_AES_KEY'),
    })

    return
  }

  if (result.errorMessage) {
    showError(result.errorMessage)
  }
}
</script>

<template>
  <span class="close" @click="close"></span>
  <div class="popup_heading">{{ displayName }}</div>
  <div class="fields">
    <div class="hint">{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/INFO_IV_FILE_ENCRYPTED') }}</div>
    <div class="fieldset">
      <div class="row">
        <span class="label">{{
          t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/LABEL_IV_INITIALIZATION_VECTOR')
        }}</span>
        <span class="value">{{ initializationVector }}</span>
      </div>
    </div>
    <div class="hint">{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/INFO_IV_DOWNLOAD_FILE') }}</div>
    <div v-if="isOldEncryptionMode" class="hint">
      {{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/INFO_IV_GET_AES_KEY') }}
    </div>
    <div class="buttons">
      <span class="button" @click="downloadEncrypted">
        <span>{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ACTION_IV_DOWNLOAD_FILE') }}</span>
      </span>
      <span v-if="showGetAesKey" class="button" @click="getAesKey">
        <span>{{ t('COREPARANOIDENCRYPTIONWEBCLIENTPLUGIN/ACTION_IV_GET_AES_KEY') }}</span>
      </span>
      <span class="button secondary_button" @click="close">
        <span>{{ t('COREWEBCLIENT/ACTION_CLOSE') }}</span>
      </span>
    </div>
  </div>
</template>
